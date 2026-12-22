"""Runs all tests and prints only a summary and the failures (short output for AI sessions and CI).

Run from anywhere: python tools/run_tests.py
- Unit tests: npm test (node:test). Full output only when something fails.
- Browser tests: tests.html in headless Chrome/Edge over a local server; prints the
  title line ("PASS n/n" or "FAIL x/n") and each failed check.
Exit code 1 when anything fails.
"""
import functools
import http.server
import re
import subprocess
import sys
import threading
from html import unescape
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from build_icons import find_browser  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent


def unit_tests():
    run = subprocess.run('npm test', cwd=ROOT, shell=True, capture_output=True, text=True, encoding='utf-8')
    counts = dict(re.findall(r'^ℹ (tests|pass|fail) (\d+)', run.stdout, re.M))
    ok = run.returncode == 0
    print(f"unit: {'PASS' if ok else 'FAIL'} {counts.get('pass', '?')}/{counts.get('tests', '?')}")
    if not ok:
        print(run.stdout[-4000:], run.stderr[-2000:])
    return ok


def browser_tests():
    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *args):
            pass

    server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(ROOT)))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    try:
        # Portrait-sized window: below 500 px high in landscape the app shows only the "turn upright" notice.
        dom = subprocess.run([find_browser(), '--headless=new', '--disable-gpu', '--window-size=1280,900',
                              '--virtual-time-budget=30000', '--dump-dom',
                              f'http://127.0.0.1:{server.server_port}/tests.html'],
                             capture_output=True, text=True, encoding='utf-8', timeout=120).stdout
    finally:
        server.shutdown()
    title = re.search(r'<title>([^<]*)</title>', dom)
    title = title.group(1) if title else 'no title'
    failures = [unescape(re.sub(r'<[^>]+>', '', li)) for li in re.findall(r'<li class="fail">(.*?)</li>', dom, re.S)]
    ok = title.startswith('PASS')
    print(f'browser: {title}')
    for failure in failures:
        print('  ' + failure.strip())
    return ok


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    results = [unit_tests(), browser_tests()]
    sys.exit(0 if all(results) else 1)
