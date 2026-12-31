"""Renders the README screenshots into docs/ with headless Chrome (or Edge), dark theme.

Run from anywhere: python tools/screenshots.py   (needs Pillow; set CHROME if the browser is not found)
Each scene loads the app in a frame with ?store=off and runs a little JS in it first.
"""
import functools, http.server, subprocess, threading
from pathlib import Path
from build_icons import find_browser
repo = Path(__file__).resolve().parent.parent; out = repo / 'docs'; out.mkdir(exist_ok=True)
from PIL import Image
browser = find_browser()
class Quiet(http.server.SimpleHTTPRequestHandler):
    # The browser drops the service worker's downloads when it quits; that is not an error here.
    def log_message(self, *args): pass
    def handle(self):
        try: super().handle()
        except ConnectionError: pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 8765), functools.partial(Quiet, directory=str(repo)))
threading.Thread(target=srv.serve_forever, daemon=True).start()
# name: (width, height, JS run inside the app frame (w = its window, d = its document))
SCENES = {
 'calculator': (390, 844, ""),
 'result': (390, 844, "w.scrollTo(0, d.getElementById('results').getBoundingClientRect().top + w.scrollY - 12);"),
 'mtb': (390, 844, "d.querySelector('input[name=bikeKind][value=mtb]').click(); const s=d.getElementById('bikeSelect'); s.value='giant_trance_x29'; s.dispatchEvent(new Event('change',{bubbles:true})); w.scrollTo(0, d.getElementById('tireTypeLabel').closest('.panel').offsetTop - 12);"),
 'bike-sheet': (390, 844, "d.getElementById('bikePicker').click();"),
 'garage': (390, 844, "d.getElementById('garageButton').click();"),
 'ipad': (1180, 820, ""),
}
page = repo / '_shot.html'
try:
    for name, (wd, ht, js) in SCENES.items():
        page.write_text(f"""<html><body style="margin:0;background:#07090f"><iframe id=f src="index.html?store=off" style="border:0;width:{wd}px;height:{ht}px"></iframe>
<script>f.onload=()=>setTimeout(()=>{{const w=f.contentWindow,d=w.document;d.documentElement.style.scrollBehavior='auto';{js} w.runPressureCalculation();}},800)</script></body></html>""", encoding='utf-8')
        png = out / f'{name}.png'
        subprocess.run([browser, '--headless=new', '--disable-gpu', '--hide-scrollbars', '--force-dark-mode', '--force-device-scale-factor=2',
                        f'--window-size={wd},{ht}', '--virtual-time-budget=4000', f'--screenshot={png}', 'http://127.0.0.1:8765/_shot.html'],
                       check=True, capture_output=True, timeout=90)
        img = Image.open(png).convert('RGB')
        img = img.resize((img.width // 2, img.height // 2) if wd > 800 else (img.width * 3 // 4, img.height * 3 // 4), Image.LANCZOS)
        # Phones are kept at 1.5x, the iPad at 1x.
        img.save(png, optimize=True); print(name, img.size, png.stat().st_size // 1024, 'KB')
finally:
    page.unlink(missing_ok=True); srv.shutdown()
