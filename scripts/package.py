"""Build shareable archives without personal charts or local development artifacts."""
from pathlib import Path
import runpy
from zipfile import ZipFile, ZIP_DEFLATED

root = Path(__file__).resolve().parent.parent
runpy.run_path(str(root / 'scripts' / 'build.py'), run_name='__main__')
output = root / 'outputs'
kit_files = [output / 'Purl — Offline Knitting Studio.html', output / 'Start here.md', output / 'Sharing and hosting.md',
             *sorted((output / 'Example charts').glob('*.purl'))]
with ZipFile(output / 'Purl — Offline Kit.zip', 'w', compression=ZIP_DEFLATED) as archive:
    for file in kit_files:
        archive.write(file, Path('Purl Offline Studio') / file.relative_to(output))

source_files = [root / 'README.md', root / '.gitignore', root / 'package.json',
                root / 'docs' / 'index.html', root / 'docs' / '.nojekyll', *kit_files]
for folder in ['src', 'scripts', 'tests']:
    source_files.extend(sorted(file for file in (root / folder).rglob('*')
                               if file.is_file() and '__pycache__' not in file.parts))
with ZipFile(output / 'Purl — Source Repository.zip', 'w', compression=ZIP_DEFLATED) as archive:
    for file in source_files:
        archive.write(file, Path('Purl') / file.relative_to(root))
for name in ['Purl — Offline Kit.zip', 'Purl — Source Repository.zip']:
    with ZipFile(output / name) as archive:
        assert archive.testzip() is None
    print(f'Packaged {name}')
