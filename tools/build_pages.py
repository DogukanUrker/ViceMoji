#!/usr/bin/env python3
"""builds what the per-avatar pages need, from site/data.json and site/index.html:

  site/avatars/<id>/thumb.webp          small square for the grid
  site/avatars/<id>/thumb_cutout.webp   small cut-out head for the grid
  site/avatars/<id>/thumb_wall.webp     800 px cut-out head for the wall
  site/avatars/<id>/og.jpg              share image for /<id>
  site/<id>.html                        the landing page with that avatar's title and share tags
  site/contact/<name>.html              the same for every contact picture, with site/contacts/up/og/<name>.jpg
  site/wallpapers/<short name>.html     a copy of site/wallpapers/index.html for every phone wallpaper, with
                                        site/wallpapers/img/og/<name>.jpg, and site/wallpapers/og.jpg for the page itself
  site/emojis/<name>.html               a copy of site/emojis/index.html for every emoji, with
                                        site/emojis/img/og/<name>.jpg, and site/emojis/og.jpg for the page itself
  site/sitemap.xml, site/robots.txt     every page, for search engines

    python tools/build_pages.py /path/to/Inter-variable.ttf [ids...]

run it again after every change to site/index.html, site/wallpapers/index.html, site/emojis/index.html or data.json.
needs pillow and the Inter variable font (https://github.com/rsms/inter, OFL).
"""
import os, re, sys, json, html
from PIL import Image, ImageDraw, ImageFont

SITE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'site')
URL = 'https://vicemoji.dogukanurker.com'
FONT = sys.argv[1] if len(sys.argv) > 1 else os.environ.get('VICEMOJI_FONT', 'Inter.ttf')
ONLY = set(sys.argv[2:])
THUMB = 400

def font(size, wght):
    f = ImageFont.truetype(FONT, size); vals = []
    for a in f.get_variation_axes():
        n = a['name'] if isinstance(a['name'], str) else a['name'].decode()
        vals.append(wght if 'eight' in n else a['maximum'] if 'ptical' in n else a['default'])
    f.set_variation_by_axes(vals); return f

def short(label):
    return label.split(' (')[0]

def thumbs(a, d):
    Image.open(os.path.join(d, 'square.png')).convert('RGB').resize((THUMB, THUMB), Image.LANCZOS).save(os.path.join(d, 'thumb.webp'), quality=86, method=6)
    Image.open(os.path.join(d, 'cutout.png')).convert('RGBA').resize((THUMB, THUMB), Image.LANCZOS).save(os.path.join(d, 'thumb_cutout.webp'), quality=86, method=6)
    big = os.path.join(d, 'hd.webp') if os.path.exists(os.path.join(d, 'hd.webp')) else os.path.join(d, 'cutout.png')
    Image.open(big).convert('RGBA').resize((800, 800), Image.LANCZOS).save(os.path.join(d, 'thumb_wall.webp'), quality=86, method=6)

def og(a, d):
    # the avatar's own colour edge to edge, the head big on the right, the name big on the left. no boxes
    W, H = 1200, 630
    bg = tuple(int(a['bg'][i:i + 2], 16) for i in (1, 3, 5))
    im = Image.new('RGB', (W, H), bg); dr = ImageDraw.Draw(im)
    head = Image.open(os.path.join(d, 'cutout.png')).convert('RGBA')
    box = head.getchannel('A').point(lambda v: 255 if v > 24 else 0).getbbox(); head = head.crop(box)
    k = min(590 / head.height, 640 / head.width); head = head.resize((round(head.width * k), round(head.height * k)), Image.LANCZOS)
    hx = W - 40 - head.width; im.paste(head, (hx, (H - head.height) // 2), head)
    name = short(a['label']); room = hx - 64 - 24; size = 190
    while size > 70 and font(size, 900).getlength(name) > room: size -= 4
    dr.text((60, 360), name, font=font(size, 900), fill=(0, 0, 0), anchor='ls')
    dr.text((64, 430), 'vicemoji', font=font(54, 800), fill=(0, 0, 0), anchor='ls')
    dr.text((64, 566), 'square · circle · cutout · svg', font=font(30, 600), fill=(0, 0, 0), anchor='ls')
    im.save(os.path.join(d, 'og.jpg'), quality=90, optimize=True, subsampling=0)

def meta(shell, title, desc, alt, image, url):
    s = shell; t = html.escape(title, quote=True); desc = html.escape(desc, quote=True); alt = html.escape(alt, quote=True)
    def sub(pattern, value):
        nonlocal s
        s, n = re.subn(pattern, lambda m: m.group(1) + value + m.group(2), s, count=1)
        assert n == 1, pattern
    s, n = re.subn(r'<title>.*?</title>', lambda m: f'<title>{t}</title>', s, count=1); assert n == 1
    sub(r'(<meta name="description" content=")[^"]*(")', desc)
    sub(r'(<meta property="og:title" content=")[^"]*(")', t)
    sub(r'(<meta property="og:description" content=")[^"]*(")', desc)
    sub(r'(<meta property="og:image" content=")[^"]*(")', image)
    sub(r'(<meta property="og:url" content=")[^"]*(")', url)
    sub(r'(<link rel="canonical" href=")[^"]*(")', url)
    sub(r'(<meta name="twitter:title" content=")[^"]*(")', t)
    sub(r'(<meta name="twitter:description" content=")[^"]*(")', desc)
    sub(r'(<meta name="twitter:image:alt" content=")[^"]*(")', alt)
    sub(r'(<meta name="twitter:image" content=")[^"]*(")', image)
    return s

def contact_og(n, name, out):
    # the round picture on black, the name big next to it
    W, H = 1200, 630
    im = Image.new('RGB', (W, H), (0, 0, 0)); dr = ImageDraw.Draw(im)
    ph = Image.open(os.path.join(SITE, 'contacts', 'up', n + '.webp')).convert('RGBA').resize((540, 540), Image.LANCZOS)
    im.paste(ph, (W - 45 - 540, 45), ph)
    room = W - 45 - 540 - 64 - 30; size = 170
    while size > 60 and font(size, 900).getlength(name) > room: size -= 4
    dr.text((60, 350), name, font=font(size, 900), fill=(255, 255, 255), anchor='ls')
    dr.text((64, 420), 'vicemoji', font=font(54, 800), fill=(255, 255, 255), anchor='ls')
    dr.text((64, 566), 'contact picture · square · round · original', font=font(30, 600), fill=(150, 150, 150), anchor='ls')
    im.save(out, quality=88, optimize=True)

def page(a, shell):
    name = short(a['label'])
    s = meta(shell, f'{name} · vicemoji', f"{a['label']}'s contact avatar from GTA VI's in-game phone. square, circle, transparent cutout, any background colour and svg. free to download.",
             f"{name}'s cartoon contact avatar next to the name", f"{URL}/avatars/{a['id']}/og.jpg", f"{URL}/{a['id']}")
    open(os.path.join(SITE, a['id'] + '.html'), 'w', encoding='utf8').write(s)

def contact_page(n, info, shell):
    key = n.replace('contact_', ''); name = (info or {}).get('name') or key
    os.makedirs(os.path.join(SITE, 'contact'), exist_ok=True); os.makedirs(os.path.join(SITE, 'contacts', 'up', 'og'), exist_ok=True)
    og_file = os.path.join(SITE, 'contacts', 'up', 'og', n + '.jpg')
    contact_og(n, name, og_file)
    s = meta(shell, f'{name} · vicemoji', f"{name}'s contact picture from GTA VI's in-game phone: square or round at 1024 px, and the original 128 px game file. free to download.",
             f"{name}'s round contact picture next to the name", f"{URL}/contacts/up/og/{n}.jpg", f"{URL}/contact/{key}")
    open(os.path.join(SITE, 'contact', key + '.html'), 'w', encoding='utf8').write(s)

def wall_key(n):
    return re.sub(r'^([a-z]+)_\d+$', r'\1', n.replace('phone_home_background_', ''))

def wall_page(n, shell):
    # the wallpaper tall on the right, the way a phone shows it, the name big on black next to it
    key = wall_key(n); name = f'wallpaper {key}' if key[0].isdigit() else f"{key}'s wallpaper"
    d = os.path.join(SITE, 'wallpapers', 'img'); os.makedirs(os.path.join(d, 'og'), exist_ok=True)
    W, H = 1200, 630
    im = Image.new('RGB', (W, H), (0, 0, 0)); dr = ImageDraw.Draw(im)
    ph = Image.open(os.path.join(d, n + '.png')).convert('RGB').resize((295, 590), Image.LANCZOS)
    im.paste(ph, (W - 60 - 295, 20))
    room = W - 60 - 295 - 64 - 40; size = 170
    while size > 60 and font(size, 900).getlength(name) > room: size -= 4
    dr.text((60, 350), name, font=font(size, 900), fill=(255, 255, 255), anchor='ls')
    dr.text((64, 420), 'vicemoji', font=font(54, 800), fill=(255, 255, 255), anchor='ls')
    dr.text((64, 566), 'phone wallpaper · from the game files', font=font(30, 600), fill=(150, 150, 150), anchor='ls')
    im.save(os.path.join(d, 'og', n + '.jpg'), quality=88, optimize=True)
    s = meta(shell, f'{name} · vicemoji', f"{name} from GTA VI's in-game phone, the game file as it is: 512 × 1024 png. free to download.",
             f'{name} from the in-game phone next to its name', f'{URL}/wallpapers/img/og/{n}.jpg', f'{URL}/wallpapers/{key}')
    open(os.path.join(SITE, 'wallpapers', key + '.html'), 'w', encoding='utf8').write(s)

def walls_og(names):
    # the share picture of the wallpapers page: eight wallpapers side by side (each exactly 150 x 300), the word under them
    W, H = 1200, 630
    im = Image.new('RGB', (W, H), (0, 0, 0)); dr = ImageDraw.Draw(im)
    for i, n in enumerate(names[:8]):
        im.paste(Image.open(os.path.join(SITE, 'wallpapers', 'img', n + '.png')).convert('RGB').resize((150, 300), Image.LANCZOS), (i * 150, 0))
    f = font(196, 900); dr.text((W / 2, 300 + (H - 300) / 2 + 8), 'wallpapers', font=f, fill=(255, 255, 255), anchor='mm')
    im.save(os.path.join(SITE, 'wallpapers', 'og.jpg'), quality=88, optimize=True)

def emoji_page(e, shell):
    # the emoji big on the right, its name on black next to it
    n, name = e['id'], e['name']; d = os.path.join(SITE, 'emojis', 'img'); os.makedirs(os.path.join(d, 'og'), exist_ok=True)
    W, H = 1200, 630
    im = Image.new('RGB', (W, H), (0, 0, 0)); dr = ImageDraw.Draw(im)
    ph = Image.open(os.path.join(d, 'up', n + '.webp')).convert('RGBA').resize((480, 480), Image.LANCZOS)
    im.paste(ph, (W - 65 - 480, 75), ph)
    room = W - 65 - 480 - 64 - 30; size = 170
    while size > 50 and font(size, 900).getlength(name) > room: size -= 4
    dr.text((60, 350), name, font=font(size, 900), fill=(255, 255, 255), anchor='ls')
    dr.text((64, 420), 'vicemoji', font=font(54, 800), fill=(255, 255, 255), anchor='ls')
    dr.text((64, 566), 'emoji · png · svg · sticker', font=font(30, 600), fill=(150, 150, 150), anchor='ls')
    im.save(os.path.join(d, 'og', n + '.jpg'), quality=88, optimize=True)
    s = meta(shell, f'{name} emoji · vicemoji', f'the {name} emoji from GTA VI: png up to 1024 px, svg, sticker and the 64 px game file. free to download.',
             f'the {name} emoji from the game next to its name', f'{URL}/emojis/img/og/{n}.jpg', f'{URL}/emojis/{n}')
    open(os.path.join(SITE, 'emojis', n + '.html'), 'w', encoding='utf8').write(s)

def emojis_og(ids):
    # the share picture of the emojis page: two rows of eight, the word under them
    W, H = 1200, 630
    im = Image.new('RGB', (W, H), (0, 0, 0)); dr = ImageDraw.Draw(im)
    for i, n in enumerate(ids[:16]):
        e = Image.open(os.path.join(SITE, 'emojis', 'img', 'up', n + '.webp')).convert('RGBA').resize((122, 122), Image.LANCZOS)
        im.paste(e, (i % 8 * 145 + 32, i // 8 * 148 + 34), e)
    dr.text((W / 2, 330 + (H - 330) / 2 + 8), 'emojis', font=font(230, 900), fill=(255, 255, 255), anchor='mm')
    im.save(os.path.join(SITE, 'emojis', 'og.jpg'), quality=90, optimize=True)

def icons_og(names):
    # the share picture of the icons page: two rows of eight, the word under them
    W, H = 1200, 630
    im = Image.new('RGB', (W, H), (0, 0, 0)); dr = ImageDraw.Draw(im)
    for i, n in enumerate(names[:16]):
        e = Image.open(os.path.join(SITE, 'icons', 'png', n + '.png')).convert('RGBA').resize((122, 122), Image.LANCZOS)
        im.paste(e, (i % 8 * 145 + 32, i // 8 * 148 + 34), e)
    dr.text((W / 2, 330 + (H - 330) / 2 + 8), 'icons', font=font(230, 900), fill=(255, 255, 255), anchor='mm')
    im.save(os.path.join(SITE, 'icons', 'og.jpg'), quality=90, optimize=True)

data = json.load(open(os.path.join(SITE, 'data.json'), encoding='utf8'))
shell = open(os.path.join(SITE, 'index.html'), encoding='utf8').read()
for a in data['avatars']:
    if ONLY and a['id'] not in ONLY: continue
    d = os.path.join(SITE, 'avatars', a['id'])
    thumbs(a, d); og(a, d); page(a, shell)
    print(a['id'], 'ok')

if not ONLY:
    for n in data['contacts']: contact_page(n, (data.get('info') or {}).get(n), shell)
    print(len(data['contacts']), 'contact pages')
    wshell = open(os.path.join(SITE, 'wallpapers', 'index.html'), encoding='utf8').read()
    for n in data.get('wallpapers', []): wall_page(n, wshell)
    # the share picture shows the colourful ones: 01 to 06 are one design in six colours, so it takes 05 to 12
    numbered = [n for n in data.get('wallpapers', []) if re.search(r'background_\d', n)]
    if numbered: walls_og(numbered[4:12])
    print(len(data.get('wallpapers', [])), 'wallpaper pages')
    eshell = open(os.path.join(SITE, 'emojis', 'index.html'), encoding='utf8').read()
    for e in data.get('emojis', []): emoji_page(e, eshell)
    emojis_og(['joy', 'fire', 'swearing', 'devil_purple', 'intimacy_action03', 'mind_blown', 'sunglasses', 'cash_bag',
               'police_officer', 'clown', 'heart_broken', 'water_pistol', 'money', 'temperament_crack02', 'poop', 'party'])
    print(len(data.get('emojis', [])), 'emoji pages')
    if os.path.isdir(os.path.join(SITE, 'icons', 'png')):
        icons_og(['Special-GangOperation-Kingfishers-Yellow', 'LocationStore-Barber', 'Mission-CarMuscle-Pink', 'App-Taxi', 'Special-GangOperation-GuardiaBrothers-Yellow', 'LocationStore-Tattoo', 'App-SocialMedia', 'Mission-J-Purple',
                  'App-Payment', 'Special-GangOperation-FinalChapter-Yellow', 'Location-Helipad', 'Mission-L-Pink', 'LocationActivity-Golf', 'App-Weather', 'Special-GangOperation-LaPolillaNegra-Yellow', 'LocationStore-FoodPolloDiablo'])

# sitemap and robots, so search engines find every avatar page
if not ONLY:
    import datetime
    day = datetime.date.today().isoformat()
    urls = [URL + '/'] + [f"{URL}/{a['id']}" for a in data['avatars']] + [URL + '/wallpaper', URL + '/wallpapers', URL + '/emojis', URL + '/icons', URL + '/prompts', URL + '/phone', URL + '/call', URL + '/about', URL + '/generator'] + [f"{URL}/contact/{n.replace('contact_', '')}" for n in data['contacts']] + [f"{URL}/wallpapers/{wall_key(n)}" for n in data.get('wallpapers', [])] + [f"{URL}/emojis/{e['id']}" for e in data.get('emojis', [])]
    xml = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + ''.join(f'  <url><loc>{u}</loc><lastmod>{day}</lastmod></url>\n' for u in urls) + '</urlset>\n'
    open(os.path.join(SITE, 'sitemap.xml'), 'w', encoding='utf8').write(xml)
    open(os.path.join(SITE, 'robots.txt'), 'w', encoding='utf8').write(f'User-agent: *\nAllow: /\n\nSitemap: {URL}/sitemap.xml\n')
    print('sitemap.xml', len(urls), 'urls')
