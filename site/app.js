// vicemoji gallery: a grid of faces, one sheet with every format, one set of controls for all.
const BG = ['#b38ede', '#a584eb', '#b299c3', '#bdb2f1', '#fc9bfc', '#f36da7', '#fca1c2', '#fdd069', '#8af9b9', '#d9ebd4', '#94d7e0', '#bde8f1', '#a8b6d7', '#acbce0', '#bbb5ae', '#ffffff', '#000000'];
const VIEWS = {
  square: ['square', 'the head on its own colour, full square.'],
  circle: ['circle', 'cut to a circle with transparent corners. good for profile pictures.'],
  cutout: ['cutout', 'only the head. the background is transparent.'],
  custom: ['custom bg', 'the head on any colour you pick.'],
  svg: ['svg', 'a traced vector. stays sharp at any size.'],
  upscale: ['upscale', ''],
  original: ['original', 'the real game file, 128 × 128. this is all the game stores.'],
};
const $ = (id) => document.getElementById(id);
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
const load = (src) => new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = no; im.src = src; });
const grab = async (src) => { const r = await fetch(src); if (!r.ok) throw new Error(src); return r.blob(); };
const short = (a) => a.label.split(' (')[0];
const dir = (a) => `/avatars/${a.id}/`;
function save(blob, name) {
  const u = URL.createObjectURL(blob), x = el('a'); x.href = u; x.download = name; document.body.append(x); x.click(); x.remove();
  setTimeout(() => URL.revokeObjectURL(u), 8000);
}
// draws a picture at any size, optionally on a colour and inside a circle
async function draw(src, S, colour, round) {
  const cv = document.createElement('canvas'); cv.width = cv.height = S; const g = cv.getContext('2d');
  g.imageSmoothingQuality = 'high';
  if (round) { g.beginPath(); g.arc(S / 2, S / 2, S / 2, 0, 7); g.clip(); }
  if (colour) { g.fillStyle = colour; g.fillRect(0, 0, S, S); }
  g.drawImage(await load(src), 0, 0, S, S);
  return new Promise((ok) => cv.toBlob(ok, 'image/png'));
}
// a button says what happened for a moment, then goes back to its label
function flash(b, text) { const old = b.dataset.label || b.textContent; b.dataset.label = old; b.textContent = text; clearTimeout(b._t); b._t = setTimeout(() => (b.textContent = b.dataset.label), 1400); }
const store = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch {} } };

// ---------- zip, stored without compression (png and jpg are already packed) ----------
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc32 = (u) => { let c = 0xffffffff; for (let i = 0; i < u.length; i++) c = CRC[(c ^ u[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
function zip(files) {
  const enc = new TextEncoder(), parts = [], central = []; let off = 0;
  const d = new Date(), date = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate(), time = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1);
  for (const f of files) {
    const n = enc.encode(f.name), crc = crc32(f.data), size = f.data.length;
    const h = new DataView(new ArrayBuffer(30));
    h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(10, time, true); h.setUint16(12, date, true);
    h.setUint32(14, crc, true); h.setUint32(18, size, true); h.setUint32(22, size, true); h.setUint16(26, n.length, true);
    parts.push(h.buffer, n, f.data);
    const c = new DataView(new ArrayBuffer(46));
    c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint16(12, time, true); c.setUint16(14, date, true);
    c.setUint32(16, crc, true); c.setUint32(20, size, true); c.setUint32(24, size, true); c.setUint16(28, n.length, true); c.setUint32(42, off, true);
    central.push(c.buffer, n); off += 30 + n.length + size;
  }
  const cs = central.reduce((s, b) => s + b.byteLength, 0), e = new DataView(new ArrayBuffer(22));
  e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, cs, true); e.setUint32(16, off, true);
  return new Blob([...parts, ...central, e.buffer], { type: 'application/zip' });
}

const lb = $('lb');
// the look: the avatars as tiles of colour edge to edge, and an opened avatar fills the screen on its colour
const WALL = true;
// the colour of the phone's status bar. browsers read it from different places: the theme-color tag, or the page's own
// background colour (newer ios safari). all of them are set, and '' gives the page back its black
const themeMeta = document.querySelector('meta[name="theme-color"]');
let strips = [];
const tint = (c) => {
  if (themeMeta) themeMeta.setAttribute('content', c || '#000000'); document.documentElement.style.backgroundColor = c; document.body.style.backgroundColor = c;
  // safari colours its bars from fixed elements along the top and the bottom edge, and only looks when one appears.
  // so a thin strip in the page colour is put in fresh at both edges each time: the top for the status bar,
  // the bottom for the bar with the address and the back and forward buttons
  for (const s of strips) s.remove(); strips = [];
  if (c) for (const edge of ['top', 'bottom']) { const s = document.createElement('div'); s.style.cssText = `position:fixed;${edge}:0;left:0;right:0;height:8px;background:${c};pointer-events:none`; document.getElementById('sheet').append(s); strips.push(s); }
};
const dark = (c) => { const n = parseInt(c.slice(1), 16); return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255 < 0.45; };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

fetch('/data.json').then((r) => r.json()).then((D) => {
  const A = D.avatars, TITLE = document.title;
  const lead = document.querySelector('p.lead'); lead.textContent = `the ${A.length} contact avatars from the in-game phone. tap one to get it in any format.`;

  // ---------- the grid and the controls for all of it ----------
  const grid = $('grid'), gmode = $('g-mode');
  let G = ['square', 'circle', 'cutout'].includes(store.get('vm-mode')) ? store.get('vm-mode') : 'square';
  const tiles = A.map((a, i) => {
    const t = el('a', 'tile'), ph = el('span', 'ph'), im = el('img'); t.href = '/' + a.id; t.style.setProperty('--c', a.bg);
    im.alt = a.label; im.loading = i < 8 ? 'eager' : 'lazy'; im.decoding = 'async'; im.width = im.height = 400;
    ph.append(im); t.append(ph, el('span', 'nm', a.label));
    t.onclick = (e) => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return; e.preventDefault(); open(i, true, true); };
    grid.append(t); return im;
  });
  function setMode(m) {
    G = m; store.set('vm-mode', m); grid.dataset.mode = m;
    tiles.forEach((im, i) => { const src = dir(A[i]) + (WALL ? (m === 'circle' ? 'thumb.webp' : 'thumb_wall.webp') : m === 'cutout' ? 'thumb_cutout.webp' : 'thumb.webp'); if (!im.src.endsWith(src)) im.src = src; });
    [...gmode.children].forEach((b) => b.classList.toggle('on', b.dataset.m === m));
  }
  [...gmode.children].forEach((b) => (b.onclick = () => setMode(b.dataset.m)));
  setMode(G);

  // where the head really sits in a cut-out picture (0..1), found once from the small picture
  const boxes = new Map();
  function headBox(a) {
    if (!boxes.has(a.id)) boxes.set(a.id, load(dir(a) + 'thumb_cutout.webp').then((im) => {
      const n = 100, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d', { willReadFrequently: true });
      x.drawImage(im, 0, 0, n, n); const d = x.getImageData(0, 0, n, n).data; let x0 = n, y0 = n, x1 = 0, y1 = 0;
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) if (d[(j * n + i) * 4 + 3] > 24) { if (i < x0) x0 = i; if (i > x1) x1 = i; if (j < y0) y0 = j; if (j > y1) y1 = j; }
      if (x1 < x0) return { cx: 0.5, cy: 0.5, w: 0.8, h: 0.8 };
      return { cx: (x0 + x1 + 1) / 2 / n, cy: (y0 + y1 + 1) / 2 / n, w: (x1 - x0 + 1) / n, h: (y1 - y0 + 1) / n };
    }).catch(() => ({ cx: 0.5, cy: 0.5, w: 0.8, h: 0.8 })));
    return boxes.get(a.id);
  }
  // the cut-out head on a colour, optionally inside a circle. above 1024 px the sharper 2048 px head is used
  async function compose(a, S, colour, round) {
    const im = await load(dir(a) + (S > 1024 && a.files.hd ? a.files.hd : 'cutout.png'));
    const cv = document.createElement('canvas'); cv.width = cv.height = S; const g = cv.getContext('2d'); g.imageSmoothingQuality = 'high';
    if (round) { g.beginPath(); g.arc(S / 2, S / 2, S / 2, 0, 7); g.clip(); }
    if (colour) { g.fillStyle = colour; g.fillRect(0, 0, S, S); }
    g.drawImage(im, 0, 0, S, S);
    return new Promise((ok) => cv.toBlob(ok, 'image/png'));
  }
  // the head alone, as big as fits, for emoji and stickers
  const WEBP = (() => { try { return document.createElement('canvas').toDataURL('image/webp').startsWith('data:image/webp'); } catch { return false; } })();
  async function drawHead(a, S, pad, type) {
    const [b, im] = await Promise.all([headBox(a), load(dir(a) + 'cutout.png')]), k = (S - 2 * pad) / Math.max(b.w, b.h);
    const cv = document.createElement('canvas'); cv.width = cv.height = S; const g = cv.getContext('2d'); g.imageSmoothingQuality = 'high';
    g.drawImage(im, S / 2 - b.cx * k, S / 2 - b.cy * k, k, k);
    return new Promise((ok) => cv.toBlob(ok, type, 0.92));
  }

  // download all: one zip per format, for the avatars and for the contact pictures
  const nOrig = A.filter((a) => a.files.original).length, nC = D.contacts.length;
  const per = (pick) => () => A.map((a) => [a, pick(a)]).filter((x) => x[1]).map(([a, [file, name]]) => [dir(a) + file, name]);
  const AVATAR_PACKS = [
    ['square', 'square', 'png · 1024', per((a) => ['square.png', `${a.id}-square.png`])],
    ['circle', 'circle', 'png · 1024', per((a) => ['circle.png', `${a.id}-circle.png`])],
    ['cutout', 'cutout', 'png · 1024', per((a) => ['cutout.png', `${a.id}-cutout.png`])],
    ['svg', 'svg', 'vector', per((a) => ['vector.svg', `${a.id}.svg`])],
    ['svg-head', 'svg, head only', 'vector', per((a) => ['vector_cutout.svg', `${a.id}-head.svg`])],
    ['upscale', 'upscale', 'as posted', per((a) => [a.files.upscale, `${a.id}-upscale.${a.files.upscale.split('.').pop()}`])],
    ['original', 'game files', `128 px · ${nOrig} of ${A.length}`, per((a) => (a.files.original ? [a.files.original, `${a.id}-original.png`] : null))],
  ];
  const CHAT_PACKS = [
    ['discord-emoji', 'discord emoji', 'png · 128', () => A.map((a) => [() => drawHead(a, 128, 2, 'image/png'), `vm_${a.id}.png`])],
    ['stickers', 'stickers', `${WEBP ? 'webp' : 'png'} · 512`, () => A.map((a) => [() => drawHead(a, 512, 16, WEBP ? 'image/webp' : 'image/png'), `${a.id}.${WEBP ? 'webp' : 'png'}`])],
  ];
  const CONTACT_PACKS = [
    ['contacts-square', 'square', `webp · 1024 · ${nC}`, () => D.contacts.map((n) => [`/contacts/sq/${n}.webp`, `${n}-square.webp`])],
    ['contacts-upscaled', 'round', `webp · 1024 · ${nC}`, () => D.contacts.map((n) => [`/contacts/up/${n}.webp`, `${n}.webp`])],
    ['contacts-original', 'game files', `png · 128 · ${nC}`, () => D.contacts.map((n) => [`/contacts/${n}.png`, `${n}.png`])],
  ];
  const menus = [];
  // groups: [[title or null, packs], ...]. an item is [url, name] or [function that makes the file, name]
  function zipMenu(btn, menu, groups) {
    const close = () => { menu.hidden = true; btn.setAttribute('aria-expanded', 'false'); }; menus.push([menu, close]);
    groups.forEach(([title, packs], g) => {
      if (g) menu.append(el('hr')); if (title) menu.append(el('small', '', title));
      for (const [key, label, info, list] of packs) {
        const b = el('button'); b.type = 'button'; b.append(label, el('span', '', info));
        b.onclick = async () => {
          close(); btn.disabled = true;
          try {
            const items = list(), files = [];
            for (const [from, name] of items) { btn.textContent = `packing ${files.length + 1} / ${items.length}`; const blob = typeof from === 'function' ? await from() : await grab(from); files.push({ name, data: new Uint8Array(await blob.arrayBuffer()) }); }
            save(zip(files), `vicemoji-${key}.zip`); btn.textContent = 'saved';
          } catch { btn.textContent = 'that did not work, try again'; }
          setTimeout(() => { btn.textContent = 'download all'; btn.disabled = false; }, 1600);
        };
        menu.append(b);
      }
    });
    btn.onclick = (e) => { e.stopPropagation(); const open = menu.hidden; for (const [, c] of menus) c(); if (open) { menu.hidden = false; btn.setAttribute('aria-expanded', 'true'); } };
  }
  zipMenu($('all-btn'), $('all-menu'), [[`the ${A.length} avatars`, AVATAR_PACKS], ['the heads, for chats', CHAT_PACKS], [`the ${nC} contact pictures`, CONTACT_PACKS]]);
  zipMenu($('call-btn'), $('call-menu'), [[null, CONTACT_PACKS]]);
  addEventListener('click', (e) => { for (const [m, c] of menus) if (!m.hidden && !m.contains(e.target)) c(); });

  // some contacts have both a photo and an avatar. each one points to the other
  const INFO = D.info || {}, cName = (n) => n.replace('contact_', '');
  const photoOf = (a) => (a.texture ? a.texture.replace(/_b$/, '') : null);
  const avatarOf = (n) => A.findIndex((a) => a.texture && (a.texture === n || photoOf(a) === n));
  const copyText = async (text) => {
    try { await navigator.clipboard.writeText(text); }
    catch { const t = el('textarea'); t.value = text; t.style.cssText = 'position:fixed;opacity:0'; document.body.append(t); t.select(); try { document.execCommand('copy'); } catch {} t.remove(); }
  };
  const swipe = (node, go) => {
    let sx = 0, sy = 0;
    node.addEventListener('touchstart', (e) => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
    node.addEventListener('touchend', (e) => { const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy; if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) go(dx < 0 ? 1 : -1); }, { passive: true });
  };

  // ---------- the sheet: one avatar, every format ----------
  const sheet = $('sheet'), pic = $('s-pic'), clip = pic.querySelector('.clip'), img = pic.querySelector('img'), fill = pic.querySelector('.fill');
  const views = $('s-views'), hint = $('s-hint'), custom = $('s-custom'), opt = $('s-opt'), act = sheet.querySelector('.act');
  const panel = sheet.querySelector('.panel');
  const bDl = $('s-dl'), bCopy = $('s-copy'), bShare = $('s-share'), bLink = $('s-link');
  const S = { i: -1, view: 'square', size: 2048, colour: '#ffffff', round: true, head: false };
  const canCopy = !!(navigator.clipboard && window.ClipboardItem);
  const canShare = (() => { try { return !!navigator.canShare && navigator.canShare({ files: [new File([new Blob(['x'], { type: 'image/png' })], 'a.png', { type: 'image/png' })] }); } catch { return false; } })();
  bCopy.hidden = !canCopy; bShare.hidden = !canShare;
  act.classList.toggle('two', canCopy !== canShare); act.classList.toggle('one', !canCopy && !canShare);

  // what the picture is right now: the preview, the file to save, and its name
  function current() {
    const a = A[S.i], p = dir(a), v = S.view, sized = (kind) => (S.size === 1024 ? grab(p + kind + '.png') : S.size > 1024 ? compose(a, S.size, kind === 'cutout' ? null : a.bg, kind === 'circle') : draw(p + kind + '.png', S.size));
    // square: on screen it is the cut-out head on the page, which already has the avatar's colour. it looks exactly like the
    // square file, but there is only one colour on screen, so nothing can lag behind when you step to the next avatar.
    // the head is the same picture the wall tile shows, so it is there at once. the download is still the real square file
    if (v === 'square') return { src: p + 'cutout.png', thumb: p + 'thumb_wall.webp', kind: 'png', name: `${a.id}-square-${S.size}.png`, file: () => sized(v), info: `${S.size} × ${S.size} png` };
    if (v === 'circle') return { src: p + 'circle.png', thumb: p + 'thumb.webp', roundThumb: true, kind: 'png', name: `${a.id}-circle-${S.size}.png`, file: () => sized(v), info: `${S.size} × ${S.size} png` };
    if (v === 'cutout') return { src: p + 'cutout.png', thumb: p + 'thumb_wall.webp', kind: 'png', name: `${a.id}-cutout-${S.size}.png`, file: () => sized(v), info: `${S.size} × ${S.size} png` };
    if (v === 'custom') return { src: p + 'cutout.png', thumb: p + 'thumb_wall.webp', fill: S.colour, round: S.round, kind: 'png', name: `${a.id}-${S.colour.slice(1)}-${S.round ? 'circle' : 'square'}-${S.size}.png`, file: () => compose(a, S.size, S.colour, S.round), info: `${S.size} × ${S.size} png` };
    if (v === 'svg') { const f = S.head ? 'vector_cutout.svg' : 'vector.svg'; return { src: p + f, kind: 'svg', name: `${a.id}${S.head ? '-head' : ''}.svg`, file: () => grab(p + f), png: () => draw(p + f, 1024), info: `${S.head ? a.svg_cutout_kb : a.svg_kb} kb` }; }
    if (v === 'upscale') { const f = a.files.upscale, ext = f.split('.').pop(); return { src: p + f, kind: ext, name: `${a.id}-upscale.${ext}`, file: () => grab(p + f), png: () => draw(p + f, a.upscale_px), info: `${a.upscale_px} × ${a.upscale_px} ${ext}` }; }
    return { src: p + a.files.original, px: true, kind: 'png', name: `${a.id}-original.png`, file: () => grab(p + a.files.original), info: '128 × 128 png' };
  }
  let token = 0, liveUrl = '', shown = '';
  // pictures that are loaded and decoded. such a picture appears in the same frame it is asked for
  const got = new Set();
  const ready = (src) => (got.has(src) ? null : load(src).then((im) => (im.decode ? im.decode().catch(() => {}) : 0)).then(() => { got.add(src); }, () => {}));
  // the name, the page colour, the phone's bars and the picture all switch together. so the first picture of the new view
  // is fetched before anything changes (normally it is there already, the neighbours are fetched ahead).
  // now = true paints at once, for a fresh open, where the flying head covers the wait
  function show(now) {
    const a = A[S.i], c = current(), mine = ++token, sizes = c.kind === 'png' && !c.px, real = sizes && S.size < 1024;
    const first = real ? c.thumb || c.src : c.thumb && !img.src.endsWith(c.src) ? c.thumb : c.src, wait = now ? null : ready(first);
    if (!wait) return paint(a, c, mine);
    let done = false; const go = () => { if (!done && mine === token) { done = true; paint(a, c, mine); } };
    wait.then(go); setTimeout(go, 450); // never hangs on a slow picture
  }
  function paint(a, c, mine) {
    $('s-name').textContent = a.label;
    [...views.children].forEach((b) => { b.hidden = b.dataset.v === 'original' && !a.files.original; b.classList.toggle('on', b.dataset.v === S.view); });
    hint.textContent = S.view === 'upscale' ? (a.upscale_by === 'here' ? 'the big source picture, upscaled here from the game file. every other format is built from it.' : 'the big source picture, a fan upscale by @SourceVI. every other format is built from it.') : VIEWS[S.view][1];
    // the picture: the small one at once, the full one when it has arrived
    fill.style.background = c.fill || 'none'; clip.className = 'clip' + (c.round ? ' round' : '');
    // in the wall the whole screen takes the colour of the format: black behind a circle or a cut-out head, the picked colour for custom
    if (WALL) { const page = S.view === 'circle' || S.view === 'cutout' || (S.view === 'custom' && S.round) || (S.view === 'svg' && S.head) ? '#000000' : S.view === 'custom' ? S.colour : a.bg; sheet.style.setProperty('--c', page); sheet.classList.toggle('dark', dark(page)); tint(page); }
    img.classList.toggle('px', !!c.px); img.alt = `${a.label}, ${VIEWS[S.view][0]}`;
    img.style.borderRadius = c.roundThumb ? '50%' : '0';
    // below 1024 px the preview is the very picture you would download, at its real size on screen
    const sizes = c.kind === 'png' && !c.px, real = sizes && S.size < 1024, key = a.id + '|' + S.view;
    clip.style.setProperty('--px', real ? S.size + 'px' : '100%');
    if (real) {
      if (shown !== key) img.src = c.thumb || c.src;
      c.file().then((blob) => { if (mine !== token) return; if (liveUrl) URL.revokeObjectURL(liveUrl); liveUrl = URL.createObjectURL(blob); img.style.borderRadius = '0'; img.src = liveUrl; }).catch(() => {});
    } else if (c.thumb && !img.src.endsWith(c.src)) { if (shown !== key) img.src = c.thumb; load(c.src).then(() => { if (mine === token) { img.style.borderRadius = '0'; img.src = c.src; } }).catch(() => {}); } else { img.style.borderRadius = '0'; img.src = c.src; }
    shown = key;
    // options for this format
    custom.hidden = S.view !== 'custom';
    if (S.view === 'custom') [...custom.querySelectorAll('i')].forEach((s) => s.classList.toggle('on', s.dataset.c === S.colour));
    opt.innerHTML = '';
    const seg = (items, value, set) => { const s = el('div', 'seg'); for (const [val, label] of items) { const b = el('button', val === value ? 'on' : '', label); b.type = 'button'; b.onclick = () => { set(val); show(); }; s.append(b); } return s; };
    if (sizes) opt.append(seg([...(a.files.hd ? [[2048, '2048']] : []), [1024, '1024'], [512, '512'], [256, '256']], S.size, (v) => (S.size = v)), el('span', '', 'px'));
    else if (S.view === 'svg') opt.append(seg([[false, 'with background'], [true, 'head only']], S.head, (v) => (S.head = v)), el('span', '', c.info));
    else opt.append(el('span', '', c.info));
    bDl.textContent = bDl.dataset.label = `download ${c.kind}`;
    // fetch ahead what a tap on next, back or another format would need first
    const small = S.view === 'circle' ? 'thumb.webp' : 'thumb_wall.webp';
    for (const d of [1, -1]) ready(dir(A[(S.i + d + A.length) % A.length]) + small);
    ready(dir(a) + 'thumb.webp'); ready(dir(a) + 'thumb_wall.webp');
  }
  for (const v of Object.keys(VIEWS)) { const b = el('button', '', VIEWS[v][0]); b.type = 'button'; b.dataset.v = v; b.onclick = () => { S.view = v; show(); }; views.append(b); }
  // custom background controls
  const picker = el('input'); picker.type = 'color'; picker.setAttribute('aria-label', 'any colour'); picker.oninput = () => { S.colour = picker.value; show(); };
  const roundBox = el('input'); roundBox.type = 'checkbox'; roundBox.onchange = () => { S.round = roundBox.checked; show(); };
  function swatches(a) {
    custom.innerHTML = '';
    for (const c of [...new Set([a.bg, ...BG])]) { const s = el('i'); s.style.background = c; s.title = c; s.dataset.c = c; s.onclick = () => { S.colour = c; picker.value = c; show(); }; custom.append(s); }
    const lab = el('label'); roundBox.checked = S.round; lab.append(roundBox, 'circle'); picker.value = S.colour; custom.append(picker, lab);
  }

  bDl.onclick = async () => { const c = current(); try { save(await c.file(), c.name); flash(bDl, 'saved'); } catch { flash(bDl, 'that did not work'); } };
  bCopy.onclick = async () => {
    const c = current(), png = (c.png || c.file)();
    try { await navigator.clipboard.write([new ClipboardItem({ 'image/png': png })]); flash(bCopy, 'copied'); }
    catch { try { await navigator.clipboard.write([new ClipboardItem({ 'image/png': await png })]); flash(bCopy, 'copied'); } catch { flash(bCopy, 'not allowed here'); } }
  };
  bShare.onclick = async () => {
    const c = current();
    try { const blob = await c.file(); await navigator.share({ files: [new File([blob], c.name, { type: blob.type })] }); } catch (e) { if (e && e.name !== 'AbortError') flash(bShare, 'not possible here'); }
  };
  bLink.onclick = async () => { await copyText(location.origin + '/' + A[S.i].id); flash(bLink, 'link copied'); };

  // in the wall an avatar flies out of its tile and back into it: a sheet of colour grows from the tile to the whole
  // screen while the head itself travels to its place. only moves and scales are animated, which phones draw smoothly
  const DUR = 420, EASE = 'cubic-bezier(.22, .9, .24, 1)', side = sheet.querySelector('.side');
  const tileRect = (i) => { const t = grid.children[i]; if (!t) return null; const r = t.getBoundingClientRect(); return r.bottom < 0 || r.top > innerHeight ? null : r; };
  // where the head is really drawn inside its tile (the picture is square, the box is not)
  // everything is put on whole screen pixels, like the browser does for the real pictures. otherwise the last frame jumps
  const snap = (v) => Math.round(v * devicePixelRatio) / devicePixelRatio;
  const tileHead = (i) => { const r = tiles[i].getBoundingClientRect(), d = Math.min(r.width, r.height); return { left: snap(r.left + (r.width - d) / 2), top: snap(G === 'circle' ? r.top + (r.height - d) / 2 : r.bottom - d), d: snap(d) }; };
  const picBox = () => { const r = clip.getBoundingClientRect(); return { left: snap(r.left), top: snap(r.top), d: snap(r.width) }; };
  // the flying head hands over to the real picture with a short fade, so a small difference between the two never shows
  const fade = (hd) => { hd.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 140, easing: 'ease-out' }).onfinish = () => hd.remove(); };
  const tileColour = (a) => (G === 'square' ? a.bg : '#000000');
  // d: the size the head has at the END of the flight. there it is drawn at scale 1, exactly like the real picture
  function ghosts(i, d) {
    const bg = el('div'), hd = el('img');
    bg.style.cssText = `position:fixed;left:0;top:0;width:${innerWidth}px;height:${innerHeight}px;z-index:25;pointer-events:none;transform-origin:0 0;will-change:transform`;
    hd.src = tiles[i].currentSrc || tiles[i].src; hd.alt = '';
    hd.style.cssText = `position:fixed;left:0;top:0;width:${d}px;height:${d}px;z-index:26;pointer-events:none;transform-origin:0 0;will-change:transform;border-radius:${G === 'circle' ? '50%' : '0'}`;
    document.body.append(bg, hd); return [bg, hd];
  }
  const onTile = (r) => `translate(${r.left}px, ${r.top}px) scale(${r.width / innerWidth}, ${r.height / innerHeight})`;
  function open(i, push = true, grow = false) {
    const fresh = sheet.hidden, a = A[i];
    if (S.i !== i) { S.colour = a.bg; S.i = i; swatches(a); }
    if (fresh) S.view = G;
    if (S.view === 'original' && !a.files.original) S.view = 'square';
    if (S.size > 1024 && !a.files.hd) S.size = 1024;
    show(fresh); sheet.hidden = false; document.body.classList.add('lock'); document.title = `${short(a)} · vicemoji`;
    if (push) history[fresh ? 'pushState' : 'replaceState']({ id: a.id }, '', '/' + a.id);
    if (fresh) sheet.scrollTop = 0;
    const r = WALL && fresh && grow && !calm && sheet.animate ? tileRect(i) : null;
    if (!r) return;
    // the sheet is laid out but not shown yet, so the place the head has to reach can be measured
    sheet.style.visibility = 'hidden';
    const f = picBox(), t = tileHead(i), [bg, hd] = ghosts(i, f.d), page = sheet.style.getPropertyValue('--c') || a.bg;
    tiles[i].style.visibility = 'hidden';
    hd.animate([{ transform: `translate(${t.left}px, ${t.top}px) scale(${t.d / f.d})` }, { transform: `translate(${f.left}px, ${f.top}px) scale(1)` }], { duration: DUR, easing: EASE, fill: 'forwards' });
    bg.animate([{ transform: onTile(r), backgroundColor: tileColour(a) }, { transform: 'none', backgroundColor: page }], { duration: DUR, easing: EASE, fill: 'forwards' }).onfinish = () => {
      sheet.style.visibility = ''; bg.remove(); tiles[i].style.visibility = '';
      side.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220, easing: 'ease-out' });
      // the flying head stays until the real picture under it has arrived, so nothing blinks
      let n = 0; const wait = () => { if ((img.complete && img.naturalWidth) || ++n > 30) fade(hd); else setTimeout(wait, 30); }; wait();
    };
  }
  function close(push = true) {
    if (sheet.hidden) return;
    const i = S.i, a = A[i], fly = WALL && !calm && sheet.animate && sheet.style.visibility !== 'hidden';
    const f = picBox(), page = sheet.style.getPropertyValue('--c') || a.bg;
    sheet.hidden = true; sheet.style.visibility = ''; if (lb.hidden) document.body.classList.remove('lock');
    document.title = TITLE; token++; if (WALL) tint('');
    if (push) history.pushState({}, '', '/');
    if (!fly) return;
    // the tile may have scrolled away while stepping through avatars: bring it back first
    grid.children[i].scrollIntoView({ block: 'nearest' });
    const r = tileRect(i); if (!r) return;
    const t = tileHead(i), [bg, hd] = ghosts(i, t.d);
    tiles[i].style.visibility = 'hidden';
    hd.animate([{ transform: `translate(${f.left}px, ${f.top}px) scale(${f.d / t.d})` }, { transform: `translate(${t.left}px, ${t.top}px) scale(1)` }], { duration: DUR, easing: EASE, fill: 'forwards' });
    bg.animate([{ transform: 'none', backgroundColor: page }, { transform: onTile(r), backgroundColor: tileColour(a) }], { duration: DUR, easing: EASE, fill: 'forwards' }).onfinish = () => { tiles[i].style.visibility = ''; bg.remove(); fade(hd); };
  }
  const step = (d) => open((S.i + d + A.length) % A.length);
  $('s-prev').onclick = () => step(-1); $('s-next').onclick = () => step(1); $('s-x').onclick = () => close();
  sheet.onclick = (e) => { if (e.target === sheet && !WALL) close(); };
  swipe(pic, step);

  // ---------- every contact picture: a second wall of square tiles. square by default, round and the game file on request ----------
  const small = $('small'), cmode = $('c-mode'), lbMode = $('lb-mode'), lbPic = lb.querySelector('.pic'), lbImg = lb.querySelector('img.top'), lbUnder = lb.querySelector('img.under'), lbBar = lb.querySelector('.bar'), lbDl = $('lb-dl'), lbPair = $('lb-pair'), cq = $('c-q');
  // sq: made square here (the round middle is the game's picture, the corners are painted). up: the round picture, upscaled. orig: the game file
  const cSrc = (n, m, thumb) => (m === 'orig' ? `/contacts/${n}.png` : m === 'sq' ? `/contacts/sq/${thumb ? 'thumb/' : ''}${n}.webp` : `/contacts/up/${thumb ? 'thumb/' : ''}${n}.webp`);
  let C = ['sq', 'up', 'orig'].includes(store.get('vm-contacts')) ? store.get('vm-contacts') : 'sq', cur = null, L = C;
  const lbSize = $('lb-size'); let Z = 1024, zUrl = '', zTok = 0;
  // people first, then shops, logos and the empty picture
  const thing = (n) => /^contact_(ahol|ammunation|billboard|default|payment_app|racer)/.test(n);
  const order = [...D.contacts.filter((n) => !thing(n)), ...D.contacts.filter(thing)];
  const cells = order.map((n) => {
    const x = el('a', /^contact_(ahol|billboard|payment_app)$/.test(n) ? 'ct lt' : 'ct'), i = el('img'), name = cName(n).replace(/_/g, ' '); x.href = '/contact/' + cName(n); i.loading = 'lazy'; i.decoding = 'async'; i.alt = name; i.width = i.height = 480;
    if (INFO[n]) x.title = INFO[n].name;
    x.append(i, el('b', '', name)); x.onclick = (e) => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return; e.preventDefault(); openContact(n, true, i); };
    small.append(x); return [n, i, x];
  });
  function setContacts(m) {
    C = m; store.set('vm-contacts', m); small.dataset.mode = m;
    for (const [n, i] of cells) { const src = cSrc(n, m, true); if (!i.src.endsWith(src)) i.src = src; }
    [...cmode.children].forEach((b) => b.classList.toggle('on', b.dataset.m === m));
  }
  // search by file name or, where it is known, by the character's name
  cq.oninput = () => {
    const q = cq.value.trim().toLowerCase(); let n = 0;
    for (const [name, , x] of cells) { const hit = !q || cName(name).includes(q) || (INFO[name] && INFO[name].name.toLowerCase().includes(q)); x.hidden = !hit; if (hit) n++; }
    $('c-none').hidden = n > 0;
  };
  const SUB = { sq: 'made square here. the round middle is the game\'s picture, upscaled. the corners are painted by an image model.', up: 'the round picture, upscaled here. fine detail is the model\'s guess.', orig: 'the real game file, 128 × 128. this is all the game stores.', cmp: 'drag the line. left: the game file, right: the upscale.' };
  function showSmall() {
    const info = INFO[cur], cmp = L === 'cmp', sized = L === 'sq' || L === 'up', z = Z, tok = ++zTok;
    lbImg.classList.toggle('px', L === 'orig'); lbImg.alt = cName(cur);
    lbPic.classList.toggle('round', L !== 'sq'); lbPic.style.setProperty('--px', sized && z < 1024 ? z + 'px' : '100%');
    if (sized && z < 1024) draw(cSrc(cur, L), z).then((blob) => { if (tok !== zTok) return; if (zUrl) URL.revokeObjectURL(zUrl); zUrl = URL.createObjectURL(blob); lbImg.src = zUrl; }).catch(() => {});
    else lbImg.src = cSrc(cur, cmp ? 'up' : L);
    lbPic.classList.toggle('cmp', cmp); lbUnder.hidden = lbBar.hidden = !cmp; if (cmp) lbUnder.src = cSrc(cur, 'orig');
    lb.querySelector('.cap').textContent = info ? info.name : cName(cur).replace(/_/g, ' ');
    lb.querySelector('.sub').textContent = SUB[L];
    [...lbMode.children].forEach((b) => b.classList.toggle('on', b.dataset.m === L));
    $('lb-opt').hidden = !sized; lbSize.innerHTML = '';
    for (const v of [1024, 512, 256]) { const b = el('button', v === z ? 'on' : '', String(v)); b.type = 'button'; b.onclick = () => { Z = v; showSmall(); }; lbSize.append(b); }
    const ai = avatarOf(cur); lbPair.hidden = ai < 0;
    if (ai >= 0) { lbPair.innerHTML = ''; const t = el('img'); t.src = dir(A[ai]) + 'thumb.webp'; t.alt = ''; lbPair.append(t, `get ${short(A[ai])}'s avatar in every format`); lbPair.onclick = () => { closeContact(false); open(ai); }; }
  }
  // the picture flies out of its tile to its place, like the avatars do
  function flyContact(from) {
    if (calm || !from || !lb.animate) return;
    const a = from.getBoundingClientRect(), b = lbPic.getBoundingClientRect(); if (a.bottom < 0 || a.top > innerHeight || !b.width) return;
    const g = el('img'); g.src = from.currentSrc || from.src; g.alt = '';
    g.style.cssText = `position:fixed;left:0;top:0;width:${b.width}px;height:${b.width}px;z-index:26;pointer-events:none;transform-origin:0 0;will-change:transform;border-radius:${L === 'sq' ? '0' : '50%'}`;
    document.body.append(g); lbPic.style.visibility = 'hidden';
    lb.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: 'ease-out' });
    g.animate([{ transform: `translate(${a.left}px, ${a.top}px) scale(${a.width / b.width})` }, { transform: `translate(${b.left}px, ${b.top}px) scale(1)` }], { duration: 400, easing: 'cubic-bezier(.22, .9, .24, 1)', fill: 'forwards' }).onfinish = () => {
      lbPic.style.visibility = ''; g.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 140 }).onfinish = () => g.remove();
    };
  }
  function openContact(n, push = true, from = null) {
    const fresh = lb.hidden; cur = n; if (fresh) L = C; showSmall(); lb.hidden = false; document.body.classList.add('lock'); if (fresh) lb.scrollTop = 0;
    document.title = `${INFO[n] ? INFO[n].name : cName(n)} · vicemoji`;
    if (push) history[fresh ? 'pushState' : 'replaceState']({}, '', '/contact/' + cName(n));
    if (fresh) flyContact(from);
  }
  function closeContact(push = true) {
    if (lb.hidden) return;
    lb.hidden = true; if (sheet.hidden) document.body.classList.remove('lock'); document.title = TITLE;
    if (push) history.pushState({}, '', '/');
  }
  const stepContact = (d) => { const vis = cells.filter((c) => !c[2].hidden).map((c) => c[0]); if (!vis.length) return; const i = vis.indexOf(cur); openContact(vis[(i + d + vis.length) % vis.length]); };
  [...cmode.children].forEach((b) => (b.onclick = () => setContacts(b.dataset.m)));
  [...lbMode.children].forEach((b) => (b.onclick = () => { L = b.dataset.m; showSmall(); }));
  lbDl.onclick = async () => {
    try {
      if (L === 'orig') save(await grab(cSrc(cur, 'orig')), `${cur}.png`);
      else if (L === 'sq') save(await draw(cSrc(cur, 'sq'), Z), `${cur}-square-${Z}.png`);
      else save(await draw(cSrc(cur, 'up'), Z), `${cur}-${Z}.png`);
      flash(lbDl, 'saved');
    } catch { flash(lbDl, 'that did not work'); }
  };
  $('lb-link').onclick = async () => { await copyText(location.origin + '/contact/' + cName(cur)); flash($('lb-link'), 'link copied'); };
  $('lb-x').onclick = () => closeContact(); $('lb-prev').onclick = () => stepContact(-1); $('lb-next').onclick = () => stepContact(1);
  swipe(lbPic, (d) => { if (L !== 'cmp') stepContact(d); });
  // compare: the line follows the finger or the mouse
  const split = (e) => { if (L !== 'cmp') return; const r = lbPic.getBoundingClientRect(); lbPic.style.setProperty('--x', Math.max(0, Math.min(100, ((e.clientX - r.left) / r.width) * 100)) + '%'); };
  lbPic.addEventListener('pointerdown', (e) => { if (L === 'cmp') { e.preventDefault(); try { lbPic.setPointerCapture(e.pointerId); } catch {} split(e); } });
  lbPic.addEventListener('dragstart', (e) => e.preventDefault()); // no picking up the picture itself
  for (const im of lbPic.querySelectorAll('img')) im.draggable = false;
  lbPic.addEventListener('pointermove', (e) => { if (e.buttons || e.pointerType === 'touch') split(e); });
  setContacts(C);

  // ---------- the footer: the 16 colours as stripes, the name across them, and everyone standing in front of their own colour ----------
  {
    const hero = $('fhero'), bars = el('div', 'bars');
    for (const a of A) { const i = el('i'), im = el('img'); i.style.background = a.bg; im.src = dir(a) + 'thumb_wall.webp'; im.alt = ''; im.loading = 'lazy'; im.width = im.height = 800; i.append(im); bars.append(i); }
    hero.append(bars, el('p', 'fbig', 'vicemoji'));
  }

  addEventListener('keydown', (e) => {
    const typing = /^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName ?? '');
    if (e.key === 'Escape') { if (!lb.hidden) closeContact(); else close(); }
    if (typing) return;
    if (!lb.hidden) { if (e.key === 'ArrowLeft') stepContact(-1); if (e.key === 'ArrowRight') stepContact(1); }
    else if (!sheet.hidden) { if (e.key === 'ArrowLeft') step(-1); if (e.key === 'ArrowRight') step(1); }
  });
  // every avatar and every contact has its own address: /lucia opens Lucia, /contact/andrea opens andrea
  const route = () => {
    const path = location.pathname.replace(/^\/+|\/+$|\.html$/g, ''), m = path.match(/^contact\/([a-z0-9_]+)$/), i = A.findIndex((a) => a.id === path);
    if (m && D.contacts.includes('contact_' + m[1])) { close(false); openContact('contact_' + m[1], false); }
    else if (i >= 0) { closeContact(false); open(i, false); }
    else { close(false); closeContact(false); }
  };
  addEventListener('popstate', route); route();
});
