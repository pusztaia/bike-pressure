"""Builds every PNG app icon from icons/icon.svg with headless Chrome (or Edge).

Run from anywhere: python tools/build_icons.py
Needs Pillow and Chrome/Edge (set CHROME to its path if it is not found).

- icon-192/512, favicon-32: "any" icons, rounded corners on a transparent background.
- icon-maskable-192/512, apple-touch-icon: full square, no transparency; the OS rounds them.
After a change, raise ?v= on the icon links in index.html and manifest.json.
"""
import os
import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

ICONS = Path(__file__).resolve().parent.parent / 'icons'
# name: (size, full square)
OUTPUTS = {
    'favicon-32.png': (32, False),
    'icon-192.png': (192, False),
    'icon-512.png': (512, False),
    'icon-maskable-192.png': (192, True),
    'icon-maskable-512.png': (512, True),
    'apple-touch-icon.png': (180, True),
}
CANDIDATES = [
    os.environ.get('CHROME', ''),
    r'C:\Program Files\Google\Chrome\Application\chrome.exe',
    r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    shutil.which('google-chrome') or '', shutil.which('chromium') or '',
]


def find_browser():
    for path in CANDIDATES:
        if path and Path(path).is_file():
            return path
    sys.exit('Chrome or Edge not found; set CHROME to its path.')


def render(browser, svg, size, out, tmp):
    (tmp / 'icon.svg').write_text(svg, encoding='utf-8')
    page = tmp / 'page.html'
    page.write_text(f'<html><body style="margin:0;background:transparent">'
                    f'<img src="icon.svg" width="{size}" height="{size}" style="display:block"></body></html>',
                    encoding='utf-8')
    subprocess.run([browser, '--headless=new', '--disable-gpu', '--hide-scrollbars',
                    '--force-device-scale-factor=1', '--default-background-color=00000000',
                    f'--window-size={size},{size}', f'--screenshot={out}', page.as_uri()],
                   check=True, capture_output=True, timeout=60)


def main():
    from PIL import Image  # here, not at the top, so run_tests.py can use find_browser without Pillow
    browser = find_browser()
    rounded = (ICONS / 'icon.svg').read_text(encoding='utf-8')
    # The background rect is the only element with rx; without it the icon fills the square.
    square, count = re.subn(r'(<rect width="512" height="512") rx="\d+"', r'\1', rounded)
    assert count == 1, 'icon.svg: expected one rounded background rect'
    with tempfile.TemporaryDirectory() as tmp:
        tmp = Path(tmp)
        for name, (size, full) in OUTPUTS.items():
            shot = tmp / f'{name}.shot.png'
            render(browser, square if full else rounded, size, shot, tmp)
            image = Image.open(shot).convert('RGBA')
            assert image.size == (size, size), (name, image.size)
            corner = image.getpixel((0, 0))[3]
            # Self-check: square icons are opaque to the corner, rounded ones are see-through there.
            assert (corner == 255) if full else (corner == 0), (name, 'corner alpha', corner)
            (image.convert('RGB') if full else image).save(ICONS / name, optimize=True)
            print(f'{name}: {size}px {"square" if full else "rounded"}')


if __name__ == '__main__':
    main()
