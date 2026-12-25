#!/usr/bin/env python3
"""the map and app icons of the game (site/icons). the game stores them at 64 x 64 (the apps 128 x 128). the list is site/icons/icons.json.

    python tools/build_icons.py prep work     # site/icons/game/*.png -> work/*.png, sheets of icons
        upscale every work/*.png 4x with RealESRGAN x4plus -> work/*_x4.png
    python tools/build_icons.py post work     # -> site/icons/svg/*.svg, and site/icons/up/*.webp for the few with shades
    python tools/build_icons.py packs work    # -> site/icons/packs/*.zip, after tools/icons_png.mjs made site/icons/png

map icons have two or three flat colours: every pixel of the upscale is set to the nearest of them, then the shapes are traced.
the pictures of the apps and the minigames have shades and texture, they stay pixels (512 px) next to a plain trace.
"""
import functools, io, json, os, sys
from concurrent.futures import ProcessPoolExecutor
import numpy as np
from PIL import Image
from scipy import ndimage
SITE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'site', 'icons')
C = 8
SHADES = ('app', 'icon')
files = [(f, s) for e in json.load(open(os.path.join(SITE, 'icons.json'), encoding='utf8')) for s, f in e['v'].items()]
game = lambda f: Image.open(os.path.join(SITE, 'game', f + '.png'))

def palette(f, style):
    # black, the light colour of the rim (or of the drawing), and the inside. the inside of a map icon is 85% solid in the game.
    # here it is fully solid, in the colour it has on the dark map
    c = {'full': {}, 'part': {}}
    for n, (r, g, b, a) in game(f).convert('RGBA').getcolors(1 << 16):
        if a > 249 and (max(r, g, b) > 120 or style == 'black' and max(r, g, b) > 60): c['full'][r, g, b] = c['full'].get((r, g, b), 0) + n
        elif 210 < a < 225: c['part'][r, g, b] = c['part'].get((r, g, b), 0) + n
    top = lambda d: max(d, key=d.get) if d and max(d.values()) > 24 else None; full, part = top(c['full']), top(c['part'])
    if style == 'outline': return np.array([(0, 0, 0), (255, 255, 255)], float)
    return np.array([(0, 0, 0), full or part or (255, 255, 255)] + ([tuple(v * .851 for v in part)] if part else []), float)

big = [x for x in files if game(x[0]).width == 128]; small = [x for x in files if x not in big]

def cell(f, style, S, P):
    W = S + 2 * P; a = np.zeros((W, W, 4), np.uint8); a[P:-P, P:-P] = np.array(game(f).convert('RGBA'))
    if style not in SHADES:
        k = a[..., 3:] / 255; return Image.fromarray((a[..., :3] * k).astype(np.uint8)), Image.fromarray((np.minimum(k[..., 0] / .85, 1) * 255).astype(np.uint8)).convert('RGB')
    i = ndimage.distance_transform_edt(a[..., 3] < 200, return_distances=False, return_indices=True)
    return Image.fromarray(a[..., :3][i[0], i[1]]), Image.fromarray(a[..., 3]).convert('RGB')

def prep(out):
    os.makedirs(out, exist_ok=True)
    for kind, L, S, P in (('s', small, 64, 8), ('b', big, 128, 16)):
        W = S + 2 * P
        for s in range(0, len(L), C * C):
            part = L[s:s + C * C]; ims = [Image.new('RGB', (C * W, -(-len(part) // C) * W)) for _ in 'ab']
            for k, (f, style) in enumerate(part):
                for im, c in zip(ims, cell(f, style, S, P)): im.paste(c, (k % C * W, k // C * W))
            for key, im in zip(('rgb', 'al'), ims): im.save(os.path.join(out, f'{kind}_{key}{s // (C * C):02d}.png'))

@functools.lru_cache(maxsize=4)
def sheet(p): return Image.open(p).convert('RGB')

def one(job):
    f, style, out = job; import vtracer
    kind, L, S, P = ('b', big, 128, 16) if (f, style) in big else ('s', small, 64, 8)
    s, k = divmod([x[0] for x in L].index(f), C * C); W = (S + 2 * P) * 4; x, y = k % C * W + P * 4, k // C * W + P * 4
    rgb, al = (sheet(os.path.join(out, f'{kind}_{key}{s:02d}_x4.png')).crop((x, y, x + S * 4, y + S * 4)) for key in ('rgb', 'al'))
    N = 1024; rgb = rgb.resize((N, N), Image.LANCZOS); a = np.asarray(al.convert('L').resize((N, N), Image.LANCZOS)).astype(float)
    pal = None if style in SHADES else palette(f, style)
    if pal is not None:
        c = ndimage.gaussian_filter(np.asarray(rgb).astype(float), (4, 4, 0))
        d = ((c[..., None, :] - pal) ** 2).sum(-1); k = d.argmin(-1)
        if len(pal) > 2:
            opened = lambda m, r: ndimage.binary_dilation(ndimage.binary_opening(m, iterations=r), iterations=2) & m
            if style != 'black':
                # the light colour is only the rim: one closed ring. light specks inside the picture belong to the fill
                lab, m = ndimage.label(k == 1); size = np.bincount(lab.ravel()); size[0] = 0; ring = lab == size.argmax()
                k[(k == 1) & ~ring] = 2
                # between the ring and the black line the blur passes the fill colour: hair lines and flecks of it on the ring go away
                thin = (k == 2) & ~opened(k == 2, 6) & ndimage.binary_dilation(ring, iterations=10) & ~ndimage.binary_dilation(ndimage.binary_erosion(k == 2, iterations=24), iterations=30); k[thin] = d[..., :2].argmin(-1)[thin]
                # bigger flecks: a patch of the fill colour that lies only within the outer line and the ring
                lab, m = ndimage.label(k == 2); deep = ndimage.maximum(ndimage.distance_transform_edt(np.pad(a > 127, 1))[1:-1, 1:-1], lab, range(1, m + 1))
                k[np.isin(lab, [q + 1 for q in range(m) if deep[q] < 84])] = 1
            else:
                thin = (k == 2) & ~opened(k == 2, 3); k[thin] = d[..., :2].argmin(-1)[thin]
        px = pal[k].astype(np.uint8)
        im = Image.fromarray(np.dstack([px, np.where(ndimage.gaussian_filter(a, 4) > 127, 255, 0).astype(np.uint8)]), 'RGBA')
    else:
        im = rgb.convert('RGB'); im.putalpha(Image.fromarray(np.clip((ndimage.gaussian_filter(a, 4) - 127.5) * 5 + 127.5, 0, 255).astype(np.uint8)))
        os.makedirs(os.path.join(SITE, 'up'), exist_ok=True); im.resize((512, 512), Image.LANCZOS).save(os.path.join(SITE, 'up', f + '.webp'), quality=92, method=6)
        m = np.array(im); m[..., 3] = np.where(m[..., 3] > 127, 255, 0); im = Image.fromarray(m, 'RGBA')
    t = os.path.join(out, f'trace_{f}.png'); im.save(t); o = os.path.join(SITE, 'svg', f + '.svg'); os.makedirs(os.path.dirname(o), exist_ok=True)
    cfg = dict(filter_speckle=12, color_precision=8, layer_difference=1) if pal is not None else dict(filter_speckle=10, color_precision=6, layer_difference=16)
    vtracer.convert_file(t, o, vtracer.Config(hierarchical='stacked', mode='spline', corner_threshold=60, length_threshold=8, splice_threshold=45, path_precision=0, **cfg)); os.remove(t)
    s = open(o, encoding='utf8').read(); s = s.replace(f'width="{N}" height="{N}"', f'width="{N}" height="{N}" viewBox="0 0 {N} {N}"', 1)
    # the lowest shape has the inside's colour and would shine through around the black line as a hair line: it gets a black edge
    if pal is not None: s = s.replace('<path ', '<path stroke="#000000" stroke-width="4" ', 1)
    open(o, 'w', encoding='utf8').write(s)

def packs(out):
    # the downloads: ready zips, a folder per group. png/ (512 px, drawn from the svgs with a browser, see tools/icons_png.mjs) is not published
    import zipfile
    os.makedirs(os.path.join(SITE, 'packs'), exist_ok=True); meta = []
    for key, name, info, d, ext in (('svg', 'svg', 'vector', 'svg', 'svg'), ('png', 'png', '512 px', 'png', 'png'), ('game-files', 'game files', 'png · 64', 'game', 'png')):
        p = os.path.join(SITE, 'packs', f'vicemoji-icons-{key}.zip')
        with zipfile.ZipFile(p, 'w', zipfile.ZIP_DEFLATED if ext == 'svg' else zipfile.ZIP_STORED) as z:
            for e in json.load(open(os.path.join(SITE, 'icons.json'), encoding='utf8')):
                for s, f in e['v'].items():
                    src, inside = os.path.join(SITE, d, f + '.' + ext), f"{e['group']}/{e['id']}{'-' + s if len(e['v']) > 1 else ''}.{ext}"
                    if key != 'png' or s in SHADES: z.write(src, inside); continue
                    # few colours, so a palette png is about seven times smaller and looks the same
                    b = io.BytesIO(); Image.open(src).convert('RGBA').quantize(64, method=Image.Quantize.FASTOCTREE).save(b, 'PNG', optimize=True); z.writestr(inside, b.getvalue())
        meta.append({'name': name, 'info': info, 'file': '/icons/packs/' + os.path.basename(p), 'mb': round(os.path.getsize(p) / 1e6, 1)}); print(meta[-1])
    json.dump(meta, open(os.path.join(SITE, 'packs.json'), 'w'), ensure_ascii=False)

if __name__ == '__main__':
    step, out = sys.argv[1:3]; only = set(sys.argv[3:])
    if step == 'prep': prep(out)
    elif step == 'packs': packs(out)
    else:
        jobs = [(f, s, out) for f, s in files if not only or f in only]
        with ProcessPoolExecutor(6) as ex: list(ex.map(one, jobs, chunksize=16))
        print(len(jobs), 'icons done')
