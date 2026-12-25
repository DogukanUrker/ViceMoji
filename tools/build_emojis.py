#!/usr/bin/env python3
"""the emojis of the in-game phone (site/emojis/img). the game stores them at 64 x 64. steps around a 4x upscaler of your choice
(RealESRGAN_x4plus here), which runs twice:

    python tools/build_emojis.py prep1 work     # site/emojis/img/game/*.png -> work/a_*.png, sheets of emojis
        upscale every work/a_*.png 4x           -> work/a_*_x4.png
    python tools/build_emojis.py prep2 work     # -> work/b_*.png, smaller sheets at 256 px per emoji
        upscale every work/b_*.png 4x           -> work/b_*_x4.png
    python tools/build_emojis.py post work      # -> img/up/*.webp (1024 px), img/thumb/*.webp (192 px), img/svg/*.svg

an upscaler sees no transparency, so the colour of the edge is bled outwards first and the shape (the alpha) goes through on its own.
"""
import functools, glob, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage
IMG = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'site', 'emojis', 'img')
S, P = 64, 8; W = S + 2 * P
# the ids after the folder limit a run to those emojis (all three steps need the same list)
names = sys.argv[3:] or sorted(os.path.basename(f)[:-4] for f in glob.glob(os.path.join(IMG, 'game', '*.png')))

def cell(n):
    a = np.zeros((W, W, 4), np.uint8); a[P:-P, P:-P] = np.array(Image.open(os.path.join(IMG, 'game', n + '.png')).convert('RGBA'))
    i = ndimage.distance_transform_edt(a[..., 3] < 200, return_distances=False, return_indices=True)
    return Image.fromarray(a[..., :3][i[0], i[1]]), Image.fromarray(a[..., 3]).convert('RGB')

def sheets(kind, C, w, get, out):
    for s in range(0, len(names), C * C):
        part = names[s:s + C * C]; ims = {k: Image.new('RGB', (C * w, -(-len(part) // C) * w)) for k in ('rgb', 'al')}
        for k, n in enumerate(part):
            for key, im in zip(('rgb', 'al'), get(n)): ims[key].paste(im, (k % C * w, k // C * w))
        for key, im in ims.items(): im.save(os.path.join(out, f'{kind}_{key}{s // (C * C):02d}.png'))

@functools.lru_cache(maxsize=2)
def sheet(f): return Image.open(f).convert('RGB')

def cut(kind, C, w, n, out):
    s, k = divmod(names.index(n), C * C); b = (k % C * w, k // C * w, k % C * w + w, k // C * w + w)
    return tuple(sheet(os.path.join(out, f'{kind}_{key}{s:02d}_x4.png')).crop(b) for key in ('rgb', 'al'))

def edge(s, m):
    # emojis with one dark line all around (moods, buckme): the lowest shape has the inside's colour and would shine through around
    # that line as a hair line, so it gets an edge in the line's colour
    solid = m[..., 3] > 0; ring = solid & ~ndimage.binary_erosion(ndimage.binary_erosion(solid, iterations=2), iterations=3); c = m[ring][:, :3]
    if (c.max(1) < 80).mean() < .8: return s
    return s.replace('<path ', '<path stroke="#%02x%02x%02x" stroke-width="2" ' % tuple(int(v) for v in np.median(c, 0)), 1)

def main(step, out):
    os.makedirs(out, exist_ok=True)
    if step == 'prep1': return sheets('a', 8, W, cell, out)
    if step == 'prep2': return sheets('b', 4, W * 4, lambda n: cut('a', 8, W * 4, n, out), out)
    import vtracer
    for d in ('up', 'thumb', 'svg'): os.makedirs(os.path.join(IMG, d), exist_ok=True)
    k = P * 16
    for n in names:
        rgb, al = cut('b', 4, W * 16, n, out); box = (k, k, k + 1024, k + 1024)
        im = rgb.crop(box); a = np.asarray(al.crop(box).convert('L')).astype(float)
        # the upscale leaves small notches along the edge: smooth the shape, then make the edge sharp again
        # parts that are half clear in the game (the steam of the pie, the lines of the wave) keep their own alpha
        lo, hi = ndimage.minimum_filter(a, 9), ndimage.maximum_filter(a, 9); half = ndimage.binary_opening((lo > 25) & (hi < 235) & (hi - lo < 40), iterations=3)
        keep = ndimage.gaussian_filter(ndimage.binary_dilation(half, iterations=14).astype(float), 2) if half.sum() > 400 else 0
        if half.sum() > 400: print('half clear parts:', n, int(half.sum()))
        a = np.clip((ndimage.gaussian_filter(a, 6) - 127.5) * 6 + 127.5, 0, 255) * (1 - keep) + np.clip((a - 10) * 255 / 235, 0, 255) * keep
        im.putalpha(Image.fromarray(a.astype(np.uint8)))
        im.save(os.path.join(IMG, 'up', n + '.webp'), quality=92, method=6)
        im.resize((192, 192), Image.LANCZOS).save(os.path.join(IMG, 'thumb', n + '.webp'), quality=88, method=6)
        # the vector: a hard edge, traced from 512 px
        v = im.resize((512, 512), Image.LANCZOS); m = np.array(v); m[..., 3] = np.where(m[..., 3] > 127, 255, 0); tmp = os.path.join(out, 'v.png'); Image.fromarray(m).save(tmp)
        f = os.path.join(IMG, 'svg', n + '.svg')
        vtracer.convert_file(tmp, f, vtracer.Config(hierarchical='stacked', mode='spline', filter_speckle=6, color_precision=7, layer_difference=10, corner_threshold=70, length_threshold=4, splice_threshold=45, path_precision=1))
        s = open(f, encoding='utf8').read().replace('width="512" height="512"', 'viewBox="0 0 512 512"', 1)
        open(f, 'w', encoding='utf8').write(edge(s, m))
    print(len(names), 'emojis done')

main(sys.argv[1], sys.argv[2])
