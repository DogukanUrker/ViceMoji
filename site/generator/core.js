// shared by the page and the local server: config helpers, the randomizer, and the text prompt.
import OPT from './options.js';

export const { CATS, SKIN, HAIRC, IRIS, LIPS, BG, STUFF, WD, DEFAULT } = OPT;

export const get = (o, path) => path.split('.').reduce((a, k) => (a == null ? a : a[k]), o);
export const set = (o, path, v) => {
  const ks = path.split('.'); let a = o;
  for (let i = 0; i < ks.length - 1; i++) { if (a[ks[i]] == null || typeof a[ks[i]] !== 'object') a[ks[i]] = {}; a = a[ks[i]]; }
  a[ks[ks.length - 1]] = v;
};
export const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const clone = (o) => JSON.parse(JSON.stringify(o));
const deep = (a, b) => { for (const k in b) { if (b[k] && typeof b[k] === 'object' && !Array.isArray(b[k])) a[k] = deep({ ...(a[k] || {}) }, b[k]); else a[k] = b[k]; } return a; };

export function naturalLip(skin) {
  const a = [1, 3, 5].map((i) => parseInt(skin.slice(i, i + 2), 16)), b = [150, 62, 66];
  return '#' + a.map((v, i) => Math.round((v * 0.5 + b[i] * 0.5) * 0.9).toString(16).padStart(2, '0')).join('');
}
export function fresh() { const c = clone(DEFAULT); c.lipAuto = true; c.hair = { style: 'bob', color: '#17151a' }; return c; }
export function resolve(cfg) { if (cfg.lipAuto) cfg.lip = naturalLip(cfg.skin); return cfg; }

// the config travels in the link, as url-safe base64 json
export function encode(cfg) {
  const bytes = new TextEncoder().encode(JSON.stringify(cfg)); let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
export function decode(h) {
  try {
    const s = atob(h.replace(/-/g, '+').replace(/_/g, '/'));
    return deep(fresh(), JSON.parse(new TextDecoder().decode(Uint8Array.from(s, (ch) => ch.charCodeAt(0)))));
  } catch { return null; }
}

const pick = (a) => a[Math.floor(Math.random() * a.length)];
const chance = (p) => Math.random() < p;
const ctl = (cat, test) => CATS.find((x) => x.id === cat).controls.find(test);
const opts = (cat, path) => ctl(cat, (k) => k.path === path)?.values ?? [];

export function random() {
  const c = fresh();
  const preset = (cat, label) => { const p = pick(ctl(cat, (k) => k.type === 'preset' && k.label === label).values); for (const k in p.set) set(c, k, p.set[k]); };
  c.bg = pick(BG.slice(0, -1)); c.skin = pick(SKIN);
  preset('head', 'shape'); preset('eyes', 'shape'); preset('nose', 'shape'); preset('eyes', 'liner'); preset('pose', 'head'); preset('pose', 'tilt');
  if (chance(0.3)) preset('eyes', 'look');
  c.eyes.iris = pick(IRIS);
  const hc = pick(HAIRC.slice(0, chance(0.8) ? 8 : HAIRC.length));
  c.hair = { style: pick(opts('hair', 'hair.style')), color: hc };
  if (chance(0.2)) c.hair.tip = pick(HAIRC);
  if (chance(0.12)) c.hair.streak = pick(HAIRC);
  c.brow = { style: pick(opts('brows', 'brow.style')), color: HAIRC.indexOf(hc) < 7 ? hc : '#2e1d14', raiseL: 0, raiseR: chance(0.2) ? 0.07 : 0 };
  c.mouth = { style: pick(opts('mouth', 'mouth.style')), teeth: chance(0.12) ? 'gold' : 'white' };
  if (chance(0.4)) { c.lip = pick(LIPS); c.lipAuto = false; }
  if (chance(0.35)) c.beard = { style: pick(opts('beard', 'beard.style')), color: hc };
  if (chance(0.25)) c.makeup.shadow = { style: pick(['lid', 'smoky', 'wing']), color: '#1c1518', amt: 0.9 };
  if (chance(0.05)) c.makeup.blackEye = pick([-1, 1]);
  if (chance(0.2)) c.marks.freckles = pick([0.5, 1]);
  if (chance(0.25)) c.marks.moles = pick(opts('skin', 'marks.moles').slice(1));
  if (chance(0.08)) c.marks.scar = pick(['forehead', 'brow', 'cheek']);
  const wear = (key, cat, path, p) => { if (!chance(p)) return; const v = pick(opts(cat, path).filter((s) => s !== 'none')); if (v) c.wear[key] = { ...(WD[key]?.[v] ?? {}), style: v }; };
  wear('glasses', 'glasses', 'wear.glasses.style', 0.35); wear('hat', 'hat', 'wear.hat.style', 0.3); wear('earrings', 'ears', 'wear.earrings.style', 0.4); wear('nose', 'nose', 'wear.nose.style', 0.15);
  if (chance(0.15)) { const v = pick(opts('mouth', 'wear.mouth.item').filter((s) => s !== 'none' && s !== 'pill')); if (v) c.wear.mouth = { item: v }; }
  if (c.wear.hat?.style && c.wear.hat.style !== 'none' && chance(0.5)) c.wear.hat.color = pick(STUFF);
  return c;
}

// ---------- config -> words ----------
const SKIN_N = ['very fair', 'fair', 'light', 'light tan', 'warm tan', 'medium brown', 'brown', 'dark brown', 'deep dark brown', 'very deep dark'];
const HAIR_N = ['black', 'dark brown', 'brown', 'chestnut brown', 'auburn', 'ginger orange', 'dirty blonde', 'golden blonde', 'platinum blonde', 'grey', 'white', 'pink', 'red', 'blue', 'green', 'purple'];
const IRIS_N = ['very dark brown', 'brown', 'amber brown', 'hazel', 'green', 'teal', 'blue', 'grey-blue', 'grey', 'violet'];
const LIP_N = ['dark berry', 'deep red', 'bright pink-red', 'rose pink', 'coral', 'terracotta nude', 'plum', 'dark burgundy', 'black', 'purple'];
const BG_N = ['lavender purple', 'violet', 'dusty mauve', 'pale periwinkle', 'bright magenta pink', 'hot pink', 'pastel pink', 'warm yellow', 'mint green', 'pale sage green', 'teal sky blue', 'pale icy blue', 'periwinkle blue', 'soft blue', 'warm grey', 'near black'];
const STUFF_N = { '#111111': 'black', '#f2f2f2': 'white', '#c0222b': 'red', '#f5c518': 'yellow', '#2f6fe0': 'blue', '#39ff14': 'neon green', '#7a1f3a': 'maroon', '#ff7a1a': 'orange', '#7a4fd0': 'purple', '#8a5a2a': 'brown', '#f08ac0': 'pink', '#1f7a5a': 'dark green' };
const nm = (list, names, hex, fb) => { const i = list.indexOf(hex); return i >= 0 ? names[i] : fb; };
const HAIR = {
  none: 'a bald shaved head', buzz: 'a very short buzz cut', slick: 'hair slicked straight back', thin: 'thin receding hair combed back', short: 'short neat side-parted hair',
  quiff: 'a tall swept-back quiff with faded short sides', mohawk: 'a mohawk with shaved sides', bob: 'a chin-length side-parted bob with big glossy locks', long: 'long straight hair past the shoulders',
  fringe: 'a blunt bob with straight-cut bangs', pony: 'a sleek high ponytail', bun: 'hair pulled up into a top bun', buns: 'two space buns with blunt straight bangs', curls: 'big voluminous spiral curls',
  waves: 'loose wavy curls down to the jaw', locs: 'thick dreadlocks hanging to the jaw', twists: 'short twisted knots on top with a few long twists at the sides', boxBraids: 'cornrows on top and long box braids',
  braidsBack: 'tight cornrows braided straight back', haloBraid: 'a thick braided crown updo', spiky: 'short messy spiky hair', afro: 'a round afro',
};
const BROW = { soft: 'soft natural', bold: 'thick bold', arched: 'high arched', straight: 'straight flat', angry: 'low angled angry', thin: 'thin', sad: 'sad downturned' };
const MOUTH = { smile: 'a soft closed-mouth smile', neutral: 'a neutral closed mouth', frown: 'a slight frown', smirk: 'a one-sided smirk', grin: 'a big grin showing teeth', laugh: 'an open-mouth laugh', sneer: 'a sneer showing teeth', open: 'a slightly open mouth', tongue: 'the tongue sticking out playfully' };
const BEARD = { stubble: 'light stubble', mustache: 'a mustache', handlebar: 'a wide handlebar mustache', soul: 'a thin mustache and a soul patch', goatee: 'a goatee joined to a mustache', chin: 'a chin beard', short: 'a short neat boxed beard', full: 'a full beard', long: 'a long full beard', strap: 'a thin chin-strap beard' };
const GLASSES = { rect: 'thick rectangular glasses', cat: 'cat-eye glasses', aviator: 'aviator sunglasses', shield: 'one-piece wraparound shield sunglasses', oversize: 'oversized square sunglasses', round: 'round wire glasses' };
const HAT = { beanie: 'beanie with a small leather patch', cap: 'baseball cap', capBack: 'baseball cap worn backwards', visor: 'sun visor', bucket: 'bucket hat' };
const EAR = { hoopS: 'small hoop earrings', hoopL: 'big hoop earrings', stud: 'stud earrings', cuff: 'an ear cuff', drop: 'drop earrings' };
const presetOf = (cat, label, cfg) => ctl(cat, (k) => k.type === 'preset' && k.label === label)?.values.find((v) => Object.entries(v.set).every(([p, x]) => same(get(cfg, p) ?? 0, x)))?.name;

// the list of traits, as short phrases (the page shows these so you can see what is selected)
export function traits(cfg) {
  const p = [], w = cfg.wear ?? {};
  const shape = presetOf('head', 'shape', cfg), eyeShape = presetOf('eyes', 'shape', cfg), nose = presetOf('nose', 'shape', cfg), liner = presetOf('eyes', 'liner', cfg), look = presetOf('eyes', 'look', cfg);
  p.push(`${nm(SKIN, SKIN_N, cfg.skin, 'tan')} skin${shape && shape !== 'oval' ? `, a ${shape} face shape` : ''}`);
  let hair = HAIR[cfg.hair?.style ?? 'none'] ?? 'short hair';
  if (cfg.hair?.style && cfg.hair.style !== 'none') { hair = `${nm(HAIRC, HAIR_N, cfg.hair.color, 'dark')} hair: ${hair}`; if (cfg.hair.tip) hair += `, fading to ${nm(HAIRC, HAIR_N, cfg.hair.tip, 'light')} at the tips`; if (cfg.hair.streak) hair += `, with ${cfg.hair.stripes ? 'thin ' : 'a '}${nm(HAIRC, HAIR_N, cfg.hair.streak, 'coloured')} ${cfg.hair.stripes ? 'stripes' : 'streak'}`; }
  p.push(hair);
  p.push(`${BROW[cfg.brow?.style] ?? 'bold'} ${nm(HAIRC, HAIR_N, cfg.brow?.color, 'dark')} eyebrows${cfg.brow?.raiseL || cfg.brow?.raiseR ? ', one eyebrow raised' : ''}`);
  p.push(`${{ big: 'big', round: 'big round', cat: 'cat-like upturned', sleepy: 'half-lidded sleepy', narrow: 'narrow', wide: 'wide open' }[eyeShape] ?? 'big'} ${nm(IRIS, IRIS_N, cfg.eyes?.iris, 'brown')} eyes${liner === 'wing' || liner === 'big wing' ? ' with winged eyeliner' : ''}${look && look !== 'ahead' ? ', looking to the side' : ''}`);
  const sh = cfg.makeup?.shadow; if (sh?.style && sh.style !== 'none') p.push(sh.style === 'smoky' ? 'dark smoky eyeshadow' : 'eyeshadow on the lids');
  if (nose && nose !== 'button') p.push(`a ${nose} nose`);
  p.push(`${cfg.lipAuto ? 'natural' : nm(LIPS, LIP_N, cfg.lip, 'natural')} lips, ${MOUTH[cfg.mouth?.style] ?? MOUTH.smile}${cfg.mouth?.teeth?.startsWith('gold') && /grin|laugh|sneer|open/.test(cfg.mouth.style) ? ', shiny gold grill teeth' : ''}`);
  if (BEARD[cfg.beard?.style]) p.push(`${BEARD[cfg.beard.style]} (${nm(HAIRC, HAIR_N, cfg.beard.color, 'dark')})`);
  if (GLASSES[w.glasses?.style]) { const g = w.glasses; let s = `${STUFF_N[g.frame] ?? g.frame ?? 'black'} ${GLASSES[g.style]}`; if (g.lens === 'mirror') s += ` with ${STUFF_N[g.lensColor] ?? 'dark'} mirrored lenses`; else if (g.lens === 'tint') s += ' with tinted lenses'; if (g.pos === 'forehead') s += ' pushed up on the forehead'; if (g.pos === 'low') s += ' worn low on the nose, eyes looking over them'; p.push(s); }
  if (HAT[w.hat?.style]) p.push(`a ${STUFF_N[w.hat.color] ?? 'black'} ${HAT[w.hat.style]}`);
  if (EAR[w.earrings?.style]) p.push(`${w.earrings.metal ?? 'silver'} ${EAR[w.earrings.style]}`);
  if (w.nose?.style && w.nose.style !== 'none') p.push({ ring: 'a small nose ring', septum: 'a septum ring', stud: 'a nose stud' }[w.nose.style]);
  if (w.mouth?.item && w.mouth.item !== 'none') p.push({ cig: 'a cigarette in the corner of the mouth', cigar: 'a lit cigar in the mouth', toothpick: 'a toothpick in the mouth', pill: 'a small capsule pill on the tongue' }[w.mouth.item]);
  const m = cfg.marks ?? {}; if (m.freckles) p.push('freckles across the nose and cheeks'); if (m.moles?.length) p.push('a small beauty mark'); if (m.scar && m.scar !== 'none') p.push(`a small scar on the ${m.scar}`); if (cfg.makeup?.blackEye) p.push('a purple black eye');
  return p;
}

export function toPrompt(cfg) {
  const pose = cfg.pose ?? {};
  const turn = Math.abs(pose.yaw ?? 0) > 8 ? `turned slightly to the ${pose.yaw > 0 ? 'right' : 'left'}` : 'facing the camera', tilt = Math.abs(pose.roll ?? 0) > 5 ? ', head tilted' : '';
  return `Create a new character in exactly the same 3D art style, rendering quality, lighting and composition as the reference images: a floating cartoon head with no neck, ${turn}${tilt}, inside a flat ${nm(BG, BG_N, cfg.bg, 'pastel')} circle on a pure black background. The character has ${traits(cfg).join('; ')}. Do not copy the faces from the reference images.`;
}
