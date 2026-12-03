"""Offline regressions for the native restore command. No private fixtures required."""
import hashlib
import io
import json
from pathlib import Path
import subprocess
import sys
import tarfile
import tempfile
import unittest
from unittest import mock

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
import restore_native as restore


class RecoveryTests(unittest.TestCase):
    def test_candidate_update_has_separate_digest_and_validated_base(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            (root / "base").write_bytes(b"base")
            (root / "update.gpg").write_bytes(b"update")
            sha = lambda b: hashlib.sha256(b).hexdigest()
            m = {"version": 1, "parts": [{"file": "base", "sha256": sha(b"base")}],
                 "archive_sha256": sha(b"base"),
                 "revisions": {k: "9" * 40 for k in (*restore.CHECKOUTS, "fixtures")},
                 "fixtures": [{"name": "sample.html", "variable": "VINORYX_SAMPLE", "sha256": sha(b"sample")}],
                 "candidate_update": {"file": "update.gpg", "sha256": sha(b"update"), "base": "a" * 40}}
            manifest = root / "manifest.json"
            manifest.write_text(json.dumps(m))
            main, increment = io.BytesIO(), io.BytesIO()
            restore.verify_archive(restore.load_manifest(manifest), root, main, increment)
            self.assertEqual((main.getvalue(), increment.getvalue()), (b"base", b"update"))
            (root / "update.gpg").write_bytes(b"changed")
            with self.assertRaisesRegex(ValueError, "mismatch in update"):
                restore.verify_archive(m, root)
            for field, bad in [("file", "../update.gpg"), ("file", "base"), ("file", "manifest.json"),
                               ("sha256", "x" * 64), ("base", "HEAD")]:
                with self.subTest(field=field, bad=bad):
                    manifest.write_text(json.dumps({**m, "candidate_update": {**m["candidate_update"], field: bad}}))
                    with self.assertRaises(ValueError):
                        restore.load_manifest(manifest)

    def test_candidate_pack_only_advances_expected_ancestor(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            source, bare, pack = root / "source", root / "native.git", root / "increment.pack"
            source.mkdir()
            def command(*args, data=None):
                return subprocess.check_output(["git", "-C", str(source), *args], input=data)
            command("init", "--quiet", "-b", "candidate")
            command("config", "user.name", "Recovery Fixture")
            command("config", "user.email", "fixture@example.test")
            (source / "example").write_text("base")
            command("add", "example")
            command("commit", "--quiet", "-m", "base")
            base = command("rev-parse", "HEAD").decode().strip()
            command("clone", "--quiet", "--no-local", "--bare", str(source), str(bare))
            (source / "example").write_text("candidate")
            command("commit", "--quiet", "-am", "candidate")
            tip = command("rev-parse", "HEAD").decode().strip()
            pack.write_bytes(command("pack-objects", "--stdout", "--revs", data=f"{tip}\n^{base}\n".encode()))
            with self.assertRaisesRegex(ValueError, "base differs"):
                restore.apply_candidate_update(bare, {"base": tip}, tip, pack)
            # A syntactically valid pack for an unrelated root cannot promote that root.
            other = command("commit-tree", "HEAD^{tree}", "-m", "other").decode().strip()
            unrelated = root / "other.pack"
            unrelated.write_bytes(command("pack-objects", "--stdout", "--revs", data=(other+"\n").encode()))
            with self.assertRaisesRegex(ValueError, "merge-base"):
                restore.apply_candidate_update(bare, {"base": base}, other, unrelated)
            self.assertEqual(restore.git(bare, "rev-parse", "candidate").decode().strip(), base)
            restore.apply_candidate_update(bare, {"base": base}, tip, pack)
            self.assertEqual(restore.git(bare, "rev-parse", "candidate").decode().strip(), tip)
            self.assertEqual(restore.git(bare, "show", "candidate:example"), b"candidate")

    def test_verifies_each_part_and_concatenation_in_manifest_order(self):
        sha = lambda data: hashlib.sha256(data).hexdigest()
        with tempfile.TemporaryDirectory() as tmp:
            directory = Path(tmp)
            for name, data in [("one", b"a"), ("two", b"bc")]:
                (directory / name).write_bytes(data)
            m = {"parts": [{"file": "one", "sha256": sha(b"a")}, {"file": "two", "sha256": sha(b"bc")}],
                 "archive_sha256": sha(b"abc")}
            combined = io.BytesIO()
            restore.verify_archive(m, directory, combined)
            self.assertEqual(combined.getvalue(), b"abc")
            m["parts"].reverse()
            with self.assertRaisesRegex(ValueError, "Concatenated"):
                restore.verify_archive(m, directory)
            (directory / "two").write_bytes(b"de")
            with self.assertRaisesRegex(ValueError, "mismatch in two"):
                restore.verify_archive(m, directory)

    def test_extracts_only_ordinary_bare_repository_paths(self):
        cases = [("../escape", tarfile.REGTYPE), ("native.git/../escape", tarfile.REGTYPE),
                 ("native.git/object", tarfile.SYMTYPE), ("native.git/object", tarfile.LNKTYPE),
                 ("/native.git/object", tarfile.REGTYPE), ("foreign/file", tarfile.REGTYPE)]
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            for name, kind in cases:
                with self.subTest(name=name, kind=kind):
                    with tarfile.open(root / "test.tar", "w") as out:
                        obj = tarfile.TarInfo(name)
                        obj.type = kind
                        obj.linkname = "../../escape" if kind != tarfile.REGTYPE else ""
                        out.addfile(obj)
                    with self.assertRaises(ValueError):
                        restore.unpack(root / "test.tar", root / "stage")
                    self.assertFalse((root / "escape").exists())

    def test_rejects_credential_for_other_remote_before_git(self):
        source = {"remote_url": "https://example.org/repository.git", "project_id": "project",
                  "key_commit": "a" * 40, "key_path": "key"}
        cred = '{"remote_url":"https://other.example.org/repository.git","token":"fixture"}'
        with mock.patch.object(sys, "stdin", io.StringIO(cred)), mock.patch.object(restore, "git") as git:
            with self.assertRaisesRegex(ValueError, "different repository"):
                restore.read_key(source, Path("unused"))
            git.assert_not_called()


if __name__ == "__main__":
    unittest.main()
