#!/usr/bin/env python3
"""rebuilds every variant of the avatars in site/avatars from their source picture.

    pip install -r generator/requirements.txt vtracer opencv-python-headless
    python tools/build_gallery.py            # all
    python tools/build_gallery.py andy cal   # only these

per avatar it reads the upscale (upscale.jpg or upscale.png) and writes
square.png, circle.png, cutout.png (1024 px), vector.svg and vector_cutout.svg,
then updates the colour and svg sizes in site/data.json.
"""
import os, sys, json
HERE = os.path.dirname(os.path.abspath(__file__)); SITE = os.path.join(HERE, '..', 'site')
os.environ.setdefault('U2NET_HOME', os.path.join(HERE, '..', 'generator', 'models'))
import numpy as np
from PIL import Image, ImageDraw
from rembg import remove, new_session
from scipy import ndimage
import cv2
import vtracer

# tinted lenses that hang over the background: a point inside that part of the lens (1024 px space)
TINT = {'andy': [(770, 690)]}
# upscales that came out with a pale rim around the head: pull the cut-out edge in by this many pixels
SHRINK = {}
# pictures made from the game's round file: the background fades lighter towards the rim, so patches of it can stay
# between hair strands at the edge. for these, everything in the background's own tint that connects to the outside is opened
OPEN = {'lori', 'dwnply'}
sess = new_session('birefnet-general')

def crop_circle(im):
    a = np.asarray(im.convert('RGB')).astype(np.int16)
    lit = a.max(axis=2) > 46
    cols = np.where(lit.mean(axis=0) > 0.04)[0]; rows = np.where(lit.mean(axis=1) > 0.04)[0]
    if len(cols) < 20: return im
    x0, x1, y0, y1 = cols[0], cols[-1] + 1, rows[0], rows[-1] + 1
    cx, cy, r = (x0 + x1) / 2, (y0 + y1) / 2, max(x1 - x0, y1 - y0) / 2 - 1
    return im.crop(tuple(int(round(v)) for v in (cx - r, cy - r, cx + r, cy + r)))

def bg_colour(im):
    a = np.asarray(im.convert('RGB')); h, w = a.shape[:2]
    yy, xx = np.mgrid[0:h, 0:w]; rr = np.hypot(xx - w / 2, yy - h / 2) / (w / 2)
    return tuple(int(v) for v in np.median(a[(rr > 0.88) & (rr < 0.95)], axis=0))

def disc_mask(S):
    m = Image.new('L', (S * 2, S * 2), 0); ImageDraw.Draw(m).ellipse((0, 0, S * 2 - 1, S * 2 - 1), fill=255)
    return m.resize((S, S), Image.LANCZOS)

def cutout(im, col, tint_seeds=(), shrink=0, open_edge=False):
    """head on transparent. birefnet finds the head, then a colour key opens every place where the
    flat background still shows inside it (earring holes, clear lenses, gaps in the hair)."""
    rgb = np.asarray(im.convert('RGB')).copy()
    cut = remove(im, session=sess, post_process_mask=False)
    al = np.asarray(cut.split()[3]).copy()
    # close holes the matting model punched by mistake (teeth, white hats)
    solid = Image.fromarray(((al > 100) * 255).astype(np.uint8))
    pad = Image.new('L', (solid.width + 2, solid.height + 2), 0); pad.paste(solid, (1, 1)); ImageDraw.floodfill(pad, (0, 0), 128)
    al[np.asarray(pad.crop((1, 1, solid.width + 1, solid.height + 1))) == 0] = 255
    # colour key: connected patches of plain background colour inside the head become transparent
    dist = np.sqrt(((rgb.astype(np.float32) - np.array(col, np.float32)) ** 2).sum(2))
    lab, n = ndimage.label((dist < 26) & (al > 128))
    if n:
        idx = np.arange(1, n + 1)
        size = ndimage.sum(np.ones_like(dist), lab, idx); mean = ndimage.mean(dist, lab, idx)
        ok = np.zeros(n + 1, bool); ok[1:] = (size >= 70) & (mean < 15)
        key = ndimage.binary_dilation(ok[lab], iterations=3)
        ramp = np.clip((dist - 12) / 26, 0, 1) * 255
        al = np.where(key, np.minimum(al, ramp), al).astype(np.uint8)
    if open_edge:
        # same tint as the background (lightness may differ), reachable from outside the head without crossing the head
        lab3 = cv2.cvtColor(rgb, cv2.COLOR_RGB2LAB).astype(np.float32); c0 = cv2.cvtColor(np.uint8([[list(col)]]), cv2.COLOR_RGB2LAB)[0, 0].astype(np.float32)
        tint = (np.abs(lab3[..., 1] - c0[1]) < 6) & (np.abs(lab3[..., 2] - c0[2]) < 7) & (lab3[..., 0] > c0[0] - 30)
        reach = ndimage.binary_propagation(tint & (al < 128), mask=tint)
        gone = ndimage.binary_dilation(reach & (al >= 128), iterations=2)
        al = np.where(gone, 0, al).astype(np.uint8)
        al = np.minimum(al, ndimage.gaussian_filter(np.where(gone, 0, 255).astype(np.float32), 1.2).astype(np.uint8))
        # and drop the loose specks this can leave behind
        lab2, n2 = ndimage.label(al > 60)
        if n2 > 1: al[lab2 != (np.argmax(ndimage.sum(np.ones(al.shape), lab2, np.arange(1, n2 + 1))) + 1)] = 0
    al = al.astype(np.float32)
    # tinted glass over the background: take the background out, keep the tint half see-through
    b = np.array(col, np.float32)
    for sx, sy in tint_seeds:
        ref = rgb[sy - 3:sy + 4, sx - 3:sx + 4].reshape(-1, 3).mean(0)
        l2, _ = ndimage.label(np.sqrt(((rgb.astype(np.float32) - ref) ** 2).sum(2)) < 30)
        reg = ndimage.binary_dilation(l2 == l2[sy, sx], iterations=2) & (al > 100)
        c = rgb[reg].astype(np.float32)
        k = np.clip((c / b).min(1) * 0.97, 0, 0.92)[:, None]
        a2 = 1 - k
        rgb[reg] = np.clip((c - k * b) / a2, 0, 255).astype(np.uint8)
        al[reg] = np.minimum(al[reg], a2[:, 0] * 255)
    if shrink:
        # drop loose specks, then pull the edge in and soften it again
        lab, n = ndimage.label(al > 60)
        if n > 1: al[lab != (np.argmax(ndimage.sum(np.ones_like(al), lab, np.arange(1, n + 1))) + 1)] = 0
        al = ndimage.gaussian_filter(ndimage.grey_erosion(al, size=(2 * shrink + 1, 2 * shrink + 1)), 1.0)
    al = (al * np.asarray(disc_mask(im.width)).astype(np.float32) / 255).astype(np.uint8)
    return Image.fromarray(np.dstack([rgb, al]), 'RGBA')

def trace(img, out):
    """svg tracing: flatten the shading first (mean shift) so the shapes come out clean, not blotchy"""
    tmp = out + '.png'
    if img.mode == 'RGBA':
        arr = np.asarray(img); ms = cv2.pyrMeanShiftFiltering(cv2.cvtColor(arr[..., :3], cv2.COLOR_RGB2BGR), 10, 16)
        cv2.imwrite(tmp, np.dstack([ms, ((arr[..., 3] > 90) * 255).astype(np.uint8)]))
    else:
        cv2.imwrite(tmp, cv2.pyrMeanShiftFiltering(cv2.cvtColor(np.asarray(img), cv2.COLOR_RGB2BGR), 10, 16))
    vtracer.convert_file(tmp, out, vtracer.Config(hierarchical='stacked', mode='spline', filter_speckle=10, color_precision=8, layer_difference=8, corner_threshold=80, length_threshold=5, max_iterations=10, splice_threshold=45, path_precision=2))
    os.remove(tmp)
    t = open(out).read().replace('width="1024" height="1024">', 'width="1024" height="1024" viewBox="0 0 1024 1024">', 1)
    open(out, 'w').write(t)

def main():
    only = set(sys.argv[1:])
    path = os.path.join(SITE, 'data.json'); data = json.load(open(path, encoding='utf8'))
    for a in data['avatars']:
        if only and a['id'] not in only: continue
        d = os.path.join(SITE, 'avatars', a['id'])
        src = os.path.join(d, a['files']['upscale'])
        im = crop_circle(Image.open(src).convert('RGB')).resize((1024, 1024), Image.LANCZOS)
        col = bg_colour(im); a['bg'] = '#%02x%02x%02x' % col
        cut = cutout(im, col, TINT.get(a['id'], ()), SHRINK.get(a['id'], 0), a['id'] in OPEN)
        # every variant is the cut-out head on one flat colour: no vignette, no ring from the source
        flat = Image.new('RGB', (1024, 1024), col); flat.paste(cut.convert('RGB'), (0, 0), cut.split()[3])
        circ = flat.convert('RGBA'); circ.putalpha(disc_mask(1024))
        flat.save(os.path.join(d, 'square.png')); circ.save(os.path.join(d, 'circle.png')); cut.save(os.path.join(d, 'cutout.png'))
        trace(flat, os.path.join(d, 'vector.svg')); trace(cut, os.path.join(d, 'vector_cutout.svg'))
        a['svg_kb'] = round(os.path.getsize(os.path.join(d, 'vector.svg')) / 1024); a['svg_cutout_kb'] = round(os.path.getsize(os.path.join(d, 'vector_cutout.svg')) / 1024)
        print(a['id'], a['bg'], a['svg_kb'], 'kb svg', flush=True)
    json.dump(data, open(path, 'w', encoding='utf8'), indent=1, ensure_ascii=False)

if __name__ == '__main__':
    main()
