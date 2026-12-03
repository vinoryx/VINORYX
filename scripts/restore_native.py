#!/usr/bin/env python3
"""Verify and restore the private native source archive and authenticated QA fixtures."""

import argparse
from contextlib import ExitStack
import getpass
import hashlib
import json
import os
from pathlib import Path, PurePosixPath
import re
import shlex
import shutil
import subprocess
import sys
import tarfile
import tempfile
from urllib.parse import urlsplit
import warnings


ROOT = Path(__file__).resolve().parents[1]
CHECKOUTS = ("v49", "v150", "candidate")
CHUNK = 1024 * 1024


def checked(value, pattern, label):
    if not isinstance(value, str) or not re.fullmatch(pattern, value):
        raise ValueError(f"Invalid {label}")
    return value


def relative_name(value, basename=False):
    if not isinstance(value, str) or not value:
        raise ValueError("Missing relative path")
    if any(c in value for c in ("\\", ":", "\0")) or any(ord(c) < 32 for c in value):
        raise ValueError("Unsafe path")
    parts = value.split("/")
    if any(part in ("", ".", "..") for part in parts) or (basename and len(parts) != 1):
        raise ValueError("Unsafe path")
    return value


def load_manifest(path):
    m = json.loads(path.read_text(encoding="utf-8"))
    if m["version"] != 1 or not m["parts"] or not m["fixtures"]:
        raise ValueError("Expected native recovery manifest version 1 with parts and fixtures")
    checked(m["archive_sha256"], r"[0-9a-f]{64}", "archive SHA-256")
    used = set()
    for part in m["parts"]:
        name = relative_name(part["file"], basename=True)
        if name in used:
            raise ValueError("Duplicate archive part")
        used.add(name)
        checked(part["sha256"], r"[0-9a-f]{64}", "part SHA-256")
    if "candidate_update" in m:
        update = m["candidate_update"]
        if not isinstance(update, dict):
            raise ValueError("Expected an encrypted candidate update")
        name = relative_name(update["file"], basename=True)
        if name in used or name == path.name:
            raise ValueError("Candidate update must be a separate file")
        checked(update["sha256"], r"[0-9a-f]{64}", "candidate update SHA-256")
        checked(update["base"], r"[0-9a-f]{40}", "candidate update base")
    for label in (*CHECKOUTS, "fixtures"):
        checked(m["revisions"][label], r"[0-9a-f]{40}", "Git revision")
    used_vars, used_names = set(), set()
    for fixture in m["fixtures"]:
        name = relative_name(fixture["name"], basename=True)
        var = checked(fixture["variable"], r"VINORYX_[A-Z][A-Z0-9_]*", "fixture variable")
        if name in used_names or var in used_vars:
            raise ValueError("Duplicate fixture or environment variable")
        used_names.add(name)
        used_vars.add(var)
        checked(fixture["sha256"], r"[0-9a-f]{64}", "fixture SHA-256")
    return m


def verify_part(part, directory, output=None, total=None):
    digest = hashlib.sha256()
    path = directory / part["file"]
    if path.is_symlink() or not path.is_file():
        raise ValueError(f"Missing or invalid archive part {part['file']}")
    with path.open("rb") as src:
        while chunk := src.read(CHUNK):
            digest.update(chunk)
            if total is not None:
                total.update(chunk)
            if output is not None:
                output.write(chunk)
    if digest.hexdigest() != part["sha256"]:
        raise ValueError(f"SHA-256 mismatch in {part['file']}")


def verify_archive(m, directory, output=None, update_output=None):
    total = hashlib.sha256()
    for part in m["parts"]:
        verify_part(part, directory, output, total)
    if total.hexdigest() != m["archive_sha256"]:
        raise ValueError("Concatenated archive SHA-256 mismatch")
    if "candidate_update" in m:
        verify_part(m["candidate_update"], directory, update_output)


def git(repo, *args, extra_env=None, stdout=subprocess.PIPE, stdin=subprocess.DEVNULL):
    # Credentials apply only to the one fetch process. Ignore inherited tracing,
    # Git configuration, hooks and URL rewrite rules during recovery.
    env = {k: v for k, v in os.environ.items() if not k.startswith(("GIT_", "GCM_"))}
    env.update(GIT_CONFIG_NOSYSTEM="1", GIT_CONFIG_GLOBAL=os.devnull,
               GIT_TERMINAL_PROMPT="0", GIT_NO_REPLACE_OBJECTS="1",
               GIT_LFS_SKIP_SMUDGE="1", GIT_ALLOW_PROTOCOL="file")
    if extra_env:
        env.update(extra_env)
    result = subprocess.run(
        ["git", "-c", "core.hooksPath=" + os.devnull, "-c", "init.templateDir=",
         "-C", str(repo), *args], env=env, stdout=stdout, stderr=subprocess.PIPE,
        stdin=stdin, check=False)
    if result.returncode:
        raise ValueError(f"Git {args[0]} failed in {repo.name}")
    return result.stdout


def read_key(source, key_repo):
    url = source["remote_url"]
    u = urlsplit(url)
    if (u.scheme != "https" or not u.hostname or u.username is not None
            or u.password is not None or u.query or u.fragment or any(ord(c) <= 32 for c in url)):
        raise ValueError("Expected an HTTPS repository URL without embedded credentials")
    commit = checked(source["key_commit"], r"[0-9a-f]{40}", "key commit")
    key_path = relative_name(source["key_path"])
    if sys.stdin.isatty():
        with warnings.catch_warnings():
            warnings.simplefilter("error", getpass.GetPassWarning)
            try:
                raw = getpass.getpass("Sites credential JSON (hidden): ")
            except getpass.GetPassWarning:
                raise ValueError("Hidden terminal input unavailable. Pipe the Sites JSON through stdin.") from None
    else:
        raw = sys.stdin.read()
    cred = json.loads(raw)
    if "structuredContent" in cred:
        cred = cred["structuredContent"]
    if cred["remote_url"] != url or cred.get("project_id", source["project_id"]) != source["project_id"]:
        raise ValueError("The Sites credential is for a different repository")
    scoped = dict(GIT_ALLOW_PROTOCOL="https", GIT_CONFIG_COUNT="1",
                  GIT_CONFIG_KEY_0="http.followRedirects", GIT_CONFIG_VALUE_0="false")
    if cred.get("auth_mode") != "work_proxy":
        token = checked(cred["token"], r"[^\s\x00-\x1f\x7f]+", "Sites token")
        scoped.update(GIT_CONFIG_COUNT="2", GIT_CONFIG_KEY_1=f"http.{url}.extraHeader",
                      GIT_CONFIG_VALUE_1="Authorization: Bearer " + token)
    key_repo.mkdir()
    git(key_repo, "init", "--bare", "--quiet")
    git(key_repo, "fetch", "--no-tags", "--depth=1", url, commit, extra_env=scoped)
    if git(key_repo, "rev-parse", "FETCH_HEAD").decode().strip() != commit:
        raise ValueError("Unexpected key repository revision")
    return git(key_repo, "cat-file", "blob", f"{commit}:{key_path}")


def decrypt(cipher, archive, key, scratch):
    key = key.rstrip(b"\r\n")
    if not key or any(x in key for x in (b"\r", b"\n", b"\x00")):
        raise ValueError("Expected a single-line archive key")
    # gpg-agent uses Unix domain sockets with short path limits. Keep its home
    # separate from potentially deeply nested checkout paths.
    with tempfile.TemporaryDirectory(prefix="vxgpg-") as home:
        proc = subprocess.run(
            ["gpg", "--no-options", "--homedir", home, "--batch", "--no-tty",
             "--pinentry-mode", "loopback", "--no-symkey-cache", "--passphrase-fd", "0",
             "--output", str(archive), "--decrypt", str(cipher)],
            cwd=scratch, input=key + b"\n", stdout=subprocess.DEVNULL, stderr=subprocess.PIPE)
        if proc.returncode:
            raise ValueError("GPG decryption failed. Check the key and GPG installation.")


def unpack(archive, destination):
    with tarfile.open(archive, "r:*") as tar:
        for member in tar:
            name = relative_name(member.name.rstrip("/"))
            path = PurePosixPath(name)
            if path.parts[0] != "native.git" or not (member.isdir() or member.isreg()):
                raise ValueError("Archive contains an unexpected path or file type")
            target = destination.joinpath(*path.parts)
            if member.isdir():
                target.mkdir(parents=True, exist_ok=True)
            else:
                target.parent.mkdir(parents=True, exist_ok=True)
                with tar.extractfile(member) as src, target.open("xb") as dst:
                    shutil.copyfileobj(src, dst, CHUNK)


def apply_candidate_update(bare, update, target, pack):
    ref = "refs/heads/candidate"
    base = update["base"]
    if git(bare, "rev-parse", "--verify", ref).decode().strip() != base:
        raise ValueError("Candidate update base differs from the archived candidate")
    # The producer emits a self-contained pack of objects reachable from target ^base.
    with pack.open("rb") as src:
        git(bare, "index-pack", "--stdin", stdin=src)
    if git(bare, "cat-file", "-t", target).strip() != b"commit":
        raise ValueError("Candidate update target must be a commit")
    git(bare, "merge-base", "--is-ancestor", base, target)
    git(bare, "update-ref", ref, target, base)


def materialize(m, stage, destination):
    bare = stage / "native.git"
    if git(bare, "rev-parse", "--is-bare-repository").strip() != b"true":
        raise ValueError("Expected a bare Git repository")
    git(bare, "fsck", "--full")
    revisions = m["revisions"]
    for label in (*CHECKOUTS, "fixtures"):
        if git(bare, "cat-file", "-t", revisions[label]).strip() != b"commit":
            raise ValueError(f"Missing exact {label} commit")
    for label in CHECKOUTS:
        repo = stage / label
        repo.mkdir()
        git(repo, "init", "--quiet")
        git(repo, "fetch", "--no-tags", "--update-shallow", bare.as_uri(), revisions[label])
        git(repo, "checkout", "--quiet", "--detach", revisions[label])
        if git(repo, "rev-parse", "HEAD").decode().strip() != revisions[label]:
            raise ValueError(f"Unexpected {label} checkout")
    fixtures = stage / "fixtures"
    fixtures.mkdir()
    lines = ["# Generated private fixture paths for this restore."]
    for fixture in m["fixtures"]:
        file = fixtures / fixture["name"]
        with file.open("xb") as out:
            git(bare, "cat-file", "blob", revisions["fixtures"] + ":native/" + file.name, stdout=out)
        with file.open("rb") as src:
            digest = hashlib.sha256()
            while chunk := src.read(CHUNK):
                digest.update(chunk)
        if digest.hexdigest() != fixture["sha256"]:
            raise ValueError(f"SHA-256 mismatch in {file.name}")
        final_path = destination / "fixtures" / file.name
        lines.append(f"export {fixture['variable']}={shlex.quote(str(final_path))}")
    (stage / "env.sh").write_text("\n".join(lines) + "\n", encoding="utf-8")


def restore(args):
    manifest = args.manifest.resolve(strict=True)
    m = load_manifest(manifest)
    if args.verify_archive:
        verify_archive(m, manifest.parent)
        extra = " and the encrypted candidate update" if "candidate_update" in m else ""
        print(f"Verified {len(m['parts'])} parts and the complete encrypted archive SHA-256{extra}.")
        return
    dest = args.dest.absolute()
    if dest.exists() or dest.is_symlink():
        raise ValueError("Destination already exists. Choose an unused --dest to preserve your work.")
    dest.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(prefix=".native-restore-", dir=dest.parent) as tmp:
        scratch = Path(tmp)
        stage = scratch / "output"
        stage.mkdir()
        cipher, tar = scratch / "snapshot.gpg", scratch / "snapshot.tar"
        update = m.get("candidate_update")
        update_cipher = scratch / "update.gpg"
        with ExitStack() as streams:
            out = streams.enter_context(cipher.open("xb"))
            update_out = streams.enter_context(update_cipher.open("xb")) if update else None
            verify_archive(m, manifest.parent, out, update_out)
        if args.key_file:
            key = args.key_file.read_bytes()
        else:
            with tempfile.TemporaryDirectory(prefix="key-", dir=scratch) as key_tmp:
                key = read_key(m["source"], Path(key_tmp) / "key.git")
        decrypt(cipher, tar, key, scratch)
        cipher.unlink()
        unpack(tar, stage)
        tar.unlink()
        if update:
            pack = scratch / "candidate.pack"
            decrypt(update_cipher, pack, key, scratch)
            apply_candidate_update(stage / "native.git", update, m["revisions"]["candidate"], pack)
            pack.unlink()
            update_cipher.unlink()
        materialize(m, stage, dest)
        if dest.exists() or dest.is_symlink():
            raise ValueError("Destination appeared during restore. Choose an unused --dest.")
        stage.rename(dest)
    print(f"Verified and restored v49, v150, candidate, and private fixtures in {dest}")
    print(f"For a fixture-backed test shell, run: . {shlex.quote(str(dest / 'env.sh'))}")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument("--credential-stdin", action="store_true", help="read the Sites JSON from stdin or a hidden terminal prompt")
    mode.add_argument("--key-file", type=Path, help="read the archive key from a private file for an offline restore")
    mode.add_argument("--verify-archive", action="store_true", help="verify encrypted parts and aggregate SHA-256 without credentials")
    parser.add_argument("--manifest", type=Path, default=ROOT / "recovery/native/manifest.json")
    parser.add_argument("--dest", type=Path, default=ROOT / "private_local/native-recovery", help="new private output directory")
    args = parser.parse_args()
    os.umask(0o077)
    try:
        restore(args)
    except (KeyError, TypeError, ValueError, OSError, tarfile.TarError, EOFError) as exc:
        print(f"Restore failed: {exc}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
