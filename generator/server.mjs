// local server: serves the site and runs the avatar generator on your own gpu.
//   node generator/server.mjs            -> http://localhost:1124  (PORT=... to change)
// the public site has no gpu, so there the generator page only explains how to run this.
import http from 'http';
import fs from 'fs';
import path from 'path';
import { spawn, execSync } from 'child_process';
import { fileURLToPath } from 'url';
import { toPrompt } from '../site/generator/core.js';

const HERE = path.dirname(fileURLToPath(import.meta.url)), SITE = path.join(HERE, '..', 'site'), OUT = path.join(HERE, 'out');
fs.mkdirSync(OUT, { recursive: true });
// settings: generator/.env (KEY=value lines), see config.example.env
const ENV = { ...process.env };
if (fs.existsSync(path.join(HERE, '.env'))) for (const l of fs.readFileSync(path.join(HERE, '.env'), 'utf8').split('\n')) { const m = l.match(/^\s*([A-Z_]+)\s*=\s*(.*)\s*$/); if (m && !(m[1] in process.env)) ENV[m[1]] = m[2]; }
const PORT = +(ENV.PORT || 1124), HOST = ENV.HOST || '0.0.0.0', REFS_N = +(ENV.VICEMOJI_REFS || 2), PY = ENV.VICEMOJI_PYTHON || 'python3';

// style images: the official avatars. pick the ones that share the most features with the request
const TAGS = { stefanie: ['f', 'glasses', 'curls'], kenton: ['m', 'hat', 'glasses', 'beard', 'locs', 'smoke'], roxy: ['f', 'curls', 'tongue'], baeluxe: ['f', 'braids', 'teeth', 'makeup'], nate: ['m', 'glasses', 'beard', 'teeth'], andy: ['f', 'glasses', 'braids'], mia: ['f', 'bob'], donnie: ['m', 'hat', 'teeth', 'braids'], cal: ['m', 'hat', 'glasses', 'smoke', 'beard'], brian: ['m', 'glasses', 'beard', 'smoke'], vicki: ['f', 'makeup', 'buns'], lucia: ['f', 'pony'], jason: ['m', 'hat', 'beard'] };
function pickRefs(cfg) {
  const w = cfg.wear ?? {}, want = new Set(), hs = cfg.hair?.style ?? '';
  if (w.hat?.style && w.hat.style !== 'none') want.add('hat');
  if (w.glasses?.style && w.glasses.style !== 'none') want.add('glasses');
  if (cfg.beard?.style && cfg.beard.style !== 'none') want.add('beard').add('m');
  if (/grin|laugh|sneer/.test(cfg.mouth?.style)) want.add('teeth');
  if (cfg.mouth?.style === 'tongue') want.add('tongue');
  if (/cig/.test(w.mouth?.item ?? '')) want.add('smoke');
  if (cfg.makeup?.shadow?.style && cfg.makeup.shadow.style !== 'none') want.add('makeup').add('f');
  if (/curls|waves|afro/.test(hs)) want.add('curls'); if (/raid/.test(hs)) want.add('braids'); if (/locs|twists/.test(hs)) want.add('locs');
  if (/bob|fringe|long/.test(hs)) want.add('bob'); if (/pony|bun$/.test(hs)) want.add('pony'); if (hs === 'buns') want.add('buns');
  return Object.entries(TAGS).map(([n, t]) => [n, t.filter((x) => want.has(x)).length + Math.random() * 0.9]).sort((a, b) => b[1] - a[1]).slice(0, REFS_N).map(([n]) => path.join(SITE, 'avatars', n, 'upscale.jpg'));
}
const gpuBusy = () => { try { return +execSync('nvidia-smi --query-gpu=memory.used --format=csv,noheader,nounits').toString().trim().split('\n')[0] > +(ENV.VICEMOJI_GPU_FREE_BELOW || 1500); } catch { return false; } };
const run = (cmd, args, env) => new Promise((res) => { const p = spawn(cmd, args, { env: { ...ENV, ...env } }); let log = ''; p.stdout.on('data', (d) => (log += d)); p.stderr.on('data', (d) => (log += d)); p.on('error', (e) => res({ code: 1, log: String(e) })); p.on('close', (code) => res({ code, log })); });

const jobs = new Map(), queue = [];
let running = null, avg = 140;
async function next() {
  if (running || !queue.length) return;
  if (gpuBusy()) { for (const id of queue) jobs.get(id).note = 'the gpu is busy with something else, waiting'; setTimeout(next, 15000); return; }
  const id = queue.shift(), j = jobs.get(id); running = id; j.status = 'running'; j.note = ''; j.started = Date.now();
  const raw = path.join(OUT, `${id}_raw.png`);
  const g = await run(path.join(HERE, 'gen.sh'), [raw, String(j.seed), j.prompt, ...j.refs]);
  if (fs.existsSync(raw)) {
    j.status = 'finishing';
    // crop to the circle, cut the head out, flat circle in the picked colour. never blocks the server
    const c = await run(PY, [path.join(HERE, 'cut.py'), raw, path.join(OUT, id), /^#[0-9a-f]{6}$/i.test(j.cfg?.bg ?? '') ? j.cfg.bg : '']);
    const ok = fs.existsSync(path.join(OUT, `${id}.png`));
    if (!ok) fs.copyFileSync(raw, path.join(OUT, `${id}.png`));
    j.url = `/api/img/${id}.png`; j.cut = ok && fs.existsSync(path.join(OUT, `${id}_cut.png`)) ? `/api/img/${id}_cut.png` : null;
    j.seconds = Math.round((Date.now() - j.started) / 1000); avg = Math.round(avg * 0.7 + j.seconds * 0.3); j.status = 'done';
    fs.writeFileSync(path.join(OUT, `${id}.json`), JSON.stringify({ prompt: j.prompt, refs: j.refs.map((r) => path.basename(path.dirname(r))), seed: j.seed, seconds: j.seconds, cfg: j.cfg, cutLog: ok ? undefined : c.log.slice(-300) }));
  } else { j.status = 'error'; j.error = (g.log.split('\n').filter((l) => /rror|not found|denied|No such/i.test(l)).slice(-1)[0] ?? 'the image model did not return a picture').slice(0, 200); }
  running = null; next();
}

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.webmanifest': 'application/manifest+json', '.txt': 'text/plain' };
const json = (res, code, body) => { res.writeHead(code, { 'content-type': 'application/json', 'cache-control': 'no-store' }); res.end(JSON.stringify(body)); };
function file(res, f) {
  fs.stat(f, (e, st) => {
    if (e || !st.isFile()) { res.writeHead(404, { 'content-type': 'text/plain' }); return res.end('not found'); }
    res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-cache' });
    fs.createReadStream(f).pipe(res);
  });
}

http.createServer((req, res) => {
  const u = new URL(req.url, 'http://x'), p = decodeURIComponent(u.pathname);
  if (p === '/api/health') return json(res, 200, { ok: true, eta: avg, queue: queue.length + (running ? 1 : 0) });
  if (req.method === 'POST' && p === '/api/gen') {
    let b = ''; req.on('data', (d) => { b += d; if (b.length > 2e5) req.destroy(); });
    req.on('end', () => {
      try {
        const { cfg } = JSON.parse(b);
        if (queue.length >= 8) return json(res, 429, { error: 'the queue is full, try again in a few minutes' });
        const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
        jobs.set(id, { status: 'queued', cfg, prompt: toPrompt(cfg), refs: pickRefs(cfg), seed: Math.floor(Math.random() * 1e9) });
        queue.push(id); next(); json(res, 200, { id });
      } catch (e) { json(res, 400, { error: String(e).slice(0, 200) }); }
    });
    return;
  }
  if (p.startsWith('/api/job/')) {
    const id = p.split('/').pop(), j = jobs.get(id);
    if (!j) return json(res, 404, { error: 'no such job (the server was restarted)' });
    return json(res, 200, { status: j.status, url: j.url, cut: j.cut, seconds: j.seconds, error: j.error, note: j.note, ahead: Math.max(0, queue.indexOf(id)) + (running && running !== id && queue.includes(id) ? 1 : 0), eta: avg });
  }
  if (p === '/api/recent') {
    const fsn = fs.readdirSync(OUT).filter((f) => f.endsWith('.json')).map((f) => [f.slice(0, -5), fs.statSync(path.join(OUT, f)).mtimeMs]).sort((a, b) => b[1] - a[1]).slice(0, 24);
    return json(res, 200, fsn.map(([id]) => ({ url: `/api/img/${id}.png`, cut: fs.existsSync(path.join(OUT, `${id}_cut.png`)) ? `/api/img/${id}_cut.png` : null })));
  }
  if (p.startsWith('/api/img/')) return file(res, path.join(OUT, path.basename(p).replace(/[^a-z0-9._]/gi, '')));
  if (p.startsWith('/api/')) return json(res, 404, { error: 'not found' });
  // the static site
  let f = path.normalize(path.join(SITE, p));
  if (!f.startsWith(SITE)) { res.writeHead(403); return res.end(); }
  if (p.endsWith('/')) f = path.join(f, 'index.html'); else if (!path.extname(f) && fs.existsSync(f + '.html')) f += '.html'; else if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html'); // like the deployed site: /wallpaper serves the folder's page, and the query stays
  file(res, f);
}).listen(PORT, HOST, () => console.log(`vicemoji on http://localhost:${PORT}  (generator: /generator/)`));
