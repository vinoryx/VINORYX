"""Offline regressions for the native restore command. No private fixtures required."""
import hashlib
import io
from pathlib import Path
import sys
import tarfile
import tempfile
import unittest
from unittest import mock

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
import restore_native as restore


class RecoveryTests(unittest.TestCase):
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
