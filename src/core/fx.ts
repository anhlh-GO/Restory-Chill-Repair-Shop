// Particles + floating toasts. Coordinates are screen pixels.

import { sfx } from './audio';
import { view } from './view';
import { type C, sparkleShape, pill, star5, text } from './draw';

type Kind = 'spark' | 'dust' | 'bubble' | 'drop' | 'star' | 'ring' | 'steam' | 'note' | 'confetti' | 'flash';

const TAU = Math.PI * 2;
const MAX_PARTS = 180;
// Linear drag in s^-1, separate from gravity so light material can drift up.
const drag: Record<Kind, number> = {
  spark: 1.65, dust: 4.6, bubble: 2.1, drop: 0.65, star: 1.2,
  ring: 0, steam: 1.5, note: 0.8, confetti: 1.7, flash: 0,
};
const gravity: Partial<Record<Kind, number>> = {
  bubble: -52, steam: -36, note: -28, star: 125, drop: 245, confetti: 320,
};

interface P {
  kind: Kind;
  x: number; y: number; vx: number; vy: number;
  life: number; max: number; size: number; color: string; rot: number; vr: number; g: number;
}

const parts: P[] = [];

export function emit(kind: Kind, x: number, y: number, n: number, o: Partial<{ speed: number; size: number; color: string | string[]; life: number; spread: number; dir: number; g: number }> = {}): void {
  n = Math.min(n, MAX_PARTS - parts.length);
  for (let i = 0; i < n; i++) {
    const dir = (o.dir ?? -Math.PI / 2) + (Math.random() - 0.5) * (o.spread ?? Math.PI * 2);
    const sp = (o.speed ?? 120) * (0.4 + Math.random() * 0.8);
    const col = Array.isArray(o.color) ? o.color[Math.floor(Math.random() * o.color.length)] : o.color ?? '#fff';
    const life = (o.life ?? 0.8) * (0.7 + Math.random() * 0.6);
    parts.push({
      kind, x, y,
      vx: Math.cos(dir) * sp, vy: Math.sin(dir) * sp,
      life, max: life,
      size: (o.size ?? 6) * (0.6 + Math.random() * 0.8),
      color: col, rot: Math.random() * TAU, vr: (Math.random() - 0.5) * 8, g: o.g ?? gravity[kind] ?? 0,
    });
  }
}

// Step feedback has its own slot so a busy spray cannot exhaust its budget.
let heart: {x:number;y:number;age:number;error?:boolean}|null=null;
export function stepHeart(x:number,y:number) {
  const {U,W,H}=view;
  heart={x:Math.max(22*U,Math.min(W-26*U,x)),y:Math.max(46*U,Math.min(H-32*U,y)),age:0};
  sfx.ting();
}
export function stepError(x:number,y:number){
  const {U,W,H}=view;
  heart={x:Math.max(22*U,Math.min(W-26*U,x)),y:Math.max(46*U,Math.min(H-32*U,y)),age:0,error:true};
}
function drawHeart(c:C) {
  if(!heart)return;
  const {x,y,age}=heart;
  const t=age/.76,u=Math.min(1,t*5);
  const r=view.U*17*(1-(1-u)**3+Math.sin(u*Math.PI)*.27);
  if(r<=0)return;
  c.save();
  c.globalAlpha*=Math.min(1,(1-t)*3);
  c.translate(x,y-t*23*view.U);
  c.scale(r,r);
  if(heart.error){
    c.rotate(.13*Math.sin(t*22)*(1-t));
    c.lineCap='round';
    c.beginPath();c.moveTo(-.58,-.58);c.lineTo(.58,.58);c.moveTo(.58,-.58);c.lineTo(-.58,.58);
    c.lineWidth=.8;c.strokeStyle='#fff5dd';c.stroke();
    c.lineWidth=.61;c.strokeStyle='#912430';c.stroke();
    c.lineWidth=.46;c.strokeStyle='#ff4040';c.stroke();
    c.restore();return;
  }
  c.beginPath();c.moveTo(0,.97);
  c.bezierCurveTo(-.19,.8,-1,.25,-1,-.34);
  c.bezierCurveTo(-1,-.98,-.31,-1.13,0,-.61);
  c.bezierCurveTo(.31,-1.13,1,-.98,1,-.34);
  c.bezierCurveTo(1,.25,.19,.8,0,.97);
  c.lineJoin='round';c.strokeStyle='#fff5cc';c.lineWidth=.28;c.stroke();
  c.strokeStyle='#92213d';c.lineWidth=.11;c.stroke();
  const fill=c.createLinearGradient(0,-1,0,1);
  fill.addColorStop(0,'#ff869c');fill.addColorStop(.55,'#ff315f');fill.addColorStop(1,'#ce143f');
  c.fillStyle=fill;c.fill();
  c.fillStyle='#fff';c.beginPath();c.ellipse(-.55,-.53,.2,.11,-.72,0,TAU);c.fill();
  sparkleShape(c,.95,-.72,.33,'#fff5a7');
  c.restore();
}
export function updateFx(dt: number): void {
  if(heart && (heart.age+=dt)>=.76)heart=null;
  let live = 0;
  for (const p of parts) {
    p.life -= dt;
    if (p.life <= 0) continue;
    parts[live++] = p;
    // Integrate v' = g - drag*v exactly. A burst travels the same distance
    // on a 30 Hz phone and a 120 Hz display, even when a frame is dropped.
    const d = drag[p.kind];
    const decay = Math.exp(-d * dt);
    const travel = d ? (1 - decay) / d : dt;
    p.x += p.vx * travel;
    p.y += p.vy * travel + p.g * (d ? (dt - travel) / d : dt * dt / 2);
    p.vx *= decay;
    p.vy = p.vy * decay + p.g * travel;
    p.rot += p.vr * dt;
  }
  parts.length = live;
  for (let i = toasts.length - 1; i >= 0; i--) {
    toasts[i].t += dt;
    if (toasts[i].t > toasts[i].dur) toasts.splice(i, 1);
  }
}

// Small reusable soft sprites avoid canvas filters or gradients per particle.
const softSpots = new Map<string, HTMLCanvasElement>();
function softSpot(c: C, color: string, x: number, y: number, r: number): void {
  let tile = softSpots.get(color);
  if (!tile) {
    tile = document.createElement('canvas');
    tile.width = tile.height = 64;
    const ctx = tile.getContext('2d')!;
    const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, '#fff');
    g.addColorStop(1, 'transparent');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    ctx.globalCompositeOperation = 'source-in';
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, 64, 64);
    if (softSpots.size >= 32) softSpots.clear();
    softSpots.set(color, tile);
  }
  c.drawImage(tile, x - r, y - r, r * 2, r * 2);
}

export function drawFx(c: C): void {
  for (const p of parts) {
    const k = p.life / p.max, age = p.max - p.life;
    const fade = Math.min(1, k * 1.65);
    c.save();
    c.globalAlpha *= fade * fade * (3 - 2 * fade);
    switch (p.kind) {
      case 'spark': {
        const r = p.size * (0.28 + 0.72 * k) * (1 + 0.22 * Math.sin(age * 18 + p.rot));
        c.translate(p.x, p.y);
        c.rotate(p.rot * 0.4);
        sparkleShape(c, 0, 0, r, p.color);
        c.globalAlpha *= 0.32;
        softSpot(c, p.color, 0, 0, r * 1.9);
        break;
      }
      case 'star':
        c.fillStyle = p.color;
        c.translate(p.x, p.y);
        c.rotate(p.rot);
        star5(c, 0, 0, p.size * (0.6 + k * 0.4));
        c.fill();
        c.fillStyle = 'rgba(255,255,255,0.65)';
        star5(c, -p.size * 0.07, -p.size * 0.1, p.size * 0.44);
        c.fill();
        break;
      case 'dust':
        c.translate(p.x, p.y);
        c.rotate(p.rot);
        c.globalAlpha *= 0.7 * k;
        softSpot(c, p.color, 0, 0, p.size * (2.15 - k));
        c.fillStyle = p.color;
        c.beginPath();
        c.ellipse(0, 0, p.size * 0.48, p.size * 0.24, 0, 0, TAU);
        c.moveTo(p.size * 0.84, p.size * 0.46);
        c.arc(p.size * 0.7, p.size * 0.46, p.size * 0.14, 0, TAU);
        c.fill();
        break;
      case 'drop': {
        // Stretch along the jet, then contract as the bead loses momentum.
        const len = p.size + Math.hypot(p.vx, p.vy) * 0.008 * k;
        c.translate(p.x, p.y);
        c.rotate(Math.atan2(p.vy, p.vx));
        c.fillStyle = p.color;
        c.globalAlpha *= 0.78;
        c.beginPath(); c.ellipse(0, 0, len, p.size * 0.76, 0, 0, TAU); c.fill();
        c.fillStyle = '#fff';
        c.beginPath(); c.ellipse(len * 0.28, -p.size * 0.22, len * 0.45, p.size * 0.25, 0, 0, TAU); c.fill();
        break;
      }
      case 'bubble': {
        const radius = p.size * (0.86 + 0.14 * Math.min(age * 14, 1));
        const wobble = Math.sin(p.rot + age * 8) * 0.07;
        c.translate(p.x + wobble * radius * 2, p.y);
        c.scale(1 + wobble, 1 - wobble);
        c.strokeStyle = p.color;
        c.fillStyle = 'rgba(184,226,252,0.22)';
        c.lineWidth = Math.max(0.65, radius * 0.12);
        c.beginPath(); c.arc(0, 0, radius, 0, TAU); c.fill(); c.stroke();
        c.lineWidth = radius * 0.2;
        c.lineCap = 'round';
        c.strokeStyle = 'rgba(201,240,255,0.85)';
        c.beginPath(); c.arc(0, 0, radius * 0.78, 0.24, 1.42); c.stroke();
        c.strokeStyle = '#fff';
        c.beginPath(); c.arc(0, 0, radius * 0.7, 3.78, 4.36); c.stroke();
        break;
      }
      case 'ring':
        c.strokeStyle = p.color;
        c.globalAlpha *= k;
        c.lineWidth = 2.2 * k + 0.4;
        c.beginPath();
        c.arc(p.x, p.y, p.size * (1 + (1 - k * k) * 2.3), 0, TAU);
        c.stroke();
        break;
      case 'steam':
        c.globalAlpha *= 0.55 * k;
        c.translate(p.x + Math.sin(p.rot + age * 5) * p.size * (1 - k), p.y);
        c.rotate(p.rot * 0.3);
        c.scale(1, 1.4);
        softSpot(c, p.color, 0, 0, p.size * (2.8 - 1.8 * k));
        break;
      case 'note':
        text(c, p.vr > 0 ? '♪' : '♫', p.x, p.y, p.size * 3, p.color, { font: 'bold' });
        break;
      case 'confetti':
        c.fillStyle = p.color;
        c.translate(p.x, p.y);
        c.rotate(p.rot);
        c.scale(1, Math.cos(p.rot + age * 9));
        c.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
        break;
      case 'flash':
        c.globalAlpha *= k;
        softSpot(c, p.color, p.x, p.y, p.size * (2.5 - k));
        softSpot(c, '#ffffff', p.x, p.y, p.size * 0.55);
        break;
    }
    c.restore();
  }
}

// ---------- toasts ----------

interface Toast { s: string; x: number; y: number; t: number; dur: number; size: number }
const toasts: Toast[] = [];

export function toast(s: string, x: number, y: number, size: number, dur = 1.4): void {
  // replace an identical one rather than stacking
  for (let i = toasts.length - 1; i >= 0; i--) if (toasts[i].s === s) toasts.splice(i, 1);
  toasts.push({ s, x, y, t: 0, dur, size });
}

export function drawToasts(c: C): void {
  drawHeart(c);
  for (const t of toasts) {
    const inK = 1 - Math.pow(1 - Math.min(1, t.t / 0.21), 3);
    const outK = Math.min(1, (t.dur - t.t) / 0.3);
    const a = Math.min(inK, outK);
    c.save();
    c.translate(t.x, t.y + t.size * ((1 - inK) * 0.6 - (1 - outK) ** 2 * 0.45));
    const s = 0.92 + 0.08 * inK;
    c.scale(s, s);
    pill(c, 0, 0, t.s, t.size, a);
    c.restore();
  }
}

export function clearFx(): void {
  heart=null;
  parts.length = 0;
  toasts.length = 0;
}
