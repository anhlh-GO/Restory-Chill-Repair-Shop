import { guideFinger } from '../core/draw';
import {lang} from '../core/i18n';
import {ui} from '../core/restoryText';
import { type C, clamp, dist, rrc, text } from '../core/draw';
import { sfx, haptic } from '../core/audio';
import type { PuzzleSpec } from '../content/story';
import type { Board, Game } from './minigames';

type Ticket = Extract<PuzzleSpec, { kind: 'service' }>;
const names = {
  align: ['Căn trục', 'Xoay đĩa để vạch vàng khớp từng dấu xanh'],
  contacts: ['Làm sạch tiếp điểm', 'Kéo đầu bông qua từng chân đồng bị xỉn'],
  ribbon: ['Gắn cáp dẹt', 'Mở lẫy, kéo cáp vào khe rồi đóng lẫy'],
  seal: ['Thay gioăng', 'Kéo vòng cũ ra, đặt vòng mới rồi ấn các chốt'],
};
const steel = '#99b6c4',
  black = '#152332',
  mint = '#74ffc2',
  gold = '#ffc65b',
  red = '#fb765b';
const tau = Math.PI * 2;
function transform(b: Board) {
  return { x: b.x + b.w / 2, y: b.y + b.h / 2, s: Math.min(b.w / 320, b.h / 280) };
}
function rect(c: C, x: number, y: number, w: number, h: number, r: number, color: string) {
  c.beginPath();
  rrc(c, x, y, w, h, r);
  c.fillStyle = color;
  c.fill();
}
function disc(c: C, x: number, y: number, r: number, color: string) {
  c.beginPath();
  c.arc(x, y, r, 0, tau);
  c.fillStyle = color;
  c.fill();
}
function ring(c: C, x: number, y: number, r: number, w: number, color: string) {
  c.beginPath();
  c.arc(x, y, r, 0, tau);
  c.strokeStyle = color;
  c.lineWidth = w;
  c.stroke();
}
function bevel(c: C, x: number, y: number, w: number, h: number, color: string) {
  rect(c, x, y + 4, w, h, 6, '#091523');
  rect(c, x, y, w, h, 6, color);
  rect(c, x, y - h / 2 + 2, w - 7, 2, 1, '#ffffff69');
}
const angle = (x: number, y: number) => Math.atan2(y, x);
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
export function serviceGame(ticket: Ticket): Game {
  const { mode, count, seed } = ticket;
  const [title, sub] = names[mode];
  let stage = 0,
    drag = false,
    px = 0,
    py = 0,
    turn = 0,
    previous = 0,
    held = -1;
  const pads = Array.from({ length: count }, (_, i) => ({
    x: ((i - (count - 1) / 2) * 236) / count,
    y: -16,
    wear: 1,
  }));
  const pins = Array.from({ length: count }, (_, i) => ({
    x: Math.sin((tau * i) / count) * 68,
    y: -20 - Math.cos((tau * i) / count) * 68,
    done: false,
  }));
  const target = () => 0.66 + (seed % 5) * 0.31 + stage * 2.36;
  const pulse = () => {
    sfx.clink();
    haptic(12);
  };
  const progress = () =>
    mode === 'contacts'
      ? pads.reduce((a, p) => a + 1 - p.wear, 0) / count
      : mode === 'align'
        ? stage / count
        : mode === 'seal'
          ? stage / (count + 2)
          : stage / 3;
  const hit = (x: number, y: number, b: Board) => {
    const t = transform(b);
    return [(x - t.x) / t.s, (y - t.y) / t.s];
  };
  function press(x: number, y: number) {
    for (const p of pins)
      if (!p.done && dist(x, y, p.x, p.y) < 23) {
        p.done = true;
        stage++;
        pulse();
        break;
      }
  }
  function scrub(x: number, y: number) {
    const d = dist(x, y, px, py);
    if (d < 0.5) return;
    // Integrate the stroke, including fast swipes between touch samples.
    const n = Math.ceil(d / 5);
    for (let j = 1; j <= n; j++)
      for (const p of pads) {
        if (
          p.wear <= 0 ||
          Math.abs(px + ((x - px) * j) / n - p.x) > 18 ||
          Math.abs(py + ((y - py) * j) / n - p.y) > 43
        )
          continue;
        p.wear = Math.max(0, p.wear - d / n / 74);
        if (!p.wear) pulse();
      }
  }
  return {
    title: lang==='en' ? ui(title) : title + ' · ' + ticket.label,
    sub:ui(sub),
    skin: 'mat',
    progress,
    solved: () => progress() >= 1,
    down(sx, sy, b) {
      const [x, y] = hit(sx, sy, b);
      px = x;
      py = y;
      held = -1;
      drag = false;
      if (mode === 'align') {
        drag = dist(x, y, 0, 0) < 126;
        previous = angle(x, y);
      }
      if (mode === 'contacts') drag = dist(x, y, -64, 91) < 44 || Math.abs(y + 16) < 58;
      if (mode === 'ribbon') {
        if (stage !== 1 && Math.abs(x) < 97 && Math.abs(y + 45) < 36) {
          stage++;
          pulse();
        } else if (stage === 1 && Math.abs(y - 74) < 55 && Math.abs(x) < 75) drag = true;
      }
      if (mode === 'seal') {
        if (stage >= 2) {
          press(x, y);
          return;
        }
        drag = stage === 0 ? dist(x, y, 0, -20) < 92 : dist(x, y, 0, 99) < 47;
      }
      if (drag) sfx.lift();
    },
    move(sx, sy, b) {
      if (!drag) return;
      const [x, y] = hit(sx, sy, b);
      if (mode === 'contacts') scrub(x, y);
      if (mode === 'align' && Math.hypot(x, y) > 20) {
        const a = angle(x, y);
        turn += wrap(a - previous);
        previous = a;
        const error = Math.abs(wrap(target() - turn));
        if (error < 0.19 && held !== stage) {
          held = stage;
          pulse();
        } else if (error > 0.23) held = -1;
      }
      px = x;
      py = y;
    },
    up(sx, sy, b) {
      if (!drag) return;
      const [x, y] = hit(sx, sy, b);
      drag = false;
      if (mode === 'contacts') {
        scrub(x, y);
        return;
      }
      if (mode === 'align' && Math.abs(wrap(target() - turn)) < 0.23) {
        turn = target();
        stage++;
        pulse();
        return;
      }
      if (mode === 'ribbon' && Math.abs(x) < 65 && Math.abs(y + 38) < 43) {
        stage = 2;
        pulse();
        return;
      }
      if (mode === 'seal' && (stage === 0 ? dist(x, y, 0, -20) > 96 : dist(x, y, 0, -20) < 57)) {
        stage++;
        pulse();
        return;
      }
      sfx.place('rubber');
    },
    draw(c, b, t) {
      const tr = transform(b);
      c.save();
      c.translate(tr.x, tr.y);
      c.scale(tr.s, tr.s);
      const pulse = 0.65 + 0.3 * Math.sin(t * 5);
      if (mode === 'align') {
        disc(c, 0, 3, 120, black);
        ring(c, 0, 0, 110, 5, steel);
        for (let j = 0; j < 48; j++) {
          c.rotate(tau / 48);
          rect(c, 0, -103, 2, j % 4 ? 5 : 11, 1, steel);
        }
        c.save();
        c.rotate(stage === count ? turn : target());
        rect(c, 107, 0, 24, 12, 5, mint);
        c.restore();
        c.save();
        c.rotate(turn);
        for (let j = 0; j < 24; j++) {
          c.rotate(tau / 24);
          rect(c, 0, -83, 13, 16, 3, steel);
        }
        const metal = c.createLinearGradient(-80, -80, 80, 80);
        metal.addColorStop(0, '#43576c');
        metal.addColorStop(0.45, '#ebeee4');
        metal.addColorStop(1, '#526379');
        disc(c, 0, 0, 80, steel);
        c.fillStyle = metal;
        c.fill();
        ring(c, 0, 0, 69, 3, '#627687');
        for (let j = 0; j < 6; j++) {
          c.rotate(tau / 6);
          disc(c, 0, 49, 13, black);
        }
        rect(c, 70, 0, 47, 9, 3, black);
        rect(c, 72, 0, 47, 6, 3, gold);
        c.restore();
        disc(c, 0, 0, 31, black);
        text(c, stage + '/' + count, 0, 1, 17, mint);
      } else if (mode === 'contacts') {
        bevel(c, 0, -20, 277, 140, '#18594f');
        for (const p of pads) {
          rect(c, p.x, -16, 30, 83, 5, '#996827');
          rect(c, p.x, -18, 25, 79, 4, gold);
          rect(c, p.x - 6, -17, 4, 75, 2, '#fff1ac');
          disc(c, p.x, -75, 5, p.wear ? red : mint);
          c.save();
          c.globalAlpha *= p.wear;
          for (let j = 0; j < 27; j++)
            disc(
              c,
              p.x + 8 * Math.cos(j * 31),
              -16 + 31 * Math.sin(j * 9),
              5 + (j % 5),
              j % 3 ? '#5f4e3d' : '#668268',
            );
          c.restore();
        }
        c.save();
        c.translate(drag ? px : -64, drag ? py : 91);
        c.rotate(drag ? -0.68 : 0);
        rect(c, 67, 1, 123, 9, 4, '#49bfce');
        bevel(c, 6, 0, 48, 22, '#fff9e6');
        bevel(c, 124, 0, 43, 21, '#efe8ca');
        c.restore();
      } else if (mode === 'ribbon') {
        bevel(c, 0, -76, 282, 104, '#225950');
        for (let i = -6; i <= 6; i++) rect(c, i * 16, -86, 5, 57, 1, gold);
        bevel(c, 0, -51, 186, 39, '#dbd3bc');
        rect(c, 0, -35, 136, 18, 3, black);
        const x = drag ? px : 0,
          y = stage >= 2 ? -35 : drag ? py : 54;
        rect(c, x, y + 39, 118, 91, 4, '#a86024');
        for (let i = -6; i <= 6; i++) rect(c, x + i * 8, y + 36, 5, 87, 1, gold);
        bevel(c, x, y + 49, 118, 30, '#258aaf');
        bevel(c, 0, stage === 1 || stage === 2 ? -63 : -41, 170, 19, black);
        for (const i of [-1, 1])
          rect(c, i * 77, stage === 1 || stage === 2 ? -63 : -41, 9, 12, 2, stage === 3 ? mint : gold);
        for (let i = 0; i < 3; i++) disc(c, 116, -92 + i * 25, 6, stage > i ? mint : '#112d30');
      } else {
        disc(c, 0, -15, 95, black);
        disc(c, 0, -20, 92, steel);
        ring(c, 0, -20, 68, 19, black);
        disc(c, 0, -20, 46, '#3d5661');
        for (let j = 0; j < 24; j++)
          disc(c, 32 * Math.sin((j * tau) / 24), -20 + 32 * Math.cos((j * tau) / 24), 3, black);
        if (stage === 0) {
          ring(c, drag ? px : 0, drag ? py : -20, 68, 13, '#995244');
          rect(c, (drag ? px : 0) + 67, drag ? py : -20, 14, 7, 2, black);
        } else if (stage === 1) ring(c, drag ? px : 0, drag ? py : 99, drag ? 68 : 31, drag ? 13 : 9, mint);
        else {
          ring(c, 0, -20, 68, 13, '#1b998b');
          for (const p of pins) {
            disc(c, p.x, p.y, 11, black);
            disc(c, p.x, p.y, 7, p.done ? mint : gold);
          }
        }
      }
      if (drag && mode !== 'align') {
        c.globalAlpha *= pulse;
        ring(c, px, py, 16, 2, '#fffde0');
      }
      c.restore();
    },
    hint(c, b, t) {
      const tr = transform(b);
      c.save();
      c.translate(tr.x, tr.y);
      c.scale(tr.s, tr.s);
      const f = (t * 0.65) % 1;
      const p = mode === 'seal' ? pins.find((q) => !q.done) : pads.find((q) => q.wear);
      const a = turn + wrap(target() - turn) * f;
      const [x, y] =
        mode === 'align'
          ? [84 * Math.cos(a), 84 * Math.sin(a)]
          : mode === 'ribbon'
            ? [0, stage === 1 ? 72 - 110 * f : -44]
            : mode === 'contacts'
              ? [p?.x ?? 0, -53 + 80 * f]
              : stage === 0
                ? [66 + 76 * f, -20]
                : stage === 1
                  ? [0, 99 - 120 * f]
                  : [p?.x ?? 0, p?.y ?? 0];
      ring(c, x, y, 14, 4, '#fff4ae');
      guideFinger(c,x,y,1,f<.2?1:0);
      c.restore();
    },
  };
}
