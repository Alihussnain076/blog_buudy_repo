# -*- coding: utf-8 -*-
"""Generates 5 BlogBuddy logos (icon + wordmark lockup) as SVG, PNG and JPG."""
import os, subprocess, sys
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from PIL import Image

OUT = r"E:/blogbuddy/logos"
CHROME = r"C:/Program Files/Google/Chrome/Application/chrome.exe"
FONTS = r"C:/Windows/Fonts/"
_cache = {}


def text_path(text, font_file, size, x, y, letter=0):
    """Text converted to an SVG path (so logos look identical on every computer)."""
    if font_file not in _cache:
        _cache[font_file] = TTFont(FONTS + font_file)
    f = _cache[font_file]
    gs, cmap, hmtx = f.getGlyphSet(), f.getBestCmap(), f["hmtx"]
    upm = f["head"].unitsPerEm
    s = size / upm
    pen = SVGPathPen(gs)
    cx = x
    for ch in text:
        name = cmap.get(ord(ch))
        if name is None:
            continue
        tp = TransformPen(pen, (s, 0, 0, -s, cx, y))
        gs[name].draw(tp)
        cx += hmtx[name][0] * s + letter
    return pen.getCommands(), cx - letter


def width_of(text, font_file, size, letter=0):
    return text_path(text, font_file, size, 0, 0, letter)[1]


# ======================================================================= icons (viewBox 0 0 512 512)
def icon1():  # Verified Quill
    return """
<defs>
  <linearGradient id="g1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4338ca"/><stop offset="0.55" stop-color="#7c3aed"/><stop offset="1" stop-color="#c026d3"/></linearGradient>
  <linearGradient id="f1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#e0e7ff"/></linearGradient>
</defs>
<rect x="16" y="16" width="480" height="480" rx="124" fill="url(#g1)"/>
<circle cx="400" cy="96" r="150" fill="#ffffff" opacity="0.07"/>
<path d="M388 112 C292 118 206 186 176 312 C268 300 352 244 388 112 Z" fill="url(#f1)"/>
<path d="M176 312 L120 408" stroke="#ffffff" stroke-width="16" stroke-linecap="round"/>
<path d="M230 262 L270 304 L346 196" fill="none" stroke="#4338ca" stroke-width="22" stroke-linecap="round" stroke-linejoin="round"/>
<path d="M150 420 H318" stroke="#ffffff" stroke-width="14" stroke-linecap="round" opacity="0.55"/>
<path d="M340 420 H372" stroke="#fbbf24" stroke-width="14" stroke-linecap="round"/>
<circle cx="132" cy="150" r="9" fill="#fbbf24"/><circle cx="96" cy="196" r="5" fill="#ffffff" opacity="0.7"/>
"""


def icon2():  # Speech-bubble B
    return """
<defs>
  <linearGradient id="g2" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0ea5e9"/><stop offset="1" stop-color="#10b981"/></linearGradient>
</defs>
<path d="M130 40 H382 C446 40 496 90 496 154 V290 C496 354 446 404 382 404 H238 L132 484 L156 404 H130 C66 404 16 354 16 290 V154 C16 90 66 40 130 40 Z" fill="url(#g2)"/>
<path fill-rule="evenodd" fill="#ffffff" d="M180 112 H272 C334 112 364 140 364 184 C364 212 350 230 326 240 C358 248 378 272 378 306 C378 356 340 376 278 376 H180 Z M228 152 V218 H266 C294 218 312 208 312 186 C312 164 296 152 268 152 Z M228 262 V336 H274 C308 336 326 326 326 300 C326 274 308 262 274 262 Z"/>
<circle cx="408" cy="104" r="46" fill="#fbbf24"/>
<path d="M386 104 L402 121 L432 86" fill="none" stroke="#7c2d12" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/>
"""


def icon3():  # Living Page
    return """
<defs>
  <linearGradient id="g3" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0f172a"/><stop offset="1" stop-color="#312e81"/></linearGradient>
  <linearGradient id="a3" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fb923c"/><stop offset="1" stop-color="#ec4899"/></linearGradient>
  <linearGradient id="t3" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#34d399"/><stop offset="1" stop-color="#22d3ee"/></linearGradient>
</defs>
<circle cx="256" cy="256" r="240" fill="url(#g3)"/>
<path d="M104 256 A152 152 0 0 1 372 150" fill="none" stroke="url(#a3)" stroke-width="30" stroke-linecap="round"/>
<path d="M392 98 L398 190 L308 168 Z" fill="#fb923c"/>
<path d="M408 256 A152 152 0 0 1 140 362" fill="none" stroke="url(#a3)" stroke-width="30" stroke-linecap="round"/>
<path d="M120 414 L114 322 L204 344 Z" fill="#ec4899"/>
<path d="M190 164 H292 L342 214 V348 C342 360 334 368 322 368 H190 C178 368 170 360 170 348 V184 C170 172 178 164 190 164 Z" fill="#ffffff"/>
<path d="M292 164 V204 C292 210 296 214 302 214 H342 Z" fill="#c7d2fe"/>
<rect x="198" y="230" width="104" height="14" rx="7" fill="url(#t3)"/>
<rect x="198" y="260" width="124" height="14" rx="7" fill="#c7d2fe"/>
<rect x="198" y="290" width="86" height="14" rx="7" fill="#c7d2fe"/>
<path d="M300 324 L316 340 L344 306" fill="none" stroke="#10b981" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/>
"""


def icon4():  # Owl Buddy (open book = owl, one eye is a check mark)
    return """
<defs>
  <linearGradient id="g4" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1e293b"/><stop offset="1" stop-color="#020617"/></linearGradient>
  <linearGradient id="o4" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fcd34d"/><stop offset="1" stop-color="#f59e0b"/></linearGradient>
</defs>
<rect x="16" y="16" width="480" height="480" rx="110" fill="url(#g4)"/>
<path d="M112 120 L168 150 L168 196 Z" fill="#f59e0b"/><path d="M400 120 L344 150 L344 196 Z" fill="#f59e0b"/>
<path d="M256 142 C226 124 168 124 132 148 C122 156 118 166 118 180 V312 C118 392 186 424 256 440 C326 424 394 392 394 312 V180 C394 166 390 156 380 148 C344 124 286 124 256 142 Z" fill="url(#o4)"/>
<path d="M256 142 V440" stroke="#b45309" stroke-width="7" opacity="0.5"/>
<circle cx="190" cy="248" r="58" fill="#ffffff"/><circle cx="322" cy="248" r="58" fill="#ffffff"/>
<circle cx="196" cy="252" r="26" fill="#0f172a"/><circle cx="205" cy="242" r="8" fill="#ffffff"/>
<path d="M294 250 L316 274 L354 224" fill="none" stroke="#059669" stroke-width="20" stroke-linecap="round" stroke-linejoin="round"/>
<path d="M238 296 L256 330 L274 296 Z" fill="#0f172a"/>
<path d="M170 372 C200 392 230 398 256 398 C282 398 312 392 342 372" fill="none" stroke="#b45309" stroke-width="8" stroke-linecap="round" opacity="0.55"/>
"""


def icon5():  # Evidence nodes B
    return """
<defs>
  <linearGradient id="g5" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0b1020"/><stop offset="1" stop-color="#111c3d"/></linearGradient>
  <linearGradient id="l5" gradientUnits="userSpaceOnUse" x1="168" y1="120" x2="376" y2="392"><stop offset="0" stop-color="#22d3ee"/><stop offset="1" stop-color="#6366f1"/></linearGradient>
  <radialGradient id="n5"><stop offset="0" stop-color="#a5f3fc"/><stop offset="1" stop-color="#22d3ee"/></radialGradient>
</defs>
<rect x="16" y="16" width="480" height="480" rx="96" fill="url(#g5)"/>
<g fill="none" stroke="url(#l5)" stroke-width="12" stroke-linecap="round" stroke-linejoin="round">
  <path d="M168 120 V392"/>
  <path d="M168 120 H266 L346 186 L266 252 H168"/>
  <path d="M168 252 H292 L376 322 L292 392 H168"/>
</g>
<g stroke="#6366f1" stroke-width="4" opacity="0.55"><path d="M60 90 L168 120"/><path d="M450 120 L346 186"/><path d="M452 424 L376 322"/><path d="M70 430 L168 392"/></g>
<g fill="url(#n5)"><circle cx="168" cy="120" r="19"/><circle cx="266" cy="120" r="15"/><circle cx="346" cy="186" r="19"/><circle cx="168" cy="252" r="19"/><circle cx="376" cy="322" r="19"/><circle cx="292" cy="392" r="15"/><circle cx="168" cy="392" r="19"/></g>
<circle cx="266" cy="252" r="28" fill="#10b981"/><path d="M253 252 L263 263 L282 239" fill="none" stroke="#ffffff" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>
<g fill="#818cf8" opacity="0.8"><circle cx="60" cy="90" r="8"/><circle cx="450" cy="120" r="8"/><circle cx="452" cy="424" r="8"/><circle cx="70" cy="430" r="8"/></g>
"""


# name, slug, icon function, colours for wordmark, tagline
LOGOS = [
    ("Verified Quill", "verified-quill", icon1, "#312e81", "#7c3aed", "Write from evidence."),
    ("Speech Bubble B", "speech-bubble-b", icon2, "#0f766e", "#0284c7", "Say it. Prove it."),
    ("Living Page", "living-page", icon3, "#1e1b4b", "#ec4899", "Posts that stay fresh."),
    ("Owl Buddy", "owl-buddy", icon4, "#0f172a", "#d97706", "Your fact-checking writing buddy."),
    ("Evidence Nodes", "evidence-nodes", icon5, "#0b1020", "#4f46e5", "Verified blogs, connected to sources."),
]


def svg_icon(body, size=1024):
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{size}" height="{size}" viewBox="0 0 512 512">{body}</svg>\n'


def svg_lockup(body, c1, c2, tagline, w=1600, h=640):
    # icon 512 -> scale 1 at x=64,y=64 ; wordmark as outlines
    size = 168
    blog_d, x_end = text_path("Blog", "segoeuib.ttf", size, 0, 0, -2)
    buddy_w = width_of("Buddy", "segoeuib.ttf", size, -2)
    total = x_end + 6 + buddy_w
    tx = 64 + 512 + 56
    y = 330
    blog_d, x_end = text_path("Blog", "segoeuib.ttf", size, tx, y, -2)
    buddy_d, x2 = text_path("Buddy", "segoeuib.ttf", size, x_end + 6, y, -2)
    tag_d, _ = text_path(tagline, "segoeui.ttf", 46, tx + 6, y + 82, 0.5)
    uline = f'<rect x="{tx+8}" y="{y+22}" width="{int(x2 - tx - 8)}" height="0" fill="none"/>'
    ww = int(x2 + 80)
    return (f'<svg xmlns="http://www.w3.org/2000/svg" width="{ww}" height="{h}" viewBox="0 0 {ww} {h}">'
            f'<rect width="{ww}" height="{h}" fill="#ffffff"/>'
            f'<g transform="translate(64,64)">{body}</g>'
            f'<path d="{blog_d}" fill="{c1}"/><path d="{buddy_d}" fill="{c2}"/>'
            f'<path d="{tag_d}" fill="#64748b"/>{uline}</svg>\n'), ww, h


def render_png(svg_path, png_path, w, h, transparent=False):
    args = [CHROME, "--headless=new", "--disable-gpu", "--hide-scrollbars", f"--window-size={w},{h}", f"--screenshot={png_path}"]
    if transparent:
        args.append("--default-background-color=00000000")
    args.append("file:///" + svg_path.replace("\\", "/"))
    subprocess.run(args, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=120)


os.makedirs(OUT, exist_ok=True)
for d in ("svg", "png", "jpg"):
    os.makedirs(f"{OUT}/{d}", exist_ok=True)

for i, (name, slug, fn, c1, c2, tag) in enumerate(LOGOS, 1):
    base = f"logo{i}-{slug}"
    body = fn()
    # icon
    ip = f"{OUT}/svg/{base}-icon.svg"
    open(ip, "w", encoding="utf-8").write(svg_icon(body))
    render_png(ip, f"{OUT}/png/{base}-icon.png", 1024, 1024, transparent=True)
    # icon on white for JPG
    im = Image.open(f"{OUT}/png/{base}-icon.png").convert("RGBA")
    bg = Image.new("RGB", im.size, "white"); bg.paste(im, mask=im.split()[3])
    bg.save(f"{OUT}/jpg/{base}-icon.jpg", quality=95)
    # lockup
    s, w, h = svg_lockup(body, c1, c2, tag)
    lp = f"{OUT}/svg/{base}-wordmark.svg"
    open(lp, "w", encoding="utf-8").write(s)
    render_png(lp, f"{OUT}/png/{base}-wordmark.png", w, h)
    Image.open(f"{OUT}/png/{base}-wordmark.png").convert("RGB").save(f"{OUT}/jpg/{base}-wordmark.jpg", quality=95)
    print(base, "ok", w, h)
