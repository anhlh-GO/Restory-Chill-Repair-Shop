import { guideFinger } from '../core/draw';
import {lang} from '../core/i18n';
import {ui,wording} from '../core/restoryText';
import {faultsUS} from '../content/faultsUS';
import type { Fault } from '../content/faults';
import type { Board, Game } from './minigames';
import { type C, clamp, dist, rrc, text } from '../core/draw';
import { sfx, haptic } from '../core/audio';

const tau = Math.PI * 2,
  ink = '#10202d',
  paper = '#fff6da',
  ok = '#8ff2be',
  steel = '#90a7b6',
  gold = '#ffc15c';
type Pt = [number, number];
function rect(c: C, x: number, y: number, w: number, h: number, color: string, r = 6) {
  c.fillStyle = color;
  c.beginPath();
  rrc(c, x, y, w, h, Math.min(r, w / 2, h / 2));
  c.fill();
}
function disc(c: C, x: number, y: number, r: number, color: string, stroke = 0) {
  c.beginPath();
  c.arc(x, y, r, 0, tau);
  if (stroke) {
    c.strokeStyle = color;
    c.lineWidth = stroke;
    c.stroke();
  } else {
    c.fillStyle = color;
    c.fill();
  }
}
function line(c: C, x: number, y: number, u: number, v: number, w: number, color: string) {
  c.lineWidth = w;
  c.strokeStyle = color;
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(u, v);
  c.stroke();
}
function bevel(c: C, x: number, y: number, w: number, h: number, color: string) {
  rect(c, x, y + 3, w, h, '#08141f');
  rect(c, x, y, w, h, color);
  line(c, x - w * 0.35, y - h * 0.5 + 2, x + w * 0.35, y - h * 0.5 + 2, 1, '#ffffff70');
}
function bearing(c: C, x: number, y: number, r: number, col: string) {
  disc(c, x, y + 2, r + 1, ink);
  disc(c, x, y, r, steel);
  disc(c, x, y, r * 0.78, col);
  disc(c, x, y, r * 0.52, ink);
  disc(c, x, y, r * 0.28, '#c3d9dc');
}
function point(x: number, y: number, b: Board): Pt {
  const s = Math.min(b.w / 320, b.h / 288);
  return [(x - b.x - b.w / 2) / s, (y - b.y - b.h / 2) / s];
}
function panel(c: C, b: Board) {
  const s = Math.min(b.w / 320, b.h / 288);
  c.save();
  c.translate(b.x + b.w / 2, b.y + b.h / 2);
  c.scale(s, s);
  c.lineCap = 'round';
}
export function keyPos(f: Fault, i: number): Pt {
  const cols = f.id === 'synth' ? 7 : f.labels.length === 12 ? 3 : 3;
  const rows = Math.ceil(f.labels.length / cols);
  return [
    ((i % cols) - (cols - 1) / 2) * (cols === 7 ? 40 : 76),
    (f.id === 'petegg' ? 77 : 15) + (Math.floor(i / cols) - (rows - 1) / 2) * (rows === 4 ? 48 : 70),
  ];
}
const rail = (i: number, n: number) => (i - (n - 1) / 2) * Math.min(85, 270 / n);
export const bayX = (i: number, n: number) => (n - 1 - 2 * ((i + 1) % n)) * 27;
export function faultGame(f: Fault): Game {
  if (lang === 'en') {
    const [story,title,instruction] = faultsUS[f.id];
    f = {...f, story, title, instruction, labels:f.labels.map(ui)};
  }
  if (f.kind === 'load' || f.kind === 'pump' || f.kind === 'spring') return pressureTest(f);
  const { id, kind, values: v, color, labels } = f;
  const paired = ['path', 'place', 'aim', 'extract'].includes(kind);
  const n = paired ? v.length / 2 : v.length;
  const mark = (i: number): Pt => [v[2 * i], v[2 * i + 1]];
  const complete = new Set<number>();
  const levels: number[] = v.map((t) => (t > 0.52 ? 0.16 : 0.86));
  let stage = 0,
    held = -1,
    px = 0,
    py = 0,
    oldX = 0,
    oldY = 0,
    flash = 0,
    warn = 0,
    needle = 0.1,
    phase = 0;
  const ready = () => stage >= n;
  const index = () => Math.min(stage, n - 1);
  const target = () => v[index()];
  const advance = (slot = stage) => {
    if (ready() || complete.has(slot)) return;
    complete.add(slot);
    stage++;
    flash = 0.32;
    haptic(13);
    if (id === 'synth') sfx.keyTone(v[stage - 1]);
    else sfx.clink();
  };
  function path(u: number, w: number) {
    // Interpolate sparse pointer events through the guide holes.
    const steps = Math.ceil(dist(oldX, oldY, u, w) / 7) || 1;
    for (let i = 1; i <= steps && !ready(); i++) {
      if (dist(oldX + ((u - oldX) * i) / steps, oldY + ((w - oldY) * i) / steps, ...mark(stage)) < 22)
        advance();
    }
    oldX = u;
    oldY = w;
  }
  function move(x: number, y: number, b: Board) {
    if (held < 0 || ready()) return;
    [px, py] = point(x, y, b);
    if (kind === 'path') path(px, py);
    if (kind === 'bank') levels[held] = clamp((78 - py) / 152, 0, 1);
    if (kind === 'tune') needle = clamp((px + 116) / 232, 0, 1);
    if (kind === 'dial' && dist(px, py, 0, -8) > 22) needle = (Math.atan2(px, -8 - py) / tau + 1) % 1;
  }
  function cancel() {
    held = -1;
  }
  function near(a: number, b: number, t = 0.067) {
    return Math.abs(a - b) < t;
  }
  const matched = () =>
    kind === 'dial'
      ? near(needle, target(), 0.044) || Math.abs(needle - target()) > 0.956
      : near(needle, target(), 0.055);
  function finish(x: number, y: number, b: Board) {
    move(x, y, b);
    if (held < 0 || ready()) {
      cancel();
      return;
    }
    const k = held;
    cancel();
    switch (kind) {
      case 'bank':
        if (near(levels[k], v[k])) {
          levels[k] = v[k];
          advance(k);
        } else warn = 0.2;
        break;
      case 'dial':
      case 'tune':
        if (matched()) {
          needle = target();
          advance();
        } else warn = 0.24;
        break;
      case 'place':
        if (dist(px, py, ...mark(k)) < 31) advance(k);
        else warn = 0.22;
        break;
      case 'aim':
        if (dist(px, py, ...mark(stage)) < 24) advance();
        else warn = 0.22;
        break;
      case 'extract':
        if (dist(px, py, ...mark(k)) > 62) advance(k);
        else warn = 0.22;
        break;
    }
  }
  const tickPos = (t: number): Pt => [Math.sin(t * tau) * 85, -8 - Math.cos(t * tau) * 85];
  function down(x: number, y: number, b: Board) {
    if (ready()) return;
    [px, py] = point(x, y, b);
    oldX = px;
    oldY = py;
    held = -1;
    if (kind === 'keys') {
      for (let i = 0; i < labels.length; i++) {
        const [u, w] = keyPos(f, i);
        if (Math.abs(px - u) > (id === 'synth' ? 19 : 32) || Math.abs(py - w) > (id === 'synth' ? 56 : 24))
          continue;
        if (v[stage] === i) advance();
        else {
          warn = 0.23;
          sfx.error();
        }
        return;
      }
    } else if (kind === 'timing') {
      if (py < 45 || Math.abs(px) > 105) return;
      if (near(needle, target(), 0.115)) advance();
      else {
        warn = 0.32;
        sfx.error();
      }
    } else if (kind === 'bank' || kind === 'place' || kind === 'extract') {
      for (let i = 0; i < n; i++)
        if (!complete.has(i)) {
          const hit =
            kind === 'bank'
              ? Math.abs(px - rail(i, n)) < 25 && Math.abs(py) < 94
              : kind === 'place'
                ? dist(px, py, bayX(i, n), 92) < 27
                : dist(px, py, ...mark(i)) < 31;
          if (hit) {
            held = i;
            break;
          }
        }
    } else if (kind === 'path') {
      if (dist(px, py, ...mark(Math.max(0, stage - 1))) < 28 || dist(px, py, ...mark(stage)) < 25) held = 0;
    } else if (kind === 'tune') {
      if (py > 49 && py < 121) held = 0;
    } else if (kind === 'dial') {
      if (dist(px, py, 0, -8) < 111) held = 0;
    } else held = 0;
    move(x, y, b);
  }
  function draw(c: C, b: Board, time: number) {
    panel(c, b);
    const pulse = 0.5 + 0.5 * Math.sin(time * 5),
      hi = warn ? '#ff8475' : flash ? ok : color;
    const label = labels[index()] ?? labels[0];
    rect(c, 0, -119, 278, 24, ink, 8);
    if (kind !== 'keys') text(c, f.story, 0, -119, 13, paper, { maxW: 265, font: 'bold' });
    const sel = index();
    if (kind === 'path') {
      rect(c, 0, -10, 290, 177, '#344251', 14);
      const belt = id !== 'dryer';
      if (id === 'walkman') {
        // Drive wheel, two idlers and motor. Keep the belt studs visible.
        for (let i = 0; i < n - 1; i++) {
          const [x, y] = mark(i);
          const r = [43, 29, 35, 21][i];
          if (i === 2) {
            bevel(c, 66, y, 77, 42, steel);
            for (let k = 0; k < 4; k++) line(c, 37 + k * 6, y - 11, 37 + k * 6, y + 11, 2, ink);
          }
          disc(c, x, y, r, ink);
          disc(c, x, y, r - 4, steel);
          disc(c, x, y, r - 8, '#465567');
          for (let k = 0; k < 5; k++) {
            const a = (k * tau) / 5 + (ready() ? time * 5 : stage * 0.55);
            disc(c, x + Math.sin(a) * r * 0.6, y + Math.cos(a) * r * 0.6, r * 0.13, ink);
          }
        }
      } else if (belt) {
        const tape = id === 'radio',
          type = id === 'creamtypewriter';
        if (type) {
          rect(c, 0, -54, 278, 15, ink);
          rect(c, 0, -62, 108, 59, paper, 3);
          for (let k = 0; k < 3; k++) line(c, -42, -78 + 10 * k, 18 + k * 9, -78 + 10 * k, 2, steel);
          for (let j = -7; j <= 7; j++)
            line(c, j * 14, 62 - Math.abs(j) * 5, j * 6, 35 - Math.abs(j) * 4, 4, steel);
          bevel(c, 0, -3, 31, 28, steel);
        } else if (tape) {
          rect(c, 0, -35, 247, 100, '#172631', 16);
          rect(c, 0, -35, 214, 77, '#e3c995', 12);
          rect(c, 0, -35, 80, 32, ink);
          for (let i = -4; i <= 4; i++) line(c, i * 7, -45, i * 7, -40 + (i % 2 ? 0 : 7), 2, paper);
          bevel(c, 0, 37, 54, 25, steel);
        } else {
          for (const x of [-34, 0, 34]) bevel(c, x, x ? 23 : 47, 27, 34, steel);
        }
        for (const sign of [-1, 1]) {
          const x = sign * (type ? 91 : 84),
            y = type ? -29 : tape ? -38 : -53;
          const radius = type ? 33 : tape ? 31 : 43;
          disc(c, x, y, radius, ink);
          disc(c, x, y, radius - 4, type ? '#962e46' : '#814a34');
          for (let k = 0; k < 4; k++) disc(c, x, y, radius - 6 - 3 * k, '#331f24', 1);
          if (!type && !tape) {
            disc(c, x, y, radius - 2, steel, 3);
            for (let i = 0; i < 3; i++) {
              const a = stage * 0.7 + (i * tau) / 3 + (ready() ? time * 2 : 0);
              line(c, x, y, x + Math.sin(a) * 39, y + Math.cos(a) * 39, 8, steel);
            }
          }
          bearing(c, x, y, 14, steel);
        }
      }
      for (let i = 0; i < n; i++) {
        const [u, w] = mark(i);
        if (i > 0) {
          const [a, d] = mark(i - 1);
          c.setLineDash([4, 7]);
          line(c, a, d, u, w, 2, '#b0c2c9');
          c.setLineDash([]);
          if (i < stage) {
            line(c, a, d, u, w, belt ? 9 : 6, ink);
            line(c, a, d, u, w, belt ? 5 : 3, id === 'creamtypewriter' ? '#d33844' : color);
            if (!belt)
              for (let j = 1; j < 10; j++)
                disc(c, a + ((u - a) * j) / 10, d + ((w - d) * j) / 10, 4, '#ffc781', 1.3);
          }
        }
        bearing(c, u, w, belt ? 12 : 9, i < stage ? ok : steel);
        if (i === stage) disc(c, u, w, 17 + pulse * 3, gold, 3);
      }
      if (held >= 0 && stage > 0 && !ready()) {
        const [a, d] = mark(stage - 1);
        line(c, a, d, px, py, 4, color);
      }
      text(c, labels[0], 0, 94, 17, hi);
    } else if (kind === 'keys') {
      const synth = id === 'synth';
      if (id === 'calculator' && ready()) text(c, '7 × 7 = 49', 0, -118, 17, ok);
      else
        v.forEach((i, j) => {
          const x = (j - (n - 1) / 2) * Math.min(43, 249 / n);
          text(c, labels[i], x, -118, 14, j < stage ? ok : j === stage ? gold : '#a2b4c7', { maxW: 34 });
          if (j === stage) line(c, x - 10, -109, x + 10, -109, 2, gold);
        });
      if (id === 'petegg') {
        disc(c, 0, 0, 103, color, 7);
        rect(c, 0, -10, 130, 98, '#93b59d');
        for (const sign of [-1, 1]) rect(c, sign * 20, -19, 14, stage > 1 ? 19 : 4, ink, 1);
        rect(c, 0, 8, 20, stage === n ? 10 : 3, ink);
      }
      if (id === 'remote') {
        bevel(c, 0, 4, 243, 166, '#28343e');
        disc(c, 0, -89, 7, flash ? '#ff4d51' : ink);
      }
      if (id === 'gamepad') {
        bevel(c, 0, 16, 259, 155, '#513433');
        disc(c, -75, -20, 35, ink);
      }
      labels.forEach((name, i) => {
        let [u, w] = keyPos(f, i);

        const pressed = stage > 0 && flash && v[stage - 1] === i;
        const round = id === 'gamepad' || id === 'remote' || id === 'petegg';
        if (round) {
          disc(c, u, w + 3, 25, ink);
          disc(c, u, w, 23, pressed ? ok : color);
        } else bevel(c, u, w, synth ? 37 : 60, synth ? 115 : 40, pressed ? ok : synth ? paper : color);
        text(c, name, u, w + (synth ? 34 : 0), 15, ink, { font: 'bold' });
      });
      if (synth) for (const i of [0, 1, 3, 4, 5]) bevel(c, keyPos(f, i)[0] + 20, -12, 19, 69, ink);
    } else if (kind === 'bank') {
      for (let i = 0; i < n; i++) {
        const x = rail(i, n),
          v0 = levels[i],
          t = 78 - v[i] * 152,
          knob = 78 - v0 * 152;
        const col = id === 'handheld' ? ['#ff6575', '#79df86', '#6d9bf8'][i] : color;
        if (id === 'toaster') {
          rect(c, x, 0, 74, 168, '#a27147', 20);
          rect(c, x, 0, 68, 158, '#fff2ab', 20);
          rect(c, x, 0, 68, 158, 'rgba(114,38,6,' + v0 * 0.95 + ')', 20);
        }
        if (id === 'drone' || id === 'laptop' || id === 'headphones') {
          disc(c, x, -82, 18, ink);
          if (id === 'headphones') disc(c, x, -82, 9 + 5 * v0 * Math.sin(time * 19), col, 3);
          else
            for (let j = 0; j < 3; j++) {
              const a = time * v0 * 10 + (j * tau) / 3;
              line(c, x, -82, x + Math.cos(a) * 13, -82 + Math.sin(a) * 13, 5, col);
            }
        }
        rect(c, x, 0, 16, 161, ink);
        for (let j = 0; j < 17; j++) rect(c, x, 75 - j * 9.3, 9, 6, j / 17 < v0 ? col : '#32424a', 1);
        line(c, x - 23, t, x + 23, t, 3, paper);
        bevel(c, x, knob, 34, 17, complete.has(i) ? ok : steel);
        line(c, x - 13, knob, x + 13, knob, 2, ink);
        text(c, labels[i], x, 100, 14, paper);
      }
    } else if (kind === 'dial') {
      disc(c, 0, -8, 91, ink);
      disc(c, 0, -8, 87, steel, 3);
      for (let i = 0; i < 60; i++) {
        const a = (i * tau) / 60;
        line(
          c,
          Math.sin(a) * 81,
          -8 - Math.cos(a) * 81,
          Math.sin(a) * (i % 5 ? 79 : 74),
          -8 - Math.cos(a) * (i % 5 ? 79 : 74),
          1.8,
          paper,
        );
      }
      if (id === 'camera') {
        for (let j = 0; j < 9; j++) {
          c.save();
          c.translate(0, -8);
          c.rotate((j * tau) / 9 + needle * 2);
          rect(c, 0, -43, 44, 32, '#475366', 9);
          line(c, -20, -27, 18, -52, 1, steel);
          c.restore();
        }
        disc(c, 0, -8, 10 + needle * 23, '#0f4157');
        disc(c, -6, -13, 6, color);
      } else if (id === 'aircon') {
        c.save();
        c.translate(0, -8);
        c.rotate(needle * tau);
        for (let j = -2; j <= 2; j++) bevel(c, 0, j * 18, 90, 11, color);
        c.restore();
      } else if (id === 'toytrain') {
        for (const sign of [-1, 1]) bearing(c, sign * 34, -8, 32, color);
        const a = needle * tau;
        line(
          c,
          -34 + 17 * Math.sin(a),
          -8 - 17 * Math.cos(a),
          34 + 17 * Math.sin(a),
          -8 - 17 * Math.cos(a),
          9,
          gold,
        );
      } else {
        for (let i = 1; i <= 12; i++)
          text(c, String(i), Math.sin((i * tau) / 12) * 63, -8 - Math.cos((i * tau) / 12) * 63, 13, paper);
        if (stage) line(c, 0, -8, Math.sin(v[0] * tau) * 38, -8 - Math.cos(v[0] * tau) * 38, 6, steel);
      }
      const [a, d] = tickPos(target()),
        [u, w] = tickPos(needle);
      disc(c, a, d, 11 + pulse * 2, gold, 3);
      line(c, 0, -8, u, w, 4, matched() ? ok : color);
      disc(c, u, w, 7, paper);
      disc(c, 0, -8, 7, steel);
      text(c, labels[0], 0, 105, 15, hi);
    } else if (kind === 'tune' || kind === 'timing') {
      const error = Math.abs(needle - target()),
        signal = kind === 'timing' ? near(needle, target(), 0.115) : matched();
      if (id === 'projector' || id === 'tealtv') {
        bevel(c, 0, -32, 204, 108, steel);
        rect(c, 0, -32, 188, 97, ink);
        if (id === 'tealtv')
          for (let i = 0; i < 38; i++)
            line(
              c,
              -88,
              -76 + i * 2.3,
              88,
              -76 + i * 2.3,
              1,
              'rgba(210,255,250,' + Math.random() * error + ')',
            );
        for (const sign of [-1, 1])
          text(
            c,
            id === 'tealtv' ? label : 'Aa',
            sign * error * 49,
            -32,
            40,
            sign === 1 ? '#fc7d83b0' : '#73e8ffb0',
          );
        if (matched()) text(c, id === 'tealtv' ? label : 'Aa', 0, -32, 40, paper);
      } else if (id === 'microscope' || id === 'lamp') {
        disc(c, 0, -35, 59, steel);
        disc(c, 0, -35, 54, ink);
        if (id === 'lamp') {
          c.globalAlpha = 1 - error * (0.6 + 0.38 * Math.sin(time * 9));
          c.shadowBlur = 31;
          c.shadowColor = color;
          disc(c, 0, -36, 34, color);
          c.shadowBlur = 0;
          c.globalAlpha = 1;
          rect(c, 0, 1, 23, 12, steel);
        } else {
          for (let i = 0; i < 7; i++) {
            const x = 30 * Math.sin(i * 2.3),
              y = -35 + 30 * Math.cos(i * 2.3);
            disc(c, x, y, 11, color, 2 + error * 10);
            disc(c, x, y, 4, '#aa84dd');
          }
        }
      } else if (id === 'ricecooker') {
        bevel(c, 0, -46, 173, 84, '#dce3d9');
        rect(c, 0, -77, 199, 17, steel);
        rect(c, 0, -90, 66, 13, ink);
        for (const sign of [-1, 1]) {
          rect(c, sign * 92, -56, 26, 18, ink);
          disc(c, sign * 46, -36, 10, ink);
          disc(c, sign * 46, -36, 7, (stage === 0) === (sign === -1) ? (flash ? ok : color) : steel);
          for (let j = 0; j < 3; j++) {
            const p = (time + j / 3) % 1;
            disc(
              c,
              sign * (95 + 24 * p),
              -77 - 17 * p,
              2 + 4 * p,
              'rgba(255,255,255,' + needle * (1 - p) + ')',
            );
          }
        }
        rect(c, 0, -36, 42, 51, ink);
        bevel(c, 0, -52 + 33 * needle, 37, 18, signal ? ok : color);
      } else if (id === 'gramophone' || id === 'djcontroller') {
        if (id === 'djcontroller') {
          for (let k = 0; k < 6; k++) {
            const beats = Math.round(3 + 3 * Math.sin(time * 6 + k * 0.6));
            for (let j = 0; j < 6; j++)
              rect(c, 66 + k * 10, 5 - j * 11, 8, 8, j < beats ? (j > 3 ? color : ok) : ink);
          }
        }
        disc(c, 0, -33, 59, '#11171c');
        for (let j = 1; j < 9; j++) disc(c, 0, -33, 14 + j * 5, '#36414e', 1);
        disc(c, 0, -33, 17, color);
        line(c, 0, -33, Math.cos(time * 8) * 14, -33 + Math.sin(time * 8) * 14, 3, ink);
        if (id === 'gramophone') line(c, 89, -87, 44, -31, 7, steel);
        text(c, label, -98, -34, 18, paper);
      } else {
        disc(c, 0, -35, 58, ink);
        disc(c, 0, -35, 53, steel, 3);
        for (let j = 0; j < 21; j++) {
          const a = (j / 20 - 0.5) * 3.9;
          line(
            c,
            48 * Math.sin(a),
            -35 - 48 * Math.cos(a),
            41 * Math.sin(a),
            -35 - 41 * Math.cos(a),
            3,
            j > 16 ? '#ed805c' : steel,
          );
        }
        const a = (needle - 0.5) * 3.9;
        line(c, 0, -35, Math.sin(a) * 41, -35 - Math.cos(a) * 41, 4, color);
        disc(c, 0, -35, 6, steel);
        text(c, label, 0, -12, 14, paper);
      }
      const y = kind === 'timing' ? 30 : 80;
      rect(c, 0, y, 248, 18, ink);
      rect(c, target() * 232 - 116, y, kind === 'timing' ? 52 : 25, 15, ok);
      bevel(c, needle * 232 - 116, y, kind === 'timing' ? 8 : 26, 29, signal ? gold : paper);
      if (kind === 'timing') {
        bevel(c, 0, 84, 172, 47, hi);
        text(c, wording('Chốt  ·  ','Lock  ·  ') + label, 0, 84, 18, ink, { font: 'bold' });
      }
    } else if (kind === 'aim') {
      rect(c, 0, -12, 280, 175, ink, 13);
      for (let i = -6; i <= 6; i++) line(c, i * 20, -95, i * 20, 70, 1, '#2b4554');
      for (let i = -4; i <= 4; i++) line(c, -134, i * 20 - 12, 134, i * 20 - 12, 1, '#2b4554');
      const [u, w] = mark(sel),
        x = held >= 0 ? px : stage ? mark(stage - 1)[0] : 0,
        y = held >= 0 ? py : stage ? mark(stage - 1)[1] : 55;
      if (id === 'marsrover')
        for (let j = 0; j < 3; j++) disc(c, u, w, 9 + ((time * 22 + j * 13) % 38), '#efa47e69', 2);
      if (id === 'doorbell') {
        disc(c, u, w - 8, 11, steel);
        rect(c, u, w + 9, 28, 18, steel);
      }
      disc(c, u, w, 17 + pulse * 4, gold, 2);
      line(c, u - 7, w, u + 7, w, 2, gold);
      line(c, u, w - 7, u, w + 7, 2, gold);
      if (id === 'robotarm' || id === 'miniarcade') {
        const mid = id === 'robotarm' ? x * 0.44 - 35 : 0;
        line(c, 0, 62, mid, 17, 16, steel);
        line(c, mid, 17, x, y, 11, color);
        bearing(c, mid, 17, 13, steel);
        if (id === 'robotarm')
          for (const sign of [-1, 1]) line(c, x + sign * 14, y - 9, x + sign * 14, y + 9, 5, steel);
        else disc(c, x, y, 16, color);
      } else if (id === 'flashlight') {
        const light = c.createRadialGradient(x, y, 0, x, y, 69);
        light.addColorStop(0, '#fffacbdf');
        light.addColorStop(1, '#ffe59400');
        c.fillStyle = light;
        c.fillRect(-140, -99, 280, 175);
      } else {
        c.strokeStyle = color;
        c.lineWidth = 3;
        c.strokeRect(x - 21, y - 21, 42, 42);
      }
      disc(c, x, y, 5, hi);
      text(c, label, 0, 97, 17, hi);
    } else {
      if (id === 'watch' || id === 'microwave' || id === 'fan') {
        disc(c, 0, -17, 85, '#273946');
        disc(c, 0, -17, 80, steel, 4);
        if (id === 'watch') {
          line(c, 0, -17, 0, -60, 4, paper);
          line(c, 0, -17, 42, -17, 4, color);
        }
        if (id === 'fan') for (let i = 0; i < n; i++) line(c, 0, -17, ...mark(i), 36, '#497369');
        bearing(c, 0, -17, 19, color);
      } else if (id === 'pixelspeaker') {
        for (let i = -5; i <= 5; i++)
          for (let j = -3; j <= 3; j++) rect(c, i * 22, -19 + j * 20, 17, 15, '#344557', 3);
        for (let i = -2; i <= 2; i++) rect(c, i * 22, 42 - i * i * 3, 16, 10, color);
      } else if (id === 'shaver') {
        for (let i = 0; i < n; i++) {
          bearing(c, ...mark(i), 40, steel);
          disc(c, ...mark(i), 28, ink, 1);
        }
      } else if (id === 'stickercamcorder') {
        bevel(c, 0, -13, 253, 146, steel);
        for (const sign of [-1, 1]) bearing(c, sign * 68, -19, 47, ink);
      } else if (id === 'robovac' || id === 'musicbox') {
        bevel(c, 0, -18, 246, 90, steel);
        for (let j = -8; j <= 8; j++)
          line(c, j * 13 - 6, -58, j * 13 + 6, 22, 6, id === 'robovac' ? color : gold);
      } else {
        bevel(c, 0, -18, 274, 137, id === 'gpu' ? '#285644' : '#425565');
        if (id === 'gpu')
          for (let i = 0; i < 10; i++) line(c, -114, -66 + i * 10, 114, -66 + i * 10, 1, gold);
      }
      for (let i = 0; i < n; i++) {
        const [u, w] = mark(i),
          done = complete.has(i);
        if (kind === 'extract') {
          if (!done) {
            const x = held === i ? px : u,
              y = held === i ? py : w;
            if (held === i) line(c, u, w, x, y, 3, '#624230');
            for (let j = 0; j < 7; j++) {
              c.strokeStyle = j % 2 ? '#171b24' : '#503425';
              c.lineWidth = id === 'stickercamcorder' ? 5 : 2;
              c.beginPath();
              c.ellipse(x + Math.cos(j) * 6, y + Math.sin(j) * 5, 11 + j, 19 + j, j * 0.41, 0, tau);
              c.stroke();
            }
          } else disc(c, u, w, 6, ok);
        } else {
          rect(c, u, w, 43, 37, ink);
          text(c, labels[i], u, w, 13, steel);
          const x = done ? u : held === i ? px : bayX(i, n),
            y = done ? w : held === i ? py : 92;
          bevel(c, x, y, 41, 34, done ? ok : color);
          text(c, labels[i], x, y, 13, ink, { font: 'bold' });
        }
      }
      if (kind === 'extract') text(c, '↓     ↓     ↓', 0, 94, 22, hi);
    }
    for (let i = 0; i < n; i++) disc(c, (i - (n - 1) / 2) * 13, 133, 4, i < stage ? ok : '#465766');
    c.restore();
  }
  return {
    title: f.title,
    sub: f.instruction,
    skin: 'mat',
    progress: () => stage / n,
    solved: ready,
    update(dt) {
      flash = Math.max(0, flash - dt);
      warn = Math.max(0, warn - dt);
      if (kind === 'timing' && !ready()) {
        phase += dt * (id === 'djcontroller' ? 3.1 : 2.04);
        needle = 0.5 - 0.47 * Math.cos(phase);
      }
    },
    draw,
    down,
    move,
    up: finish,
    cancel,
    hint(c, b, t) {
      if (ready()) return;
      panel(c, b);
      const k = v.findIndex((_, i) => i < n && !complete.has(i));
      let [x, y]: Pt =
        kind === 'keys'
          ? keyPos(f, v[stage])
          : kind === 'path' || kind === 'aim' || kind === 'extract'
            ? mark(k)
            : kind === 'dial'
              ? tickPos(target())
              : kind === 'bank'
                ? [rail(k, n), 78 - v[k] * 152]
                : kind === 'place'
                  ? [bayX(k, n), 92]
                  : kind === 'timing'
                    ? [0, 84]
                    : [target() * 232 - 116, 80];
      if (kind === 'place') line(c, x, y, ...mark(k), 2, gold);
      disc(c, x, y, 22 + Math.sin(t * 5) * 3, gold, 3);
      const [tx,ty]=kind==='place'?mark(k):[x,y], phase=t*.66%1;
      guideFinger(c,x+(tx-x)*phase,y+(ty-y)*phase,1,phase<.2?1:0);
      c.restore();
    },
  };
}

// The three mechanisms share target confirmation and cancellation. The input,
// response over time and instruments are specific to each physical device.
function pressureTest(f: Fault): Game {
  const { kind, color, values } = f;
  let stage = 0,
    value = 0,
    held = false,
    feedback = 0,
    failed = false,
    anchor = 0;
  const solved = () => stage === values.length;
  const target = () => values[Math.min(stage, values.length - 1)];
  const match = () => Math.abs(value - target()) <= 0.09;
  function release() {
    held = false;
    if (kind !== 'pump') value = 0;
  }
  function check() {
    failed = !match();
    feedback = 0.52;
    if (failed) sfx.error();
    else {
      stage++;
      haptic(16);
      sfx.clink();
    }
    release();
  }
  function move(x: number, y: number, b: Board) {
    if (kind === 'spring' && held) value = clamp((point(x, y, b)[1] - anchor) / 100, 0, 1);
  }
  return {
    title: f.title,
    sub: f.instruction,
    skin: 'mat',
    solved,
    progress: () => stage / values.length,
    cancel: release,
    down(x, y, b) {
      if (solved()) return;
      const [px, py] = point(x, y, b);
      if (kind === 'spring') {
        if (dist(px, py, 105, 4) > 33) return;
        anchor = py;
        held = true;
      } else if (Math.abs(py - 82) < 29) {
        if (kind === 'pump') {
          if (Math.abs(px + 65) <= 58) {
            value = Math.min(1, value + 0.1);
            sfx.tap();
          } else if (Math.abs(px - 65) <= 58) check();
        } else if (Math.abs(px) <= 89) held = true;
      }
    },
    move,
    up(x, y, b) {
      if (!held || solved()) return;
      move(x, y, b);
      check();
    },
    update(dt) {
      feedback = Math.max(0, feedback - dt);
      if (solved()) return;
      if (kind === 'pump') value = Math.max(0, value - dt * 0.045);
      if (held && kind === 'load') value = Math.min(1, value + dt * 0.65);
    },
    draw(c, b, t) {
      panel(c, b);
      rect(c, 0, -119, 278, 24, ink);
      text(c, f.story, 0, -119, 13, paper, { maxW: 265, font: 'bold' });
      const flash = feedback && failed ? '#ff796a' : match() || (feedback && !failed) ? ok : color;
      if (kind === 'pump') {
        bevel(c, 0, -30, 272, 138, '#a54c39');
        disc(c, -63, -31, 61, steel);
        disc(c, -63, -31, 56, ink);
        for (let i = 0; i <= 60; i++) {
          const a = (i / 60 - 0.5) * 4.3;
          const r = i % 6 ? 46 : 39;
          line(
            c,
            -63 + 50 * Math.sin(a),
            -31 - 50 * Math.cos(a),
            -63 + r * Math.sin(a),
            -31 - r * Math.cos(a),
            3,
            Math.abs(i / 60 - target()) <= 0.09 ? ok : steel,
          );
        }
        const a = (value - 0.5) * 4.3;
        line(c, -63, -31, -63 + 39 * Math.sin(a), -31 - 39 * Math.cos(a), 4, gold);
        disc(c, -63, -31, 5, steel);
        text(c, f.labels[Math.min(stage, values.length - 1)], -63, -6, 15, paper);
        rect(c, 65, -26, 106, 116, ink);
        bevel(c, 63, -75, 84, 18, steel);
        rect(c, 63, -63, 17, 11, steel);
        if (feedback && !failed) line(c, 63, -57, 63, 2, 5, '#cb7b31');
        disc(c, 94, 0, 12, paper, 5);
        rect(c, 61, 2, 57, 40, paper, 11);
        if (stage) rect(c, 61, 16 - stage * 5, 47, stage * 10, '#914521');
        line(c, 25, 24, 100, 24, 5, steel);
        for (const x of [-65, 65]) {
          bevel(c, x, 82, 116, 46, x < 0 ? color : flash);
          text(c, ui(x < 0 ? 'Bơm' : 'Mở van'), x, 82, 17, ink, { font: 'bold' });
        }
      } else if (kind === 'load') {
        const shake = Math.sin(t * 95) * value * 3;
        bevel(c, 0, -69, 197, 34, paper);
        rect(c, 55, -69, 37, 26, color);
        line(c, -91, -69, -113, -69 + shake, 11, paper);
        rect(c, -117, -69 + shake, 44, 12, paper);
        for (let j = 0; j < 9; j++) line(c, -133 + j * 4, -75 + shake, -133 + j * 4, -90 + shake, 3, color);
        disc(c, -37, -69, 10, ink);
        disc(c, -37, -69, 6, flash);
        bevel(c, 118, 0, 12, 22, steel);
        rect(c, 0, 0, 228, 52, ink);
        for (let i = 0; i < 25; i++) rect(c, (i - 12) * 8.6, 0, 6, 31, i / 25 < value ? flash : '#3b5260');
        for (const side of [-1, 1])
          line(c, (target() - 0.5 + side * 0.09) * 215, -28, (target() - 0.5 + side * 0.09) * 215, 28, 4, ok);
        bevel(c, 0, held ? 86 : 82, 178, 46, flash);
        text(c, wording('Thử tải  ·  ','Load  ·  ') + f.labels[Math.min(stage, 1)], 0, held ? 86 : 82, 17, ink, { font: 'bold' });
      } else {
        rect(c, -37, 8, 207, 215, '#193d4c', 23);
        const pins: Pt[] = [
          [-85, 27],
          [12, -11],
          [-58, -56],
        ];
        pins.forEach(([x, y], i) => {
          bearing(c, x, y, 25, i < stage ? ok : i === stage ? gold : steel);
          text(c, f.labels[i], x, y, 13, paper);
        });
        for (const sign of [-1, 1]) line(c, -37 + sign * 69, 74, -37 + sign * 19, 93, 12, color);
        rect(c, 105, 7, 50, 218, ink);
        const y = 4 + value * 100;
        const dst = 4 + target() * 100;
        rect(c, 105, dst, 56, 18, ok);
        for (let j = 0; j < 16; j++) {
          const pitch = (113 - y) / 16,
            sign = j % 2 ? -1 : 1;
          line(c, 105 + sign * 12, y + j * pitch, 105 - sign * 12, y + (j + 1) * pitch, 3, steel);
        }
        bevel(c, 105, y, 39, 14, flash);
        const q = feedback && !failed ? 1 - feedback / 0.52 : 0;
        const [u, v] = pins[Math.max(0, stage - 1)];
        const bx = 105 + (u - 105) * q * q,
          by = (y - 19) * (1 - q) + v * q - 57 * Math.sin(q * Math.PI);
        disc(c, bx, by, 11, steel);
        disc(c, bx - 3, by - 4, 4, paper);
      }
      values.forEach((_, i) =>
        disc(c, (i - (values.length - 1) / 2) * 14, 133, 4, i < stage ? ok : '#526779'),
      );
      c.restore();
    },
    hint(c, b, t) {
      if (solved()) return;
      panel(c, b);
      const x = kind === 'load' ? 0 : kind === 'spring' ? 105 : value >= target() - 0.09 ? 65 : -65;
      if (kind === 'spring') line(c, x, 4, x, 4 + target() * 100, 3, paper);
      disc(c, x, kind === 'spring' ? 4 + target() * 100 : 82, 23 + Math.sin(t * 5) * 3, gold, 3);
      guideFinger(c,x,kind==="spring"?4+target()*100*(t%1):82,1,t%1<.3?1:0);
      c.restore();
    },
  };
}
