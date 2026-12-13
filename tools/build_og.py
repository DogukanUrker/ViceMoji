#!/usr/bin/env python3
"""builds site/og.png, the share image: the avatar circles in two rows ordered by
background colour, the wordmark, and the VI mark.

    python tools/build_og.py /path/to/Inter-variable.ttf

needs pillow and the Inter variable font (https://github.com/rsms/inter, OFL).
"""
import os, sys, json, colorsys
from PIL import Image, ImageDraw, ImageFont

SITE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'site')
FONT = sys.argv[1] if len(sys.argv) > 1 else os.environ.get('VICEMOJI_FONT', 'Inter.ttf')

def font(size, wght):
    f = ImageFont.truetype(FONT, size); vals = []
    for a in f.get_variation_axes():
        n = a['name'] if isinstance(a['name'], str) else a['name'].decode()
        vals.append(wght if 'eight' in n else a['maximum'] if 'ptical' in n else a['default'])
    f.set_variation_by_axes(vals); return f

def hue_walk(a):
    # start at blue, go through purple and pink, then warm colours, green, cyan. greys sit with the warm ones
    r, g, b = [int(a['bg'][i:i + 2], 16) / 255 for i in (1, 3, 5)]
    h, l, s = colorsys.rgb_to_hls(r, g, b); h *= 360
    if s < 0.15: h = 60
    return (h - 205) % 360

avatars = sorted(json.load(open(os.path.join(SITE, 'data.json'), encoding='utf8'))['avatars'], key=hue_walk)
order = [a['id'] for a in avatars]
W, H = 1200, 630
og = Image.new('RGB', (W, H), (0, 0, 0)); dr = ImageDraw.Draw(og)
D, RING, MARGIN = 192, 7, 26
half = (len(order) + 1) // 2
for ids, cy in ((order[:half], 110), (order[half:], 284)):
    # every circle fully inside the picture. drawn right to left, so the first one of a row lies on top
    step = (W - 2 * MARGIN - D) / (len(ids) - 1)
    for i in reversed(range(len(ids))):
        x = round(MARGIN + i * step)
        dr.ellipse((x - RING, cy - D // 2 - RING, x + D + RING, cy + D // 2 + RING), fill=(0, 0, 0))
        im = Image.open(os.path.join(SITE, 'avatars', ids[i], 'circle.png')).convert('RGBA').resize((D, D), Image.LANCZOS)
        og.paste(im, (x, cy - D // 2), im)
f = font(176, 900); x = 52; base = 574
for ch in 'vicemoji':
    dr.text((x, base), ch, font=f, fill=(255, 255, 255), anchor='ls'); x += f.getlength(ch) - 7
# the VI mark from its two shapes (46 x 35 box), as tall as the letters
h = 128; k = h / 33.6; x0 = W - 56 - 46.27 * k; y0 = base - h
P = lambda px, py: (x0 + px * k, y0 + (py - 0.8) * k)
dr.polygon([P(33.9162, 0.8), P(17.3358, 34.4), P(0.7769, 0.8), P(12.3139, 0.8), P(17.3332, 11.5445), P(22.3766, 0.8)], fill=(255, 255, 255))
dr.rectangle((*P(34.7236, 0.8), *P(46.2661, 34.4)), fill=(255, 255, 255))
og.save(os.path.join(SITE, 'og.png'), optimize=True)
print('og.png', len(order), 'avatars:', ' '.join(order))
