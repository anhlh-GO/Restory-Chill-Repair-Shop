// Layered dirt on one face of a part, painted into offscreen canvases in the
// part's own units and changed pixel by pixel as the player cleans:
// - loose: airborne lint and pale dust lifted by the blower
// - dust: packed grit and trapped fibres swept off with the brush
// - grime: sticky amber blotches with dark rims, drips, cup rings, crumbs
// - prints: greasy fingerprints and smudges on glossy faces
// - foam: cleaning foam sprayed on (and the soap a scrub leaves behind)
// - water: droplets from the rinse or the glass-cleaner mist
// Which tool takes off (or puts on) what is in RATE; the order of the steps
// that use them is the part's recipe (scenes/clean.ts). A coarse grid of what is
// left drives every progress bar, hint and finish.

import { clamp, rng, shapeBounds } from '../core/draw';
import { skin } from '../content/skins';

export type Layer = 'loose' | 'dust' | 'grime' | 'prints' | 'foam' | 'water';
export const LAYERS: Layer[] = ['loose', 'dust', 'grime', 'prints', 'foam', 'water'];

/** Every way a tool can act on a face. */
export type Act = 'detail' | 'brush' | 'air' | 'foam' | 'scrub' | 'rinse' | 'dry' | 'wipe' | 'mist' | 'polish';

/**
 * How much of each layer one unit of work takes off (a rub: per 10 px of travel;
 * a spray: per 1/60 s held). Scrubbing grime needs foam on it: see FOAM_NEED.
 */
const RATE: Record<Act, Partial<Record<Layer, number>>> = {
  detail: {grime:.38, dust:.24, prints:.09},
  brush: { dust: 0.34, foam: 0.03 },
  air: { loose: 0.38 },
  foam: {},
  scrub: { grime: 0.23, dust: 0.18, prints: 0.06 },
  rinse: { foam: 0.32, dust: 0.22, grime: 0.03, prints: 0.07 },
  dry: { water: 0.2 },
  wipe: { water: 0.3, prints: 0.24, foam: 0.3, dust: 0.19 },
  mist: { prints: 0.015 },
  polish: { prints: 0.3, water: 0.2 },
};
/** Scrubbing works on grime under foam; dry grime barely moves. */
const FOAM_NEED = 0.15;

/** Below this fraction a layer counts as done: ~92% cleaned is 100% (the finish wipes the last specks). */
export const DONE_AT: Record<Layer, number> = { loose: .08, dust: 0.08, grime: 0.08, prints: 0.08, foam: 0.08, water: 0.08 };

const G = 20; // measuring grid

export interface GrimeFace {
  x0: number; y0: number; w: number; h: number; res: number;
  layers: Record<Layer, HTMLCanvasElement>;
  /** Alpha sum at the start (foam, water: the face's whole area). */
  init: Record<Layer, number>;
  /** Fraction left, 0..1 (foam, water: share of the face covered). */
  left: Record<Layer, number>;
  /** Which dirt layers this face started with. */
  has: Record<Layer, boolean>;
  /** Per grid cell, what is there of each layer (0..1 of a full cell). */
  grid: Record<Layer, Float32Array>;
  /** The grime as it was at the start, per cell: where the foam has to go. */
  /** Per cell: 1 inside the part's outline. */
  inside: Float32Array;
  readonly stale: boolean;
  pending: Set<Layer>;
  sprayCarry: number;
  shape: Path2D;
}

export interface Profile { loose?: number; dust: number; grime: number; prints: number; /** Metal: the grime is rust. */ rust?: boolean }

// ---------------- natural variation: fractal noise masks ----------------

/**
 * A soft fractal-noise mask (white, alpha = noise), `floor` the least it keeps:
 * a few octaves of random cells, each upscaled smoothly. Dirt multiplied by it
 * clumps and thins out the way real dirt does.
 */
function fbm(seed: number, w: number, h: number, cell: number, floor: number): HTMLCanvasElement {
  const out = canvas(w, h);
  const g = out.getContext('2d')!;
  g.imageSmoothingEnabled = true;
  g.imageSmoothingQuality = 'high';
  g.fillStyle = `rgba(255,255,255,${floor})`;
  g.fillRect(0, 0, w, h);
  const r = rng(seed);
  let amp = 0.7;
  for (let o = 0; o < 4; o++) {
    const nx = Math.max(2, Math.ceil(w / cell) + 1), ny = Math.max(2, Math.ceil(h / cell) + 1);
    const t = canvas(nx, ny);
    const tg = t.getContext('2d')!;
    const img = tg.createImageData(nx, ny);
    for (let i = 0; i < nx * ny; i++) {
      img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = 255;
      img.data[i * 4 + 3] = Math.round(255 * Math.pow(r(), 1.6));
    }
    tg.putImageData(img, 0, 0);
    g.globalAlpha = amp;
    g.drawImage(t, -cell * 0.5, -cell * 0.5, w + cell, h + cell);
    cell = Math.max(3, cell / 2.1);
    amp *= 0.6;
  }
  return out;
}

/** The same noise, in a colour (for mottling a stain). */
function tinted(mask: HTMLCanvasElement, col: string): HTMLCanvasElement {
  const out = canvas(mask.width, mask.height);
  const g = out.getContext('2d')!;
  g.drawImage(mask, 0, 0);
  g.globalCompositeOperation = 'source-in';
  g.fillStyle = col;
  g.fillRect(0, 0, out.width, out.height);
  return out;
}

/** Multiply a whole layer by a mask (pixel space). */
function maskLayer(f: GrimeFace, l: Layer, mask: HTMLCanvasElement): void {
  const g = f.layers[l].getContext('2d')!;
  g.save();
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalCompositeOperation = 'destination-in';
  g.drawImage(mask, 0, 0, f.layers[l].width, f.layers[l].height);
  g.restore();
}

function canvas(w: number, h: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = Math.max(2, Math.ceil(w));
  c.height = Math.max(2, Math.ceil(h));
  return c;
}

/** A 2D context drawing in the face's own units, optionally clipped to the part. */
function ctxOf(f: GrimeFace, l: Layer, clip = true): CanvasRenderingContext2D {
  const g = f.layers[l].getContext('2d')!;
  g.setTransform(f.res, 0, 0, f.res, -f.x0 * f.res, -f.y0 * f.res);
  if (clip) { g.beginPath(); g.save(); g.clip(f.shape); }
  return g;
}

/** An organic stain outline: a few smooth lobes, drawn with curves through the midpoints. */
function blob(x: number, y: number, r: number, r1: () => number, n = 20): Path2D {
  const p1 = r1() * 6, p2 = r1() * 6, p3 = r1() * 6;
  const a2 = 0.12 + r1() * 0.12, a3 = 0.08 + r1() * 0.1, a5 = 0.04 + r1() * 0.05;
  const sx = 0.8 + r1() * 0.4;
  const pts: [number, number][] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const rr = r * (1 + a2 * Math.sin(2 * a + p1) + a3 * Math.sin(3 * a + p2) + a5 * Math.sin(5 * a + p3) + (r1() - 0.5) * 0.06);
    pts.push([x + Math.cos(a) * rr * sx, y + Math.sin(a) * rr / sx]);
  }
  const p = new Path2D();
  const mid = (i: number): [number, number] => { const a = pts[i % n], b = pts[(i + 1) % n]; return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; };
  const m0 = mid(n - 1);
  p.moveTo(m0[0], m0[1]);
  for (let i = 0; i < n; i++) { const m = mid(i); p.quadraticCurveTo(pts[i][0], pts[i][1], m[0], m[1]); }
  p.closePath();
  return p;
}

/** Dirt for one face of a part, as much of each kind as `pr` says (0 = none). */
export function makeGrime(shape: Path2D, w: number, h: number, r: () => number, pr: Profile): GrimeFace {
  const pad = 0.06;
  const bounds = shapeBounds({shape,w,h});
  w = bounds.x1 - bounds.x0;
  h = bounds.y1 - bounds.y0;
  const x0 = bounds.x0 - w * pad, y0 = bounds.y0 - h * pad;
  const W = w * (1 + pad * 2), H = h * (1 + pad * 2);
  const res = clamp(420 / Math.max(W, H), 1.2, 3.2);
  const mk = () => canvas(W * res, H * res);
  const f: GrimeFace = {
    x0, y0, w: W, h: H, res, shape,
    layers: { loose: pr.loose ? mk() : canvas(2, 2), dust: mk(), grime: mk(), prints: mk(), foam: mk(), water: mk() },
    init: { loose: 0, dust: 0, grime: 0, prints: 0, foam: 0, water: 0 },
    left: { loose: 0, dust: 0, grime: 0, prints: 0, foam: 0, water: 0 },
    has: { loose: !!pr.loose, dust: false, grime: false, prints: false, foam: false, water: false },
    grid: { loose: new Float32Array(G * G), dust: new Float32Array(G * G), grime: new Float32Array(G * G), prints: new Float32Array(G * G), foam: new Float32Array(G * G), water: new Float32Array(G * G) },
    inside: new Float32Array(G * G),
    get stale() { return this.pending.size > 0; },
    pending: new Set(),
    sprayCarry: 0,
  };
  const scale = Math.sqrt(w * h);
  const seed = Math.floor(r() * 1e6);
  const cw = f.layers.dust.width, ch = f.layers.dust.height;
  if (pr.loose) paintLoose(f, rng(seed + 43), pr.loose, scale);
  if (pr.dust > 0) {
    paintDust(f, r, pr.dust, scale);
    // dust lies in drifts: thick here, thin there, never an even coat
    maskLayer(f, 'dust', fbm(seed, cw, ch, Math.max(cw, ch) * 0.22, 0.46));
  }
  if (pr.grime > 0) {
    if (pr.rust) paintRust(f, r, pr.grime, scale);
    else paintGrime(f, r, pr.grime, scale);
    // a stain is never one flat colour: darker and lighter mottles inside it
    const m = fbm(seed + 7, cw, ch, Math.max(cw, ch) * 0.08, 0);
    const g = f.layers.grime.getContext('2d')!;
    g.save();
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalCompositeOperation = 'source-atop';
    g.globalAlpha = 0.45;
    g.drawImage(tinted(m, pr.rust ? '#5a2408' : '#3a2008'), 0, 0);
    g.globalAlpha = 0.25;
    g.drawImage(tinted(fbm(seed + 13, cw, ch, Math.max(cw, ch) * 0.05, 0), pr.rust ? '#e08a3a' : '#d8a860'), 0, 0);
    g.restore();
  }
  if (pr.prints > 0) paintPrints(f, r, scale);
  f.has.dust = pr.dust > 0; f.has.grime = pr.grime > 0; f.has.prints = pr.prints > 0;
  measure(f, true);
  insideOf(f);
  return f;
}

// Pale, fluffy lint casts a short shadow. Keep a fine haze between tufts
// so even a narrow strip or a perforated grille can be cleared with air.
function paintLoose(f: GrimeFace, r: () => number, amt: number, scale: number) {
  const g = ctxOf(f, 'loose');
  const unit = Math.max(1 / f.res, scale / 112);
  g.globalAlpha = amt;
  g.fillStyle = 'rgba(207,204,197,.16)';
  g.fillRect(f.x0,f.y0,f.w,f.h);
  g.strokeStyle = 'rgba(229,223,205,.28)';
  g.lineWidth = unit * 12;
  g.stroke(f.shape);
  const count = Math.round(36 + 18 * amt);
  for (let j=0; j<count; j++) {
    const x = f.x0 + f.w*(.05 + .9*r()), y = f.y0 + f.h*(.05 + .9*r());
    const radius = (1.9 + 4.5*r()) * unit;
    const cloud = g.createRadialGradient(x,y,0,x,y,radius*2.2);
    cloud.addColorStop(0,'rgba(255,249,228,.76)');
    cloud.addColorStop(1,'rgba(215,219,220,0)');
    g.fillStyle = cloud;
    g.fillRect(x-radius*2.2,y-radius*2.2,radius*4.4,radius*4.4);
    for (let i=0; i<12; i++) {
      const a=r()*Math.PI*2, dx=Math.cos(a)*radius, dy=Math.sin(a)*radius;
      const u=x+dx*r(), v=y+dy*r(), size=radius*(.13+r()*.32);
      g.fillStyle='rgba(46,46,49,.4)';
      g.beginPath();g.arc(u+.4*unit,v+.85*unit,size,0,Math.PI*2);g.fill();
      g.fillStyle=i%3 ? '#eee8d9cc' : '#c4ccd1d9';
      g.beginPath();g.arc(u,v,size,0,Math.PI*2);g.fill();
      g.lineWidth=.42*unit;
      g.strokeStyle='#fff8decc';
      g.beginPath();g.moveTo(u,v);g.quadraticCurveTo(u+dy,v-dx,u+dx*1.6,v+dy*1.6);g.stroke();
    }
  }
  for(let i=0;i<460;i++){
    const x=f.x0+r()*f.w, y=f.y0+r()*f.h, s=(.4+r()*.88)*unit;
    g.fillStyle='#423f395c';g.fillRect(x,y+s*.65,s,s);
    g.fillStyle='#fff4dcca';g.fillRect(x,y,s,s);
  }
  g.restore();
}

function paintDust(f: GrimeFace, r: () => number, amt: number, scale: number): void {
  const g = ctxOf(f, 'dust');
  const u = scale / 100; // detail size grows a little with the part
  // dust gathers along the rims and in the corners
  g.save();
  g.filter = `blur(${(5 * u * f.res).toFixed(1)}px)`;
  g.strokeStyle = `rgba(100,69,43,${0.96 * amt})`;
  g.lineWidth = 32 * u;
  g.stroke(f.shape);
  g.restore();
  // soft patches
  const patches = 19 + Math.floor(r() * 11);
  for (let i = 0; i < patches; i++) {
    const x = f.x0 + f.w * (0.1 + r() * 0.8), y = f.y0 + f.h * (0.1 + r() * 0.8);
    const rad = (10 + r() * 24) * u;
    const gr = g.createRadialGradient(x, y, 0, x, y, rad);
    gr.addColorStop(0, `rgba(134,100,66,${(0.45 + r() * 0.25) * amt})`);
    gr.addColorStop(1, 'rgba(134,100,66,0)');
    g.fillStyle = gr;
    g.beginPath(); g.arc(x, y, rad, 0, Math.PI * 2); g.fill();
  }
  // a faint film of fine powder over everything
  g.fillStyle = `rgba(158,132,99,${0.32 * amt})`;
  g.fillRect(f.x0, f.y0, f.w, f.h);
  // grains: many tiny round ones, a few coarser
  const n = Math.round(clamp(f.w * f.h * 0.74, 710, 8900) * amt);
  const cols = ['120,110,96', '150,140,122', '186,176,158', '98,90,80', '205,196,180'];
  const px = 1 / f.res;
  for (let i = 0; i < n; i++) {
    const x = f.x0 + r() * f.w, y = f.y0 + r() * f.h;
    const coarse = r() < 0.23;
    g.fillStyle = `rgba(${cols[Math.floor(r() * cols.length)]},${coarse ? 0.55 + r() * 0.3 : 0.2 + r() * 0.35})`;
    const s = Math.max(px * 0.7, (coarse ? 0.35 + r() * 0.35 : 0.12 + r() * 0.22) * Math.max(0.7, u));
    g.beginPath(); g.arc(x, y, s, 0, Math.PI * 2); g.fill();
  }
  // Compressed lint, loose grit and torn flakes cast tiny directional shadows.
  for(let j=0;j<Math.round(28+amt*39);j++){
    const cx=f.x0+r()*f.w,cy=f.y0+r()*f.h;
    for(let k=0;k<9;k++){
      const x=cx+(r()-.5)*10*u,y=cy+(r()-.5)*7*u;
      const size=(.19+r()**3*1.85)*u;
      g.save();g.translate(x,y);g.rotate(6.28*r());g.scale(1.35,.78);
      const fragment=blob(0,0,size,r,7);
      g.translate(.44*u,.68*u);g.fillStyle='rgba(38,21,14,.35)';g.fill(fragment);
      g.translate(-.44*u,-.68*u);g.fillStyle=['#978267c7','#d5bd95ce','#675647af','#54483fbc'][k%4];g.fill(fragment);
      g.strokeStyle='#f6e4c384';g.lineWidth=.23*u;
      g.beginPath();g.moveTo(-.74*size,0);g.lineTo(-size*.23,-.61*size);g.stroke();
      g.restore();
    }
  }
  const tile = skin('fx_dust_tile');
  if (tile) {
    const ts = Math.max(f.w, f.h) * 0.55;
    g.globalAlpha = .28 * amt;
    for (let y = f.y0 - r() * ts; y < f.y0 + f.h; y += ts) for (let x = f.x0 - r() * ts; x < f.x0 + f.w; x += ts) g.drawImage(tile, x, y, ts, ts);
    g.globalAlpha = 1;
  }
  // stray hairs and fibres
  const hairs = Math.floor(2 + r() * 5 * amt);
  for (let i = 0; i < hairs; i++) {
    const x = f.x0 + r() * f.w, y = f.y0 + r() * f.h;
    const L = (10 + r() * 26) * u, a = r() * Math.PI * 2;
    g.strokeStyle = r() < 0.5 ? 'rgba(70,58,50,0.55)' : 'rgba(170,160,146,0.6)';
    g.lineWidth = (0.3 + r() * 0.35) * u;
    g.beginPath(); g.moveTo(x, y);
    g.bezierCurveTo(x + Math.cos(a + 1) * L * 0.4, y + Math.sin(a + 1) * L * 0.4, x + Math.cos(a - 0.8) * L * 0.7, y + Math.sin(a - 0.8) * L * 0.7, x + Math.cos(a) * L, y + Math.sin(a) * L);
    g.stroke();
  }
  g.restore();
}

function paintGrime(f: GrimeFace, r: () => number, amt: number, scale: number): void {
  const g = ctxOf(f, 'grime');
  const u = scale / 100;
  const n = Math.round((6 + r() * 5) * amt + 1);
  for (let i = 0; i < n; i++) {
    const x = f.x0 + f.w * (0.15 + r() * 0.7), y = f.y0 + f.h * (0.15 + r() * 0.7);
    const R = (5 + r() * 11) * u;
    const p = blob(x, y, R, r);
    const warm = r() < 0.5;
    const gr = g.createRadialGradient(x - R * 0.2, y - R * 0.2, R * 0.1, x, y, R * 1.2);
    gr.addColorStop(0, warm ? 'rgba(150,98,34,0.42)' : 'rgba(112,84,46,0.4)');
    gr.addColorStop(0.8, warm ? 'rgba(120,72,22,0.58)' : 'rgba(90,64,34,0.55)');
    gr.addColorStop(1, 'rgba(70,40,14,0.7)');
    g.fillStyle = gr;
    g.fill(p);
    // the dark dried rim
    g.save();
    g.filter = `blur(${(0.8 * u * f.res).toFixed(1)}px)`;
    g.strokeStyle = 'rgba(64,38,14,0.55)';
    g.lineWidth = 1.4 * u;
    g.stroke(p);
    g.restore();
    // a glossy sticky highlight
    g.fillStyle = 'rgba(255,236,200,0.22)';
    g.beginPath(); g.ellipse(x - R * 0.3, y - R * 0.35, R * 0.35, R * 0.15, -0.5, 0, Math.PI * 2); g.fill();
    // a drip running down from it
    if (r() < 0.45) {
      const L = (8 + r() * 18) * u;
      g.strokeStyle = 'rgba(110,68,24,0.5)';
      g.lineCap = 'round';
      g.lineWidth = (1.4 + r() * 1.6) * u;
      g.beginPath(); g.moveTo(x + (r() - 0.5) * R, y + R * 0.6); g.quadraticCurveTo(x + (r() - 0.5) * R, y + R + L * 0.5, x + (r() - 0.5) * R * 0.5, y + R + L); g.stroke();
      g.fillStyle = 'rgba(100,60,20,0.55)';
      g.beginPath(); g.arc(x + (r() - 0.5) * R * 0.5, y + R + L, 1.6 * u, 0, Math.PI * 2); g.fill();
    }
  }
  // the painted grime: drips, rings and dried flecks inside the stains
  const gt = skin('fx_grime_tile');
  if (gt) {
    const ts = Math.max(f.w, f.h) * 0.6;
    g.save();
    g.globalCompositeOperation = 'source-atop';
    g.globalAlpha = 0.55;
    for (let y = f.y0; y < f.y0 + f.h; y += ts) for (let x = f.x0; x < f.x0 + f.w; x += ts) g.drawImage(gt, x, y, ts, ts);
    g.restore();
  }
  // a cup ring
  if (r() < 0.5) {
    const x = f.x0 + f.w * (0.25 + r() * 0.5), y = f.y0 + f.h * (0.25 + r() * 0.5);
    const R = (10 + r() * 10) * u;
    g.strokeStyle = 'rgba(120,76,30,0.45)';
    g.lineWidth = 2 * u;
    g.beginPath(); g.arc(x, y, R, 0.3, Math.PI * 1.85); g.stroke();
    g.lineWidth = 0.8 * u;
    g.strokeStyle = 'rgba(80,46,16,0.45)';
    g.beginPath(); g.arc(x, y, R + 1.2 * u, 0.5, Math.PI * 1.7); g.stroke();
  }
  // crumbs stuck in it
  const crumbs = Math.round(18 * amt);
  for (let i = 0; i < crumbs; i++) {
    g.fillStyle = r() < 0.5 ? 'rgba(150,104,52,0.8)' : 'rgba(96,66,34,0.8)';
    const x = f.x0 + f.w * (0.15 + r() * 0.7), y = f.y0 + f.h * (0.15 + r() * 0.7);
    g.beginPath(); g.ellipse(x, y, (0.6 + r()) * u, (0.4 + r() * 0.6) * u, r() * 3, 0, Math.PI * 2); g.fill();
  }
  g.restore();
}

/** Rust on metal: speckled orange-brown blooms around pits, streaks running down. */
function paintRust(f: GrimeFace, r: () => number, amt: number, scale: number): void {
  const g = ctxOf(f, 'grime');
  const u = scale / 100;
  const n = Math.round((4 + r() * 4) * amt + 1);
  for (let i = 0; i < n; i++) {
    const x = f.x0 + f.w * (0.12 + r() * 0.76), y = f.y0 + f.h * (0.12 + r() * 0.76);
    const R = (4 + r() * 10) * u;
    const p = blob(x, y, R, r, 24);
    const gr = g.createRadialGradient(x, y, R * 0.1, x, y, R * 1.15);
    gr.addColorStop(0, 'rgba(110,42,12,0.85)');
    gr.addColorStop(0.55, 'rgba(176,82,28,0.65)');
    gr.addColorStop(1, 'rgba(206,128,60,0.15)');
    g.fillStyle = gr;
    g.fill(p);
    // pits and grains
    for (let k = 0; k < 26; k++) {
      const a = r() * Math.PI * 2, d = Math.sqrt(r()) * R;
      g.fillStyle = r() < 0.5 ? 'rgba(80,28,8,0.8)' : 'rgba(222,140,70,0.7)';
      g.beginPath(); g.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, (0.25 + r() * 0.5) * u, 0, Math.PI * 2); g.fill();
    }
    // a rust run streaking down
    if (r() < 0.5) {
      const L = (10 + r() * 20) * u;
      const sg = g.createLinearGradient(x, y, x, y + R + L);
      sg.addColorStop(0, 'rgba(160,70,24,0.55)'); sg.addColorStop(1, 'rgba(160,70,24,0)');
      g.strokeStyle = sg;
      g.lineWidth = R * 0.5;
      g.lineCap = 'round';
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * R * 0.4, y + R + L); g.stroke();
    }
  }
  g.restore();
}

function paintPrints(f: GrimeFace, r: () => number, scale: number): void {
  const g = ctxOf(f, 'prints');
  const u = scale / 100;
  const n = 2 + Math.floor(r() * 3);
  for (let i = 0; i < n; i++) {
    const x = f.x0 + f.w * (0.15 + r() * 0.7), y = f.y0 + f.h * (0.15 + r() * 0.7);
    const rx = (5 + r() * 3) * u, ry = rx * 1.35, rot = (r() - 0.5) * 1.6;
    g.save();
    g.translate(x, y);
    g.rotate(rot);
    // the oily smear under it
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, ry * 1.3);
    gr.addColorStop(0, 'rgba(228,226,240,0.28)');
    gr.addColorStop(1, 'rgba(228,226,240,0)');
    g.fillStyle = gr;
    g.beginPath(); g.ellipse(0, 0, rx * 1.4, ry * 1.3, 0, 0, Math.PI * 2); g.fill();
    // an oily film catches the light in faint rainbow colours
    const ir = g.createLinearGradient(-rx, -ry, rx, ry);
    ir.addColorStop(0, 'rgba(255,170,220,0.10)'); ir.addColorStop(0.5, 'rgba(170,255,210,0.08)'); ir.addColorStop(1, 'rgba(170,200,255,0.10)');
    g.fillStyle = ir;
    g.beginPath(); g.ellipse(0, 0, rx * 1.2, ry * 1.15, 0, 0, Math.PI * 2); g.fill();
    // ridges: a loose whorl of ellipses
    g.lineWidth = 0.42 * u;
    for (let k = 1; k <= 9; k++) {
      const t = k / 9;
      g.strokeStyle = `rgba(${k % 2 ? '214,212,232' : '190,206,222'},${0.42 * (1 - t * 0.6)})`;
      g.beginPath(); g.ellipse((r() - 0.5) * 0.6 * u, -t * 0.8 * u, rx * t, ry * t, 0, Math.PI * (0.05 + r() * 0.1), Math.PI * (1.85 + r() * 0.12)); g.stroke();
    }
    g.restore();
  }
  // a broad greasy wipe
  if (r() < 0.6) {
    const x = f.x0 + f.w * (0.2 + r() * 0.6), y = f.y0 + f.h * (0.2 + r() * 0.6);
    g.save();
    g.filter = `blur(${(3 * u * f.res).toFixed(1)}px)`;
    g.strokeStyle = 'rgba(220,222,236,0.22)';
    g.lineWidth = 9 * u;
    g.lineCap = 'round';
    g.beginPath(); g.moveTo(x - 14 * u, y + 4 * u); g.quadraticCurveTo(x, y - 6 * u, x + 16 * u, y + 2 * u); g.stroke();
    g.restore();
  }
  g.restore();
}

// ---------------- reading what is left ----------------

const probe = typeof document !== 'undefined' ? canvas(G, G) : (null as unknown as HTMLCanvasElement);
const probeCtx = probe ? probe.getContext('2d', { willReadFrequently: true })! : (null as unknown as CanvasRenderingContext2D);

function sample(src: HTMLCanvasElement, out: Float32Array): number {
  probeCtx.clearRect(0, 0, G, G);
  probeCtx.drawImage(src, 0, 0, G, G);
  const d = probeCtx.getImageData(0, 0, G, G).data;
  let s = 0;
  // traces too faint to see (8-bit erasing never quite reaches 0) count as clean
  for (let i = 0; i < G * G; i++) { const v = d[i * 4 + 3]; const a = v < 10 ? 0 : v / 255; out[i] = a; s += a; }
  return s;
}

function insideOf(f: GrimeFace): void {
  const c = canvas(f.w * f.res, f.h * f.res);
  const g = c.getContext('2d')!;
  g.setTransform(f.res, 0, 0, f.res, -f.x0 * f.res, -f.y0 * f.res);
  g.fillStyle = '#000';
  g.fill(f.shape);
  sample(c, f.inside);
  for (let i = 0; i < f.inside.length; i++) f.inside[i] = f.inside[i] > 0.5 ? 1 : 0;
}

function area(f: GrimeFace): number {
  let s = 0;
  for (let i = 0; i < f.inside.length; i++) s += f.inside[i];
  return Math.max(1, s);
}

/** Re-read what is there (first call: remember it as "all of it"). */
export function measure(f: GrimeFace, first = false): void {
  for (const l of LAYERS) {
    // A brush usually touches just the dust. Avoid a synchronous canvas
    // readback for every other layer at each progress-bar refresh.
    if (!first && !f.pending.has(l)) continue;
    const s = sample(f.layers[l], f.grid[l]);
    if (l === 'foam' || l === 'water') { f.left[l] = f.inside.length && !first ? clamp(s / (area(f) * 0.6), 0, 1) : 0; continue; }
    if (first) f.init[l] = s;
    f.left[l] = f.init[l] > 0.5 ? clamp(s / f.init[l], 0, 1) : 0;
  }
  f.pending.clear();
}

/** Share of the whole solid face covered by foam, excluding holes (the foam step's goal). */
export function foamCoverage(f: GrimeFace): number {
  let want = 0, got = 0;
  for (let i = 0; i < f.inside.length; i++) {
    if (!f.inside[i]) continue;
    want++;
    if (f.grid.foam[i] > 0.3) got++;
  }
  return want ? got / want : 1;
}

/** Share of the face that is wet (the mist step's goal). */
export function wetCover(f: GrimeFace): number {
  let want = 0, got = 0;
  for (let i = 0; i < f.inside.length; i++) {
    if (!f.inside[i]) continue;
    want++;
    if (f.grid.water[i] > 0.18) got++;
  }
  return want ? got / want : 1;
}

/**
 * The cell that needs the current step most, in face units: `want` says what
 * the step works on (layers to take off), or 'cover' for a spray that must
 * cover the whole face, including areas without a stain.
 */
export function worstFor(f: GrimeFace, want: Layer[] | 'foamCover' | 'wetCover'): { x: number; y: number } | null {
  let best = 0.04, bi = -1;
  for (let i = 0; i < G * G; i++) {
    let v = 0;
    if (want === 'foamCover') v = f.inside[i] && f.grid.foam[i] <= 0.3 ? 1 : 0;
    else if (want === 'wetCover') v = f.inside[i] && f.grid.water[i] <= 0.18 ? 0.5 : 0;
    else for (const l of want) v = Math.max(v, f.grid[l][i]);
    if (v > best) { best = v; bi = i; }
  }
  if (bi < 0) return null;
  const gx = bi % G, gy = Math.floor(bi / G);
  return { x: f.x0 + ((gx + 0.5) / G) * f.w, y: f.y0 + ((gy + 0.5) / G) * f.h };
}

/** What lies under a point (face units), from the last measure: amount of each layer. */
export function cellAt(f: GrimeFace, x: number, y: number): Record<Layer, number> | null {
  const gx = Math.floor(((x - f.x0) / f.w) * G), gy = Math.floor(((y - f.y0) / f.h) * G);
  if (gx < 0 || gy < 0 || gx >= G || gy >= G) return null;
  const i = gy * G + gx;
  return { loose: f.grid.loose[i], dust: f.grid.dust[i], grime: f.grid.grime[i], prints: f.grid.prints[i], foam: f.grid.foam[i], water: f.grid.water[i] };
}

// ---------------- acting on the face ----------------

function eraseDisc(g: CanvasRenderingContext2D, x: number, y: number, rr: number, a: number, ang = 0, squash = 1): void {
  if (squash !== 1) {
    g.save();
    g.translate(x, y);
    g.rotate(ang);
    g.scale(1, squash);
    x = y = 0;
  }
  const gr = g.createRadialGradient(x, y, rr * 0.2, x, y, rr);
  gr.addColorStop(0, `rgba(0,0,0,${clamp(a, 0, 1)})`);
  gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr;
  g.fillRect(x - rr, y - rr, 2 * rr, 2 * rr);
  if (squash !== 1) g.restore();
}

function foamPuffs(f: GrimeFace, x: number, y: number, R: number, n: number, r: () => number, big = false): void {
  f.pending.add('foam');
  const g = ctxOf(f, 'foam');
  // A continuous wet film with a soft meniscus and bubbles on top.
  const film=g.createRadialGradient(x,y,.05*R,x,y,R);
  film.addColorStop(0,'rgba(247,252,255,.91)');
  film.addColorStop(.58,'rgba(230,244,250,.78)');
  film.addColorStop(.88,'rgba(193,219,240,.46)');
  film.addColorStop(1,'rgba(155,194,225,0)');
  g.fillStyle=film;g.fillRect(x-R,y-R,R*2,R*2);
  for (let i = 0; i < n; i++) {
    const a = r() * Math.PI * 2, d = Math.sqrt(r()) * R;
    const bx = x + Math.cos(a) * d, by = y + Math.sin(a) * d;
    const br = R * (big ? 0.046 + r() ** 2 * 0.135 : 0.06 + r() * 0.12);
    g.fillStyle = 'rgba(214,234,246,0.64)';
    g.beginPath(); g.arc(bx, by, br, 0, Math.PI * 2); g.fill();
    g.strokeStyle = 'rgba(170,200,230,0.8)';
    g.lineWidth = br * 0.16;
    g.stroke();
    g.fillStyle = 'rgba(255,255,255,0.95)';
    g.beginPath(); g.arc(bx - br * 0.35, by - br * 0.35, br * 0.25, 0, Math.PI * 2); g.fill();
  }
  g.restore();
}

// Bake refraction, a crescent of light and a small cast shadow just once.
let bead: HTMLCanvasElement | undefined;
function waterBead(): HTMLCanvasElement {
  if (bead) return bead;
  bead = canvas(48, 48);
  const c = bead.getContext('2d')!;
  const shadow = c.createRadialGradient(25, 27, 12, 25, 27, 21);
  shadow.addColorStop(0, 'rgba(28,52,73,0.32)');
  shadow.addColorStop(1, 'rgba(28,52,73,0)');
  c.fillStyle = shadow;
  c.fillRect(0, 0, 48, 48);
  const water = c.createRadialGradient(29, 33, 1, 24, 24, 18);
  water.addColorStop(0, 'rgba(225,249,255,0.85)');
  water.addColorStop(0.42, 'rgba(157,214,249,0.41)');
  water.addColorStop(0.84, 'rgba(67,131,179,0.22)');
  water.addColorStop(1, 'rgba(63,101,140,0.61)');
  c.fillStyle = water;
  c.beginPath(); c.arc(24, 24, 18, 0, Math.PI * 2); c.fill();
  c.fillStyle = 'rgba(255,255,255,0.96)';
  c.beginPath(); c.ellipse(17, 15, 6.4, 3.5, -0.64, 0, Math.PI * 2); c.fill();
  c.beginPath(); c.arc(25, 11, 2, 0, Math.PI * 2); c.fill();
  return bead;
}

function droplets(f: GrimeFace, x: number, y: number, R: number, n: number, r: () => number, fine: boolean): void {
  f.pending.add('water');
  const g = ctxOf(f, 'water');
  // The moving stream sweeps away old droplets. Repeated passes must not
  // turn the clear water into an opaque blue coat.
  if(!fine){
    g.globalCompositeOperation='destination-out';
    eraseDisc(g,x,y,R*1.2,.41);
    g.globalCompositeOperation='source-over';
  }
  // a thin wet sheen first, then beads
  const gr = g.createRadialGradient(x, y, 0, x, y, R);
  gr.addColorStop(0, `rgba(190,220,250,${fine ? 0.14 : 0.135})`);
  gr.addColorStop(1, 'rgba(190,220,250,0)');
  g.fillStyle = gr;
  g.beginPath(); g.arc(x, y, R, 0, Math.PI * 2); g.fill();
  for (let i = 0; i < n; i++) {
    const a = r() * Math.PI * 2, d = Math.sqrt(r()) * R;
    const bx = x + Math.cos(a) * d, by = y + Math.sin(a) * d;
    const br = R * (fine ? 0.024 + r() * 0.043 : 0.045 + r() * 0.09);
    const rw = br * 1.33, rh = rw * (0.9 + r() * 0.25);
    let endX = bx, endY = by;
    // Large drops collect at the foot of a slightly meandering trail.
    if (!fine && br > R * 0.07 && r() < 0.3) {
      endX += (r() - 0.5) * br;
      endY += br * (2 + r() * 3);
      g.strokeStyle = 'rgba(166,208,235,0.3)';
      g.lineWidth = br * 0.68;
      g.lineCap = 'round';
      g.beginPath(); g.moveTo(bx, by); g.quadraticCurveTo(bx, (by + endY) / 2, endX, endY); g.stroke();
    }
    g.drawImage(waterBead(), endX - rw, endY - rh, 2 * rw, 2 * rh);
  }
  g.restore();
}

/**
 * One unit of `act` at (x, y) in face units: `amt` is the work done (a rub:
 * distance / 10 px; a spray: frames held), `R` the reach, (dx, dy) the stroke
 * direction. Returns roughly how much of each layer it touched (for particles).
 */
export function apply(f: GrimeFace, act: Act, x: number, y: number, dx: number, dy: number, amt: number, R: number, r: () => number): Record<Layer, number> {
  const got: Record<Layer, number> = { loose: 0, dust: 0, grime: 0, prints: 0, foam: 0, water: 0 };
  const under = cellAt(f, x, y);
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len, uy = dy / len;
  const k = clamp(amt, 0, 3);
  if (!k) return got;
  const spraying = act === 'foam' || act === 'air' || act === 'dry' || act === 'rinse' || act === 'mist';
  for (const l of LAYERS) {
    const base = RATE[act][l] ?? 0;
    let rate = spraying ? 1 - (1 - base) ** k : base * k;
    // nothing left of this layer (as of the last measure): no need to erase it
    if (rate <= 0 || f.left[l] <= 0.0001) continue;
    // The sponge lifts softened residue even after it parts the foam.
    if (act === 'scrub' && l === 'grime') rate *= under && under.foam > FOAM_NEED ? 1 : 0.78;
    // a cleaner mist lifts the grease that the cloth then takes
    if ((act === 'wipe' || act === 'polish') && l === 'prints') rate *= under && under.water > 0.1 ? 1.6 : 1;
    if (under) got[l] = under[l] * rate;
    f.pending.add(l);
    const g = ctxOf(f, l, false);
    g.globalCompositeOperation = 'destination-out';
    if (act === 'brush' || act==='detail') {
      // bristle tufts across the stroke: streaks along the way it moves
      const n = 5;
      for (let i = 0; i < n; i++) {
        const o = (i / (n - 1) - 0.5) * R * 1.6;
        eraseDisc(g, x - uy * o, y + ux * o, R * (0.28 + r() * 0.12), rate * (0.8 + r() * 0.5));
      }
    } else if (act === 'air') {
      // The pressure core scours the aim point, widening downstream.
      const angle = Math.atan2(uy, ux);
      eraseDisc(g, x, y, R*.78, rate);
      eraseDisc(g, x+ux*R*.64, y+uy*R*.64, R*1.08, rate*.88, angle, .7);
    } else if (act === 'scrub') {
      // little circles: a sponge never goes straight
      for (let i = 0; i < 3; i++) eraseDisc(g, x + (r() - 0.5) * R * 0.5, y + (r() - 0.5) * R * 0.5, R * 0.7, rate * 0.6, Math.atan2(uy, ux), 0.75);
    } else if (act === 'wipe' || act === 'polish') {
      eraseDisc(g, x, y, R * 1.15, rate, Math.atan2(uy, ux), 0.85);
    } else {
      // sprays: a soft cone
      eraseDisc(g, x, y, R, rate);
    }
    g.globalCompositeOperation = 'source-over';
  }
  if(act==='detail' && got.grime>0){
    // Streaks of oily cleaner follow the tufts. Wipe removes this residue.
    f.pending.add('water');
    const g=ctxOf(f,'water');
    g.translate(x,y);g.rotate(Math.atan2(dy,dx));
    g.globalAlpha=Math.min(.66,got.grime*3);
    g.lineCap='round';
    for(let j=-4;j<=4;j++){
      g.strokeStyle=j%2?'#ffecc1':'#94714c';
      g.lineWidth=R*(.03+.045*r());
      g.beginPath();g.moveTo(-R*.6,j*.13*R);g.quadraticCurveTo(0,j*.13*R-R*.13,R*.46,j*.13*R);g.stroke();
    }
    g.restore();
  }
  // Deposit at the recipe's 60 Hz rate. Retain sub-frame work on high
  // refresh screens so a second of mist always leaves the same wetness.
  if (act === 'foam' || act === 'rinse' || act === 'mist') {
    f.sprayCarry += k;
    while (f.sprayCarry >= 1) {
      f.sprayCarry -= 1;
      if (act === 'foam') foamPuffs(f, x, y, R * 1.2, 9, r, true);
      else if (act === 'rinse') droplets(f, x, y, R * 1.16, 5, r, false);
      else droplets(f, x, y, R * 1.25, 7, r, true);
    }
  }
  if(act==='scrub'){
    // Displace suds to each side of the sponge. Narrow grooves follow the
    // actual swipe, opening a clean window while leaving lather to rinse.
    f.pending.add('foam');
    const g=ctxOf(f,'foam');
    g.translate(x,y);g.rotate(Math.atan2(uy,ux));
    g.globalCompositeOperation='destination-out';
    g.fillStyle='rgba(0,0,0,'+Math.min(.72,k*.46)+')';
    g.beginPath();g.ellipse(0,0,R*.85,R*.69,0,0,Math.PI*2);g.fill();
    for(let i=-4;i<=4;i++){
      const v=i*.15*R;
      g.strokeStyle='rgba(0,0,0,'+Math.min(.89,k*.62)+')';g.lineWidth=R*.061;
      g.beginPath();g.moveTo(-R*.78,v);g.quadraticCurveTo(0,v-R*.13,R*.63,v);g.stroke();
    }
    // Leave two banks of aerated slurry and translucent brush tracks.
    g.globalCompositeOperation='source-over';
    g.lineCap='round';
    g.globalAlpha=Math.min(1,k*1.4);
    for(const sign of [-1,1]){
      for(const [width,color] of [[.22,'rgba(102,84,58,.21)'],[.15,'rgba(226,234,227,.68)'],[.045,'rgba(255,255,255,.92)']] as const){
        g.strokeStyle=color;g.lineWidth=width*R;
        g.beginPath();g.moveTo(-R*.54,sign*.65*R);g.quadraticCurveTo(0,sign*.9*R,.54*R,sign*.62*R);g.stroke();
      }
      for(let i=0;i<4;i++){
        g.fillStyle=i%2?'#ffffffca':'#adcbdc99';
        g.beginPath();g.arc((r()-.5)*R,sign*(.63+r()*.18)*R,(.025+r()*.065)*R,0,Math.PI*2);g.fill();
      }
    }
    g.strokeStyle='rgba(255,248,219,.27)';g.lineWidth=.035*R;
    for(let i=-2;i<=2;i++){
      const y=i*.19*R;
      g.beginPath();g.moveTo(-R*.65,y);g.quadraticCurveTo(0,y-.22*R,R*.5,y);g.stroke();
    }
    g.restore();
  }
  if (act === 'scrub' && got.grime > 0) {
    // dissolved grime tints the foam
    const g = ctxOf(f, 'foam');
    g.globalCompositeOperation = 'source-atop';
    f.pending.add('foam');
    g.fillStyle = `rgba(150,110,60,${1 - 0.95 ** k})`;
    g.beginPath(); g.arc(x, y, R * 0.7, 0, Math.PI * 2); g.fill();
    g.globalCompositeOperation = 'source-over';
    g.restore();
  }
  return got;
}

// Complete only the active treatment. Paint behind existing bubbles and
// droplets so the player's spray pattern survives the final coverage pass.
export function finishCoverage(f: GrimeFace, l: 'foam' | 'water'): void {
  const g = ctxOf(f, l);
  g.globalCompositeOperation = 'destination-over';
  g.fillStyle = l === 'foam' ? 'rgba(233,246,254,.86)' : 'rgba(151,218,255,.38)';
  g.fillRect(f.x0, f.y0, f.w, f.h);
  g.restore();
  f.pending.add(l);
  measure(f);
  f.sprayCarry = 0;
}

// Multi-pass dust removal must leave the prescribed amount for the next tool.
export function trimLayer(f: GrimeFace, l: Layer, until: number): void {
  if (f.left[l] <= until) return;
  const g = ctxOf(f, l, false);
  g.save();
  g.globalCompositeOperation = 'destination-out';
  g.globalAlpha = 1 - until / f.left[l];
  g.fillStyle = '#000';
  g.fillRect(f.x0, f.y0, f.w, f.h);
  g.restore();
  f.pending.add(l);
  measure(f);
}

/** Wipe away the last traces (the finish of a face). */
export function clearAll(f: GrimeFace): void {
  for (const l of LAYERS) clearLayer(f, l);
  f.sprayCarry = 0;
}

/** Clear one layer (the last specks once its step is done). */
export function clearLayer(f: GrimeFace, l: Layer): void {
  f.pending.delete(l);
  const c = f.layers[l];
  { const g = c.getContext('2d')!; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); }
  f.left[l] = 0;
  f.grid[l].fill(0);
}

/** Draw the face's dirt in part-local units (caller clips / mirrors). */
export function drawGrime(c: CanvasRenderingContext2D, f: GrimeFace): void {
  c.drawImage(f.layers.grime, f.x0, f.y0, f.w, f.h);
  c.drawImage(f.layers.dust, f.x0, f.y0, f.w, f.h);
  if (f.left.loose > 0) c.drawImage(f.layers.loose, f.x0, f.y0, f.w, f.h);
  c.drawImage(f.layers.prints, f.x0, f.y0, f.w, f.h);
  c.save();c.globalAlpha*=.87;
  c.drawImage(f.layers.water, f.x0, f.y0, f.w, f.h);
  c.restore();
  c.drawImage(f.layers.foam, f.x0, f.y0, f.w, f.h);
}
