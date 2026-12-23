import { guideFinger } from '../core/draw';
import {ui} from '../core/restoryText';
import { rrc, clamp } from '../core/draw';
import { sfx, haptic } from '../core/audio';
import type { Game, Board } from './minigames';

// Pull from either end of an exposed splice. Lifting keeps the adhered portion.
export function insulate(count: number, seed: number): Game {
  const strips = Array.from({ length: count }, (_, i) => ({
    x: 0.42 + ((i * 7 + seed) % 5) * 0.04,
    y: (i + 1) / (count + 1),
    dir: 0,
    amount: 0,
    color: ['#d94938', '#1d222e', '#e9ae35', '#347eb4'][(i + seed) % 4],
  }));
  let active: (typeof strips)[number] | undefined;
  function move(x: number, y: number, b: Board) {
    if (!active) return;
    const p = active;
    if (Math.abs((y - b.y) / b.h - p.y) > 0.115) {
      active = undefined;
      return;
    }
    const value = clamp(0.5 + (p.dir * ((x - b.x) / b.w - p.x)) / 0.38, 0, 1);
    p.amount = Math.max(p.amount, value);
    if (p.amount > 0.94) {
      p.amount = 1;
      active = undefined;
      sfx.snap();
      haptic(18);
    }
  }
  return {
    skin: 'mat',
    title: ui('Bọc cách điện'),
    sub: ui('Kéo băng dọc từng đoạn dây đồng hở'),
    progress: () => strips.reduce((n, p) => n + p.amount, 0) / count,
    solved: () => strips.every((p) => p.amount === 1),
    down(x, y, b) {
      active = undefined;
      for (const p of strips) {
        if (p.amount === 1 || Math.abs((y - b.y) / b.h - p.y) > Math.min(0.11, 0.48 / (count + 1))) continue;
        const u = (x - b.x) / b.w - p.x;
        const dir = p.dir || (u < 0 ? 1 : -1);
        if (Math.abs(u - dir * (p.amount - 0.5) * 0.38) > 0.105) continue;
        p.dir = dir;
        active = p;
        sfx.lift();
        break;
      }
    },
    move,
    up(x, y, b) {
      move(x, y, b);
      active = undefined;
    },
    cancel() {
      active = undefined;
    },
    hint(c, b, t) {
      const p = strips.find((s) => s.amount < 1);
      if (!p) return;
      const dir = p.dir || 1;
      const x = b.x + b.w * (p.x + dir * 0.38 * (p.amount - 0.5)),
        y = b.y + p.y * b.h;
      c.save();
      c.strokeStyle = '#fff3ad';
      c.lineWidth = 4;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + dir * b.w * 0.38 * (1 - p.amount) * (t % 1), y);
      c.stroke();
      guideFinger(c,x+dir*b.w*.38*(1-p.amount)*(t%1),y,b.w/320);
      c.restore();
    },
    draw(c, b, t) {
      const w = b.w;
      for (const p of strips) {
        c.save();
        c.translate(b.x + p.x * w, b.y + p.y * b.h);
        c.scale(w, w);
        const bar = (x: number, y: number, l: number, h: number, col: string, r = 0.01) => {
          c.fillStyle = col;
          c.beginPath();
          rrc(c, x, y, l, h, r);
          c.fill();
        };
        bar(0, 0.014, 0.77, 0.055, '#10151e88');
        bar(0, 0, 0.76, 0.057, p.color);
        bar(0, -0.014, 0.75, 0.008, '#ffffff55');
        bar(0, 0, 0.3, 0.062, '#422c24');
        bar(0, 0, 0.31, 0.038, '#b45d32');
        for (let i = -11; i <= 11; i++) {
          c.save();
          c.translate(i * 0.013, 0);
          c.rotate(0.41);
          bar(0, 0, 0.006, 0.038, '#f3b574');
          c.restore();
        }
        c.scale(p.dir || 1, 1);
        const end = -0.19 + 0.38 * p.amount;
        c.fillStyle = '#222b38';
        c.fillRect(-0.19, -0.036, 0.38 * p.amount, 0.072);
        for (let x = -0.18; x < end; x += 0.026) bar(x, 0, 0.005, 0.07, '#455063');
        if (p.amount === 1) bar(0, -0.015, 0.37, 0.01, '#ffffff35');
        else {
          for (const [r, col] of [
            [0.057, '#181d26'],
            [0.048, '#536479'],
            [0.029, '#f1d098'],
            [0.02, '#212632'],
          ] as const) {
            c.beginPath();
            c.arc(end, 0, r, 0, Math.PI * 2);
            c.fillStyle = col;
            c.fill();
          }
          c.strokeStyle = '#ffe6a8';
          c.lineWidth = 0.005;
          c.globalAlpha = 0.7 + 0.25 * Math.cos(4 * t);
          c.beginPath();
          c.arc(end, 0, 0.058, 0, Math.PI * 2);
          c.stroke();
        }
        c.restore();
      }
    },
  };
}
