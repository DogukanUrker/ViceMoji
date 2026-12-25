# vicemoji

the memoji-style contact avatars from GTA VI's in-game phone, in every format.

**site:** https://vicemoji.dogukanurker.com

![the avatars](site/og.png)

## what is on the site

- **16 avatars**, each as a square, a circle with transparent corners, a cut-out head, on any background colour you pick, as svg, as the big upscale, and as the original 128 px game file where a copy exists. every avatar has its own link, and every format can be downloaded for all of them at once as a zip.
- **a wallpaper maker** at `/wallpaper`: pick a few avatars, a layout and a size, and download a phone or desktop wallpaper in their colours.
- **every contact picture in the game files**: all 82 `contact_*` textures as a wall of square tiles, with the round picture and the real 128 × 128 game file one tap away. the upscales are made here (`tools/build_contacts.py`): fine detail like faces and small text is partly the model's guess. the game stores the pictures round, so in the square version the round middle is the game's picture and the four corners are painted by an image model (`tools/square_contacts.py`).
- **the phone's wallpapers** at `/wallpapers`: the 26 home screen backgrounds of the in-game phone (`phone_home_background_*`), as the game stores them (512 × 1024 png) and upscaled here to 1024 × 2048 (`tools/build_wallpapers.py`): in the upscale, fine detail is partly the model's guess. one tap to download, or all at once as a zip.
- **the emojis** at `/emojis`: 134 emojis from the game files, stored there at 64 × 64. upscaled here to 1024 px and traced to svg (`tools/build_emojis.py`), one by one or as zips: png, svg, game files, Discord and Slack, Telegram, stickers.
- **the icons** at `/icons`: 511 map, mission and app icons from the game files in every style (map, outline, robbery, four mission colours: 1059 files), traced to svg (`tools/build_icons.py`), one by one or as zips.
- **make yours** at `/prompts`: two prompts for ChatGPT and Gemini that turn a photo of you into an avatar in this style, one with an avatar from here as the style picture.
- **the phone** at `/phone`: the contacts app of the in-game phone, rebuilt from screenshots of the game, with every contact picture in it.
- **a call screen maker** at `/call`: the game's call screen with any name, picture and wallpaper, as a png.
- **a generator (experimental)**: make your own avatar in the same style. it needs a gpu, so it only runs locally. see below.

the game stores these pictures at only 128 × 128 (`original.png`). every big version is an upscale (`upscale.jpg` from @SourceVI, `upscale.png` made here). names come from the game's file names where they are known, the rest are matched by look or by players. if a name is wrong, open an issue.

## use the pictures in your own thing

everything on the site is a plain file, so it works as a small free api. no key, no limit beyond being nice.

```
https://vicemoji.dogukanurker.com/data.json
```

gives `avatars` (id, label, background colour, file names), `contacts` (the 82 game texture names) `wallpapers` (the 26 game texture names) and `emojis` (id, name, group). from there:

| what | address |
|---|---|
| avatar, 1024 px | `/avatars/<id>/square.png`, `circle.png`, `cutout.png` |
| avatar, small | `/avatars/<id>/thumb.webp` (400 px), `thumb_cutout.webp` |
| avatar, vector | `/avatars/<id>/vector.svg`, `vector_cutout.svg` |
| avatar, game file | `/avatars/<id>/original.png` (128 px, only where `files.original` is set) |
| contact, square | `/contacts/sq/<name>.webp` (1024 px), `/contacts/sq/thumb/<name>.webp` (480 px) |
| contact, round | `/contacts/up/<name>.webp` (1024 px), `/contacts/up/thumb/<name>.webp` (384 px) |
| contact, game file | `/contacts/<name>.png` (128 px) |
| phone wallpaper, upscaled | `/wallpapers/img/up/<name>.webp` (1024 × 2048) |
| phone wallpaper, game file | `/wallpapers/img/<name>.png` (512 × 1024), `/wallpapers/img/thumb/<name>.webp` (384 px wide) |
| emoji | `/emojis/img/up/<id>.webp` (1024 px), `/emojis/img/thumb/<id>.webp` (192 px), `/emojis/img/svg/<id>.svg` |
| emoji, game file | `/emojis/img/game/<id>.png` (64 px) |
| icon | `/icons/svg/<file>.svg`, game file `/icons/game/<file>.png`. the list with ids, groups and styles is `/icons/icons.json` |
| a page per picture | `/<id>`, `/contact/<name without contact_>` `/wallpapers/<number, or jason / lucia>` and `/emojis/<id>` |

example, a discord bot that posts Lucia: `https://vicemoji.dogukanurker.com/avatars/lucia/circle.png`.

the pictures belong to Rockstar Games. this is a fan project, so keep it to fan use.

## run it

the site is plain html, no build step.

```
node generator/server.mjs      # http://localhost:1124
```

or open `site/` with any static file server.

## deploy

it is a static site. on vercel: add new project, import this repo, keep every setting as it is (`vercel.json` already says no build and serves `site/`), deploy. any other static host works too: publish the `site/` folder.

## the generator

still in development. results are hit and miss.

how it works: your picks become a text prompt, two of the official avatars are passed along as style references, and an image model (FLUX.3 Image Klein through [stable-diffusion.cpp](https://github.com/leejet/stable-diffusion.cpp)) draws a new character. then the head is cut out and placed on a flat circle in the colour you picked, so the background can still be changed afterwards.

on an rtx 3060 (12 gb) one avatar takes about two minutes.

setup:

1. get the model files: `flux3-image-klein-Q8_0.gguf` ([gguf](https://huggingface.co/DogukanUrker/FLUX.3-Image-Klein-GGUF)), `Qwen3VL-4B-Instruct-Q8_0.gguf` and the FLUX.2 `ae.safetensors`. mind the model's own licence.
2. have `sd-cli` from stable-diffusion.cpp, as a binary or in a docker image.
3. `pip install -r generator/requirements.txt` (the cutout step, cpu is fine).
4. `cp generator/config.example.env generator/.env` and fill in the paths.
5. `node generator/server.mjs`, then open `/generator/`.

the public site has no gpu, so there the generator page only shows the options and this explanation.

## rebuild the gallery pictures

```
pip install -r generator/requirements.txt vtracer opencv-python-headless
python tools/build_gallery.py          # or: python tools/build_gallery.py andy cal
```

per avatar it cuts the head out, writes the square, circle and cutout pngs, and traces the two svg files.

then the small pictures, the share images and the page per avatar (`/lucia`, `/jason`, ...):

```
python tools/build_pages.py /path/to/Inter-variable.ttf
```

run it again after every change to `site/index.html` or `site/data.json`: the avatar pages are copies of the landing page with their own title and share tags.

## layout

```
site/                 the website (what vercel serves)
  index.html          the gallery
  data.json           the list of avatars, contact pictures and wallpapers
  avatars/ contacts/ wallpapers/   the pictures
  generator/          the generator page, its options and the prompt builder
generator/            the local server: queue, image model call, cutout
tools/                build_gallery.py
```

## licence and credits

the code is Apache 2.0 (see `LICENSE`). that covers the code only.

the pictures show characters and artwork from Grand Theft Auto VI and belong to Rockstar Games / Take-Two. this is a fan project, not affiliated with or endorsed by them. see `NOTICE` for where each picture comes from: the 1000 px versions are fan upscales by [@SourceVI](https://x.com/SourceVI/status/2131827980569583641), the 128 px game textures were extracted by [GTA VI Explorer](https://six.mics.dev/phone-pictures).
