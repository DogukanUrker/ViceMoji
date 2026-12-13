#!/usr/bin/env python3
"""the upscaled contact pictures (site/contacts/up). two steps around an upscaler of your choice:

    python tools/build_contacts.py prep site/contacts work/in     # 128 px circles -> plain rgb squares
    ... upscale work/in/*.png 8x into work/out/ (the ones on the site: SeedVR2 7B sharp through
        stable-diffusion.cpp, `sd-cli -M vid_upscale --upscale-factor 8 --vsr-temporal-chunk-size 1`) ...
    python tools/build_contacts.py post work/out site/contacts/up # 1024 px circles + small versions

needs pillow, numpy and scipy.
"""
import sys, glob, os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

def prep(src, dst):
    # the pixels under the transparent corners are junk, so they are filled from the nearest visible pixel
    from scipy import ndimage
    os.makedirs(dst, exist_ok=True)
    for f in sorted(glob.glob(os.path.join(src, '*.png'))):
        a = np.asarray(Image.open(f).convert('RGBA')); hide = a[..., 3] < 250
        idx = ndimage.distance_transform_edt(hide, return_distances=False, return_indices=True)
        rgb = a[..., :3][idx[0], idx[1]]
        soft = np.asarray(Image.fromarray(rgb).filter(ImageFilter.GaussianBlur(1.5)))
        Image.fromarray(np.where(hide[..., None], soft, rgb).astype(np.uint8)).save(os.path.join(dst, os.path.basename(f)))

def post(src, dst, S=1024, T=384):
    os.makedirs(os.path.join(dst, 'thumb'), exist_ok=True)
    big = Image.new('L', (S * 4, S * 4), 0); ImageDraw.Draw(big).ellipse((2, 2, S * 4 - 3, S * 4 - 3), fill=255); mask = big.resize((S, S), Image.LANCZOS)
    for f in sorted(glob.glob(os.path.join(src, '*.png'))):
        n = os.path.basename(f)[:-4]; im = Image.open(f).convert('RGB')
        if im.size != (S, S): im = im.resize((S, S), Image.LANCZOS)
        im.putalpha(mask); im.save(os.path.join(dst, n + '.webp'), quality=90, method=6)
        im.resize((T, T), Image.LANCZOS).save(os.path.join(dst, 'thumb', n + '.webp'), quality=84, method=6)

if len(sys.argv) != 4 or sys.argv[1] not in ('prep', 'post'): sys.exit(__doc__)
(prep if sys.argv[1] == 'prep' else post)(sys.argv[2], sys.argv[3])
print('done')
