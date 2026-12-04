# content-assets (orphan branch)

Public image hosting for the LinkedIn content pipeline. Not part of the app on `main`.

- `tools/infographic.py`: renders a 1080x1350 PNG from a JSON spec (`python3 -I tools/infographic.py spec.json out.png`). Needs Playwright + Chromium.
- `infographics/YYYY-MM-DD-<slug>.png`: images referenced by scheduled posts. Metricool fetches them from
  `https://raw.githubusercontent.com/hardik-143/linkedin-poster/content-assets/infographics/<file>.png`.
- `tools/cover/`: cover illustrations in the sanity-plugin-seofields blog style (dotted ground, wireframe cards, teal wires, no text). `kit.js` is the shared drawing kit, `render.py` turns a scene file into a 1730x909 PNG + SVG: `python3 -I tools/cover/render.py covers/<date>-<slug>.js covers/<date>-<slug>.png`.
- `covers/<date>-<slug>.{js,svg,png}`: one cover per post, used as the LinkedIn landscape image and the Medium cover. Public URL: `https://raw.githubusercontent.com/hardik-143/linkedin-poster/content-assets/covers/<file>.png`.
- `samples/`: example infographic specs (steps, compare, checklist).

Spec and the full pipeline rules live in the Obsidian vault: `Content Pipeline/README.md`.
