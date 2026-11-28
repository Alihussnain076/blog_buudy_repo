# -*- coding: utf-8 -*-
"""5 more BlogBuddy logos with a 3D look (depth, gloss, bevel, shadow). Writes logo6..logo10 as SVG, PNG, JPG."""
import os, subprocess
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from PIL import Image

OUT = r"E:/blogbuddy/logos"
CHROME = r"C:/Program Files/Google/Chrome/Application/chrome.exe"
FONTS = r"C:/Windows/Fonts/"
_cache = {}

B_PATH = ("M180 112 H272 C334 112 364 140 364 184 C364 212 350 230 326 240 C358 248 378 272 378 306 "
          "C378 356 340 376 278 376 H180 Z M228 152 V218 H266 C294 218 312 208 312 186 C312 164 296 152 268 152 Z "
          "M228 262 V336 H274 C308 336 326 326 326 300 C326 274 308 262 274 262 Z")

SHADOW = ('<filter id="sh" x="-40%" y="-40%" width="180%" height="180%"><feDropShadow dx="0" dy="16" stdDeviation="14" '
          'flood-color="#0f172a" flood-opacity="0.38"/></filter>'
          '<filter id="blur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="10"/></filter>'
          '<filter id="blur4" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3.5"/></filter>')


def text_path(text, font_file, size, x, y, letter=0):
    if font_file not in _cache:
        _cache[font_file] = TTFont(FONTS + font_file)
    f = _cache[font_file]
    gs, cmap, hmtx = f.getGlyphSet(), f.getBestCmap(), f["hmtx"]
    s = size / f["head"].unitsPerEm
    pen = SVGPathPen(gs)
    cx = x
    for ch in text:
        name = cmap.get(ord(ch))
        if name is None:
            continue
        gs[name].draw(TransformPen(pen, (s, 0, 0, -s, cx, y)))
        cx += hmtx[name][0] * s + letter
    return pen.getCommands(), cx - letter


def ground(cx=256, cy=474, rx=130, ry=17, op=0.35):
    return f'<ellipse cx="{cx}" cy="{cy}" rx="{rx}" ry="{ry}" fill="#0f172a" opacity="{op}" filter="url(#blur)"/>'


# ----------------------------------------------------------------- 6: isometric cube with B and check
def icon6():
    face_l = ("M106 183 L256 270 L256 444 L106 357 Z")
    face_r = ("M406 183 L256 270 L256 444 L406 357 Z")
    face_t = ("M256 96 L406 183 L256 270 L106 183 Z")
    return f"""
<defs>{SHADOW}
  <linearGradient id="ft" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e0e7ff"/><stop offset="1" stop-color="#a5b4fc"/></linearGradient>
  <linearGradient id="fl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#818cf8"/><stop offset="1" stop-color="#4f46e5"/></linearGradient>
  <linearGradient id="fr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4f46e5"/><stop offset="1" stop-color="#2e2a8c"/></linearGradient>
  <linearGradient id="bw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#dbeafe"/></linearGradient>
</defs>
{ground(256, 466, 150, 18)}
<g filter="url(#sh)" stroke-linejoin="round">
  <path d="{face_l}" fill="url(#fl)" stroke="url(#fl)" stroke-width="12"/>
  <path d="{face_r}" fill="url(#fr)" stroke="url(#fr)" stroke-width="12"/>
  <path d="{face_t}" fill="url(#ft)" stroke="url(#ft)" stroke-width="12"/>
</g>
<path d="M106 183 L256 96 L406 183" fill="none" stroke="#ffffff" stroke-width="4" opacity="0.75" stroke-linejoin="round" stroke-linecap="round"/>
<path d="M256 270 V444" stroke="#ffffff" stroke-width="3" opacity="0.18"/>
<g transform="matrix(150 87 0 174 106 183)"><g transform="translate(0.2,0.2) scale(0.00303 0.002273) translate(-180,-112)"><path fill-rule="evenodd" d="{B_PATH}" fill="url(#bw)"/></g></g>
<g transform="matrix(150 -87 0 174 256 270)"><path d="M0.24 0.52 L0.42 0.7 L0.78 0.3" fill="none" stroke="#ffffff" stroke-width="0.09" stroke-linecap="round" stroke-linejoin="round"/></g>
<ellipse cx="256" cy="150" rx="46" ry="14" transform="rotate(-8 256 150)" fill="#ffffff" opacity="0.55"/>
<circle cx="398" cy="118" r="7" fill="#fbbf24"/><circle cx="112" cy="124" r="5" fill="#a5b4fc"/>
"""


# ----------------------------------------------------------------- 7: glass bubble with extruded B
def icon7():
    ext = "".join(f'<path fill-rule="evenodd" d="{B_PATH}" fill="#0c4a6e" transform="translate({i*1.25:.2f},{i*1.6:.2f})"/>' for i in range(11, 0, -1))
    return f"""
<defs>{SHADOW}
  <radialGradient id="bub" cx="0.34" cy="0.26" r="0.9"><stop offset="0" stop-color="#bae6fd"/><stop offset="0.35" stop-color="#38bdf8"/><stop offset="0.75" stop-color="#0369a1"/><stop offset="1" stop-color="#0b2a5b"/></radialGradient>
  <linearGradient id="rim" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#a7f3d0" stop-opacity="0.9"/><stop offset="0.5" stop-color="#a7f3d0" stop-opacity="0"/></linearGradient>
  <linearGradient id="face7" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#bae6fd"/></linearGradient>
  <radialGradient id="gold" cx="0.35" cy="0.3" r="0.8"><stop offset="0" stop-color="#fef08a"/><stop offset="0.6" stop-color="#f59e0b"/><stop offset="1" stop-color="#b45309"/></radialGradient>
</defs>
{ground(256, 480, 140, 15, 0.3)}
<g filter="url(#sh)">
  <path d="M256 36 C376 36 470 118 470 232 C470 346 376 428 256 428 C236 428 218 426 200 422 L120 474 L142 400 C86 368 42 306 42 232 C42 118 136 36 256 36 Z" fill="url(#bub)"/>
</g>
<path d="M256 36 C376 36 470 118 470 232 C470 346 376 428 256 428 C236 428 218 426 200 422 L120 474 L142 400 C86 368 42 306 42 232 C42 118 136 36 256 36 Z" fill="none" stroke="url(#rim)" stroke-width="7"/>
<ellipse cx="170" cy="112" rx="118" ry="50" transform="rotate(-24 170 112)" fill="#ffffff" opacity="0.42"/>
<ellipse cx="400" cy="318" rx="34" ry="14" transform="rotate(-40 400 318)" fill="#ffffff" opacity="0.2"/>
<g transform="translate(-6,10)">{ext}<path fill-rule="evenodd" d="{B_PATH}" fill="url(#face7)"/><path fill-rule="evenodd" d="{B_PATH}" fill="none" stroke="#ffffff" stroke-width="3" opacity="0.8"/></g>
<g filter="url(#sh)"><circle cx="410" cy="96" r="50" fill="url(#gold)"/></g>
<ellipse cx="394" cy="76" rx="26" ry="14" transform="rotate(-30 394 76)" fill="#ffffff" opacity="0.5"/>
<path d="M388 98 L405 115 L434 78" fill="none" stroke="#78350f" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/>
"""


# ----------------------------------------------------------------- 8: 3D open book with floating verified orb
def icon8():
    return f"""
<defs>{SHADOW}
  <linearGradient id="cov" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6366f1"/><stop offset="1" stop-color="#312e81"/></linearGradient>
  <linearGradient id="pgL" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#e0e7ff"/></linearGradient>
  <linearGradient id="pgR" x1="1" y1="0" x2="0" y2="0"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#e0e7ff"/></linearGradient>
  <radialGradient id="orb" cx="0.35" cy="0.28" r="0.85"><stop offset="0" stop-color="#bbf7d0"/><stop offset="0.45" stop-color="#22c55e"/><stop offset="1" stop-color="#14532d"/></radialGradient>
</defs>
{ground(256, 476, 190, 16, 0.32)}
<g filter="url(#sh)" stroke-linejoin="round">
  <path d="M34 230 L256 292 L478 230 V398 L256 462 L34 398 Z" fill="url(#cov)" stroke="url(#cov)" stroke-width="8"/>
  <path d="M60 214 L250 268 V424 L60 372 Z" fill="url(#pgL)"/>
  <path d="M452 214 L262 268 V424 L452 372 Z" fill="url(#pgR)"/>
</g>
<path d="M60 372 L250 424 M452 372 L262 424" stroke="#a5b4fc" stroke-width="4" fill="none"/>
<path d="M60 380 L250 432 M452 380 L262 432" stroke="#818cf8" stroke-width="3" fill="none" opacity="0.8"/>
<path d="M256 268 V440" stroke="#4338ca" stroke-width="5" opacity="0.5"/>
<g stroke-linecap="round" fill="none"><path d="M88 262 L222 300" stroke="#6366f1" stroke-width="9"/><path d="M88 292 L222 330" stroke="#c7d2fe" stroke-width="9"/><path d="M88 322 L190 350" stroke="#c7d2fe" stroke-width="9"/>
<path d="M424 262 L290 300" stroke="#6366f1" stroke-width="9"/><path d="M424 292 L290 330" stroke="#c7d2fe" stroke-width="9"/><path d="M424 322 L322 350" stroke="#c7d2fe" stroke-width="9"/></g>
<ellipse cx="256" cy="262" rx="62" ry="12" fill="#0f172a" opacity="0.28" filter="url(#blur4)"/>
<g filter="url(#sh)"><circle cx="256" cy="168" r="82" fill="url(#orb)"/></g>
<ellipse cx="226" cy="124" rx="44" ry="22" transform="rotate(-32 226 124)" fill="#ffffff" opacity="0.5"/>
<path d="M216 174 L244 202 L298 134" fill="none" stroke="#ffffff" stroke-width="20" stroke-linecap="round" stroke-linejoin="round"/>
"""


# ----------------------------------------------------------------- 9: glossy orb owl
def icon9():
    return f"""
<defs>{SHADOW}
  <radialGradient id="orbO" cx="0.34" cy="0.25" r="0.95"><stop offset="0" stop-color="#fef3c7"/><stop offset="0.3" stop-color="#fbbf24"/><stop offset="0.75" stop-color="#d97706"/><stop offset="1" stop-color="#78350f"/></radialGradient>
  <radialGradient id="eye" cx="0.38" cy="0.3" r="0.85"><stop offset="0" stop-color="#ffffff"/><stop offset="0.75" stop-color="#e2e8f0"/><stop offset="1" stop-color="#94a3b8"/></radialGradient>
  <radialGradient id="pup" cx="0.35" cy="0.3" r="0.9"><stop offset="0" stop-color="#475569"/><stop offset="1" stop-color="#020617"/></radialGradient>
  <linearGradient id="beak" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fb923c"/><stop offset="1" stop-color="#c2410c"/></linearGradient>
</defs>
{ground(256, 478, 120, 14, 0.34)}
<path d="M110 118 L178 150 L150 206 Z" fill="#b45309"/><path d="M402 118 L334 150 L362 206 Z" fill="#b45309"/>
<g filter="url(#sh)"><circle cx="256" cy="262" r="206" fill="url(#orbO)"/></g>
<path d="M118 150 L170 168 L156 196 Z" fill="#fde68a" opacity="0.6"/><path d="M394 150 L342 168 L356 196 Z" fill="#fde68a" opacity="0.6"/>
<ellipse cx="180" cy="124" rx="104" ry="44" transform="rotate(-26 180 124)" fill="#ffffff" opacity="0.38"/>
<g filter="url(#sh)"><circle cx="184" cy="248" r="66" fill="url(#eye)"/><circle cx="328" cy="248" r="66" fill="url(#eye)"/></g>
<circle cx="190" cy="254" r="30" fill="url(#pup)"/><circle cx="201" cy="242" r="10" fill="#ffffff"/><circle cx="178" cy="268" r="4" fill="#ffffff" opacity="0.7"/>
<path d="M298 252 L322 278 L364 222" fill="none" stroke="#065f46" stroke-width="26" stroke-linecap="round" stroke-linejoin="round" transform="translate(2,5)" opacity="0.45"/>
<path d="M298 252 L322 278 L364 222" fill="none" stroke="#10b981" stroke-width="22" stroke-linecap="round" stroke-linejoin="round"/>
<path d="M300 248 L322 270 L360 220" fill="none" stroke="#a7f3d0" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" opacity="0.8"/>
<path d="M230 312 L256 366 L282 312 Z" fill="url(#beak)"/><path d="M238 316 L256 346 L262 316 Z" fill="#fdba74" opacity="0.7"/>
<path d="M176 392 C206 418 232 424 256 424 C280 424 306 418 336 392" fill="none" stroke="#92400e" stroke-width="9" stroke-linecap="round" opacity="0.5"/>
"""


# ----------------------------------------------------------------- 10: deep extruded B on a tile
def icon10():
    layers = "".join(f'<path fill-rule="evenodd" d="{B_PATH}" fill="{c}" transform="translate({i*1.4:.2f},{i*1.8:.2f})"/>'
                     for i, c in zip(range(20, 0, -1), [f"hsl({244 + (20 - k) * 0.4:.0f},{58 + (20 - k)}%,{14 + (20 - k) * 1.1:.0f}%)" for k in range(20, 0, -1)]))
    return f"""
<defs>{SHADOW}
  <linearGradient id="tile" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f5f3ff"/><stop offset="1" stop-color="#c7d2fe"/></linearGradient>
  <linearGradient id="top10" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#c7d2fe"/><stop offset="0.4" stop-color="#818cf8"/><stop offset="1" stop-color="#4338ca"/></linearGradient>
</defs>
<g filter="url(#sh)"><rect x="16" y="16" width="480" height="480" rx="118" fill="url(#tile)"/></g>
<rect x="22" y="22" width="468" height="468" rx="112" fill="none" stroke="#ffffff" stroke-width="5" opacity="0.8"/>
<g transform="translate(-37,-6)">
  <path fill-rule="evenodd" d="{B_PATH}" transform="translate(46,58)" fill="#0f172a" opacity="0.32" filter="url(#blur)"/>
  {layers}
  <path fill-rule="evenodd" d="{B_PATH}" fill="url(#top10)"/>
  <path fill-rule="evenodd" d="{B_PATH}" fill="none" stroke="#ffffff" stroke-width="3.5" opacity="0.85" stroke-linejoin="round"/>
  <path d="M184 118 H268 C316 118 346 136 356 168" fill="none" stroke="#ffffff" stroke-width="8" stroke-linecap="round" opacity="0.55"/>
  <g transform="translate(272,300)"><circle r="30" fill="#10b981"/><circle cx="-8" cy="-9" r="10" fill="#ffffff" opacity="0.35"/><path d="M-13 1 L-4 11 L15 -11" fill="none" stroke="#ffffff" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/></g>
</g>
"""


LOGOS = [
    ("3D Cube B", "3d-cube", icon6, "#2e2a8c", "#6366f1", "#1e1b4b", "Write from evidence."),
    ("3D Glass Bubble", "3d-glass-bubble", icon7, "#0c4a6e", "#0284c7", "#082f49", "Say it. Prove it."),
    ("3D Book & Verify", "3d-book-verify", icon8, "#312e81", "#16a34a", "#1e1b4b", "Research. Verify. Publish."),
    ("3D Orb Owl", "3d-orb-owl", icon9, "#78350f", "#d97706", "#451a03", "Your fact-checking writing buddy."),
    ("3D Extruded B", "3d-extruded-b", icon10, "#1e1b4b", "#4f46e5", "#0f0a3c", "Verified blogs, built to last."),
]


def svg_icon(body, size=1024):
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{size}" height="{size}" viewBox="0 0 512 512">{body}</svg>\n'


def svg_lockup(body, c1, c2, ext, tagline, h=640):
    size = 168
    tx, y = 64 + 512 + 56, 322
    blog_d, x_end = text_path("Blog", "segoeuib.ttf", size, tx, y, -2)
    buddy_d, x2 = text_path("Buddy", "segoeuib.ttf", size, x_end + 6, y, -2)
    tag_d, _ = text_path(tagline, "segoeui.ttf", 46, tx + 6, y + 88, 0.5)
    layers = "".join(f'<g transform="translate({i*1.3:.1f},{i*1.7:.1f})" opacity="{0.95 - i*0.02:.2f}"><path d="{blog_d}" fill="{ext}"/><path d="{buddy_d}" fill="{ext}"/></g>' for i in range(7, 0, -1))
    ww = int(x2 + 90)
    return (f'<svg xmlns="http://www.w3.org/2000/svg" width="{ww}" height="{h}" viewBox="0 0 {ww} {h}">'
            f'<defs><filter id="tsh" x="-10%" y="-20%" width="120%" height="160%"><feDropShadow dx="2" dy="10" stdDeviation="7" flood-color="#0f172a" flood-opacity="0.25"/></filter>'
            f'<linearGradient id="gA" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{c1}" stop-opacity="0.78"/><stop offset="0.5" stop-color="{c1}"/><stop offset="1" stop-color="{ext}"/></linearGradient>'
            f'<linearGradient id="gB" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{c2}" stop-opacity="0.72"/><stop offset="0.5" stop-color="{c2}"/><stop offset="1" stop-color="{c2}" stop-opacity="0.82"/></linearGradient></defs>'
            f'<rect width="{ww}" height="{h}" fill="#ffffff"/>'
            f'<g transform="translate(64,64)">{body}</g>'
            f'<g filter="url(#tsh)">{layers}<path d="{blog_d}" fill="url(#gA)"/><path d="{buddy_d}" fill="url(#gB)"/></g>'
            f'<path d="{tag_d}" fill="#64748b"/></svg>\n'), ww, h


def render_png(svg_path, png_path, w, h, transparent=False):
    args = [CHROME, "--headless=new", "--disable-gpu", "--hide-scrollbars", f"--window-size={w},{h}", f"--screenshot={png_path}"]
    if transparent:
        args.append("--default-background-color=00000000")
    args.append("file:///" + svg_path.replace("\\", "/"))
    subprocess.run(args, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=120)


for d in ("svg", "png", "jpg"):
    os.makedirs(f"{OUT}/{d}", exist_ok=True)

for i, (name, slug, fn, c1, c2, ext, tag) in enumerate(LOGOS, 6):
    base = f"logo{i}-{slug}"
    body = fn()
    ip = f"{OUT}/svg/{base}-icon.svg"
    open(ip, "w", encoding="utf-8").write(svg_icon(body))
    render_png(ip, f"{OUT}/png/{base}-icon.png", 1024, 1024, transparent=True)
    im = Image.open(f"{OUT}/png/{base}-icon.png").convert("RGBA")
    bg = Image.new("RGB", im.size, "white"); bg.paste(im, mask=im.split()[3])
    bg.save(f"{OUT}/jpg/{base}-icon.jpg", quality=95)
    s, w, h = svg_lockup(body, c1, c2, ext, tag)
    lp = f"{OUT}/svg/{base}-wordmark.svg"
    open(lp, "w", encoding="utf-8").write(s)
    render_png(lp, f"{OUT}/png/{base}-wordmark.png", w, h)
    Image.open(f"{OUT}/png/{base}-wordmark.png").convert("RGB").save(f"{OUT}/jpg/{base}-wordmark.jpg", quality=95)
    print(base, "ok")
