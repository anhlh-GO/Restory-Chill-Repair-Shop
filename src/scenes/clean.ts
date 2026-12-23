// Cleaning a part, step by step, like the cleaning games: every face gets a
// recipe from its material and its dirt, and each step has its one tool —
// brush the dust off, foam the grime, scrub, rinse, dry, polish. The player
// picks a tool from a shuffled rack. A wrong tool cannot change the surface.
//
//   circuit board   air blower → brush                        (never water)
//   glass / screen  air blower → cleaner mist → cloth
//   metal, greasy   foam → scrub → cloth                      (no rinse near metal)
//   plastic/rubber, greasy  foam → scrub → rinse → dryer → polish?
//   plastic, dusty  brush → (mist → cloth if fingerprinted)

import type { C } from '../core/draw';
import { rrc } from '../core/draw';
import type { PartDef } from '../content/device';
import type { UIKey } from '../core/i18n';
import { skin } from '../content/skins';
import { DONE_AT, foamCoverage, wetCover, type Act, type GrimeFace, type Layer, type Profile } from './grime';

export type ToolArt = 'brush' | 'sponge' | 'cloth' | 'foamer' | 'hose' | 'dryer' | 'blower' | 'mister';
export type Goal = Layer[] | 'foamCover' | 'wetCover';

export interface Step {
  act: Act;
  tool: ToolArt;
  /** rub: drag it over the dirt; spray: hold it over the spot. */
  mode: 'rub' | 'spray';
  goal: Goal;
  /** For a first pass that a later step finishes: the share of the goal layers that may stay. */
  until?: number;
  icon: string;
}

const S = {
  detail: (): Step => ({ act:'detail', tool:'brush', mode:'rub', goal:['grime'], icon:'🖌' }),
  brush: (until?: number): Step => ({ act: 'brush', tool: 'brush', mode: 'rub', goal: ['dust'], until, icon: '🖌' }),
  air: (): Step => ({ act: 'air', tool: 'blower', mode: 'spray', goal: ['loose'], icon: '💨' }),
  foam: (): Step => ({ act: 'foam', tool: 'foamer', mode: 'spray', goal: 'foamCover', icon: '🫧' }),
  scrub: (): Step => ({ act: 'scrub', tool: 'sponge', mode: 'rub', goal: ['grime'], icon: '🧽' }),
  rinse: (): Step => ({ act: 'rinse', tool: 'hose', mode: 'spray', goal: ['foam', 'dust'], icon: '🚿' }),
  dry: (): Step => ({ act: 'dry', tool: 'dryer', mode: 'spray', goal: ['water'], icon: '🌬' }),
  wipe: (goal: Layer[]): Step => ({ act: 'wipe', tool: 'cloth', mode: 'rub', goal, icon: '🧻' }),
  mist: (): Step => ({ act: 'mist', tool: 'mister', mode: 'spray', goal: 'wetCover', icon: '💧' }),
  polish: (): Step => ({ act: 'polish', tool: 'cloth', mode: 'rub', goal: ['prints', 'water'], icon: '✨' }),
};

/** How dirty a face starts, by what the part is made of and how the level meant it (its tool). */
export function profileFor(def: PartDef, r: () => number): Profile {
  const profile = materialProfile(def, r);
  const steps = recipeFor(def, {has: {dust: !!profile.dust, grime: !!profile.grime, prints: !!profile.prints}});
  if (steps.some(s => s.act === 'air')) {
    profile.loose = def.mat === 'glass' ? .82 : 1;
    // Optical surfaces get loose particles only, never a required brush pass.
    if (!steps.some(s => s.act === 'brush')) profile.dust = 0;
  }
  return profile;
}

function materialProfile(def: PartDef, r: () => number): Profile {
  const mat = def.mat ?? 'plastic';
  if (def.dryOnly || mat === 'pcb' || /battery|motor|speaker|driver|wiring|contact|element/i.test(def.id)) return { dust: 1, grime: 0, prints: 0 };
  const greasy = def.tool === 'sponge';
  switch (mat) {
    
    case 'glass': return { dust: 0.62, grime: 0, prints: 1 };
    case 'metal': return { dust: 0.6, grime: greasy ? 0.9 : r() < 0.4 ? 0.5 : 0, prints: 0.6, rust: true };
    case 'rubber': return { dust: 0.9, grime: greasy ? 1 : 0, prints: 0 };
    default: return greasy
      ? { dust: 0.82, grime: 1, prints: r() < 0.7 ? 0.8 : 0 }
      : { dust: 1, grime: r() < 0.3 ? 0.5 : 0, prints: r() < 0.6 ? 0.7 : 0 };
  }
}

/** The steps that clean this face, in order. */
export function recipeFor(def: PartDef, f: {has: Pick<GrimeFace['has'], 'dust'|'grime'|'prints'> & {loose?:boolean}}): Step[] {
  const mat = def.mat ?? 'plastic';
  const { dust, grime, prints } = f.has;
  if (def.dryOnly || mat === 'pcb' || /battery|motor|speaker|driver|wiring|contact|element/i.test(def.id)) {
    return [S.air(), S.brush()];
  }
  if (mat === 'glass') return [...(dust || f.has.loose ? [S.air()] : []), S.mist(), S.polish()];
  if (grime) {
    if (def.care==='grooves') return [S.air(),S.mist(),S.detail(),S.wipe(['water','prints','dust'])];
    if (def.care==='kitchen') return [S.mist(),S.foam(),S.scrub(),S.wipe(['foam','water','dust','prints'])];
    if (def.care==='vents') return [S.air(),S.brush(),S.mist(),S.detail(),S.wipe(['water','prints'])];
    if (mat === 'metal') return [S.brush(), S.foam(), S.scrub(), S.wipe(['foam', 'water', 'prints', 'dust'])];
    if (mat === 'rubber' || /foam|strap|sleeve|frame/i.test(def.id))
      return [S.foam(), S.scrub(), S.wipe(['foam','dust','prints','water'])];
    if (/grid|guard|cage|grill|panel/i.test(def.id))
      return [S.air(), S.foam(), S.scrub(), S.rinse(), S.dry(), ...(prints ? [S.polish()] : [])];
    return [S.foam(), S.scrub(), S.rinse(), S.dry(), ...(prints ? [S.polish()] : [])];
  }
  const steps: Step[] = [];
  if (dust) {
    if (def.care === 'vents' || /filter|grid|guard|grill|fan|rotor/i.test(def.id)) steps.push(S.air());
    steps.push(S.brush());
  }
  if (prints) steps.push(S.mist(), S.wipe(['water', 'prints']));
  return steps.length ? steps : [S.wipe(['dust', 'prints'])];
}

export const CLEAN_GOAL = .9;

function coverOf(f: GrimeFace, g: 'foamCover' | 'wetCover'): number {
  return g === 'foamCover' ? foamCoverage(f) : wetCover(f);
}

/** What a goal layer must come down to for this step. */
function target(s: Step, l: Layer): number {
  return s.until !== undefined ? Math.max(DONE_AT[l], s.until) : DONE_AT[l];
}

/** Has this step done its job on the face? */
export function stepDone(f: GrimeFace, s: Step): boolean {
  if (s.goal === 'foamCover' || s.goal === 'wetCover') return coverOf(f, s.goal) >= CLEAN_GOAL;
  return s.goal.every((l) => f.left[l] <= target(s, l));
}

/** The goal layers' amounts when the step began (for its progress bar). */
export function stepStart(f: GrimeFace): Record<Layer, number> {
  return { ...f.left };
}

/** 0..1 how far the step is. */
export function stepProgress(f: GrimeFace, s: Step, start: Record<Layer, number>): number {
  if (s.goal === 'foamCover' || s.goal === 'wetCover') return coverOf(f, s.goal);
  let need = 0, got = 0;
  for (const l of s.goal) {
    const t = s.until ?? 0;
    const span = Math.max(0, start[l] - t);
    need += span;
    got += Math.min(span, Math.max(0, start[l] - f.left[l]));
  }
  return need > 0 ? Math.min(1, got / need) : 1;
}

/** The i18n keys of a step: its name and what to do. */
export function stepKeys(s: Step): { name: UIKey; hint: UIKey } {
  const k = s.act === 'wipe' && s.goal instanceof Array && s.goal.includes('foam') ? 'wipeFoam' : s.act;
  return { name: `st_${s.act}` as UIKey, hint: `sh_${k}` as UIKey };
}

// ---------------- the spray tools, drawn in 2D over the part ----------------
// Each is drawn with its nozzle at (0, 0) pointing down-left at the spot it works on.

function shade(c: C, x: number, y: number, w: number, h: number, r: number, col: string, hi: string): void {
  const g = c.createLinearGradient(x - w / 2, 0, x + w / 2, 0);
  g.addColorStop(0, hi); g.addColorStop(0.45, col); g.addColorStop(1, col);
  c.fillStyle = g;
  c.beginPath(); rrc(c, x, y, w, h, r); c.fill();
}

// Local +x follows the stream. Each filament has its own travel time and
// phase, so fine spray stays coherent as the player sweeps the nozzle.
function stream(c: C, tool: ToolArt, s: number, reach: number, t: number): void {
  const air = tool === 'dryer' || tool === 'blower';
  const rinse = tool === 'hose', foam = tool === 'foamer';
  const spread = (air ? 0.64 : rinse ? 0.23 : foam ? 0.35 : 0.53) * reach;
  const tone = tool === 'dryer' ? '255,222,188' : foam ? '255,240,250' : '205,239,255';
  const end = reach * 1.24;
  const haze = c.createRadialGradient(reach * 0.8, 0, 0, reach * 0.8, 0, spread * 1.4);
  haze.addColorStop(0, `rgba(${tone},${air ? 0.13 : 0.35})`);
  haze.addColorStop(1, `rgba(${tone},0)`);
  c.fillStyle = haze;
  c.fillRect(0, -spread * 1.4, end * 1.3, spread * 2.8);
  c.lineCap = 'round';
  const count = air ? 5 : rinse ? 7 : foam ? 10 : 18;
  for (let i = 0; i < count; i++) {
    const lateral = i / (count - 1) * 2 - 1;
    const u = (i * 0.618 + t * ((air ? 3.2 : rinse ? 6 : 4) + i % 3 * 0.31)) % 1;
    const drift = Math.sin(t * 9 + i * 1.3) * (air ? 0.12 : 0.045);
    const offset = (lateral + drift) * spread;
    if (rinse || air) {
      const start = air ? u * 0.85 : 0;
      const stop = air ? u * 0.85 + 0.3 : 0.8 + u * 0.18;
      const w = lateral * (air ? 3.4 : 1.6) * s;
      c.lineWidth = s * (air ? 0.85 : 1.3 - Math.abs(lateral) * 0.55);
      c.strokeStyle = `rgba(${tone},${air ? 0.32 * Math.sin(u * Math.PI) : 0.48})`;
      c.beginPath();
      c.moveTo(start * end, w + offset * start ** 2);
      c.quadraticCurveTo((start + stop) * end * 0.5, w + offset * start * stop, stop * end, w + offset * stop ** 2);
      c.stroke();
    } else {
      const r = s * (foam ? 1.4 + u * 1.5 : 0.43 + u * 0.63);
      c.fillStyle = `rgba(${tone},${0.83 * Math.sin(u * Math.PI)})`;
      c.beginPath(); c.ellipse(end * u, offset * u, r * 1.36, r, Math.atan2(offset, end), 0, Math.PI * 2); c.fill();
    }
  }
}

/** Where the nozzle sits on each painted spray tool (its left edge): fraction of the height down, and how much to turn the art so the nozzle points straight left. */
const NOZZLE: Partial<Record<ToolArt, [number, number]>> = {
  foamer: [0.18, 0], mister: [0.17, 0], hose: [0.28, 0], dryer: [0.37, 0], blower: [0.9, 0.38],
};

export function drawSprayTool(c: C, tool: ToolArt, nx: number, ny: number, s: number, on: number, time: number, aim = -0.55 + Math.PI, reach = 30 * s, worldJet = false): void {
  // The tool points back along aim. Pin the pivot to the nozzle, including
  // during the pressure pulse, so that the liquid always starts at the tip.
  if (on > 0 && !(worldJet && (tool === 'foamer' || tool === 'mister' || tool === 'hose'))) {
    c.save();
    c.translate(nx, ny);
    c.rotate(aim + Math.PI);
    c.globalAlpha *= on;
    stream(c, tool, s, reach, time);
    c.restore();
  }
  // it hovers: a soft shadow on the part below and behind it
  const ox = Math.cos(aim), oy = Math.sin(aim);
  c.save();
  c.translate(nx + ox * 40 * s + 10 * s, ny + oy * 40 * s + 18 * s);
  c.rotate(aim);
  c.scale(1, 0.57);
  const shadow = c.createRadialGradient(0, 0, 5 * s, 0, 0, 43 * s);
  shadow.addColorStop(0, 'rgba(10,20,40,0.32)');
  shadow.addColorStop(1, 'rgba(10,20,40,0)');
  c.fillStyle = shadow;
  c.fillRect(-43 * s, -43 * s, 86 * s, 86 * s);
  c.restore();
  c.save();
  c.translate(nx, ny);
  // local +x runs from the nozzle out along `aim`; keep the tool's top up whichever side it is on
  c.rotate(aim);
  if (Math.cos(aim) < 0) c.scale(1, -1);
  const pulse = on * (0.5 - 0.5 * Math.cos(time * (tool === 'foamer' ? 22 : 15.7)));
  if (tool === 'blower') c.scale(1 + pulse * 0.02, 1 - pulse * 0.09);
  else if (tool === 'foamer' || tool === 'mister') c.rotate(-pulse * 0.03);
  else c.rotate(on * 0.004 * Math.sin(time * 38));
  // painted art: nozzle at its left edge, a quarter of the way down
  const art = skin(`tool_${tool}`);
  if (art) {
    // nozzle on the art's left edge (-x, toward the spot), body out to +x, top up
    const [ny0, tilt] = NOZZLE[tool] ?? [0.25, 0];
    const h = (tool === 'blower' ? 52 : tool === 'hose' ? 70 : 80) * s, w = (h * art.naturalWidth) / art.naturalHeight;
    if (tilt) c.rotate(tilt);
    c.drawImage(art, 0, -h * ny0, w, h);
    c.restore();
    return;
  }
  // the drawings below have the same layout: nozzle at the origin pointing to -x, body to +x
  switch (tool) {
    case 'foamer': bottle(c, s, '#fdfbff', '#f07aa8', '#ffd6e6', on); break;
    case 'mister': bottle(c, s, '#c9f0ee', '#2fa79a', '#e8fffb', on); break;
    case 'hose': hose(c, s, on); break;
    case 'dryer': dryer(c, s, on, time); break;
    case 'blower': blower(c, s, on); break;
    default: break;
  }
  c.restore();
}

function bottle(c: C, s: number, body: string, head: string, label: string, on: number): void {
  // trigger head pointing at the spot, bottle body behind it
  shade(c, 34 * s, 46 * s, 34 * s, 54 * s, 9 * s, body, '#ffffff');
  c.fillStyle = label;
  c.beginPath(); rrc(c, 34 * s, 50 * s, 26 * s, 22 * s, 4 * s); c.fill();
  c.fillStyle = head;
  c.beginPath(); c.arc(34 * s, 54 * s, 5 * s, 0, Math.PI * 2); c.fill();
  // neck + head
  shade(c, 34 * s, 14 * s, 16 * s, 10 * s, 3 * s, head, '#ffffff');
  c.fillStyle = head;
  c.beginPath();
  c.moveTo(42 * s, 4 * s); c.lineTo(6 * s, 2 * s); c.lineTo(2 * s, 8 * s); c.lineTo(42 * s, 12 * s); c.closePath(); c.fill();
  // trigger, pulled while spraying
  c.save();
  c.translate(24 * s, 12 * s);
  c.rotate(on * 0.35);
  c.fillStyle = shadeHex(head, -0.25);
  c.beginPath(); rrc(c, -4 * s, 8 * s, 6 * s, 16 * s, 3 * s); c.fill();
  c.restore();
  // nozzle tip
  c.fillStyle = '#3a3a44';
  c.beginPath(); c.arc(3 * s, 5 * s, 2.4 * s, 0, Math.PI * 2); c.fill();
}

function hose(c: C, s: number, on: number): void {
  // a garden spray gun: blue grip, yellow trigger, silver nozzle
  c.strokeStyle = '#2f6fbf';
  c.lineWidth = 7 * s;
  c.lineCap = 'round';
  c.beginPath(); c.moveTo(40 * s, 40 * s); c.quadraticCurveTo(70 * s, 70 * s, 64 * s, 110 * s); c.stroke();
  shade(c, 36 * s, 26 * s, 14 * s, 36 * s, 6 * s, '#3c86dc', '#8cc2ff');
  c.fillStyle = '#ffd23f';
  c.save(); c.translate(28 * s, 18 * s); c.rotate(-on * 0.3);
  c.beginPath(); rrc(c, 0, 10 * s, 6 * s, 18 * s, 3 * s); c.fill();
  c.restore();
  shade(c, 18 * s, 8 * s, 34 * s, 10 * s, 4 * s, '#c9ced6', '#ffffff');
  c.fillStyle = '#7d848e';
  c.beginPath(); c.arc(2 * s, 8 * s, 4 * s, 0, Math.PI * 2); c.fill();
}

function dryer(c: C, s: number, on: number, time: number): void {
  // a hair dryer: round back with a grille, barrel to the spot, handle down
  shade(c, 42 * s, 34 * s, 14 * s, 34 * s, 6 * s, '#f39a8a', '#ffd0c6');
  shade(c, 24 * s, 10 * s, 44 * s, 20 * s, 9 * s, '#f39a8a', '#ffd0c6');
  c.fillStyle = '#e07563';
  c.beginPath(); c.arc(46 * s, 10 * s, 13 * s, 0, Math.PI * 2); c.fill();
  c.strokeStyle = 'rgba(80,40,30,0.5)';
  c.lineWidth = 1.2 * s;
  for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(46 * s + i * 4 * s, 0); c.lineTo(46 * s + i * 4 * s, 20 * s); c.stroke(); }
  c.fillStyle = '#3a3a44';
  c.beginPath(); rrc(c, 3 * s, 10 * s, 6 * s, 16 * s, 2 * s); c.fill();
  // glowing coil while it blows
  if (on > 0) {
    c.fillStyle = `rgba(255,140,60,${0.5 + 0.3 * Math.sin(time * 30)})`;
    c.beginPath(); rrc(c, 3 * s, 10 * s, 3 * s, 10 * s, 1.5 * s); c.fill();
  }
}

function blower(c: C, s: number, on: number): void {
  // a rubber air-blower bulb with a thin nozzle, squeezed while it puffs
  const sq = 1 - on * 0.18;
  c.save();
  c.translate(38 * s, 32 * s);
  c.scale(sq, 1 / sq);
  const g = c.createRadialGradient(-6 * s, -8 * s, 2 * s, 0, 0, 22 * s);
  g.addColorStop(0, '#ff9a8a'); g.addColorStop(1, '#d8443a');
  c.fillStyle = g;
  c.beginPath(); c.ellipse(0, 0, 18 * s, 22 * s, 0, 0, Math.PI * 2); c.fill();
  c.restore();
  c.fillStyle = '#2a2a30';
  c.beginPath(); c.moveTo(2 * s, 4 * s); c.lineTo(30 * s, 14 * s); c.lineTo(32 * s, 8 * s); c.lineTo(4 * s, 1 * s); c.closePath(); c.fill();
}

function shadeHex(hex: string, k: number): string {
  const n = parseInt(hex.slice(1), 16);
  const f = (v: number) => Math.max(0, Math.min(255, Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k)));
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
}
