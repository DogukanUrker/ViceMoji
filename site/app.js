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

fetch('/data.json').then((r) => r.json()).then((D) => {
  const A = D.avatars, TITLE = document.title;
  const lead = document.querySelector('p.lead'); lead.textContent = `the ${A.length} contact avatars from the in-game phone. tap one to get it in any format.`;

  // ---------- the grid and the controls for all of it ----------
  const grid = $('grid'), gmode = $('g-mode');
  let G = ['square', 'circle', 'cutout'].includes(store.get('vm-mode')) ? store.get('vm-mode') : 'square';
  const tiles = A.map((a, i) => {
    const t = el('a', 'tile'), ph = el('span', 'ph'), im = el('img'); t.href = '/' + a.id;
    im.alt = a.label; im.loading = i < 8 ? 'eager' : 'lazy'; im.decoding = 'async'; im.width = im.height = 400;
    ph.append(im); t.append(ph, el('span', 'nm', a.label));
    t.onclick = (e) => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return; e.preventDefault(); open(i); };
    grid.append(t); return im;
  });
  function setMode(m) {
    G = m; store.set('vm-mode', m); grid.dataset.mode = m;
    tiles.forEach((im, i) => { const src = dir(A[i]) + (m === 'cutout' ? 'thumb_cutout.webp' : 'thumb.webp'); if (!im.src.endsWith(src)) im.src = src; });
    [...gmode.children].forEach((b) => b.classList.toggle('on', b.dataset.m === m));
  }
  [...gmode.children].forEach((b) => (b.onclick = () => setMode(b.dataset.m)));
  setMode(G);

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
  const CONTACT_PACKS = [
    ['contacts-upscaled', 'upscaled', `webp · 1024 · ${nC}`, () => D.contacts.map((n) => [`/contacts/up/${n}.webp`, `${n}.webp`])],
    ['contacts-original', 'game files', `png · 128 · ${nC}`, () => D.contacts.map((n) => [`/contacts/${n}.png`, `${n}.png`])],
  ];
  const menus = [];
  // groups: [[title or null, packs], ...]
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
            for (const [url, name] of items) { btn.textContent = `packing ${files.length + 1} / ${items.length}`; files.push({ name, data: new Uint8Array(await (await grab(url)).arrayBuffer()) }); }
            save(zip(files), `vicemoji-${key}.zip`); btn.textContent = 'saved';
          } catch { btn.textContent = 'that did not work, try again'; }
          setTimeout(() => { btn.textContent = 'download all'; btn.disabled = false; }, 1600);
        };
        menu.append(b);
      }
    });
    btn.onclick = (e) => { e.stopPropagation(); const open = menu.hidden; for (const [, c] of menus) c(); if (open) { menu.hidden = false; btn.setAttribute('aria-expanded', 'true'); } };
  }
  zipMenu($('all-btn'), $('all-menu'), [['the 16 avatars'.replace('16', A.length), AVATAR_PACKS], [`the ${nC} contact pictures`, CONTACT_PACKS]]);
  zipMenu($('call-btn'), $('call-menu'), [[null, CONTACT_PACKS]]);
  addEventListener('click', (e) => { for (const [m, c] of menus) if (!m.hidden && !m.contains(e.target)) c(); });

  // ---------- the sheet: one avatar, every format ----------
  const sheet = $('sheet'), pic = $('s-pic'), img = pic.querySelector('img'), fill = pic.querySelector('.fill');
  const views = $('s-views'), hint = $('s-hint'), custom = $('s-custom'), opt = $('s-opt'), act = sheet.querySelector('.act');
  const bDl = $('s-dl'), bCopy = $('s-copy'), bShare = $('s-share'), bLink = $('s-link');
  const S = { i: -1, view: 'square', size: 1024, colour: '#ffffff', round: true, head: false };
  const canCopy = !!(navigator.clipboard && window.ClipboardItem);
  const canShare = (() => { try { return !!navigator.canShare && navigator.canShare({ files: [new File([new Blob(['x'], { type: 'image/png' })], 'a.png', { type: 'image/png' })] }); } catch { return false; } })();
  bCopy.hidden = !canCopy; bShare.hidden = !canShare;
  act.classList.toggle('two', canCopy !== canShare); act.classList.toggle('one', !canCopy && !canShare);

  // what the picture is right now: the preview, the file to save, and its name
  function current() {
    const a = A[S.i], p = dir(a), v = S.view, sized = (kind) => (S.size === 1024 ? grab(p + kind + '.png') : draw(p + kind + '.png', S.size));
    if (v === 'square' || v === 'circle' || v === 'cutout') return { src: p + v + '.png', thumb: p + (v === 'cutout' ? 'thumb_cutout.webp' : 'thumb.webp'), roundThumb: v === 'circle', kind: 'png', name: `${a.id}-${v}-${S.size}.png`, file: () => sized(v), info: `${S.size} × ${S.size} png` };
    if (v === 'custom') return { src: p + 'cutout.png', thumb: p + 'thumb_cutout.webp', fill: S.colour, round: S.round, kind: 'png', name: `${a.id}-${S.colour.slice(1)}-${S.round ? 'circle' : 'square'}-${S.size}.png`, file: () => draw(p + 'cutout.png', S.size, S.colour, S.round), info: `${S.size} × ${S.size} png` };
    if (v === 'svg') { const f = S.head ? 'vector_cutout.svg' : 'vector.svg'; return { src: p + f, kind: 'svg', name: `${a.id}${S.head ? '-head' : ''}.svg`, file: () => grab(p + f), png: () => draw(p + f, 1024), info: `${S.head ? a.svg_cutout_kb : a.svg_kb} kb` }; }
    if (v === 'upscale') { const f = a.files.upscale, ext = f.split('.').pop(); return { src: p + f, kind: ext, name: `${a.id}-upscale.${ext}`, file: () => grab(p + f), png: () => draw(p + f, a.upscale_px), info: `${a.upscale_px} × ${a.upscale_px} ${ext}` }; }
    return { src: p + a.files.original, px: true, kind: 'png', name: `${a.id}-original.png`, file: () => grab(p + a.files.original), info: '128 × 128 png' };
  }
  let token = 0;
  function show() {
    const a = A[S.i], c = current(), mine = ++token;
    $('s-name').textContent = a.label;
    [...views.children].forEach((b) => { b.hidden = b.dataset.v === 'original' && !a.files.original; b.classList.toggle('on', b.dataset.v === S.view); });
    hint.textContent = S.view === 'upscale' ? (a.upscale_by === 'here' ? 'the big source picture, upscaled here from the game file. every other format is built from it.' : 'the big source picture, a fan upscale by @SourceVI. every other format is built from it.') : VIEWS[S.view][1];
    // the picture: the small one at once, the full one when it has arrived
    fill.style.background = c.fill || 'none'; fill.className = 'fill' + (c.round ? ' round' : '');
    img.classList.toggle('px', !!c.px); img.alt = `${a.label}, ${VIEWS[S.view][0]}`;
    img.style.borderRadius = c.roundThumb ? '50%' : '0';
    if (c.thumb && !img.src.endsWith(c.src)) { img.src = c.thumb; load(c.src).then(() => { if (mine === token) { img.style.borderRadius = '0'; img.src = c.src; } }).catch(() => {}); } else { img.style.borderRadius = '0'; img.src = c.src; }
    // options for this format
    custom.hidden = S.view !== 'custom';
    if (S.view === 'custom') [...custom.querySelectorAll('i')].forEach((s) => s.classList.toggle('on', s.dataset.c === S.colour));
    opt.innerHTML = '';
    const seg = (items, value, set) => { const s = el('div', 'seg'); for (const [val, label] of items) { const b = el('button', val === value ? 'on' : '', label); b.type = 'button'; b.onclick = () => { set(val); show(); }; s.append(b); } return s; };
    if (c.kind === 'png' && !c.px) opt.append(seg([[1024, '1024'], [512, '512'], [256, '256']], S.size, (v) => (S.size = v)), el('span', '', 'px'));
    else if (S.view === 'svg') opt.append(seg([[false, 'with background'], [true, 'head only']], S.head, (v) => (S.head = v)), el('span', '', c.info));
    else opt.append(el('span', '', c.info));
    bDl.textContent = bDl.dataset.label = `download ${c.kind}`;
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
  bLink.onclick = async () => {
    const url = location.origin + '/' + A[S.i].id;
    try { await navigator.clipboard.writeText(url); }
    catch { const t = el('textarea'); t.value = url; t.style.cssText = 'position:fixed;opacity:0'; document.body.append(t); t.select(); try { document.execCommand('copy'); } catch {} t.remove(); }
    flash(bLink, 'link copied');
  };

  function open(i, push = true) {
    const fresh = sheet.hidden, a = A[i];
    if (S.i !== i) { S.colour = a.bg; S.i = i; swatches(a); }
    if (fresh) S.view = G;
    if (S.view === 'original' && !a.files.original) S.view = 'square';
    show(); sheet.hidden = false; document.body.classList.add('lock'); document.title = `${short(a)} · vicemoji`;
    if (push) history[fresh ? 'pushState' : 'replaceState']({ id: a.id }, '', '/' + a.id);
    if (fresh) sheet.scrollTop = 0;
  }
  function close(push = true) {
    if (sheet.hidden) return;
    sheet.hidden = true; document.body.classList.remove('lock'); document.title = TITLE; token++;
    if (push) history.pushState({}, '', '/');
  }
  const step = (d) => open((S.i + d + A.length) % A.length);
  $('s-prev').onclick = () => step(-1); $('s-next').onclick = () => step(1); $('s-x').onclick = () => close();
  sheet.onclick = (e) => { if (e.target === sheet) close(); };
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { if (!lb.hidden) lb.hidden = true; else close(); }
    if (!sheet.hidden && !/^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName ?? '')) { if (e.key === 'ArrowLeft') step(-1); if (e.key === 'ArrowRight') step(1); }
  });
  // every avatar has its own address: /lucia opens Lucia
  const route = () => { const id = location.pathname.replace(/^\/+|\/+$|\.html$/g, ''), i = A.findIndex((a) => a.id === id); if (i >= 0) open(i, false); else close(false); };
  addEventListener('popstate', route); route();

  // ---------- every contact picture: upscaled by default, the 128 px game file on request ----------
  const small = $('small'), cmode = $('c-mode'), lbMode = $('lb-mode'), lbImg = lb.querySelector('img'), lbDl = $('lb-dl');
  const cSrc = (n, m, thumb) => (m === 'orig' ? `/contacts/${n}.png` : `/contacts/up/${thumb ? 'thumb/' : ''}${n}.webp`);
  let C = store.get('vm-contacts') === 'orig' ? 'orig' : 'up', cur = null, L = C;
  const cells = D.contacts.map((n) => {
    const x = el('button'), i = el('img'), name = n.replace('contact_', ''); x.type = 'button'; i.loading = 'lazy'; i.decoding = 'async'; i.alt = name; i.width = i.height = 128;
    x.append(i, name); x.onclick = () => { cur = n; L = C; showSmall(); lb.hidden = false; };
    small.append(x); return [n, i];
  });
  function setContacts(m) {
    C = m; store.set('vm-contacts', m);
    for (const [n, i] of cells) { const src = cSrc(n, m, true); if (!i.src.endsWith(src)) i.src = src; }
    [...cmode.children].forEach((b) => b.classList.toggle('on', b.dataset.m === m));
  }
  function showSmall() {
    lbImg.src = cSrc(cur, L); lbImg.classList.toggle('px', L === 'orig'); lbImg.alt = cur.replace('contact_', '');
    lb.querySelector('.cap').textContent = cur.replace('contact_', '');
    lb.querySelector('.sub').textContent = L === 'orig' ? `${cur} · 128 × 128 px, as stored in the game` : `${cur} · upscaled here to 1024 × 1024 px. fine detail is the model's guess`;
    [...lbMode.children].forEach((b) => b.classList.toggle('on', b.dataset.m === L));
  }
  [...cmode.children].forEach((b) => (b.onclick = () => setContacts(b.dataset.m)));
  [...lbMode.children].forEach((b) => (b.onclick = () => { L = b.dataset.m; showSmall(); }));
  lbDl.onclick = async () => {
    try { if (L === 'orig') save(await grab(cSrc(cur, 'orig')), `${cur}.png`); else save(await draw(cSrc(cur, 'up'), 1024), `${cur}-1024.png`); flash(lbDl, 'saved'); } catch { flash(lbDl, 'that did not work'); }
  };
  $('lb-x').onclick = () => (lb.hidden = true);
  lb.onclick = (e) => { if (e.target === lb) lb.hidden = true; };
  setContacts(C);
});
