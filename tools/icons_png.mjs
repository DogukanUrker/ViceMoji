// site/icons/png/*.png, 512 px, for the zip and the share picture. run from a folder with playwright-core: node icons_png.mjs <chrome> <site folder>
import { createRequire } from 'module'; import fs from 'fs'; import path from 'path';
const { chromium } = createRequire(process.cwd() + '/')('playwright-core'); const [chrome, site] = process.argv.slice(2), D = path.join(site, 'icons');
const b = await chromium.launch({ executablePath: chrome, args: ['--no-sandbox'] }), p = await b.newPage(); fs.mkdirSync(path.join(D, 'png'), { recursive: true }); let n = 0;
for (const e of JSON.parse(fs.readFileSync(path.join(D, 'icons.json'), 'utf8'))) for (const [s, f] of Object.entries(e.v)) {
  const soft = s === 'app' || s === 'icon', buf = fs.readFileSync(path.join(D, soft ? 'up' : 'svg', f + (soft ? '.webp' : '.svg')));
  const u = await p.evaluate(async (src) => { const i = new Image(); i.src = src; await i.decode(); const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(i, 0, 0, 512, 512); return c.toDataURL('image/png'); }, `data:image/${soft ? 'webp' : 'svg+xml'};base64,${buf.toString('base64')}`);
  fs.writeFileSync(path.join(D, 'png', f + '.png'), Buffer.from(u.split(',')[1], 'base64')); n++;
}
console.log(n, 'png'); await b.close();
