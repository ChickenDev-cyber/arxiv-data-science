# arXiv Data Science — Portrait A2 Web Poster

Web-based academic poster (**Option 1 Structured Research Grid + HCMUS Blue Palette + Three.js 3D Hero**) designed at exact **Portrait A2** aspect ratio (`420 × 594 mm`, `1400 × 1980 px` base canvas).

## 1. Preview & Tune 3D Assets Locally

```bash
python3 -m http.server 8000 -d poster
```

Open `http://127.0.0.1:8000/` in your browser:
- Use the top **Studio Toolbar** to adjust the **3D Yaw / Pitch / Zoom / Light** of the hero sculpture in real time.
- Open `http://127.0.0.1:8000/?export=1` for a borderless `1400 × 1980 px` export view without controls.

## 2. Export to Portrait A2 `.pptx` (~300 DPI)

Install export dependencies (one-time):

```bash
pip install python-pptx playwright
playwright install chromium
```

Run the exporter:

```bash
python3 poster/export_pptx.py
```

This captures `index.html?export=1` at `3.5×` scale (`4900 × 6930 px`) and packages it into a single-slide **Portrait A2** presentation at `poster/arxiv_poster_a2.pptx`.
