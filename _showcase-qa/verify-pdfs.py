"""Verify every sample page carries the fixed warning and that the browser export contains the edited visit."""
from pathlib import Path
import sys

import pypdfium2
from PIL import Image
from pypdf import PdfReader

seed, edited, preview = map(Path, sys.argv[1:4])
watermark = "ENGINECORE DEMONSTRATION — NOT A VALID INSPECTION OR SERVICE DOCUMENT"
for path in [seed, edited]:
    reader = PdfReader(path)
    assert len(reader.pages) == 3
    text = [page.extract_text() for page in reader.pages]
    assert all(page.count(watermark) == 2 for page in text)
    assert "demonstration" in reader.metadata.title.lower()
    expected = ["EngineCore Café", "Hood H-1", "Café equipment sketch", "$97.00" if path == seed else "$200.00"]
    if path == edited:
        expected += ["Dyno observation for F-1", "Dyno reviewer note", "3.5 in"]
    assert all(term in "\n".join(text) for term in expected)
    print(path.name, len(text), "pages, two exact watermarks on each,", path.stat().st_size, "bytes")
doc = pypdfium2.PdfDocument(str(seed))
pages = [page.render(scale=0.55).to_pil() for page in doc]
contact = Image.new("RGB", (sum(p.width for p in pages), max(p.height for p in pages)), "white")
for i, page in enumerate(pages):
    contact.paste(page, (i * page.width, 0))
contact.save(preview)
