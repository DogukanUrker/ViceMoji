#!/usr/bin/env python3
"""puts the in-game phone's wallpapers on the site, from a folder with the game textures phone_home_background_*.png:

  site/wallpapers/img/<name>.png          the game file as it is (512 x 1024)
  site/wallpapers/img/thumb/<name>.webp   384 px wide, for the wall
  site/wallpapers/img/call/<name>.webp    the wallpaper as the call screen shows it (see below)
  site/data.json                          the list `wallpapers` (jason's and lucia's own first, then 01 to 24)

    python tools/build_wallpapers.py /path/to/folder

the game shows the wallpaper behind a call stretched to the screen, a little blurred and lightened. measured against
the official call screenshot (flattened to a straight-on view): blur about 2% of the width, a white veil of 22%.

run tools/build_pages.py after it: that one writes the page and the share picture of every wallpaper.
needs pillow.
"""
import os, re, sys, json, glob, shutil
from PIL import Image, ImageFilter

SITE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'site')
OUT = os.path.join(SITE, 'wallpapers', 'img')
os.makedirs(os.path.join(OUT, 'thumb'), exist_ok=True); os.makedirs(os.path.join(OUT, 'call'), exist_ok=True)
names = [os.path.basename(f)[:-4] for f in glob.glob(os.path.join(sys.argv[1], 'phone_home_background_*.png'))]
names.sort(key=lambda n: (bool(re.search(r'background_\d', n)), n))  # the ones named after a person first
for n in names:
    src = os.path.join(sys.argv[1], n + '.png')
    shutil.copyfile(src, os.path.join(OUT, n + '.png'))
    im = Image.open(src).convert('RGB')
    im.resize((384, round(384 * im.height / im.width)), Image.LANCZOS).save(os.path.join(OUT, 'thumb', n + '.webp'), quality=84, method=6)
    soft = Image.blend(im.filter(ImageFilter.GaussianBlur(im.width * 0.02)), Image.new('RGB', im.size, (255, 255, 255)), 0.22)
    soft.save(os.path.join(OUT, 'call', n + '.webp'), quality=88, method=6)
p = os.path.join(SITE, 'data.json'); data = json.load(open(p, encoding='utf8'))
old = json.dumps(data, ensure_ascii=False); data['wallpapers'] = names
raw = open(p, encoding='utf8').read()
indent = 1 if raw.startswith('{\n "') else 2 if raw.startswith('{\n  "') else None
json.dump(data, open(p, 'w', encoding='utf8'), ensure_ascii=False, indent=indent, separators=None if indent else (',', ':'))
print(len(names), 'wallpapers', names[:3], '...')
