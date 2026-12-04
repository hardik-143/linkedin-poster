#!/usr/bin/env python3
"""Render a LinkedIn infographic (1080x1350 PNG) from a JSON spec.

Usage:
  python3 -I tools/infographic.py spec.json out.png

Spec (all text is plain; it is HTML-escaped here):
{
  "layout": "steps" | "compare" | "checklist" | "stat",
  "kicker": "Short topic label, e.g. Next.js caching",
  "title": "The headline, max ~70 chars",
  "items": [ {"title": "...", "body": "..."} ],        # steps / checklist (3-6 items)
  "left":  {"label": "Before", "points": ["...", "..."]},   # compare
  "right": {"label": "After",  "points": ["...", "..."]},   # compare
  "stat":  {"value": "3.2s -> 0.9s", "caption": "..."},     # stat (items optional below it)
  "takeaway": "One closing line",
  "theme": "night" | "paper"                           # optional, default night
}
"""
import html, json, sys
from pathlib import Path
from playwright.sync_api import sync_playwright

W, H = 1080, 1350
THEMES = {
    "night": dict(bg="#11151c", panel="#1a2030", ink="#f4f1ea", soft="#a9b1c3",
                  accent="#ff6b57", accent2="#6fd3c1", line="#2a3245"),
    "paper": dict(bg="#f6f2ea", panel="#ffffff", ink="#161a22", soft="#5b6272",
                  accent="#e04a36", accent2="#0f8f7d", line="#e2dccf"),
}
e = lambda s: html.escape(str(s or ""))


def items_html(items, numbered=True, check=False):
    out = []
    for i, it in enumerate(items, 1):
        mark = "&#10003;" if check else f"{i:02d}" if numbered else "&bull;"
        out.append(f"""<div class="it"><div class="mk">{mark}</div>
          <div><div class="it-t">{e(it.get('title'))}</div>
          <div class="it-b">{e(it.get('body'))}</div></div></div>""")
    return "".join(out)


def compare_html(left, right):
    col = lambda c, cls: f"""<div class="col {cls}"><div class="col-l">{e(c.get('label'))}</div>
        {''.join(f'<div class="pt">{e(p)}</div>' for p in c.get('points', []))}</div>"""
    return f'<div class="cmp">{col(left, "l")}<div class="arrow">&rarr;</div>{col(right, "r")}</div>'


def build(spec):
    t = THEMES.get(spec.get("theme", "night"), THEMES["night"])
    lay = spec.get("layout", "steps")
    if lay == "compare":
        body = compare_html(spec.get("left", {}), spec.get("right", {}))
    elif lay == "stat":
        st = spec.get("stat", {})
        body = f"""<div class="stat"><div class="sv">{e(st.get('value'))}</div>
          <div class="sc">{e(st.get('caption'))}</div></div>{items_html(spec.get('items', []), numbered=False)}"""
    else:
        body = items_html(spec.get("items", []), check=(lay == "checklist"))
    n = max(len(spec.get("items", [])), 1)
    it_size = 34 if n <= 3 else 30 if n <= 4 else 27 if n <= 5 else 25
    return f"""<!DOCTYPE html><html><head><meta charset="utf-8"><style>
*{{box-sizing:border-box;margin:0}}
body{{width:{W}px;height:{H}px;background:{t['bg']};color:{t['ink']};
  font-family:'Inter','Inter Display','DejaVu Sans',sans-serif;padding:84px 80px 72px;
  display:flex;flex-direction:column;position:relative;overflow:hidden}}
body::before{{content:"";position:absolute;right:-220px;top:-220px;width:560px;height:560px;border-radius:50%;
  background:radial-gradient(circle,{t['accent']}33,transparent 68%)}}
.kick{{display:inline-flex;align-items:center;gap:14px;font-size:26px;font-weight:600;color:{t['accent2']}}}
.kick::before{{content:"";width:40px;height:4px;background:{t['accent2']};border-radius:2px}}
h1{{font-family:'Inter Display','Inter',sans-serif;font-size:64px;line-height:1.06;font-weight:800;
  letter-spacing:-1.5px;margin:22px 0 46px;max-width:900px}}
.main{{flex:1;display:flex;flex-direction:column;gap:22px;justify-content:center}}
.it{{display:grid;grid-template-columns:76px 1fr;gap:24px;align-items:start;background:{t['panel']};
  border:1px solid {t['line']};border-radius:22px;padding:26px 30px}}
.mk{{width:64px;height:64px;border-radius:16px;background:{t['accent']};color:#fff;font-weight:800;
  font-size:26px;display:grid;place-items:center}}
.it-t{{font-size:{it_size+2}px;font-weight:700;line-height:1.2}}
.it-b{{font-size:{it_size-6}px;color:{t['soft']};line-height:1.4;margin-top:6px}}
.cmp{{display:grid;grid-template-columns:1fr 60px 1fr;gap:12px;align-items:stretch;flex:1;max-height:780px}}
.col{{background:{t['panel']};border:1px solid {t['line']};border-radius:22px;padding:40px 34px;
  display:flex;flex-direction:column;gap:34px;justify-content:space-evenly}}
.col-l{{font-size:40px;font-weight:800}} .l .col-l{{color:{t['soft']}}} .r .col-l{{color:{t['accent2']}}}
.r{{border-color:{t['accent2']}}}
.pt{{font-size:31px;line-height:1.35;padding-left:26px;position:relative}}
.pt::before{{content:"";position:absolute;left:0;top:16px;width:11px;height:11px;border-radius:50%;background:currentColor;opacity:.6}}
.arrow{{display:grid;place-items:center;font-size:48px;color:{t['accent']};font-weight:800}}
.stat{{background:{t['panel']};border:1px solid {t['line']};border-radius:26px;padding:44px 40px;text-align:left}}
.sv{{font-family:'Inter Display','Inter',sans-serif;font-size:110px;font-weight:800;letter-spacing:-3px;color:{t['accent']};line-height:1}}
.sc{{font-size:30px;color:{t['soft']};margin-top:16px;line-height:1.35}}
.take{{margin-top:40px;font-size:30px;font-weight:700;line-height:1.3;padding:26px 30px;border-radius:20px;
  background:{t['accent']}1f;border-left:6px solid {t['accent']}}}
.foot{{margin-top:34px;display:flex;justify-content:space-between;font-size:22px;color:{t['soft']}}}
.foot b{{color:{t['ink']}}}
</style></head><body>
<div class="kick">{e(spec.get('kicker'))}</div>
<h1>{e(spec.get('title'))}</h1>
<div class="main">{body}</div>
{f'<div class="take">{e(spec["takeaway"])}</div>' if spec.get('takeaway') else ''}
<div class="foot"><span><b>Hardik Desai</b> &middot; full-stack developer</span><span>thehardik.in</span></div>
</body></html>"""


def main():
    spec = json.loads(Path(sys.argv[1]).read_text())
    out = Path(sys.argv[2])
    page_html = build(spec)
    with sync_playwright() as p:
        b = p.chromium.launch()
        pg = b.new_page(viewport={"width": W, "height": H}, device_scale_factor=1)
        pg.set_content(page_html, wait_until="load")
        overflow = pg.evaluate("document.body.scrollHeight > %d" % H)
        pg.screenshot(path=str(out), clip={"x": 0, "y": 0, "width": W, "height": H})
        b.close()
    print(f"wrote {out}" + ("  WARNING: content overflows 1350px - shorten text" if overflow else ""))
    sys.exit(3 if overflow else 0)


if __name__ == "__main__":
    main()
