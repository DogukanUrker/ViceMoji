#!/usr/bin/env python3
# generator/cut.py in.png out_prefix [#bgcolor]
# crop to the circle, cut the head out, write <prefix>_cut.png (transparent) and <prefix>.png (flat colour circle on black)
import sys, os
os.environ.setdefault('U2NET_HOME', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'models'))
import numpy as np
from PIL import Image, ImageDraw
from rembg import remove, new_session

def crop_circle(im):
    a = np.asarray(im.convert('RGB')).astype(np.int16)
    lit = a.max(axis=2) > 46
    cols = np.where(lit.mean(axis=0) > 0.04)[0]; rows = np.where(lit.mean(axis=1) > 0.04)[0]
    if len(cols) < 50 or len(rows) < 50: return im.resize((1024, 1024), Image.LANCZOS)
    x0, x1, y0, y1 = cols[0], cols[-1] + 1, rows[0], rows[-1] + 1
    cx, cy, r = (x0 + x1) / 2, (y0 + y1) / 2, max(x1 - x0, y1 - y0) / 2 - 2
    return im.crop(tuple(int(round(v)) for v in (cx - r, cy - r, cx + r, cy + r))).resize((1024, 1024), Image.LANCZOS)

def bg_colour(im):
    # the model's own circle colour: median of a thin ring near the edge
    a = np.asarray(im.convert('RGB')); h, w = a.shape[:2]
    yy, xx = np.mgrid[0:h, 0:w]; rr = np.hypot(xx - w / 2, yy - h / 2) / (w / 2)
    ring = a[(rr > 0.9) & (rr < 0.96)]
    return tuple(int(v) for v in np.median(ring, axis=0))

src, prefix = sys.argv[1], sys.argv[2]
im = crop_circle(Image.open(src).convert('RGB'))
sess = new_session(os.environ.get('CUT_MODEL', 'birefnet-general'))
cut = remove(im, session=sess, post_process_mask=False)
# fill holes inside the head (teeth, lenses and white hats sometimes get punched out)
al = np.asarray(cut.split()[3]).copy()
solid = Image.fromarray(((al > 100) * 255).astype(np.uint8)).convert('L')
pad = Image.new('L', (solid.width + 2, solid.height + 2), 0); pad.paste(solid, (1, 1))
ImageDraw.floodfill(pad, (0, 0), 128)
holes = np.asarray(pad.crop((1, 1, solid.width + 1, solid.height + 1))) == 0
al[holes] = 255
rgb = np.asarray(cut.convert('RGB')).copy(); src_rgb = np.asarray(im)
rgb[holes] = src_rgb[holes]
cut = Image.fromarray(np.dstack([rgb, al]), 'RGBA')
col = sys.argv[3] if len(sys.argv) > 3 and sys.argv[3] else '#%02x%02x%02x' % bg_colour(im)
cut.save(prefix + '_cut.png')
S = 1024 * 2
disc = Image.new('RGB', (S, S), (0, 0, 0)); ImageDraw.Draw(disc).ellipse((0, 0, S - 1, S - 1), fill=col)
disc = disc.resize((1024, 1024), Image.LANCZOS)
mask = Image.new('L', (S, S), 0); ImageDraw.Draw(mask).ellipse((0, 0, S - 1, S - 1), fill=255); mask = mask.resize((1024, 1024), Image.LANCZOS)
alpha = Image.fromarray((np.asarray(cut.split()[3]).astype(np.float32) * np.asarray(mask).astype(np.float32) / 255).astype(np.uint8))
disc.paste(cut.convert('RGB'), (0, 0), alpha)
disc.save(prefix + '.png')
print('ok', col)
