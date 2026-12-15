#!/usr/bin/env python3
"""Regenerate the link preview image (public/og.png) and the raster site icons.

The card is the picture LinkedIn, Slack, WhatsApp and X show when someone
pastes a link to the site. It is 1200x630, text only, drawn in the site's
notebook style from an HTML template (below) and screenshotted with a headless
browser. Name, role line and domain are read from src/data/site.ts, so the card
cannot drift from the site. Rerun this after changing `name`, `title` or `url`
there.

Usage:
    python3 scripts/make-og-image.py            # writes public/og.png
    python3 scripts/make-og-image.py --icons    # also rebuilds the icons from public/favicon.svg
    python3 scripts/make-og-image.py --role "Clinical AI Engineer"   # override the role line

One-time setup:
    npm install                                  # the fonts come from @fontsource-variable/*
    pip install playwright && playwright install chromium
"""
from __future__ import annotations

import argparse
import asyncio
import base64
import html
import os
import re
import struct
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SITE_TS = ROOT / "src" / "data" / "site.ts"
PUBLIC = ROOT / "public"
FONTS = ROOT / "node_modules" / "@fontsource-variable"
FONT_FILES = {
    "Geist": FONTS / "geist" / "files" / "geist-latin-wght-normal.woff2",
    "Geist Mono": FONTS / "geist-mono" / "files" / "geist-mono-latin-wght-normal.woff2",
}

WIDTH, HEIGHT = 1200, 630


def read_site() -> dict[str, str]:
    """Pull name, role line and domain out of src/data/site.ts."""
    source = SITE_TS.read_text(encoding="utf-8")

    def field(key: str) -> str:
        match = re.search(rf'^\s*{key}:\s*"([^"]*)"', source, re.MULTILINE)
        if not match:
            sys.exit(f"Could not find `{key}` in {SITE_TS}")
        return match.group(1)

    name = field("name")
    # title is "<name> <separator> <role line>". Keep only the role line.
    role = re.sub(r"^[\s·|,:\-]+", "", field("title").replace(name, "", 1)).strip()
    domain = re.sub(r"^https?://(www\.)?", "", field("url")).strip("/")
    return {"name": name, "role": role, "domain": domain}


def card_html(name: str, role: str, domain: str) -> str:
    """The card. Colours are the site's own (see tailwind.config.mjs)."""
    # Fonts are inlined as data URIs: a page set from a string may not read file:// URLs.
    faces = "\n".join(
        f"""@font-face {{ font-family: "{family}"; font-weight: 100 900;
            src: url("data:font/woff2;base64,{base64.b64encode(path.read_bytes()).decode()}") format("woff2"); }}"""
        for family, path in FONT_FILES.items()
    )
    handle = html.escape(name.split()[0].lower())
    return f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<style>
{faces}
* {{ box-sizing: border-box; margin: 0; padding: 0; }}
html, body {{ width: {WIDTH}px; height: {HEIGHT}px; }}
body {{
  /* parchment-25 with the same faint grid as the site background */
  background-color: #fdfaf1;
  background-image:
    linear-gradient(to right, rgba(0, 0, 0, 0.04) 1px, transparent 1px),
    linear-gradient(to bottom, rgba(0, 0, 0, 0.04) 1px, transparent 1px);
  background-size: 40px 40px;
  background-position: -1px -1px;
  font-family: "Geist", sans-serif;
  color: #1c1917;
  -webkit-font-smoothing: antialiased;
  overflow: hidden;
}}
.window {{
  position: absolute; inset: 44px 48px;
  display: flex; flex-direction: column;
  background: #fdfaf1;
  border: 2px solid #e8dcc1;
  border-radius: 18px;
  box-shadow: 0 2px 6px rgba(28, 25, 23, 0.05);
  overflow: hidden;
}}
.bar {{
  height: 68px; flex: none;
  display: flex; align-items: center; gap: 22px;
  padding: 0 32px;
  border-bottom: 2px solid #e8dcc1;
  font-family: "Geist Mono", monospace; font-size: 21px; color: #78716c;
}}
.dots {{ display: flex; gap: 10px; }}
.dots i {{ width: 16px; height: 16px; border-radius: 50%; display: block; }}
.kernel {{ margin-left: auto; display: flex; align-items: center; gap: 10px; }}
.kernel i {{ width: 10px; height: 10px; border-radius: 50%; background: #10b981; display: block; }}
.cells {{ flex: 1; padding: 42px 56px 0 34px; }}
.cell {{ display: flex; gap: 26px; }}
.count {{
  width: 124px; flex: none; text-align: right;
  font-family: "Geist Mono", monospace; font-size: 23px; line-height: 1;
}}
.in .count {{ color: #2563eb; padding-top: 20px; }}
.out .count {{ color: #e11d48; padding-top: 22px; }}
.code {{
  flex: 1;
  background: #fbf6ea; border: 2px solid #e8dcc1; border-radius: 10px;
  padding: 16px 22px;
  font-family: "Geist Mono", monospace; font-size: 25px; line-height: 1.2; color: #1c1917;
}}
.code b {{ font-weight: 400; color: #2563eb; }}
.out {{ margin-top: 40px; }}
.name {{
  font-size: 112px; font-weight: 600; letter-spacing: -0.035em; line-height: 1;
  white-space: nowrap;
}}
.role {{
  margin-top: 22px;
  font-size: 46px; font-weight: 400; letter-spacing: -0.015em; line-height: 1.15; color: #44403c;
  white-space: nowrap;
}}
.domain {{
  margin-top: 40px;
  font-family: "Geist Mono", monospace; font-size: 30px; line-height: 1; color: #2563eb;
}}
</style>
</head>
<body>
  <div class="window">
    <div class="bar">
      <span class="dots"><i style="background:#fb7185"></i><i style="background:#fbbf24"></i><i style="background:#34d399"></i></span>
      <span>home.ipynb</span>
      <span class="kernel"><i></i>kernel: {handle} · idle</span>
    </div>
    <div class="cells">
      <div class="cell in">
        <div class="count">In [1]:</div>
        <div class="code">{handle}.<b>whoami</b>()</div>
      </div>
      <div class="cell out">
        <div class="count">Out[1]:</div>
        <div>
          <div class="name">{html.escape(name)}</div>
          <div class="role">{html.escape(role)}</div>
          <div class="domain">{html.escape(domain)}</div>
        </div>
      </div>
    </div>
  </div>
</body>
</html>"""


def icon_html(size: int, svg: str, padding: float = 0.0) -> str:
    """favicon.svg on an opaque white square (iOS and Android add their own corners)."""
    inner = round(size * (1 - 2 * padding))
    return f"""<!doctype html><html><head><style>
* {{ margin: 0; padding: 0; }}
html, body {{ width: {size}px; height: {size}px; background: #ffffff; overflow: hidden; }}
body {{ display: flex; align-items: center; justify-content: center; }}
svg {{ width: {inner}px; height: {inner}px; display: block; }}
</style></head><body>{svg}</body></html>"""


def write_ico(path: Path, pngs: dict[int, bytes]) -> None:
    """Pack PNG images into one .ico file (PNG-in-ICO, read by every current browser)."""
    header = struct.pack("<HHH", 0, 1, len(pngs))
    offset = len(header) + 16 * len(pngs)
    entries, blobs = b"", b""
    for size, data in sorted(pngs.items()):
        entries += struct.pack("<BBBBHHII", size % 256, size % 256, 0, 0, 1, 32, len(data), offset)
        blobs += data
        offset += len(data)
    path.write_bytes(header + entries + blobs)


async def render(args: argparse.Namespace) -> None:
    try:
        from playwright.async_api import async_playwright
    except ImportError:
        sys.exit("Playwright is missing. Run: pip install playwright && playwright install chromium")

    for family, path in FONT_FILES.items():
        if not path.exists():
            sys.exit(f"Font for {family} not found at {path}. Run `npm install` first.")

    site = read_site()
    if args.role:
        site["role"] = args.role
    out = Path(args.out).resolve()

    # Chromium refuses to start as root with its sandbox on (containers, CI).
    as_root = hasattr(os, "geteuid") and os.geteuid() == 0
    async with async_playwright() as p:
        browser = await p.chromium.launch(args=["--no-sandbox"] if as_root else [])

        page = await browser.new_page(viewport={"width": WIDTH, "height": HEIGHT}, device_scale_factor=1)
        await page.set_content(card_html(**site), wait_until="load")
        await page.evaluate("document.fonts.ready")
        missing = await page.evaluate(
            """(families) => families.filter((f) => !document.fonts.check(`16px "${f}"`))""",
            list(FONT_FILES),
        )
        if missing:
            sys.exit(f"Fonts did not load: {missing}")
        # Nothing may run off the card: the name and role must fit on one line.
        overflow = await page.evaluate(
            """() => [...document.querySelectorAll('.name, .role, .domain')]
                 .filter((el) => el.getBoundingClientRect().right > document.querySelector('.window').getBoundingClientRect().right - 40)
                 .map((el) => el.className)"""
        )
        if overflow:
            sys.exit(f"Text is too wide for the card: {overflow}. Shorten it or lower the font size in card_html().")
        await page.screenshot(path=str(out), type="png")
        await page.close()
        print(f"wrote {out.relative_to(ROOT)}  ({site['name']} | {site['role']} | {site['domain']})")

        if args.icons:
            svg = re.sub(r"<!--.*?-->", "", (PUBLIC / "favicon.svg").read_text(encoding="utf-8"), flags=re.DOTALL)

            async def shot(size: int, padding: float = 0.0, transparent: bool = False) -> bytes:
                pg = await browser.new_page(viewport={"width": size, "height": size}, device_scale_factor=1)
                content = icon_html(size, svg, padding)
                if transparent:
                    content = content.replace("background: #ffffff;", "background: transparent;")
                await pg.set_content(content, wait_until="load")
                data = await pg.screenshot(type="png", omit_background=transparent)
                await pg.close()
                return data

            # Home-screen icons: opaque, full bleed. The systems round the corners themselves.
            (PUBLIC / "apple-touch-icon.png").write_bytes(await shot(180))
            (PUBLIC / "icon-192.png").write_bytes(await shot(192))
            (PUBLIC / "icon-512.png").write_bytes(await shot(512))
            # favicon.ico for anything that still asks for /favicon.ico. Keeps the rounded corners.
            write_ico(PUBLIC / "favicon.ico", {s: await shot(s, transparent=True) for s in (16, 32, 48)})
            print("wrote public/apple-touch-icon.png, icon-192.png, icon-512.png, favicon.ico")

        await browser.close()


def main() -> None:
    parser = argparse.ArgumentParser(description="Regenerate public/og.png (and, with --icons, the site icons).")
    parser.add_argument("--out", default=str(PUBLIC / "og.png"), help="where to write the card (default: public/og.png)")
    parser.add_argument("--role", help="role line to print instead of the one in site.ts")
    parser.add_argument("--icons", action="store_true", help="also rebuild the PNG and ICO icons from public/favicon.svg")
    asyncio.run(render(parser.parse_args()))


if __name__ == "__main__":
    main()
