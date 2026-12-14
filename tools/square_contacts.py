#!/usr/bin/env python3
"""makes a round contact picture square. the game stores these pictures round, so the four corners do not exist:
an image model paints them, and the round part is put back from the real picture afterwards.

  1. prep:    python tools/square_contacts.py prep <upscaled round picture> <reference.png>
              puts the round picture on a plain grey 1024 px square. this is the one reference picture for the model.
  2. paint:   run an image-edit model on the reference (FLUX.3 Klein here, 16 steps, cfg 1, about 80 s on an rtx 3060) with PROMPT
  3. finish:  python tools/square_contacts.py finish <upscaled round picture> <model output> <out.png>
              pulls the model's colours onto the picture's own (measured in a band just inside the rim, so no ring
              shows at the join) and puts the real round part back on top with a soft edge.

the result: the round middle is the game's picture, only the corners are painted. needs pillow and numpy.
"""
import sys, numpy as np
from PIL import Image, ImageDraw, ImageFilter

PROMPT = ('This round photo sits on a plain grey square. Paint the missing parts of the photo so that it fills the whole square: '
          'continue the background, the scenery and the clothes naturally into the four grey corners, with the same lighting, colours and style. '
          'Keep everything inside the round part exactly as it is. The result is one normal square photo with no grey, no circle outline, no border and no vignette.')
S = 1024

def disc(inset, blur):
    k = Image.new('L', (S * 2, S * 2), 0); ImageDraw.Draw(k).ellipse((2 * inset, 2 * inset, 2 * (S - inset), 2 * (S - inset)), fill=255)
    return k.resize((S, S), Image.LANCZOS).filter(ImageFilter.GaussianBlur(blur))

def prep(src, out):
    im = Image.open(src).convert('RGB').resize((S, S), Image.LANCZOS)
    Image.composite(im, Image.new('RGB', (S, S), (128, 128, 128)), disc(8, 2)).save(out)

def finish(src, gen, out):
    yy, xx = np.mgrid[0:S, 0:S]; rr = np.hypot(xx - (S - 1) / 2, yy - (S - 1) / 2); band = (rr > 400) & (rr < 492)
    a = np.asarray(Image.open(src).convert('RGB').resize((S, S), Image.LANCZOS)).astype(np.float32)
    g = np.asarray(Image.open(gen).convert('RGB').resize((S, S), Image.LANCZOS)).astype(np.float32)
    for c in range(3):
        ga, aa = g[..., c][band], a[..., c][band]; g[..., c] = (g[..., c] - ga.mean()) / (ga.std() + 1e-6) * aa.std() + aa.mean()
    Image.composite(Image.fromarray(a.astype(np.uint8)), Image.fromarray(g.clip(0, 255).astype(np.uint8)), disc(30, 10)).save(out)

if __name__ == '__main__':
    if len(sys.argv) > 1 and sys.argv[1] == 'prep': prep(*sys.argv[2:4])
    elif len(sys.argv) > 1 and sys.argv[1] == 'finish': finish(*sys.argv[2:5])
    else: print(__doc__)
