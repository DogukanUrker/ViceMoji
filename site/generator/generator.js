// the generator page. your picks become a text prompt; the local server draws the avatar with an image model.
import { CATS, WD, get, set, same, fresh, random, encode, decode, resolve, traits } from './core.js';

const $ = (s) => document.querySelector(s);
const panel = $('#panel'), tabs = $('#tabs'), img = $('#result'), status = $('#status'), go = $('#b-go'), save = $('#b-save'), disc = $('#disc');
let cfg = (location.hash.length > 2 && decode(location.hash.slice(1))) || fresh();
let cat = CATS[0].id, online = false, busy = false, last = null, timer = 0;

const say = (t, err) => { status.textContent = t; status.classList.toggle('err', !!err); };
// every pick shows up right away: in the list under the picture and in the circle colour
function changed() {
  resolve(cfg);
  disc.style.background = cfg.bg;
  $('#picks').textContent = traits(cfg).join(' · ');
  try { history.replaceState(null, '', '#' + encode(cfg)); } catch { /* some browsers limit this */ }
}

const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
const nice = (v) => String(v).replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase();

function drawTabs() {
  tabs.innerHTML = '';
  for (const c of CATS) {
    const b = el('button', c.id === cat ? 'on' : '', c.label ?? c.id); b.type = 'button';
    b.onclick = () => { cat = c.id; drawTabs(); drawPanel(); };
    tabs.appendChild(b);
  }
}
function drawPanel() {
  panel.innerHTML = '';
  for (const k of CATS.find((c) => c.id === cat).controls) {
    const box = el('div', 'ctl');
    if (k.label) box.appendChild(el('label', '', k.label));
    if (k.type === 'swatch') {
      const row = el('div', 'sw'), cur = get(cfg, k.path), autoOn = k.auto && cfg[k.path + 'Auto'];
      if (k.none || k.auto) {
        const b = el('button', 'none' + ((k.none && !cur) || autoOn ? ' on' : ''), k.auto ?? 'no'); b.type = 'button';
        b.onclick = () => { if (k.auto) cfg[k.path + 'Auto'] = true; else set(cfg, k.path, null); drawPanel(); changed(); };
        row.appendChild(b);
      }
      for (const col of k.colors) {
        const b = el('button', !autoOn && cur === col ? 'on' : ''); b.type = 'button'; b.style.background = col; b.title = col;
        b.onclick = () => { if (k.auto) cfg[k.path + 'Auto'] = false; set(cfg, k.path, col); drawPanel(); changed(); };
        row.appendChild(b);
      }
      box.appendChild(row);
    } else if (k.type === 'options' || k.type === 'preset') {
      const row = el('div', 'op small');
      const vals = k.type === 'preset' ? k.values : k.values.map((v, i) => ({ name: k.names?.[i] ?? nice(v), value: v }));
      for (const v of vals) {
        const on = k.type === 'preset' ? Object.entries(v.set).every(([p, x]) => same(get(cfg, p) ?? 0, x)) : same(get(cfg, k.path) ?? k.values[0], v.value);
        const b = el('button', on ? 'on' : ''); b.type = 'button'; b.appendChild(el('span', '', v.name));
        b.onclick = () => {
          if (k.type === 'preset') for (const p in v.set) set(cfg, p, v.set[p]);
          else {
            set(cfg, k.path, v.value);
            if (k.path === 'wear.mouth.item' && v.value === 'pill') set(cfg, 'mouth.style', 'tongue');
            if (k.defaults) set(cfg, k.path.split('.').slice(0, -1).join('.'), { ...(WD[k.defaults]?.[v.value] ?? {}), style: v.value });
          }
          drawPanel(); changed();
        };
        row.appendChild(b);
      }
      box.appendChild(row);
    }
    panel.appendChild(box);
  }
  const fine = el('p', 'fine'); fine.innerHTML = 'fan-made, not affiliated with any game or company. <a href="/">back to the avatars</a>';
  panel.appendChild(fine);
}

function show(job) {
  last = job; img.src = job.cut || job.url; img.hidden = false; $('#empty').hidden = true; save.disabled = false;
}
const api = (path, opt) => fetch(path, opt).then((r) => (r.ok ? r.json() : r.json().catch(() => ({})).then((j) => Promise.reject(new Error(j.error || 'http ' + r.status)))));

async function generate() {
  if (!online || busy) return;
  busy = true; go.disabled = true; say('sending...');
  let id;
  try { id = (await api('/api/gen', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ cfg: resolve(cfg) }) })).id; }
  catch (e) { busy = false; go.disabled = false; return say('could not start: ' + e.message, true); }
  const t0 = Date.now();
  clearInterval(timer);
  timer = setInterval(async () => {
    let j; try { j = await api('/api/job/' + id); } catch (e) { clearInterval(timer); busy = false; go.disabled = false; return say('lost the job: ' + e.message, true); }
    const sec = Math.round((Date.now() - t0) / 1000);
    if (j.status === 'done') { clearInterval(timer); busy = false; go.disabled = false; show(j); say(`done in ${j.seconds} s. change the background colour any time, it needs no new run`); loadRecent(); }
    else if (j.status === 'error') { clearInterval(timer); busy = false; go.disabled = false; say('failed: ' + (j.error || 'unknown'), true); }
    else if (j.status === 'queued') say(j.note || `in the queue, ${j.ahead} ahead of you · ${sec} s`);
    else say(j.status === 'finishing' ? `cutting the head out... ${sec} s` : `drawing... ${sec} s of about ${j.eta} s`);
  }, 2000);
}

// save = the cut-out head on the colour that is selected right now
async function download() {
  if (!last) return;
  const S = 1024, cv = document.createElement('canvas'); cv.width = cv.height = S; const g = cv.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, S, S);
  g.save(); g.beginPath(); g.arc(S / 2, S / 2, S / 2, 0, Math.PI * 2); g.closePath(); g.clip();
  if (last.cut) { g.fillStyle = cfg.bg; g.fillRect(0, 0, S, S); }
  const im = new Image();
  await new Promise((ok, no) => { im.onload = ok; im.onerror = no; im.src = last.cut || last.url; });
  g.drawImage(im, 0, 0, S, S); g.restore();
  cv.toBlob((b) => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'vicemoji.png'; document.body.appendChild(a); a.click(); a.remove(); }, 'image/png');
}

async function loadRecent() {
  let r = []; try { r = await api('/api/recent'); } catch { return; }
  const box = $('#recent'); box.innerHTML = '';
  for (const it of r) { const i = new Image(); i.src = it.url; i.loading = 'lazy'; i.alt = ''; i.onclick = () => show(it); box.appendChild(i); }
}

go.onclick = generate;
save.onclick = download;
$('#b-random').onclick = () => { cfg = random(); drawPanel(); changed(); say(online ? 'random picks set. press generate to draw them' : 'random picks set'); };

drawTabs(); drawPanel(); changed();
api('/api/health').then((h) => {
  online = true; go.disabled = false; say(`ready. one avatar takes about ${h.eta} s on this machine`); loadRecent();
}).catch(() => { online = false; $('#local').hidden = false; say('the generator is not running here'); });
