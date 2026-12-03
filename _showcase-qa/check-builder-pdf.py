"""Render the actual PDF, validate the watermark on each page, and create web previews."""
from pathlib import Path
from tempfile import TemporaryDirectory
import json, subprocess, sys
from PIL import Image
from pypdf import PdfReader

root = Path(sys.argv[1])
target = root / "cafe-submittal.pdf"
reader = PdfReader(target)
stamp = "ENGINECORE DEMONSTRATION — NOT A VALID INSPECTION OR SERVICE DOCUMENT"
assert len(reader.pages) == 2
manifest = []
with TemporaryDirectory() as temp:
    prefix = Path(temp) / "builder"
    subprocess.run(["pdftoppm", "-r", "120", "-png", str(target), str(prefix)], check=True)
    for i, (page, name) in enumerate(zip(reader.pages, ["schedule", "evidence"]), start=1):
        text = " ".join(page.extract_text().split())
        assert stamp in text and "EngineCore Café" in text, text[:220]
        assert "Fictional coordination study" in text and f"S-0{i}" in text
        assert list(page.mediabox) == [0, 0, 792, 612]
        assert not page.get("/Annots")
        with Image.open(prefix.with_name(f"builder-{i}.png")) as img:
            img.convert("RGB").save(root / f"{name}.webp", quality=90, method=6)
            manifest.append({"sheet": f"S-0{i}", "widthPt": 792, "heightPt": 612, "watermark": True, "previewPixels": list(img.size)})
print(json.dumps(manifest))
