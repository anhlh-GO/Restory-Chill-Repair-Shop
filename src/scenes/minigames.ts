// Repair mini-games on a green PCB: one-stroke trace (soldering), colour flow,
// rotate-the-tiles. Full-screen overlay, like the reference.

import { type C, rrc, rr, text, shade, mix, rng, dist, pill, guideFinger as hand, clamp } from '../core/draw';
import { ease, follow } from '../core/tween';
import { view } from '../core/view';
import { sfx, haptic } from '../core/audio';
import { emit, stepHeart } from '../core/fx';
import { workshopGame } from './workshop';
import type { BenchSpec } from '../content/repairPlan';
import { lang, t } from '../core/i18n';
import { calibration } from './calibration';
import { insulate } from './insulate';
import { faultGame } from './faultGame';
import { electronicsGame } from './electronics';
import { serviceGame } from './service';

import { makeAsmrGame, drawSolderIron, layer } from './asmr';

export interface MiniHost {
  drawIron?:Game['drawIron'];
  title: string;
  tutorial: boolean;
  guideDelay?: number;
  onWin: () => void;
}

export interface Board { x: number; y: number; w: number; h: number }

export interface Game {
  drawIron?:(c:C,x:number,y:number,angle:number,hot:boolean)=>void;
  sub: string;
  /** Overlay title, replacing the default "Fix the …". */
  title?: string;
  /** Board look: the green PCB (default), or a neutral work mat for hands-on jobs. */
  skin?: 'pcb' | 'mat';
  /** Called every frame (timers, physics, particles). */
  update?(dt: number, b: Board): void;
  progress(): number;
  draw(c: C, b: Board, time: number): void;
  down(x: number, y: number, b: Board): void;
  move(x: number, y: number, b: Board): void;
  up(x: number, y: number, b: Board): void;
  cancel?(): void;
  solved(): boolean;
  hint?(c: C, b: Board, time: number): void;
}

// ---------------- trace (one stroke) ----------------

const TRACE_LAYOUTS: { n: number[][]; e: number[][] }[] = [
  { n: [[0.22, 0.3], [0.78, 0.3], [0.78, 0.62], [0.22, 0.62]], e: [[0, 1], [1, 2], [2, 3], [3, 0]] },
  { n: [[0.2, 0.24], [0.8, 0.24], [0.5, 0.46], [0.2, 0.68], [0.8, 0.68]], e: [[0, 1], [0, 2], [1, 2], [2, 3], [2, 4], [3, 4]] },
  { n: [[0.2, 0.72], [0.8, 0.72], [0.8, 0.42], [0.2, 0.42], [0.5, 0.16]], e: [[0, 1], [1, 2], [2, 3], [3, 0], [0, 2], [1, 3], [3, 4], [4, 2]] },
  {
    n: [[0.5, 0.14], [0.82, 0.3], [0.82, 0.62], [0.5, 0.78], [0.18, 0.62], [0.18, 0.3], [0.5, 0.46]],
    e: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0], [0, 6], [6, 3]],
  },
];

export function solderLayout(layout:number, variant=0){
  const {n,e}=TRACE_LAYOUTS[layout % TRACE_LAYOUTS.length];
  return {e,n:n.map(([x,y])=>{
    if(variant&1)x=1-x;
    if(variant&2)y=.94-y;
    // Offset alternate pads while keeping the Euler graph intact.
    return [x+(variant&4?(y-.46)*.19:0), y];
  })};
}
function traceGame(layout: number, tutorial: boolean, variant=0): Game {
  const L = solderLayout(layout,variant);
  const used = new Map<number, { from: number; age: number }>();
  let cur = -1;
  let fx = NaN, fy = NaN;
  let down = false;
  let steps = 0;
  const deg = L.n.map((_, i) => L.e.filter((e) => e[0] === i || e[1] === i).length);
  const odd = deg.map((d, i) => (d % 2 ? i : -1)).filter((i) => i >= 0);
  const starts = odd.length ? odd : L.n.map((_, i) => i);
  // Find a full Euler trail for the hand demonstration, including repeated nodes.
  const trail = [starts[0]], taken = new Set<number>();
  function solve(): boolean {
    if (taken.size === L.e.length) return true;
    const v = trail[trail.length-1];
    for (const [k,[a,b]] of L.e.entries()) {
      if (taken.has(k) || (a!==v && b!==v)) continue;
      taken.add(k); trail.push(a===v?b:a);
      if (solve()) return true;
      trail.pop(); taken.delete(k);
    }
    return false;
  }
  if(!solve()) throw new Error('Invalid solder layout');
  let angle = 0.08;

  const pos = (i: number, b: Board) => ({ x: b.x + b.w * (0.1 + L.n[i][0] * 0.8), y: b.y + b.h * (0.06 + L.n[i][1] * 0.88) });
  const near = (x: number, y: number, b: Board) => {
    for (let i = 0; i < L.n.length; i++) { const p = pos(i, b); if (dist(x, y, p.x, p.y) < 30 * view.U) return i; }
    return -1;
  };
  const reset = () => { used.clear(); cur = -1; steps = 0; };

  return {
    title:lang==='vi'?'Hàn một nét':'One-stroke soldering',
    get sub() { return t('traceSub'); },
    progress: () => used.size / L.e.length,
    solved: () => used.size === L.e.length,
    update(dt, b) {
      for (const edge of used.values()) edge.age += dt;
      const grip = follow(20, dt);
      if (used.size === L.e.length) down = false;
      if (!down) {
        const x = b.x + b.w * 0.43, y = b.y + b.h - 24 * view.U;
        fx = Number.isNaN(fx) ? x : fx + (x - fx) * grip;
        fy = Number.isNaN(fy) ? y : fy + (y - fy) * grip;
      }
      angle += ((down ? 0.86 + (fx - b.x) / b.w * 0.3 : 0.08) - angle) * grip;
    },
    down(x, y, b) {
      if (used.size === L.e.length) return;
      const i = near(x, y, b);
      fx = x; fy = y; down = true;
      if (i < 0) return;
      if (!starts.includes(i)) { sfx.error(); haptic(30); return; }
      reset();
      cur = i;
      sfx.zap();
      emit('spark', pos(i, b).x, pos(i, b).y, 8, { color: ['#ffe28a', '#fff'], speed: 120, size: 5 });
    },
    move(x, y, b) {
      fx = x; fy = y;
      if (!down) return;
      if (cur < 0) { if(starts.includes(near(x,y,b))) this.down(x,y,b); return; }
      const i = near(x, y, b);
      if (i < 0 || i === cur) return;
      const ei = L.e.findIndex((e, k) => !used.has(k) && ((e[0] === cur && e[1] === i) || (e[1] === cur && e[0] === i)));
      if (ei < 0) return;
      used.set(ei, { from: cur, age: 0 });
      cur = i;
      steps++;
      sfx.connect(steps * 2);
      haptic(10);
      const p = pos(i, b);
      emit('spark', p.x, p.y, 4, { color: ['#ffe28a', '#ffffff', '#ffb347'], speed: 100 * view.U, size: 4 * view.U, life: 0.45 });
      emit('steam', p.x, p.y, 3, { color: '#edf5ff', speed: 38 * view.U, size: 4 * view.U, spread: 1.1, life: 0.9 });
    },
    cancel(){ down=false; reset(); },
    up(x,y,b) {
      if(down && cur>=0)this.move(x,y,b);
      down = false;
      if (cur >= 0 && used.size < L.e.length) { sfx.error(); reset(); }
    },
    draw(c, b, time) {
      // edges
      L.e.forEach((e, k) => {
        const a = pos(e[0], b), z = pos(e[1], b);
        c.lineCap = 'round';
        const edge = used.get(k);
        if (edge) {
          // Silver solder cools in the direction of the player's stroke.
          const reverse = edge.from !== e[0];
          const hot = clamp(1 - edge.age * 2, 0, 1);
          const metal = c.createLinearGradient(a.x, a.y, z.x, z.y);
          metal.addColorStop(0, mix('#becbd9', '#ffb863', hot * (reverse ? 1 : 0.3)));
          metal.addColorStop(1, mix('#f2f7ff', '#ffb863', hot * (reverse ? 0.3 : 1)));
          c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(z.x, z.y);
          c.strokeStyle = '#174033'; c.lineWidth = 9 * view.U; c.stroke();
          c.strokeStyle = metal; c.lineWidth = 6.8 * view.U; c.stroke();
          c.strokeStyle = '#ffffffaa'; c.lineWidth = 1.6 * view.U; c.stroke();
        } else {
          c.strokeStyle = '#2e382a';
          c.lineWidth = 6 * view.U;
          c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(z.x, z.y); c.stroke();
          c.strokeStyle = '#ebb36f';
          c.lineWidth = 3.8 * view.U;
          c.setLineDash([3 * view.U, 7 * view.U]);
          c.lineDashOffset = -time * 12 * view.U;
          c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(z.x, z.y); c.stroke();
          c.setLineDash([]);
        }
      });
      // live wire to the finger
      if (down && cur >= 0) {
        const p = pos(cur, b);
        c.strokeStyle = 'rgba(255,255,255,0.5)';
        c.lineWidth = 3 * view.U;
        c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(fx, fy); c.stroke();
      }
      // joints
      L.n.forEach((_, i) => {
        const p = pos(i, b);
        const r = 11 * view.U;
        const lit = i === cur || L.e.some((e, k) => used.has(k) && (e[0] === i || e[1] === i));
        c.fillStyle = '#112e24';
        c.beginPath(); c.arc(p.x, p.y + 1.5 * view.U, r * 1.1, 0, Math.PI * 2); c.fill();
        const pad = c.createRadialGradient(p.x - r * 0.4, p.y - r * 0.55, 0, p.x, p.y, r);
        pad.addColorStop(0, lit ? '#fff' : '#fff4cd');
        pad.addColorStop(0.62, lit ? '#d5e3f6' : '#e5ab5d');
        pad.addColorStop(0.88, lit ? '#79879c' : '#a96427');
        pad.addColorStop(1, lit ? '#eff6ff' : '#f7cc78');
        c.fillStyle = pad;
        c.beginPath(); c.arc(p.x, p.y, r, 0, Math.PI * 2); c.fill();
        c.fillStyle = lit ? '#546372' : '#5a2d10';
        c.beginPath(); c.arc(p.x, p.y, r * 0.28, 0, Math.PI * 2); c.fill();
        if (cur < 0 && starts.includes(i) && (tutorial || starts.length < L.n.length)) {
          const pulse = 0.5 + 0.5 * Math.sin(time * 5);
          c.strokeStyle = `rgba(255,230,120,${0.5 + pulse * 0.5})`;
          c.lineWidth = 2.5 * view.U;
          c.beginPath(); c.arc(p.x, p.y, r * (1.8 + pulse * 0.4), 0, Math.PI * 2); c.stroke();
        }
      });
      if (cur < 0 && tutorial) {
        const p = pos(starts[0], b);
        text(c, t('startHere'), p.x, p.y - 34 * view.U, 14 * view.U, '#ffe9a8', { font: 'bold' });
      }
      // soldering iron
      if (!Number.isNaN(fx)) drawSolderIron(c, fx, fy, angle, down && cur >= 0, b, time, this.drawIron);
    },
    hint(c, b, time) {
      if (cur >= 0) return;
      const phase=(time*1.65)%trail.length;
      const i=Math.min(trail.length-2,Math.floor(phase));
      const a=pos(trail[i],b), z=pos(trail[i+1],b), f=Math.min(1,phase-i);
      c.strokeStyle='#fff9b4'; c.lineWidth=view.U*3;
      c.beginPath();
      trail.slice(0,i+1).forEach(j=>{const p=pos(j,b);c.lineTo(p.x,p.y);});
      c.lineTo(a.x+(z.x-a.x)*f,a.y+(z.y-a.y)*f);c.stroke();
      hand(c,a.x+(z.x-a.x)*f,a.y+(z.y-a.y)*f,view.U);
    },
  };
}

// ---------------- flow ----------------

const FLOW_GRIDS = [
  ['..Y.', 'RRY.', 'BRYB', 'BBBB'],
  ['RRRG', 'B.RG', 'BYYG', 'BB.G'],
  ['RRRRG', 'B..RG', 'BYY.G', 'B.YOG', 'BB.OO'],
  ['YYYRR', 'YB..R', '.BGGR', 'PB.G.', 'PPP..'],
];
const FLOW_COL: Record<string, string> = { R: '#e8424f', Y: '#f5c638', B: '#3b7ff0', G: '#3fc46a', O: '#ff8a2a', P: '#b45be8' };

export function wireGrid(gi:number, variant=0){
  let rows=FLOW_GRIDS[gi % FLOW_GRIDS.length].slice();
  if(variant&1)rows.reverse();
  if(variant&2)rows=rows.map(row=>[...row].reverse().join(''));
  if(variant&4)rows=rows.map((_,i)=>rows.map(row=>row[i]).join(''));
  return rows;
}
function flowGame(gi: number, variant=0): Game {
  const rows = wireGrid(gi,variant);
  const n = rows.length;
  const ends: Record<string, [number, number][]> = {};
  const at = (x: number, y: number) => (x >= 0 && y >= 0 && x < n && y < n ? rows[y][x] : '.');
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const ch = rows[y][x];
    if (ch === '.') continue;
    const nb = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([dx, dy]) => at(x + dx, y + dy) === ch).length;
    if (nb === 1) (ends[ch] ??= []).push([x, y]);
  }
  const colors = Object.keys(ends);
  const paths: Record<string, [number, number][]> = {};
  colors.forEach((k) => (paths[k] = []));
  let active: string | null = null;
  const flash = new Map<string, number>();

  const isEnd = (x: number, y: number) => colors.find((k) => ends[k].some(([a, b]) => a === x && b === y)) ?? null;
  const complete = (k: string) => {
    const p = paths[k];
    if (p.length < 2) return false;
    const [a, z] = [p[0], p[p.length - 1]];
    const e = ends[k];
    const isE = (q: [number, number]) => e.some(([x, y]) => x === q[0] && y === q[1]);
    return isE(a) && isE(z) && (a[0] !== z[0] || a[1] !== z[1]);
  };
  const cellAt = (px: number, py: number, b: Board): [number, number] | null => {
    const g = grid(b);
    const x = Math.floor((px - g.x) / g.s), y = Math.floor((py - g.y) / g.s);
    return x >= 0 && y >= 0 && x < n && y < n ? [x, y] : null;
  };
  const grid = (b: Board) => {
    const s = Math.min((b.w - 30 * view.U) / n, (b.h - 30 * view.U) / n);
    return { s, x: b.x + (b.w - s * n) / 2, y: b.y + (b.h - s * n) / 2 };
  };
  const owner = (x: number, y: number) => colors.find((k) => paths[k].some(([a, b]) => a === x && b === y)) ?? null;

  return {
    title:lang==='vi'?'Nối đường mạch':'Connect traces',
    get sub() { return t('flowSub'); },
    progress: () => colors.filter(complete).length / colors.length,
    solved: () => colors.every(complete),
    update(dt) {
      for (const [k, t] of flash) {
        if (t <= dt) flash.delete(k);
        else flash.set(k, t - dt);
      }
    },
    down(px, py, b) {
      const cell = cellAt(px, py, b);
      if (!cell) return;
      const [x, y] = cell;
      const e = isEnd(x, y);
      if (e) {
        active = e;
        paths[e] = [[x, y]];
        sfx.tap();
        return;
      }
      const o = owner(x, y);
      if (o) {
        const i = paths[o].findIndex(([a, b2]) => a === x && b2 === y);
        paths[o] = paths[o].slice(0, i + 1);
        active = o;
      }
    },
    move(px, py, b) {
      if (!active) return;
      const cell = cellAt(px, py, b);
      if (!cell) return;
      const [x, y] = cell;
      const p = paths[active];
      const last = p[p.length - 1];
      if (last[0] === x && last[1] === y) return;
      // Sparse pointer events may skip cells on a fast straight swipe.
      if (Math.abs(last[0]-x)+Math.abs(last[1]-y)>1) {
        if(last[0]!==x && last[1]!==y)return;
        const g=grid(b), dx=Math.sign(x-last[0]), dy=Math.sign(y-last[1]);
        let u=last[0], v=last[1];
        while(u!==x || v!==y){
          u+=dx;v+=dy;
          this.move(g.x+(u+.5)*g.s,g.y+(v+.5)*g.s,b);
          const end: number[]=paths[active].at(-1)!;
          if(end[0]!==u||end[1]!==v)break;
        }
        return;
      }
      const inPath = p.findIndex(([a, b2]) => a === x && b2 === y);
      if (inPath >= 0) { paths[active] = p.slice(0, inPath + 1); return; }
      if (complete(active)) return;
      const e = isEnd(x, y);
      if (e && e !== active) return;
      const o = owner(x, y);
      if (o && o !== active) return;
      p.push([x, y]);
      if (complete(active)) {
        sfx.connect(colors.filter(complete).length * 3 + 4);
        haptic(18);
        const g = grid(b);
        emit('spark', g.x + (x + 0.5) * g.s, g.y + (y + 0.5) * g.s, 12, { color: [FLOW_COL[active], '#fff'], speed: 150, size: 6 });
        flash.set(active, 0.38);
      } else sfx.connect(p.length);
    },
    up(x,y,b) { this.move(x,y,b); active = null; },
    cancel(){ active=null; },
    draw(c, b, time) {
      const g = grid(b);
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        c.fillStyle = 'rgba(0,30,15,0.35)';
        c.beginPath(); rrc(c, g.x + (x + 0.5) * g.s, g.y + (y + 0.5) * g.s, g.s - 6, g.s - 6, 6); c.fill();
        c.fillStyle = 'rgba(255,255,255,0.08)';
        c.beginPath(); c.arc(g.x + (x + 0.5) * g.s, g.y + (y + 0.5) * g.s, 1.5, 0, Math.PI * 2); c.fill();
      }
      for (const k of colors) {
        const p = paths[k];
        if (p.length < 2) continue;
        const col = FLOW_COL[k];
        const done = complete(k);
        c.lineCap = 'round'; c.lineJoin = 'round';
        const trace = () => {
          c.beginPath();
          p.forEach(([x, y], i) => {
            const cx = g.x + (x + 0.5) * g.s, cy = g.y + (y + 0.5) * g.s;
            if (i === 0) c.moveTo(cx, cy); else c.lineTo(cx, cy);
          });
        };
        if (done) {
          c.fillStyle = `${col}33`;
          p.forEach(([x, y]) => { c.beginPath(); rrc(c, g.x + (x + 0.5) * g.s, g.y + (y + 0.5) * g.s, g.s - 6, g.s - 6, 6); c.fill(); });
        }
        c.save();
        c.translate(0, g.s * 0.035);
        c.strokeStyle = 'rgba(0,16,24,0.48)'; c.lineWidth = g.s * 0.3; trace(); c.stroke();
        c.restore();
        c.strokeStyle = shade(col, -0.35); c.lineWidth = g.s * 0.26; trace(); c.stroke();
        c.strokeStyle = col; c.lineWidth = g.s * 0.21; c.stroke();
        c.save();
        c.translate(-g.s * 0.022, -g.s * 0.042);
        c.strokeStyle = 'rgba(255,255,255,0.33)'; c.lineWidth = g.s * 0.047; trace(); c.stroke();
        c.restore();
        if (done) {
          c.save();
          c.strokeStyle = '#fff'; c.lineWidth = g.s * 0.07;
          c.globalAlpha *= 0.38 + (flash.get(k) ?? 0) * 1.4;
          c.setLineDash([g.s * 0.24, g.s * 1.05]); c.lineDashOffset = -time * g.s * 1.65;
          trace(); c.stroke();
          c.restore();
        }
      }
      for (const k of colors) for (const [x, y] of ends[k]) {
        const cx = g.x + (x + 0.5) * g.s, cy = g.y + (y + 0.5) * g.s, r = g.s * 0.3;
        c.fillStyle = 'rgba(0,0,0,0.35)'; c.beginPath(); c.arc(cx - 1, cy + 3, r, 0, Math.PI * 2); c.fill();
        c.fillStyle = shade(FLOW_COL[k], -0.3); c.beginPath(); c.arc(cx, cy + 2, r, 0, Math.PI * 2); c.fill();
        const gg = c.createRadialGradient(cx - r * 0.3, cy - r * 0.4, 1, cx, cy, r);
        gg.addColorStop(0, shade(FLOW_COL[k], 0.55)); gg.addColorStop(0.62, FLOW_COL[k]); gg.addColorStop(1, shade(FLOW_COL[k], -0.32));
        c.fillStyle = gg; c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.fill();
        c.strokeStyle = '#f3e0a0'; c.lineWidth = 2 * view.U; c.stroke();
        c.fillStyle = '#ffffff9c';
        c.beginPath(); c.ellipse(cx - r * 0.34, cy - r * 0.46, r * 0.28, r * 0.13, -0.65, 0, Math.PI * 2); c.fill();
      }
    },
    hint(c, b, time) {
      const k=colors.find(key=>!complete(key));
      if(!k)return;
      const g=grid(b), route=[ends[k][0]];
      while(route.length<n*n){
        const [x,y]=route[route.length-1];
        const next=DIRS.map(([u,v]):[number,number]=>[x+u,y+v]).find(([a,b])=>
          at(a,b)===k&&!route.some(([i,j])=>a===i&&b===j));
        if(!next)break;
        route.push(next);
      }
      const phase=(time*2)%route.length, i=Math.min(route.length-2,Math.floor(phase)), f=Math.min(1,phase-i);
      const [x,y]=route[i], [u,v]=route[i+1];
      hand(c,g.x+(x+.5+(u-x)*f)*g.s,g.y+(y+.5+(v-y)*f)*g.s,view.U);
    },
  };
}

// ---------------- rotate tiles ----------------

const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]]; // N E S W -> bits 1 2 4 8

export function circuitLayout(n:number,seed:number){
  const r=rng(seed*7919+n);
  const sr=Math.floor(r()*n), tr=Math.floor(r()*n);
  const base=Array.from({length:n},()=>Array(n).fill(0));
  const path:[number,number][]=[[0,sr]];
  // Grow a spanning tree. Every tile belongs to the powered circuit.
  while(path.length<n*n){
    const options:number[][]=[];
    for(const [x,y] of path) DIRS.forEach(([dx,dy],dir)=>{
      if(base[y+dy]?.[x+dx]===0)options.push([x,y,dir]);
    });
    const [x,y,dir]=options[Math.floor(r()*options.length)];
    const [dx,dy]=DIRS[dir];
    base[y][x]|=1<<dir;
    base[y+dy][x+dx]|=1<<((dir+2)%4);
    path.push([x+dx,y+dy]);
  }
  base[sr][0]|=8; base[tr][n-1]|=2;
  const rot=base.map(row=>row.map(()=>Math.floor(r()*4)));
  const [x,y]=path.find(([x,y])=>base[y][x]!==15)!;
  rot[y][x]=1;
  return {base,rot,path,sr,tr};
}

function rotateGame(n:number,seed:number):Game {
  const {base,rot,path,sr,tr}=circuitLayout(n,seed);
  const anim=rot.map(row=>row.slice());
  const velocity=rot.map(row=>row.map(()=>0));
  const mask = (x: number, y: number) => {
    const m = base[y][x], k = rot[y][x] % 4;
    return ((m << k) | (m >> (4 - k))) & 15;
  };
  let powered = new Set<string>();
  const flood = () => {
    powered = new Set();
    if (!(mask(0, sr) & 8)) return;
    const q: [number, number][] = [[0, sr]];
    powered.add(`0,${sr}`);
    while (q.length) {
      const [x, y] = q.shift()!;
      const m = mask(x, y);
      for (let d = 0; d < 4; d++) {
        if (!(m & (1 << d))) continue;
        const nx = x + DIRS[d][0], ny = y + DIRS[d][1];
        if (nx < 0 || ny < 0 || nx >= n || ny >= n) continue;
        if (!(mask(nx, ny) & (1 << ((d + 2) % 4)))) continue;
        const key = `${nx},${ny}`;
        if (!powered.has(key)) { powered.add(key); q.push([nx, ny]); }
      }
    }
  };
  flood();
  const energy = rot.map((row, y) => row.map((_, x) => Number(powered.has(`${x},${y}`))));
  const lit = () => powered.size===n*n && powered.has(`${n - 1},${tr}`) && !!(mask(n - 1, tr) & 2);
  const grid = (b: Board) => {
    const s = Math.min((b.w - 70 * view.U) / n, (b.h - 30 * view.U) / n);
    return { s, x: b.x + (b.w - s * n) / 2, y: b.y + (b.h - s * n) / 2 };
  };

  return {
    title:lang==='vi'?'Xoay mạch điện':'Turn the circuit',
    get sub() { return t('rotSub'); },
    progress: () => {
      let k = 0;
      for (const p of path) if (powered.has(`${p[0]},${p[1]}`)) k++;
      return lit() ? 1 : Math.min(0.95, k / path.length);
    },
    solved: lit,
    update(dt) {
      // Critically damped detent. Repeated taps change the target without
      // resetting angular velocity. Power follows the metal into alignment.
      const w = 30, decay = Math.exp(-w * dt);
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        const delta = anim[y][x] - rot[y][x];
        const impulse = (velocity[y][x] + w * delta) * dt;
        anim[y][x] = rot[y][x] + (delta + impulse) * decay;
        velocity[y][x] = (velocity[y][x] - w * impulse) * decay;
        const contact = powered.has(`${x},${y}`) && Math.abs(delta) < 0.25;
        energy[y][x] += (Number(contact) - energy[y][x]) * follow(22, dt);
      }
    },
    down(px, py, b) {
      if (lit()) return;
      const g = grid(b);
      const x = Math.floor((px - g.x) / g.s), y = Math.floor((py - g.y) / g.s);
      if (x < 0 || y < 0 || x >= n || y >= n) return;
      rot[y][x] = rot[y][x] + 1;
      sfx.rotate();
      haptic(8);
      const before = powered.size;
      flood();
      if (powered.size > before) sfx.connect(powered.size);
      if (lit()) {
        sfx.zap();
        const e = grid(b);
        emit('spark', e.x + n * e.s + 18 * view.U, e.y + (tr + 0.5) * e.s, 20, { color: ['#fff6a8', '#ffd84a', '#fff'], speed: 200, size: 7 });
      }
    },
    move() { /* tap only */ },
    up() { /* tap only */ },
    draw(c, b, time) {
      const g = grid(b);
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        const cx = g.x + (x + 0.5) * g.s, cy = g.y + (y + 0.5) * g.s;
        const charge = energy[y][x];
        const edge = g.s - 5 * view.U;
        c.fillStyle = '#0e352d';
        c.beginPath(); rrc(c, cx, cy + 2 * view.U, edge, edge, 7 * view.U); c.fill();
        c.fillStyle = '#1b513f';
        c.beginPath(); rrc(c, cx, cy, edge, edge, 7 * view.U); c.fill();
        c.strokeStyle = '#b1f3cd44'; c.lineWidth = view.U; c.stroke();
        c.save();
        c.translate(cx, cy);
        c.rotate(anim[y][x] * Math.PI / 2);
        const m = base[y][x];
        c.lineCap = 'round';
        c.beginPath();
        for (let d = 0; d < 4; d++) {
          if (!(m & (1 << d))) continue;
          const ex = DIRS[d][0] * g.s / 2, ey = DIRS[d][1] * g.s / 2;
          c.moveTo(0, 0); c.lineTo(ex, ey);
        }
        if (charge > 0.01) {
          c.strokeStyle = `rgba(255,217,96,${charge * (0.24 + 0.06 * Math.sin(time * 4))})`;
          c.lineWidth = g.s * 0.32; c.stroke();
        }
        c.strokeStyle = mix('#7f4c26', '#f2ad40', charge); c.lineWidth = g.s * 0.17; c.stroke();
        c.strokeStyle = mix('#d69350', '#ffe680', charge); c.lineWidth = g.s * 0.125; c.stroke();
        c.strokeStyle = mix('#e7af72', '#fff8bb', charge); c.lineWidth = g.s * 0.046; c.stroke();
        c.fillStyle = mix('#e7a564', '#fff3b0', charge);
        c.beginPath(); c.arc(0, 0, g.s * 0.12, 0, Math.PI * 2); c.fill();
        c.fillStyle = mix('#593e23', '#fffad3', charge);
        c.beginPath(); c.arc(0, 0, g.s * 0.047, 0, Math.PI * 2); c.fill();
        c.restore();
      }
      // battery (source) on the left
      const by = g.y + (sr + 0.5) * g.s;
      c.fillStyle = '#2b2d33';
      c.beginPath(); rrc(c, g.x - 22 * view.U, by, 26 * view.U, 40 * view.U, 5); c.fill();
      c.fillStyle = '#ffb33a';
      c.beginPath(); rrc(c, g.x - 22 * view.U, by + 6 * view.U, 20 * view.U, 22 * view.U, 3); c.fill();
      text(c, '+', g.x - 22 * view.U, by - 12 * view.U, 14 * view.U, '#fff', { font: 'bold' });
      // bulb on the right
      const lx = g.x + n * g.s + 22 * view.U, ly = g.y + (tr + 0.5) * g.s;
      const on = lit();
      if (on) {
        const gg = c.createRadialGradient(lx, ly, 2, lx, ly, 46 * view.U);
        gg.addColorStop(0, 'rgba(255,240,160,0.9)'); gg.addColorStop(1, 'rgba(255,240,160,0)');
        c.fillStyle = gg; c.beginPath(); c.arc(lx, ly, 46 * view.U, 0, Math.PI * 2); c.fill();
      }
      c.fillStyle = on ? '#fff6b0' : 'rgba(220,230,240,0.35)';
      c.beginPath(); c.arc(lx, ly - 4 * view.U, 14 * view.U, 0, Math.PI * 2); c.fill();
      c.strokeStyle = on ? '#ffd84a' : '#9aa1a8'; c.lineWidth = 2; c.stroke();
      c.fillStyle = '#9aa1a8';
      c.fillRect(lx - 7 * view.U, ly + 9 * view.U, 14 * view.U, 9 * view.U);
    },
    hint(c, b, time) {
      const g = grid(b);
      // A powered tile can still be pointing the wrong way.
      const p = path.find(([x,y]) => mask(x,y)!==base[y][x]);
      if (!p) return;
      hand(c, g.x + (p[0] + 0.55) * g.s, g.y + (p[1] + 0.6) * g.s, view.U * 1.0, (time * 2) % 1 < 0.2 ? 1 : 0);
    },
  };
}

// ---------------- host ----------------

/** The grain, plated holes and silk screen stay fixed under the puzzle. */
function paintSurface(c: C, w: number, h: number, mat: boolean): void {
  const U = view.U, m = 12 * U;
  c.save();
  c.translate(m, m);
  const frame = c.createLinearGradient(0, 0, w, h);
  frame.addColorStop(0, '#bac2c7');
  frame.addColorStop(0.19, '#727d8b');
  frame.addColorStop(0.43, '#dee0dc');
  frame.addColorStop(0.75, '#7c8896');
  frame.addColorStop(1, '#505969');
  c.fillStyle = '#070d156e';
  c.beginPath(); rr(c, -4 * U, -U, w + 12 * U, h + 12 * U, 18 * U); c.fill();
  c.fillStyle = frame;
  c.beginPath(); rr(c, -6 * U, -6 * U, w + 12 * U, h + 12 * U, 18 * U); c.fill();
  c.beginPath(); rr(c, 0, 0, w, h, 14 * U); c.clip();
  const base = c.createRadialGradient(w * 0.24, h * 0.15, 0, w * 0.32, h * 0.25, h);
  base.addColorStop(0, mat ? '#424c5b' : '#398363');
  base.addColorStop(0.6, mat ? '#303945' : '#226745');
  base.addColorStop(1, mat ? '#242a34' : '#15473b');
  c.fillStyle = base;
  c.fillRect(0, 0, w, h);
  const r = rng(312);
  for (let i = 0; i < 3500; i++) {
    c.fillStyle = i % 2 ? '#fff1db10' : '#06140d11';
    c.fillRect(r() * w, r() * h, (0.6 + r()) * U, U * 0.7);
  }
  if (mat) {
    c.strokeStyle = '#d7ecff12';
    c.lineWidth = 0.8 * U;
    c.beginPath();
    for (let x = 16 * U; x < w; x += 24 * U) { c.moveTo(x, 0); c.lineTo(x, h); }
    for (let y = 16 * U; y < h; y += 24 * U) { c.moveTo(0, y); c.lineTo(w, y); }
    c.stroke();
  } else {
    // Bundles of buried, 45-degree copper runs terminate at plated vias.
    c.lineCap = c.lineJoin = 'round';
    for (const side of [0, 1]) {
      c.save();
      if (side) { c.translate(w, h); c.rotate(Math.PI); }
      for (let i = 0; i < 7; i++) {
        const y = (i + 0.5) * h / 7;
        const reach = (24 + r() * 25) * U;
        for (let n = 0; n < 3; n++) {
          const a = y + n * 6 * U, x = reach - n * 3 * U;
          c.strokeStyle = '#a5deaa33'; c.lineWidth = 2 * U;
          c.beginPath(); c.moveTo(0, a); c.lineTo(x - 11 * U, a); c.lineTo(x, a + 11 * U);
          c.lineTo(x + 9 * U, a + 11 * U); c.stroke();
          c.strokeStyle = '#c5dfb261'; c.lineWidth = 1.1 * U;
          c.beginPath(); c.arc(x + 11 * U, a + 11 * U, 1.8 * U, 0, Math.PI * 2); c.stroke();
        }
      }
      c.restore();
    }
    for (const x of [m, w - m]) for (const y of [m, h - m]) {
      const brass = c.createLinearGradient(x, y - 6 * U, x, y + 6 * U);
      brass.addColorStop(0, '#fff0b0'); brass.addColorStop(1, '#af782b');
      c.fillStyle = brass; c.beginPath(); c.arc(x, y, 5.5 * U, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#132622'; c.beginPath(); c.arc(x, y, 3 * U, 0, Math.PI * 2); c.fill();
    }
    text(c, 'REV 1.3', w - 37 * U, h - 14 * U, 9 * U, 'rgba(220,255,220,0.45)', { font: 'bold' });
  }
  c.strokeStyle = '#0e191e58'; c.lineWidth = 3.2 * U;
  c.beginPath(); rr(c, 0, 0, w, h, 14 * U); c.stroke();
  c.restore();
}

export class Minigame {
  game: Game;
  host: MiniHost;
  time = 0;
  idle = 0;
  /** Seconds left of a hint asked for with the bulb. */
  hintT = 0;
  open = 0;
  winT = -1;
  closing = false;
  private readonly showRules: boolean;
  private progress = 0;
  private stalled=0;
  private lastProgress=0;
  private surface = layer();

  constructor(spec: BenchSpec, host: MiniHost) {
    this.host = host;
    this.showRules = !['slime','blow','service'].includes(spec.kind);
    this.game = spec.kind==='insulate'?insulate(spec.count,spec.seed)
      :spec.kind==='fault'?faultGame(spec.special)
      :spec.kind==='electronics' ? electronicsGame(spec)
      : spec.kind === 'service' ? serviceGame(spec)
      : spec.kind === 'trace' ? traceGame(spec.layout, host.tutorial,spec.variant)
      : spec.kind === 'flow' ? flowGame(spec.grid,spec.variant)
      : spec.kind === 'rotate' ? (spec.calibration ? calibration(spec.calibration,spec.seed) : rotateGame(spec.size, spec.seed))
      : spec.kind==='untangle'||spec.kind==='patch'||spec.kind==='tune'||spec.kind==='sequence'||spec.kind==='paste'||spec.kind==='keypad'
        ? workshopGame(spec) : makeAsmrGame(spec, host.tutorial);
    this.game.drawIron=host.drawIron;
  }

  board(): Board {
    const { W, H, U } = view;
    const w = Math.min(W - 32 * U, 380 * U);
    const h = Math.min(H * 0.68, w * 1.3);
    return { x: (W - w) / 2, y: Math.max(view.top + 110 * U, H * 0.55 - h / 2), w, h };
  }

  update(dt: number,elapsed=dt): void {
    this.time += dt;
    this.idle += dt;
    this.hintT = Math.max(0, this.hintT - dt);
    this.open = Math.min(1, this.open + dt * 4);
    this.game.update?.(dt, this.board());
    const current=this.game.progress();
    const interval=this.host.guideDelay;
    if(current>this.lastProgress+1e-5)this.stalled=0;
    else this.stalled+=elapsed;
    this.lastProgress=current;
    if(interval && this.stalled>=interval && this.winT<0){
      this.stalled=0;
      this.hintT=Math.max(this.hintT,3);
    }
    this.progress += (current - this.progress) * follow(17, dt);
    if (this.winT < 0 && this.game.solved()) {
      this.winT = 0;
      haptic(40);
      const b = this.board();
      stepHeart(b.x+b.w-18*view.U,b.y+12*view.U);
      for (let i = 0; i < 4; i++) emit('spark', b.x + b.w * (0.2 + i * 0.2), b.y + b.h * 0.5, 4, { color: ['#fff', '#c8f7a0', '#ffe28a'], speed: 155 * view.U, size: 6 * view.U });
    }
    if (this.winT >= 0) {
      this.winT += dt;
      if (this.winT > 0.9 && !this.closing) { this.closing = true; this.host.onWin(); }
    }
  }

  draw(c: C): void {
    const { W, H, U } = view;
    const leave = ease.smooth(clamp((this.winT - 0.68) / 0.22, 0, 1));
    const a = ease.outCubic(this.open) * (1 - leave);
    if (a <= 0) return;
    c.save();
    c.globalAlpha = a;
    const room = c.createRadialGradient(W * 0.38, H * 0.33, 0, W * 0.46, H * 0.4, H * 0.67);
    room.addColorStop(0, '#343c47');
    room.addColorStop(1, '#10151c');
    c.fillStyle = room;
    c.fillRect(0, 0, W, H);
    const top = view.top + 36 * U;
    text(c, this.game.title ?? this.host.title, 18 * U, top, 20 * U, '#f4f1ea', { font: 'bold', align: 'left', maxW: W - 109 * U });
    if(this.showRules || this.host.tutorial || this.hintT>0){
      const safeWidth = view.over ? W*.76 : W;
      text(c, this.game.sub, safeWidth / 2, top + 30 * U, 15 * U, '#c9c4b8', { maxW: safeWidth - 22 * U });
    }
    // progress bar
    const pw = W * 0.6;
    c.fillStyle = '#2a2e33';
    c.beginPath(); rrc(c, W / 2, top + 52 * U, pw, 7 * U, 4 * U); c.fill();
    c.fillStyle = '#e5a34a';
    const pk = clamp(this.progress, 0, 1);
    if (pk > 0) { c.beginPath(); rr(c, W / 2 - pw / 2, top + 52 * U - 3.5 * U, pw * pk, 7 * U, 4 * U); c.fill(); }

    const b = this.board();
    c.save();
    c.translate(0, ((1 - ease.settle(this.open)) * 36 + leave * 18) * U);
    const m = 12 * U, w = b.w + 2 * m, h = b.h + 2 * m;
    const plate = this.surface(`${w}x${h}@${U}`, w, h, (ctx) => paintSurface(ctx, b.w, b.h, this.game.skin === 'mat'));
    c.drawImage(plate, b.x - m, b.y - m, w, h);
    this.game.draw(c, b, this.time);
    if (this.winT >= 0) {
      const x = b.x - b.w * 0.5 + b.w * 2 * ease.smooth(Math.min(1, this.winT / 0.73));
      const shine = c.createLinearGradient(x - b.w * 0.28, b.y, x + b.w * 0.24, b.y + b.h * 0.09);
      shine.addColorStop(0, '#d3ffff00'); shine.addColorStop(0.5, '#e3fffb45'); shine.addColorStop(1, '#d3ffff00');
      c.fillStyle = shine;
      c.beginPath(); rrc(c, b.x + b.w / 2, b.y + b.h / 2, b.w, b.h, 14 * U); c.fill();
      const arrive = ease.outCubic(Math.min(1, this.winT * 4));
      pill(c, W / 2, b.y + b.h / 2 + (1 - arrive) * 10 * U, t('repaired'), 18 * U, a * arrive);
    } else if ((this.host.tutorial && this.idle > 1.2) || this.hintT > 0) {
      c.save();
      c.globalAlpha *= this.host.tutorial ? 1 : Math.min(1, this.hintT * 2);
      this.game.hint?.(c, b, this.time);
      c.restore();
    }
    c.restore();

    c.restore();
    void H;
  }

  down(x: number, y: number): void {
    this.idle = 0;
    if (this.winT >= 0) return;
    this.game.down(x, y, this.board());
  }

  move(x: number, y: number): void {
    if (this.winT >= 0) return;
    this.idle = 0;
    this.game.move(x, y, this.board());
  }

  up(x: number, y: number): void {
    if (this.winT >= 0) return;
    this.game.up(x, y, this.board());
  }
}
