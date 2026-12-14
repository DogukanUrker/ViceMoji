#!/usr/bin/env python3
"""builds site/og.png, the share picture: the 16 avatars as tiles of colour in two rows,
each face in the middle of its tile, and the name big under them.

    python tools/build_og.py /path/to/Inter-variable.ttf

needs pillow and the Inter variable font (https://github.com/rsms/inter, OFL).
"""
import os, sys, json
from PIL import Image, ImageDraw, ImageFont

SITE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'site')
FONT = sys.argv[1] if len(sys.argv) > 1 else os.environ.get('VICEMOJI_FONT', 'Inter.ttf')
W, H, T = 1200, 630, 150  # eight tiles of 150 px per row

def font(size, wght):
    f = ImageFont.truetype(FONT, size); vals = []
    for a in f.get_variation_axes():
        n = a['name'] if isinstance(a['name'], str) else a['name'].decode()
        vals.append(wght if 'eight' in n else a['maximum'] if 'ptical' in n else a['default'])
    f.set_variation_by_axes(vals); return f

def head(a, size):
    # the head alone, cut to its own outline, so it can sit in the real middle of its tile
    d = os.path.join(SITE, 'avatars', a['id']); src = os.path.join(d, 'hd.webp')
    im = Image.open(src if os.path.exists(src) else os.path.join(d, 'cutout.png')).convert('RGBA')
    im = im.crop(im.getchannel('A').point(lambda v: 255 if v > 24 else 0).getbbox())
    k = size / max(im.size); return im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)

def word(dr, text, cx, mid, size, fill, track=-0.045):
    # mid: the middle of the letters' own height (the dots of i and j at the top, the tail of j at the bottom)
    f = font(size, 900); w = sum(f.getlength(c) for c in text) + track * size * (len(text) - 1); x = cx - w / 2
    top = min(f.getbbox(c, anchor='ls')[1] for c in text); bot = max(f.getbbox(c, anchor='ls')[3] for c in text); base = mid - (top + bot) / 2
    for c in text: dr.text((x, base), c, font=f, fill=fill, anchor='ls'); x += f.getlength(c) + track * size

avatars = json.load(open(os.path.join(SITE, 'data.json'), encoding='utf8'))['avatars']
og = Image.new('RGB', (W, H), (0, 0, 0)); dr = ImageDraw.Draw(og)
for i, a in enumerate(avatars[:16]):
    x, y = (i % 8) * T, (i // 8) * T
    dr.rectangle((x, y, x + T - 1, y + T - 1), fill=tuple(int(a['bg'][j:j + 2], 16) for j in (1, 3, 5)))
    h = head(a, 116); og.paste(h, (round(x + T / 2 - h.width / 2), round(y + T / 2 - h.height / 2)), h)
word(dr, 'vicemoji', W / 2, 2 * T + (H - 2 * T) / 2, 270, (255, 255, 255))
og.save(os.path.join(SITE, 'og.png'), optimize=True)
print('og.png', len(avatars), 'avatars')
