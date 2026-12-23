import { guideFinger } from '../core/draw';
import {lang} from '../core/i18n';
import {ui} from '../core/restoryText';
import { type C, dist, rrc, text } from '../core/draw';
import { sfx, haptic } from '../core/audio';
import type { PuzzleSpec } from '../content/story';
import type { Game, Board } from './minigames';

type Order = Extract<PuzzleSpec, { kind: 'electronics' }>;
const mint = '#82ffd1',
  gold = '#ffd37b',
  black = '#102532';
const colors = ['#e96453', '#57bdf4', '#f5af45', '#8ad87e', '#c591ff', '#e7e8ec'];
function box(c: C, x: number, y: number, w: number, h: number, fill: string, r = 4) {
  c.beginPath();
  rrc(c, x, y, w, h, r);
  c.fillStyle = fill;
  c.fill();
}
function transform(b: Board) {
  return { x: b.x + b.w / 2, y: b.y + b.h / 2, s: Math.min(b.w / 320, b.h / 280) };
}
function local(x: number, y: number, b: Board) {
  const t = transform(b);
  return [(x - t.x) / t.s, (y - t.y) / t.s];
}
function onBoard(c: C, b: Board, draw: () => void) {
  const t = transform(b);
  c.save();
  c.translate(t.x, t.y);
  c.scale(t.s, t.s);
  draw();
  c.restore();
}
function accepted() {
  sfx.clink();
  haptic(16);
}
function ring(c: C, x: number, y: number, r: number, color: string) {
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.strokeStyle = color;
  c.lineWidth = 2.4;
  c.stroke();
}
function shuffle(n: number, seed: number) {
  const a = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const j = seed % (i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
// Follow a numbered input through a crossing harness to the cut zone.
// The glyph on each wire survives the crossing for colour-blind players.
export function loom(spec: Order) {
  const n = spec.count + 1;
  const to = shuffle(n, spec.seed);
  if (to.every((v, i) => v === i)) to.push(to.shift()!);
  const order = shuffle(n, spec.seed + 91).slice(0, spec.count);
  return { to, order, y: (i: number) => 10 + (i - (n - 1) / 2) * Math.min(44, 210 / (n - 1)) };
}
function wirecut(spec: Order): Game {
  const { to, order, y } = loom(spec);
  let step = 0,
    miss = -1,
    flash = 0;
  const cut = (i: number) => order.slice(0, step).includes(i);
  const target = () => to[order[step]];
  const symbol = ['●', '▲', '■', '✚', '◆', '★'];
  return {
    title: lang==='en'?'Cut the wires':'Cắt dây · ' + spec.label,
    sub: ui('Lần theo số bên trái, cắt tại vòng bên phải'),
    skin: 'mat',
    progress: () => step / order.length,
    solved: () => step === order.length,
    update(dt) {
      flash = Math.max(0, flash - dt);
    },
    down(x, py, b) {
      const [u, v] = local(x, py, b);
      if (u < 72 || u > 158 || step >= order.length) return;
      const i = to.findIndex((j) => Math.abs(y(j) - v) < 20);
      if (i < 0 || cut(i)) return;
      flash = 0.35;
      if (order[step] === i) {
        accepted();
        step++;
        miss = -1;
      } else {
        miss = i;
        haptic(30);
      }
    },
    move() {},
    up() {},
    draw(c, b) {
      onBoard(c, b, () => {
        order.forEach((i, j) => {
          const x = (j - (order.length - 1) / 2) * 46;
          box(c, x, -117, 38, 30, j < step ? mint : j === step ? gold : black, 9);
          text(c, j < step ? '✓' : String(i + 1), x, -117, 18, j <= step ? black : '#ffffff');
        });
        for (const sign of [-1, 1]) box(c, sign * 134, 10, 35, 246, '#586477', 8);
        c.lineCap = 'round';
        to.forEach((j, i) => {
          const a = y(i),
            z = y(j),
            color = colors[i],
            done = cut(i);
          const shift = done ? 10 : 0;
          for (const [size, stroke, dy] of [
            [16, '#0d1826', 2],
            [11, color, 0],
            [3, '#ffffff68', -2],
          ] as const) {
            c.strokeStyle = stroke;
            c.lineWidth = size;
            c.beginPath();
            c.moveTo(-120, a + dy);
            c.lineTo(-79, a + dy);
            c.bezierCurveTo(-20, a + dy, 20, z + dy, 76, z + dy);
            c.lineTo(104 - shift, z + dy);
            c.moveTo(104 + shift, z + dy);
            c.lineTo(128, z + dy);
            c.stroke();
          }
          box(c, -133, a, 30, 29, black, 6);
          text(c, String(i + 1), -133, a, 17, done ? mint : '#fff');
          for (const [x, v] of [
            [-89, a],
            [76, z],
          ]) {
            box(c, x, v, 19, 20, color, 6);
            text(c, symbol[i], x, v, 12, black);
          }
          if (done) {
            for (const side of [-1, 1]) box(c, 104 + side * 8, z, 5, 5, '#eda95a', 1);
            text(c, '✓', 134, z, 22, mint);
          } else {
            ring(c, 107, z, 14, miss === i && flash > 0 ? '#ff5252' : gold);
            text(c, '✂', 135, z, 19, '#ffffff');
          }
        });
      });
    },
    hint(c, b, t) {
      if (step < order.length) onBoard(c, b, () => {ring(c, 108, y(target()), 18 + Math.sin(t * 6) * 2, mint);guideFinger(c,108,y(target()),1,t%1<.3?1:0);});
    },
  };
}
type Cell = [number, number];
// L, resistor, terminal, capacitor and asymmetric header. Local offsets
// rotate around the pickup pad so the piece never jumps under the finger.
const patterns: Cell[][] = [
  [
    [0, 0],
    [1, 0],
    [0, 1],
  ],
  [
    [0, 0],
    [1, 0],
    [-1, 0],
  ],
  [
    [0, 0],
    [-1, 0],
    [0, 1],
    [1, 0],
  ],
  [
    [0, 0],
    [0, -1],
  ],
  [
    [0, 0],
    [-1, 0],
    [0, 1],
    [1, 1],
  ],
];
function spin([x, y]: Cell, turn: number): Cell {
  for (let i = 0; i < turn % 4; i++) [x, y] = [-y, x];
  return [x, y];
}
export function layout(spec: Order) {
  const slots = [
    [-99, -71],
    [0, -71],
    [99, -71],
    [-53, 15],
    [53, 15],
  ];
  if(spec.count===3) for(const slot of slots) slot[1]+=39;
  if(spec.count===4) slots[3][0]=0;
  return shuffle(spec.count, spec.seed).map((i, j) => {
    const target = (spec.seed + 3 * i) % 4;
    return {
      i,
      x: slots[i][0],
      y: slots[i][1],
      home: (j - (spec.count - 1) / 2) * 60,
      target,
      turn: (target + 1 + ((spec.seed + i) % 3)) % 4,
      done: false,
    };
  });
}
function populate(spec: Order): Game {
  const parts = layout(spec);
  let held: (typeof parts)[number] | undefined,
    ox = 0,
    oy = 0,
    px = 0,
    py = 0,
    moved = false;
  const left = () => parts.find((q) => !q.done);
  function fits(p: (typeof parts)[number]) {
    return patterns[p.i].every((pt) => {
      const [x, y] = spin(pt, p.turn);
      return patterns[p.i].some((cell) => {
        const [a, b] = spin(cell, p.target);
        return a === x && b === y;
      });
    });
  }
  function drawPart(c: C, p: (typeof parts)[number], x: number, y: number, s: number, socket = false) {
    const color = colors[p.i];
    for (const cell of patterns[p.i]) {
      const [a, b] = spin(cell, socket ? p.target : p.turn),
        u = x + a * s,
        v = y + b * s;
      box(c, u, v + 1, s - 1, s - 1, black);
      if (socket) {
        box(c, u, v, s - 4, s - 4, '#254942');
        ring(c, u, v, 4.5, color);
        if (!a && !b) box(c, u, v, 4, 4, gold, 2);
      } else {
        box(c, u, v, s - 3, s - 3, color, 3);
        for (const sign of [-1, 1]) box(c, u + sign * s * 0.32, v, s * 0.1, s * 0.48, gold, 1);
        box(c, u, v, s * 0.47, s * 0.61, black, 2);
        box(c, u, v - s * 0.16, s * 0.28, 1.5, '#ffffff84', 0.7);
      }
    }
  }
  function move(x: number, y: number, b: Board) {
    if (!held) return;
    const [u, v] = local(x, y, b);
    if (dist(u, v, ox, oy) > 7) moved = true;
    px = held.home + u - ox;
    py = 99 + v - oy;
  }
  return {
    title: lang==='en'?'Fit the components':'Ghép mạch · ' + spec.label,
    sub: ui('Chạm để xoay, kéo linh kiện vào đúng cụm chân'),
    skin: 'pcb',
    solved: () => !left(),
    progress: () => parts.filter((p) => p.done).length / parts.length,
    down(x, y, b) {
      [ox, oy] = local(x, y, b);
      held = parts.find((p) => !p.done && Math.abs(p.home - ox) < 30 && Math.abs(99 - oy) < 37);
      if (held) {
        moved = false;
        px = held.home;
        py = 99;
      }
    },
    move,
    up(x, y, b) {
      if (!held) return;
      move(x, y, b);
      const p = held;
      held = undefined;
      if (!moved) {
        p.turn = (p.turn + 1) % 4;
        sfx.clink();
        return;
      }
      const [u, v] = local(x, y, b);
      if (Math.min(dist(px, py, p.x, p.y), dist(u, v, p.x, p.y)) < 39 && fits(p)) {
        p.done = true;
        accepted();
      } else haptic(20);
    },
    draw(c, b) {
      onBoard(c, b, () => {
        box(c, 0, 99, 310, 74, '#11212d', 10);
        for (const p of parts) {
          drawPart(c, p, p.x, p.y, 24, !p.done);
          if (p.done) text(c, '✓', p.x, p.y, 15, mint);
          else {
            box(c, p.home, 99, 56, 62, '#384756', 8);
            if (p !== held) drawPart(c, p, p.home, 99, 17);
            text(c, '↻', p.home + 20, 76, 13, gold);
          }
        }
        if (held) {
          ring(c, held.x, held.y, 36, fits(held) ? mint : gold);
          drawPart(c, held, px, py, 24);
          if (!fits(held)) text(c, '↻', px, py - 38, 23, gold);
        }
      });
    },
    hint(c, b, t) {
      const p = left();
      if (!p) return;
      onBoard(c, b, () => {
        ring(c, p.home, 99, 29 + Math.sin(t * 5), gold);
        if (!fits(p)) text(c, '↻', p.home, 99, 27, '#fff');
        else ring(c, p.x, p.y, 36, mint);
        const k=fits(p)?t*.65%1:0;
        guideFinger(c,p.home+(p.x-p.home)*k,99+(p.y-99)*k,1,t%1<.2?1:0);
      });
    },
  };
}
export function electronicsGame(spec: Order) {
  return spec.mode === 'wirecut' ? wirecut(spec) : populate(spec);
}
