#!/usr/bin/env python3
"""Render one cover illustration (1730x909 PNG, no text) from a scene file.

Usage:
  python3 -I tools/cover/render.py covers/<date>-<slug>.js covers/<date>-<slug>.png

A scene file is plain Node.js that uses the drawing kit and exports a function
returning the SVG string:

  const { C, frame, card, chrome, line, para, badge, toggle, pill, wire, imgph, code } = require('../tools/cover/kit');
  module.exports = () => { let s = ''; s += card(120, 160, 400, 500); return frame(s); };

Style (same as the sanity-plugin-seofields blog covers): dotted light ground,
white wireframe cards, grey skeleton lines instead of words, teal connectors,
one small amber or coral accent. NO TEXT anywhere, so nothing can come out garbled.
Canvas is 1730x909 (about 1.9:1): it is the LinkedIn landscape image and the
Medium cover at once. Keep the subject inside x 100..1630, y 90..820.
"""
import subprocess, sys
from pathlib import Path
from playwright.sync_api import sync_playwright

W, H = 1730, 909
scene = Path(sys.argv[1]).resolve()
out = Path(sys.argv[2])
svg = subprocess.run(["node", "-e", f"process.stdout.write(require({str(scene)!r})())"],
                     check=True, capture_output=True, text=True).stdout
out.with_suffix(".svg").write_text(svg)
with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_page(viewport={"width": W, "height": H}, device_scale_factor=1)
    pg.set_content(f'<html><body style="margin:0">{svg}</body></html>')
    pg.screenshot(path=str(out), clip={"x": 0, "y": 0, "width": W, "height": H})
    b.close()
print(f"wrote {out} and {out.with_suffix('.svg')}")
