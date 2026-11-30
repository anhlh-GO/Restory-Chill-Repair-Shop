// Painted art from the reskin (reskin/RESKIN_GUIDE.md): WebP files in src/assets/reskin,
// produced from the ChatGPT images by reskin/tools/process.py. Every file is inlined
// into the one dist/index.html by Vite. Anything not there yet (or still decoding)
// returns null, and the caller draws its old procedural look instead.
//
// Images decode only when first asked for (144 character sprites decoded at once would
// take a few hundred MB on a phone): a customer's sprites are preloaded when they walk
// in, and the previous customers' are released.

import type { C } from '../core/draw';

const found = import.meta.glob('../assets/reskin/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;

const urls = new Map<string, string>();
for (const [path, url] of Object.entries(found)) urls.set(path.slice(path.lastIndexOf('/') + 1).replace(/\.webp$/, ''), url);

const imgs = new Map<string, HTMLImageElement>();

function load(name: string): HTMLImageElement | null {
  let im = imgs.get(name);
  if (im) return im;
  const url = urls.get(name);
  if (!url) return null;
  im = new Image();
  im.decoding = 'async';
  im.onload = () => { loaded++; };
  im.src = url;
  imgs.set(name, im);
  return im;
}

let loaded = 0;
/** Goes up each time an image finishes decoding: caches built from art key on it to rebuild once. */
export function skinTick(): number {
  return loaded;
}

/** The image if it is in the build and decoded, else null (asking starts the decode). */
export function skin(name: string): HTMLImageElement | null {
  const im = load(name);
  return im && im.complete && im.naturalWidth > 0 ? im : null;
}

/** Start decoding every image whose name starts with `prefix`. */
export function preloadSkins(prefix: string): void {
  for (const name of urls.keys()) if (name.startsWith(prefix)) load(name);
}

/** Let go of decoded images whose name starts with `prefix` (except those starting with `keep`). */
export function releaseSkins(prefix: string, keep = '\0'): void {
  for (const [name, im] of imgs) {
    if (!name.startsWith(prefix) || name.startsWith(keep)) continue;
    im.src = '';
    imgs.delete(name);
  }
}

const crops = new Map<string, HTMLCanvasElement>();
/** A horizontal band of an image (fractions of its height), cut once and cached. */
export function skinBand(name: string, y0: number, y1: number): HTMLCanvasElement | null {
  const key = `${name}|${y0}|${y1}`;
  const hit = crops.get(key);
  if (hit) return hit;
  const im = skin(name);
  if (!im) return null;
  const c = document.createElement('canvas');
  const sy = Math.round(im.naturalHeight * y0), sh = Math.max(1, Math.round(im.naturalHeight * (y1 - y0)));
  c.width = im.naturalWidth; c.height = sh;
  c.getContext('2d')!.drawImage(im, 0, sy, im.naturalWidth, sh, 0, 0, im.naturalWidth, sh);
  crops.set(key, c);
  return c;
}

/** Is this art in the build at all (decoded or not)? */
export function hasSkin(name: string): boolean {
  return urls.has(name);
}

export interface Insets { l: number; t: number; r: number; b: number }

/**
 * Draw `im` stretched over a box as a 9-slice: the corners keep their shape,
 * edges stretch one way, the middle both. `ins` are in image pixels; `k` scales
 * them on screen (default: so the frame keeps its look at the box's height).
 */
export function nine(c: C, im: HTMLImageElement, x: number, y: number, w: number, h: number, ins: Insets, k?: number): void {
  const iw = (im as HTMLImageElement).naturalWidth || im.width, ih = (im as HTMLImageElement).naturalHeight || im.height;
  let s = k ?? 1;
  // never let the corners overlap
  s = Math.min(s, w / (ins.l + ins.r), h / (ins.t + ins.b));
  const L = ins.l * s, R = ins.r * s, T = ins.t * s, B = ins.b * s;
  const sx = [0, ins.l, iw - ins.r, iw], dx = [x, x + L, x + w - R, x + w];
  const sy = [0, ins.t, ih - ins.b, ih], dy = [y, y + T, y + h - B, y + h];
  for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) {
    const sw = sx[i + 1] - sx[i], sh = sy[j + 1] - sy[j];
    const ow = dx[i + 1] - dx[i], oh = dy[j + 1] - dy[j];
    if (sw > 0 && sh > 0 && ow > 0.5 && oh > 0.5) c.drawImage(im, sx[i], sy[j], sw, sh, dx[i], dy[j], ow + 0.5, oh + 0.5);
  }
}

/** A horizontal 3-slice (pills, bars, planks): the image is scaled to the box height, the caps keep their shape. */
export function three(c: C, im: HTMLImageElement | HTMLCanvasElement, x: number, y: number, w: number, h: number, capL: number, capR = capL): void {
  const iw = (im as HTMLImageElement).naturalWidth || im.width, ih = (im as HTMLImageElement).naturalHeight || im.height;
  const s = Math.min(h / ih, w / (capL + capR));
  const L = capL * s, R = capR * s;
  c.drawImage(im, 0, 0, capL, ih, x, y, L + 0.5, h);
  c.drawImage(im, capL, 0, iw - capL - capR, ih, x + L, y, Math.max(0, w - L - R) + 0.5, h);
  c.drawImage(im, iw - capR, 0, capR, ih, x + w - R, y, R, h);
}

/** A vertical 3-slice (the receipt): scaled to the box width, top and bottom keep their shape. */
export function threeV(c: C, im: HTMLImageElement, x: number, y: number, w: number, h: number, capT: number, capB = capT): void {
  const iw = (im as HTMLImageElement).naturalWidth || im.width, ih = (im as HTMLImageElement).naturalHeight || im.height;
  const s = w / iw;
  const T = capT * s, B = capB * s;
  c.drawImage(im, 0, 0, iw, capT, x, y, w, T + 0.5);
  c.drawImage(im, 0, capT, iw, ih - capT - capB, x, y + T, w, Math.max(0, h - T - B) + 0.5);
  c.drawImage(im, 0, ih - capB, iw, capB, x, y + h - B, w, B);
}

/** Draw an image to fit a box, keeping its proportions, centred. */
export function fitImg(c: C, im: HTMLImageElement, cx: number, cy: number, w: number, h: number): void {
  const k = Math.min(w / im.naturalWidth, h / im.naturalHeight);
  const dw = im.naturalWidth * k, dh = im.naturalHeight * k;
  c.drawImage(im, cx - dw / 2, cy - dh / 2, dw, dh);
}

// ---- the frames: where each piece of art may stretch (image pixels, after process.py) ----

export const INSETS: Record<string, Insets> = {
  ui_panel: { l: 58, t: 58, r: 58, b: 58 },
  ui_dialog: { l: 52, t: 78, r: 52, b: 52 },
  ui_hanging_sign: { l: 64, t: 210, r: 64, b: 64 },
  ui_notepad: { l: 56, t: 104, r: 56, b: 78 },
};
/** 3-slice caps (left, right) for pills and bars. */
export const CAPS: Record<string, [number, number]> = {
  ui_btn_green: [95, 95], ui_btn_orange: [94, 94], ui_btn_blue: [94, 94], ui_btn_gray: [95, 95],
  ui_cash_bar: [190, 97], ui_shelf_plank: [90, 90],
};

/** A wooden frame panel (popups, cards) if the art is in; false = draw the old one. */
export function panel(c: C, x: number, y: number, w: number, h: number, scale = 0.55): boolean {
  const im = skin('ui_panel');
  if (!im) return false;
  nine(c, im, x, y, w, h, INSETS.ui_panel, scale);
  return true;
}

/** Draw a painted icon centred on (cx, cy), fitting a size x size box; false = not there yet. */
export function drawIcon(c: C, name: string, cx: number, cy: number, size: number): boolean {
  const im = skin(name);
  if (!im) return false;
  fitImg(c, im, cx, cy, size, size);
  return true;
}

/**
 * A gadget's screen when it is on: the painted screen image filling a w x h box
 * centred on the origin (a circle when `round`), fading in with `power`.
 */
export function drawScreen(c: C, name: string, w: number, h: number, power: number, round = false): boolean {
  if (power <= 0.02) return false;
  const im = skin(name);
  if (!im) return false;
  c.save();
  c.beginPath();
  if (round) c.arc(0, 0, Math.min(w, h) / 2, 0, Math.PI * 2);
  else c.rect(-w / 2, -h / 2, w, h);
  c.clip();
  c.fillStyle = '#101216';
  c.fill();
  c.globalAlpha = Math.min(1, power);
  const k = Math.max(w / im.naturalWidth, h / im.naturalHeight);
  c.drawImage(im, -im.naturalWidth * k / 2, -im.naturalHeight * k / 2, im.naturalWidth * k, im.naturalHeight * k);
  c.restore();
  return true;
}

// the small, shared art decodes up front; characters wait for their customer (see Counter)
for (const p of ['ui_', 'icon_', 'tool_', 'fx_', 'decal_', 'tex_', 'bg_street']) preloadSkins(p);
