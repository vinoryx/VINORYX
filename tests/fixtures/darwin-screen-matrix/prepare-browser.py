"""Prepare an isolated localhost-only fixture website from authenticated synthetic Manager exports."""
import argparse
import hashlib
import shutil
import subprocess
import sys
from pathlib import Path

root = Path(__file__).resolve().parent
repo = root.parents[2]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("destination", type=Path, help="New or empty directory outside the repository")
parser.add_argument("--candidate", type=Path, required=True)
parser.add_argument("--baseline", type=Path, help="Optional v48 export for before/after comparison")
args = parser.parse_args()
out = args.destination.resolve()
if out == repo or repo in out.parents or (out.exists() and any(out.iterdir())):
    parser.error("Use a new or empty directory outside the repository.")
out.mkdir(mode=0o700, parents=True, exist_ok=True)

shutil.copytree(repo / "public", out, dirs_exist_ok=True)
subprocess.run([sys.executable, str(root / "make-fixtures.py"), str(out / "fixtures")], check=True)
shutil.copyfile(root / "runner.html", out / "index.html")
shutil.copyfile(root / "matrix-worker.js", out / "matrix-worker.js")
shutil.copyfile(root / "sequence.html", out / "sequence.html")
shutil.copyfile(root / "forced-stall.html", out / "forced-stall.html")
observer = (root / "observe.js").read_text()
isolation = (root / "isolate-storage.js").read_text()

# The historical build obtains this exact package from a CDN. Give it the
# same assets as the candidate so the baseline measures parsing, not network.
pinned = "/ocr/tesseract-5.1.1/"
baseline_loader = f'<script src="{pinned}tesseract.min.js"></script>' + """<script>
const createVendorWorker = Tesseract.createWorker.bind(Tesseract);
Tesseract.createWorker = (lang, oem, opts={}, ...args) => {
  const root = new URL('/ocr/tesseract-5.1.1/', location.origin).href;
  return createVendorWorker(lang, oem, {...opts, langPath:opts.langPath||root,
    corePath:root, workerPath:root+'worker.min.js'}, ...args);
};
</script>"""
for name, source in [("candidate", args.candidate), ("baseline", args.baseline)]:
    if source is None:
        continue
    text = source.read_text()
    # A native worker normally expands this marker to an authenticated account.
    # Only the loopback harness uses this fixed fictional scope.
    fake = hashlib.sha256(b"vinoryx/fictional/ocr-reliability").hexdigest()
    text = text.replace("__VINORYX_ACCOUNT_NAMESPACE__", fake)
    if "v59ReadFullScreenshot" not in text or "<head>" not in text or "</body>" not in text:
        parser.error(f"{name} expects an authorized standalone native Manager HTML export.")
    text = text.replace("<head>", "<head><script>" + isolation + "</script>", 1)
    end = text.rindex("</body>")
    loader = baseline_loader if name == "baseline" else ""
    content = text[:end] + loader + "<script>" + observer + "</script>"
    (out / (name + ".html")).write_text(content + text[end:])
    sequence = (root / "sequence-observer.js").read_text()
    # The sequence baseline can be the saved v49 native document, whose loader is local.
    native = text[:end] + "<script>" + observer + "</script><script>" + sequence + "</script>"
    (out / ("sequence-" + name + ".html")).write_text(native + text[end:])
