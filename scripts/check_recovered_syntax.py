#!/usr/bin/env python3
"""Check inline JavaScript syntax without running or publishing recovered code."""
import argparse
from html.parser import HTMLParser
from pathlib import Path
import shutil
import subprocess
import sys


class ScriptCollector(HTMLParser):
    def __init__(self):
        super().__init__()
        self.scripts = []
        self.current = None

    def handle_starttag(self, tag, attrs):
        if tag == "script":
            self.current = (dict(attrs), [])

    def handle_data(self, data):
        if self.current is not None:
            self.current[1].append(data)

    def handle_endtag(self, tag):
        if tag == "script" and self.current is not None:
            self.scripts.append(self.current)
            self.current = None


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("html", type=Path)
    args = parser.parse_args()
    node = shutil.which("node")
    if node is None:
        print("BLOCKED: Node.js is required for JavaScript syntax checks.")
        return 2
    try:
        html = args.html.read_text(encoding="utf-8")
    except (OSError, UnicodeError) as error:
        print(f"BLOCKED: cannot read UTF-8 HTML: {error}")
        return 2
    collector = ScriptCollector()
    collector.feed(html)
    checked = 0
    failed = []
    for index, (attrs, chunks) in enumerate(collector.scripts, start=1):
        script_type = (attrs.get("type") or "").strip().lower()
        if "src" in attrs or script_type not in ("", "text/javascript", "application/javascript", "module"):
            continue
        code = "".join(chunks)
        if not code.strip():
            continue
        command = [node, "--check"]
        if script_type == "module":
            command.append("--input-type=module")
        result = subprocess.run(command, input=code, text=True, capture_output=True)
        checked += 1
        if result.returncode:
            failed.append(index)
    if not checked:
        print("BLOCKED: no inline JavaScript found.")
        return 2
    if failed:
        print(f"FAIL: {len(failed)} of {checked} inline scripts failed syntax checks; tag indices: {failed}")
        return 1
    print(f"PASS: {checked} inline scripts passed syntax checks. No code was executed.")
    print("External scripts, browser behavior, integrations, security and v49 provenance remain unverified.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
