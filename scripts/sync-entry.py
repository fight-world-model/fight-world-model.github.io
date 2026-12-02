"""Expose the reviewed shell at the website root without breaking reader paths."""
from pathlib import Path
root=Path(__file__).resolve().parent.parent
shell=(root/'public-pilot/index.html').read_text()
assert shell.count('<head>')==1
(root/'index.html').write_text(shell.replace('<head>','<head><base href="./public-pilot/">',1))
