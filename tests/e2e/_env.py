"""Shared settings for the browser tests. Paths are relative to the repo."""
import os, pathlib
ROOT = pathlib.Path(__file__).resolve().parents[2]
PREVIEW = (ROOT / "apps/preview/dist/index.html").as_uri()
# Optional: use an installed Chrome for the chromium runs (CHROME_PATH=/usr/bin/google-chrome).
CHROME = os.environ.get("CHROME_PATH")
def chromium_kw(**extra):
    kw = dict(extra)
    if CHROME:
        kw["executable_path"] = CHROME
    return kw
_axe = pathlib.Path(__file__).resolve().parents[1] / "node_modules/axe-core/axe.min.js"
def axe_source():
    return _axe.read_text()
