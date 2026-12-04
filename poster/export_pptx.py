"""Export the web-based Portrait A2 poster to a single-page .pptx file.

Portrait A2 dimensions: 420 mm x 594 mm (16.535 in x 23.386 in).
Base HTML poster canvas: 1400 px x 1980 px.
At device_scale_factor=3.5, Chromium outputs 4900 x 6930 px (~296 DPI).
"""

from __future__ import annotations

import argparse
import functools
import http.server
import socketserver
import threading
import time
from pathlib import Path

A2_WIDTH_MM = 420.0
A2_HEIGHT_MM = 594.0
CANVAS_W = 1400
CANVAS_H = 1980


def capture_poster_png(poster_dir: Path, out_png: Path, scale: float) -> Path:
    try:
        from playwright.sync_api import sync_playwright
    except ImportError as exc:
        raise SystemExit(
            "Python 'playwright' package is required for automatic capture.\n"
            "Install with: pip install playwright && playwright install chromium\n"
            "Or pass an existing PNG via: python export_pptx.py --image poster.png"
        ) from exc

    handler = functools.partial(
        http.server.SimpleHTTPRequestHandler, directory=str(poster_dir)
    )

    class QuietServer(socketserver.TCPServer):
        allow_reuse_address = True

    with QuietServer(("127.0.0.1", 0), handler) as httpd:
        port = httpd.server_address[1]
        thread = threading.Thread(target=httpd.serve_forever, daemon=True)
        thread.start()
        try:
            with sync_playwright() as p:
                browser = p.chromium.launch()
                page = browser.new_page(
                    viewport={"width": CANVAS_W, "height": CANVAS_H},
                    device_scale_factor=scale,
                )
                page.goto(
                    f"http://127.0.0.1:{port}/index.html?export=1",
                    wait_until="networkidle",
                )
                page.wait_for_timeout(1200)
                page.locator("#poster-sheet").screenshot(path=str(out_png), type="png")
                browser.close()
        finally:
            httpd.shutdown()
            time.sleep(0.05)

    return out_png


def build_a2_pptx(image_path: Path, out_pptx: Path) -> Path:
    try:
        from pptx import Presentation
        from pptx.util import Mm
    except ImportError as exc:
        raise SystemExit(
            "Python 'python-pptx' package is required to build the .pptx file.\n"
            "Install with: pip install python-pptx"
        ) from exc

    prs = Presentation()
    prs.slide_width = Mm(A2_WIDTH_MM)
    prs.slide_height = Mm(A2_HEIGHT_MM)

    blank_layout = prs.slide_layouts[6]
    slide = prs.slides.add_slide(blank_layout)
    slide.shapes.add_picture(
        str(image_path),
        left=Mm(0),
        top=Mm(0),
        width=Mm(A2_WIDTH_MM),
        height=Mm(A2_HEIGHT_MM),
    )
    prs.save(str(out_pptx))
    return out_pptx


def main() -> None:
    poster_dir = Path(__file__).resolve().parent
    parser = argparse.ArgumentParser(
        description="Render the Portrait A2 web poster and package it into a .pptx slide."
    )
    parser.add_argument(
        "--image",
        type=Path,
        default=None,
        help="Optional pre-captured PNG path (skips headless Chromium capture).",
    )
    parser.add_argument(
        "--png-out",
        type=Path,
        default=poster_dir / "arxiv_poster_a2_300dpi.png",
        help="Destination PNG path when capturing from index.html.",
    )
    parser.add_argument(
        "--out",
        type=Path,
        default=poster_dir / "arxiv_poster_a2.pptx",
        help="Destination PPTX path.",
    )
    parser.add_argument(
        "--scale",
        type=float,
        default=3.5,
        help="Chromium deviceScaleFactor (3.5 => 4900x6930 px ~ 296 DPI for A2).",
    )
    args = parser.parse_args()

    png_path = args.image if args.image is not None else capture_poster_png(poster_dir, args.png_out, args.scale)
    if not png_path.exists():
        raise SystemExit(f"Image file not found: {png_path}")

    out_pptx = build_a2_pptx(png_path, args.out)
    print(f"Exported Portrait A2 PPTX: {out_pptx} (source image: {png_path})")


if __name__ == "__main__":
    main()
