"""Build the portable, dependency-free HTML app from source."""
from pathlib import Path

root = Path(__file__).resolve().parent.parent
src = root / 'src'
html = (src / 'index.html').read_text(encoding='utf-8')
for marker, filename in [
    ('/* STYLES */', 'style.css'),
    ('/* CORE */', 'core.js'),
    ('/* PDF */', 'pdf.js'),
    ('/* FOLDER */', 'folder.js'),
    ('/* STORAGE */', 'storage.js'),
    ('/* APP */', 'app.js'),
]:
    html = html.replace(marker, (src / filename).read_text(encoding='utf-8'))
target = root / 'outputs' / 'Purl — Offline Knitting Studio.html'
target.parent.mkdir(parents=True, exist_ok=True)
target.write_text(html, encoding='utf-8')
print(f'Built {target.name} ({target.stat().st_size:,} bytes)')

# GitHub Pages can publish this folder directly, with no server or build workflow.
pages = root / 'docs'
pages.mkdir(parents=True, exist_ok=True)
(pages / 'index.html').write_text(html, encoding='utf-8')
(pages / '.nojekyll').touch()
print('Updated docs/index.html for GitHub Pages')
