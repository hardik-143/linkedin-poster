# content-assets (orphan branch)

Public image hosting for the LinkedIn content pipeline. Not part of the app on `main`.

- `tools/infographic.py`: renders a 1080x1350 PNG from a JSON spec (`python3 -I tools/infographic.py spec.json out.png`). Needs Playwright + Chromium.
- `infographics/YYYY-MM-DD-<slug>.png`: images referenced by scheduled posts. Metricool fetches them from
  `https://raw.githubusercontent.com/hardik-143/linkedin-poster/content-assets/infographics/<file>.png`.
- `samples/`: example specs (steps, compare, checklist).

Spec and the full pipeline rules live in the Obsidian vault: `Content Pipeline/README.md`.
