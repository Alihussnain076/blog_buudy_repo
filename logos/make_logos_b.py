# -*- coding: utf-8 -*-
"""BlogBuddy 'B + uddy' logos in the style of the reference: big B, pen nib, swoosh, pixel squares, 'uddy' lettering.
Writes logo11..logo13 (SVG, PNG, JPG), each also with a tagline version."""
import os, subprocess
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from PIL import Image

OUT = r"E:/blogbuddy/logos"
CHROME = r"C:/Program Files/Google/Chrome/Application/chrome.exe"
FONTS = r"C:/Windows/Fonts/"
_cache = {}
W, H = 560, 600

B = ("M100 84 Q100 56 128 56 H300 C400 56 450 106 450 176 C450 226 424 262 382 280 C440 296 480 336 480 400 "
     "C480 480 424 520 320 520 H128 Q100 520 100 492 Z")
NIB = "M193 92 H271 C281 128 283 158 270 186 C260 210 245 232 232 266 C219 232 204 210 194 186 C181 158 183 128 193 92 Z M197 72 H267 Q274 72 272 84 L271 88 H193 L192 84 Q190 72 197 72 Z"
SWOOSH = "M6 352 C150 292 340 244 536 52 C392 232 172 330 6 352 Z"
SWOOSH2 = "M40 372 C190 326 360 270 520 112 C384 262 198 346 40 372 Z"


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


UDDY, UDDY_END = text_path("uddy", "segoeuib.ttf", 122, 168, 442, -2)


def nib_details(ink="#1b0b4a"):
    return (f'<path d="M232 156 V266" stroke="{ink}" stroke-width="6" stroke-linecap="round"/>'
            f'<circle cx="232" cy="152" r="13" fill="{ink}"/>'
            f'<path d="M232 139 C216 124 200 118 188 118 M232 139 C248 124 264 118 276 118" fill="none" stroke="{ink}" stroke-width="4.5" stroke-linecap="round"/>'
            f'<path d="M196 98 H268" stroke="{ink}" stroke-width="5" stroke-linecap="round"/>'
            f'<path d="M205 82 H259" stroke="{ink}" stroke-width="3.5" stroke-linecap="round" opacity="0.55"/>')


def speed_lines(c="#ffffff"):
    return (f'<g fill="none" stroke="{c}" stroke-linecap="round">'
            f'<path d="M122 474 C176 466 250 466 318 474" stroke-width="9"/>'
            f'<path d="M122 494 C166 488 226 488 280 494" stroke-width="7" opacity="0.85"/>'
            f'<path d="M122 512 C156 508 196 508 232 512" stroke-width="5.5" opacity="0.7"/></g>')


# ---------------------------------------------------------------------------------- 11 royal purple (flat, refined)
def logo11():
    return f"""
<defs>
  <linearGradient id="b11" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2a0f6b"/><stop offset="0.55" stop-color="#1b0b4a"/><stop offset="1" stop-color="#0d0527"/></linearGradient>
  <linearGradient id="s11" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#6d28d9"/><stop offset="0.5" stop-color="#a855f7"/><stop offset="1" stop-color="#e879f9"/></linearGradient>
  <linearGradient id="n11" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#ddd6fe"/></linearGradient>
</defs>
<path d="{B}" fill="url(#b11)"/>
<path d="{NIB}" fill="url(#n11)"/>{nib_details()}
<path d="{UDDY}" fill="#ffffff" stroke="#ffffff" stroke-width="2.5" stroke-linejoin="round"/>
{speed_lines()}
<path d="{SWOOSH}" fill="url(#s11)"/>
<path d="{SWOOSH2}" fill="#ffffff" opacity="0.9"/>
<g fill="url(#s11)"><rect x="458" y="20" width="30" height="30" rx="4"/><rect x="496" y="46" width="20" height="20" rx="3"/><rect x="474" y="64" width="14" height="14" rx="2.5"/></g>
<rect x="500" y="18" width="12" height="12" rx="2" fill="#c4b5fd"/>
"""


# ---------------------------------------------------------------------------------- 12 glossy 3D
def logo12():
    ext = "".join(f'<path d="{B}" fill="hsl(262,70%,{9 + k*0.6:.1f}%)" transform="translate({k*1.4:.1f},{k*1.8:.1f})"/>' for k in range(16, 0, -1))
    uext = "".join(f'<path d="{UDDY}" fill="#5b21b6" transform="translate({k*0.9:.1f},{k*1.2:.1f})"/>' for k in range(5, 0, -1))
    return f"""
<defs>
  <filter id="sh" x="-30%" y="-30%" width="170%" height="170%"><feDropShadow dx="0" dy="14" stdDeviation="12" flood-color="#1e0a4a" flood-opacity="0.45"/></filter>
  <filter id="sh2" x="-30%" y="-30%" width="170%" height="170%"><feDropShadow dx="2" dy="6" stdDeviation="4" flood-color="#000000" flood-opacity="0.45"/></filter>
  <filter id="gl" x="-30%" y="-30%" width="170%" height="170%"><feGaussianBlur stdDeviation="5"/></filter>
  <clipPath id="bc"><path d="{B}"/></clipPath>
  <linearGradient id="b12" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6d28d9"/><stop offset="0.45" stop-color="#3b0f8c"/><stop offset="1" stop-color="#1b0b4a"/></linearGradient>
  <linearGradient id="s12" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#7c3aed"/><stop offset="0.5" stop-color="#d946ef"/><stop offset="1" stop-color="#fbcfe8"/></linearGradient>
  <linearGradient id="n12" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="0.55" stop-color="#e2e8f0"/><stop offset="1" stop-color="#94a3b8"/></linearGradient>
  <linearGradient id="u12" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#ddd6fe"/></linearGradient>
</defs>
<ellipse cx="300" cy="566" rx="210" ry="20" fill="#1e0a4a" opacity="0.28" filter="url(#gl)"/>
<g filter="url(#sh)">{ext}<path d="{B}" fill="url(#b12)"/></g>
<g clip-path="url(#bc)"><ellipse cx="210" cy="86" rx="190" ry="64" transform="rotate(-14 210 86)" fill="#ffffff" opacity="0.22"/>
<path d="{B}" fill="none" stroke="#c4b5fd" stroke-width="8" opacity="0.55" transform="translate(2,2)"/></g>
<path d="{B}" fill="none" stroke="#ede9fe" stroke-width="2.5" opacity="0.7"/>
<g filter="url(#sh2)"><path d="{NIB}" fill="url(#n12)"/></g>{nib_details("#2e1065")}
<path d="M200 98 C196 120 198 146 206 166 C204 140 206 118 214 98 Z" fill="#ffffff" opacity="0.9"/>
{uext}<path d="{UDDY}" fill="url(#u12)" stroke="#ffffff" stroke-width="2" stroke-linejoin="round"/>
{speed_lines("#ede9fe")}
<g filter="url(#sh2)"><path d="{SWOOSH}" fill="url(#s12)"/></g>
<path d="{SWOOSH2}" fill="#ffffff" opacity="0.95"/>
<path d="M60 340 C190 300 340 252 480 118" fill="none" stroke="#ffffff" stroke-width="2.5" opacity="0.7" stroke-linecap="round"/>
<g filter="url(#sh2)">
  <rect x="460" y="24" width="30" height="30" rx="5" fill="#5b21b6" transform="translate(4,5)"/><rect x="460" y="24" width="30" height="30" rx="5" fill="url(#s12)"/><rect x="465" y="29" width="12" height="6" rx="3" fill="#ffffff" opacity="0.6"/>
  <rect x="498" y="48" width="20" height="20" rx="4" fill="#5b21b6" transform="translate(3,4)"/><rect x="498" y="48" width="20" height="20" rx="4" fill="#f0abfc"/>
  <rect x="476" y="68" width="14" height="14" rx="3" fill="#5b21b6" transform="translate(2,3)"/><rect x="476" y="68" width="14" height="14" rx="3" fill="#ffffff"/>
</g>
"""


# ---------------------------------------------------------------------------------- 13 aurora on dark tile
def logo13():
    return f"""
<defs>
  <filter id="glow" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="9" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
  <filter id="soft" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="14"/></filter>
  <linearGradient id="t13" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0f0a2e"/><stop offset="1" stop-color="#1e0b4b"/></linearGradient>
  <linearGradient id="b13" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7c3aed"/><stop offset="0.5" stop-color="#c026d3"/><stop offset="1" stop-color="#f43f5e"/></linearGradient>
  <linearGradient id="s13" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#22d3ee"/><stop offset="0.5" stop-color="#818cf8"/><stop offset="1" stop-color="#f0abfc"/></linearGradient>
  <clipPath id="bc13"><path d="{B}"/></clipPath>
</defs>
<rect x="0" y="0" width="{W}" height="{H}" rx="92" fill="url(#t13)"/>
<circle cx="150" cy="100" r="150" fill="#7c3aed" opacity="0.28" filter="url(#soft)"/><circle cx="470" cy="520" r="140" fill="#06b6d4" opacity="0.2" filter="url(#soft)"/>
<path d="{B}" fill="url(#b13)" transform="translate(0,6)" opacity="0.5" filter="url(#soft)"/>
<path d="{B}" fill="url(#b13)"/>
<g clip-path="url(#bc13)"><path d="M100 56 H300 C400 56 450 106 450 176 C450 200 444 222 432 240 C360 160 220 120 100 150 Z" fill="#ffffff" opacity="0.18"/></g>
<path d="{B}" fill="none" stroke="#ffffff" stroke-width="2.5" opacity="0.45"/>
<path d="{NIB}" fill="#ffffff"/>{nib_details("#4a1d96")}
<path d="{UDDY}" fill="#ffffff" stroke="#ffffff" stroke-width="2.5" stroke-linejoin="round"/>
{speed_lines("#ffffff")}
<g filter="url(#glow)"><path d="{SWOOSH}" fill="url(#s13)"/></g>
<path d="{SWOOSH2}" fill="#ffffff" opacity="0.92"/>
<g filter="url(#glow)"><rect x="458" y="22" width="30" height="30" rx="5" fill="#22d3ee"/><rect x="496" y="48" width="20" height="20" rx="4" fill="#f0abfc"/><rect x="474" y="66" width="14" height="14" rx="3" fill="#ffffff"/></g>
"""


LOGOS = [("royal-b-buddy", logo11, "#1b0b4a", False), ("glossy-3d-b-buddy", logo12, "#3b0f8c", False), ("aurora-b-buddy", logo13, "#e9d5ff", True)]


def svg(body, tagline=None, tag_color="#6d28d9", dark=False):
    h = H + (70 if tagline else 0)
    extra = ""
    if tagline:
        d, x2 = text_path(tagline, "segoeuib.ttf", 34, 0, 0, 3)
        x0 = (W - x2) / 2
        d, _ = text_path(tagline, "segoeuib.ttf", 34, x0, H + 26, 3)
        extra = f'<path d="{d}" fill="{tag_color}"/>'
    bg = f'<rect width="{W}" height="{h}" fill="#0f0a2e"/>' if (dark and tagline) else ""
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{W*2}" height="{h*2}" viewBox="0 0 {W} {h}">{bg}{body}{extra}</svg>\n', W * 2, h * 2


def render(svg_path, png_path, w, h, transparent=True):
    args = [CHROME, "--headless=new", "--disable-gpu", "--hide-scrollbars", f"--window-size={w},{h}", f"--screenshot={png_path}"]
    if transparent:
        args.append("--default-background-color=00000000")
    args.append("file:///" + svg_path.replace("\\", "/"))
    subprocess.run(args, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=120)


for d in ("svg", "png", "jpg"):
    os.makedirs(f"{OUT}/{d}", exist_ok=True)
for i, (slug, fn, tag_color, dark) in enumerate(LOGOS, 11):
    body = fn()
    for variant, tagline in (("", None), ("-tagline", "WRITE FROM EVIDENCE")):
        base = f"logo{i}-{slug}{variant}"
        s, w, h = svg(body, tagline, tag_color if not dark else "#e9d5ff", dark)
        sp = f"{OUT}/svg/{base}.svg"
        open(sp, "w", encoding="utf-8").write(s)
        pp = f"{OUT}/png/{base}.png"
        render(sp, pp, w, h, transparent=not (dark and tagline))
        im = Image.open(pp).convert("RGBA")
        bg = Image.new("RGB", im.size, "#0f0a2e" if (dark and tagline) else "white")
        bg.paste(im, mask=im.split()[3])
        bg.save(f"{OUT}/jpg/{base}.jpg", quality=95)
        print(base, "ok")
