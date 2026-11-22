import shutil
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path


SCRIPT = Path(__file__).resolve().parents[1] / "scripts" / "check_recovered_syntax.py"


@unittest.skipUnless(shutil.which("node"), "Node.js is required")
class RecoveredSyntaxTests(unittest.TestCase):
    def check_html(self, html):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "fixture.html"
            path.write_text(html, encoding="utf-8")
            return subprocess.run(
                [sys.executable, str(SCRIPT), str(path)],
                capture_output=True, text=True,
            )

    def test_checks_classic_and_module_and_skips_json_and_external(self):
        result = self.check_html(
            '<script src="/missing.js"></script><script type="application/json">{</script>'
            '<script>const ok = 1;</script><script type="module">export const ok = 2;</script>'
        )
        self.assertEqual(result.returncode, 0, result.stdout)
        self.assertIn("2 inline scripts", result.stdout)

    def test_invalid_script_fails_without_exposing_source(self):
        result = self.check_html("<script>const privateFixture = ;</script>")
        self.assertEqual(result.returncode, 1, result.stdout)
        self.assertNotIn("privateFixture", result.stdout + result.stderr)

    def test_no_inline_scripts_is_blocked(self):
        result = self.check_html('<script src="/missing.js"></script>')
        self.assertEqual(result.returncode, 2, result.stdout)


if __name__ == "__main__":
    unittest.main()
