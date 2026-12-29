"""Package the static app with no development or test files."""
import hashlib
from pathlib import Path
import re
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

root = Path(__file__).resolve().parents[1]
html = (root / 'index.html').read_text(encoding='utf-8')
version = re.search(r'<meta name="version" content="(\d+\.\d+\.\d+)">', html)[1]
files = ['index.html', 'css/style.css', 'js/api.js', 'js/charts.js', 'js/app.js', 'LICENSE']
out = root / 'dist' / f'github-stats-v{version}.zip'
out.parent.mkdir(exist_ok=True)
with ZipFile(out, 'w') as archive:
    for name in files:
        if name.endswith(('.js', '.css')) and f'"{name}"' not in html:
            raise ValueError('Unexpected asset ' + name)
        entry = ZipInfo(name)
        entry.external_attr = 0o100644 << 16
        archive.writestr(entry, (root / name).read_bytes(), ZIP_DEFLATED)
with ZipFile(out) as archive:
    if archive.testzip() or archive.namelist() != files:
        raise ValueError('Invalid archive')
digest = hashlib.sha256(out.read_bytes()).hexdigest()
out.with_suffix('.zip.sha256').write_text(f'{digest}  {out.name}\n')
print(out.name, digest)
