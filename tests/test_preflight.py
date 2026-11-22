import subprocess
import sys
import tempfile
import unittest
from pathlib import Path


SCRIPT = Path(__file__).resolve().parents[1] / "scripts" / "preflight.py"


class PreflightTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        scripts = self.root / "scripts"
        scripts.mkdir()
        self.script = scripts / "preflight.py"
        self.script.write_bytes(SCRIPT.read_bytes())
        self.git("init", "-q")

    def git(self, *args):
        subprocess.run(["git", *args], cwd=self.root, check=True, capture_output=True)

    def preflight(self, *args):
        return subprocess.run(
            [sys.executable, str(self.script), *args],
            cwd=self.root, capture_output=True, text=True,
        )

    def test_scans_index_even_when_worktree_is_cleaned_or_deleted(self):
        file = self.root / "example.txt"
        secret = "gh" + "p_" + "a" * 36
        file.write_text(secret)
        self.git("add", "example.txt")
        for action in (lambda: file.write_text("clean"), file.unlink):
            action()
            result = self.preflight("--staged")
            self.assertEqual(result.returncode, 1, result.stdout)
            self.assertIn("Possible GitHub personal access token", result.stdout)
            self.assertNotIn(secret, result.stdout)

    def test_ignores_unstaged_content_when_index_is_clean(self):
        file = self.root / "example.txt"
        file.write_text("clean")
        self.git("add", "example.txt")
        file.write_text("gh" + "p_" + "a" * 36)
        result = self.preflight("--staged")
        self.assertEqual(result.returncode, 0, result.stdout)

    def test_missing_quarantine_path_is_blocked(self):
        result = self.preflight("--path", str(self.root / "missing"))
        self.assertEqual(result.returncode, 2, result.stdout)
        self.assertIn("BLOCKED", result.stdout)


if __name__ == "__main__":
    unittest.main()
