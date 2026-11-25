"""Builds the logo files (CLB-27): the "pine and lake" symbol plus the business name in
Fraunces turned into outlines. Usage: python build_logo.py <fonts dir> <out dir>"""
import io
import sys
from pathlib import Path

import uharfbuzz as hb
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

import re

FONTS, OUT = Path(sys.argv[1]), Path(sys.argv[2])
OUT.mkdir(parents=True, exist_ok=True)
ROOT = Path(__file__).resolve().parents[2]


def token(name):
    """A color of src/styles/tokens.css, the only place colors are written."""
    css = (ROOT / "src/styles/tokens.css").read_text(encoding="utf-8")
    return re.search(rf"--{name}:\s*(#[0-9a-fA-F]{{6}})", css).group(1).upper()


# The business name comes from src/config/site.js, like everywhere else.
NAME = re.search(r'\bname:\s*"([^"]+)"',
                 (ROOT / "src/config/site.js").read_text(encoding="utf-8")).group(1)
LEAD, MAIN = NAME.split(" ", 1)

WALNUT, INK, CREAM = token("color-primary"), token("color-ink"), token("color-bg")


def rounded_bar(x1, x2, y, h=3.0):
    """A horizontal bar with round ends, as the stroke of a line from x1 to x2 at y."""
    r = h / 2
    return (f"M{x1} {y - r} H{x2} A{r} {r} 0 0 1 {x2} {y + r} "
            f"H{x1} A{r} {r} 0 0 1 {x1} {y - r} Z")


# The drawing inside the circle, on a 64 x 64 grid (the concept the owner chose).
PINE = "M32 9 L41.5 22 H37 L45 33 H19 L27 22 H22.5 Z"
TRUNK = "M30 33 H34 V38 H30 Z"
WATER = [rounded_bar(15, 49, 43.5), rounded_bar(21, 43, 49.5), rounded_bar(27, 37, 55.5)]
DRAWING = " ".join([PINE, TRUNK, *WATER])
CIRCLE = "M32 2 A30 30 0 1 1 32 62 A30 30 0 1 1 32 2 Z"


def symbol(color_circle, color_drawing=None, transform=""):
    """Two colors: circle and drawing. One color: the drawing is cut out of the circle."""
    g = f'<g transform="{transform}">' if transform else "<g>"
    if color_drawing:
        return (f'{g}<path fill="{color_circle}" d="{CIRCLE}"/>'
                f'<path fill="{color_drawing}" d="{DRAWING}"/></g>')
    return f'{g}<path fill="{color_circle}" fill-rule="evenodd" d="{CIRCLE} {DRAWING}"/></g>'


def static_font(file, weight):
    font = TTFont(FONTS / file)
    instantiateVariableFont(font, {"wght": weight}, inplace=True)
    # HarfBuzz reads plain TrueType, not the compressed web format the file comes in.
    font.flavor = None
    buf = io.BytesIO()
    font.save(buf)
    return font, buf.getvalue()


def outline(text, file, weight, size, x, baseline):
    """Shapes the text with HarfBuzz (kerning and ligatures, as a browser does) and returns its
    outlines as one SVG path, plus the width it takes."""
    font, data = static_font(file, weight)
    upem = font["head"].unitsPerEm
    hb_font = hb.Font(hb.Face(data))
    buf = hb.Buffer()
    buf.add_str(text)
    buf.guess_segment_properties()
    hb.shape(hb_font, buf, {"kern": True, "liga": True})
    glyphs = font.getGlyphSet()
    order = font.getGlyphOrder()
    scale = size / upem
    pen = SVGPathPen(glyphs, ntos=lambda v: f"{v:.2f}".rstrip("0").rstrip("."))
    pen_x = 0
    for info, pos in zip(buf.glyph_infos, buf.glyph_positions):
        name = order[info.codepoint]
        t = (scale, 0, 0, -scale, x + (pen_x + pos.x_offset) * scale, baseline - pos.y_offset * scale)
        glyphs[name].draw(TransformPen(pen, t))
        pen_x += pos.x_advance
    return pen.getCommands(), pen_x * scale


def write(name, width, height, body, title):
    # Width and height too, so a document or design program opens it at its real size.
    svg = (f'<svg xmlns="http://www.w3.org/2000/svg" width="{width:.0f}" height="{height}" '
           f'viewBox="0 0 {width:.0f} {height}" '
           f'role="img" aria-label="{title}">\n<title>{title}</title>\n{body}\n</svg>\n')
    (OUT / name).write_text(svg, encoding="utf-8")
    print(name, f"{width:.0f}x{height}")


TITLE = NAME

# Symbol only.
write("logo-symbol.svg", 64, 64, symbol(WALNUT, CREAM), TITLE)
write("logo-symbol-mono-dark.svg", 64, 64, symbol(INK), TITLE)
write("logo-symbol-mono-light.svg", 64, 64, symbol(CREAM), TITLE)

# Horizontal: symbol, then "Carpintería" small in italic above "Lagos del Bosque".
TEXT_X = 79
small, w_small = outline(LEAD, "fraunces-latin-wght-italic.woff2", 450, 18.5, TEXT_X, 25)
big, w_big = outline(MAIN, "fraunces-latin-wght-normal.woff2", 680, 27, TEXT_X, 50)
width = TEXT_X + max(w_small, w_big) + 2


def horizontal(sym, text_color):
    return f'{sym}\n<path fill="{text_color}" d="{small}"/>\n<path fill="{text_color}" d="{big}"/>'


write("logo-horizontal.svg", width, 64, horizontal(symbol(WALNUT, CREAM), INK), TITLE)
write("logo-horizontal-light.svg", width, 64, horizontal(symbol(CREAM), CREAM), TITLE)
write("logo-horizontal-mono-dark.svg", width, 64, horizontal(symbol(INK), INK), TITLE)
