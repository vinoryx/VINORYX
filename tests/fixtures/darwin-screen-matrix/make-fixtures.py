"""Recreate the synthetic PNG/JPEG matrix without storing duplicate large images."""
import argparse
import json
from pathlib import Path
from PIL import Image, ImageFilter

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("output", type=Path)
opts = parser.parse_args()
directory = Path(__file__).parent
source = Image.open(directory / "source.png").convert("RGB")
scenarios = json.loads((directory / "matrix.json").read_text())["scenarios"]
opts.output.mkdir(parents=True, exist_ok=True)
catalog = []

for case in scenarios:
    width, height = case["w"], case["h"]
    if "crop" in case:
        x, y = case["crop"]
        image = source.crop((x, y, x + width, y + height))
    else:
        scale = case["scale"]
        panel = source.resize((round(source.width * scale), round(source.height * scale)), Image.Resampling.LANCZOS)
        x = {"left": 30, "right": width - panel.width - 30, "center": (width - panel.width) // 2}[case["position"]]
        y = max(0, (height - panel.height) // 2)
        image = Image.new("RGB", (width, height), "#eef1f4")
        image.paste(panel, (x, y))
    if "blur" in case:
        small_w, small_h, radius = case["blur"]
        image = image.resize((small_w, small_h), Image.Resampling.LANCZOS)
        image = image.filter(ImageFilter.GaussianBlur(radius)).resize((width, height), Image.Resampling.BILINEAR)
    jpeg = "jpegQuality" in case
    filename = case["id"] + (".jpg" if jpeg else ".png")
    parameters = {"quality": case["jpegQuality"]} if jpeg else {"compress_level": case.get("pngCompression", 6)}
    image.save(opts.output / filename, **parameters)
    catalog.append({**case, "file": filename})
(opts.output / "cases.json").write_text(json.dumps(catalog, indent=2) + "\n")
