// Opal mushroom bedside light. The local vertical axis is the length of
// the lamp on the mat. The sections lift off independently for servicing.
import { ellPath, rrPath, shapeFrom, rng, type Pts, type C } from '../core/draw';
import { screw, type DeviceDef, type PartDef } from './device';
import { pcb } from './kit';

const axis = 82;
const wood = '#a45b34',
  brass = '#db9b45',
  jade = '#276264';
function walnut(c: C, w: number, h: number) {
  const gradient = c.createLinearGradient(-w / 2, 0, w / 2, 0);
  ['#66341f', '#b0693c', '#d99155', '#9d502a', '#602e1c'].forEach((color, i) =>
    gradient.addColorStop(i / 4, color),
  );
  c.fillStyle = gradient;
  c.fillRect(-w / 2, -h / 2, w, h);
  const r = rng(51);
  for (let i = 0; i < 50; i++) {
    const x = (r() - 0.5) * w;
    c.beginPath();
    c.moveTo(x, -h / 2);
    c.bezierCurveTo(x + 9, 0, x - 10, 0, x + 3, h / 2);
    c.lineWidth = 0.35 + r() * 0.85;
    c.strokeStyle = i % 2 ? '#ffd79847' : '#58230c4a';
    c.stroke();
  }
}

function turned(
  kind: NonNullable<PartDef['lampMesh']>['kind'],
  name: PartDef['name'],
  y: number,
  profile: Pts,
  needs: string[],
  z: number,
  mat: PartDef['mat'],
  body: string,
): PartDef {
  const radius = Math.max(...profile.map((p) => p[1]));
  const h = profile[profile.length - 1][0] - profile[0][0];
  const points: Pts = profile.map(([d, r]) => [r, d]);
  for (const [d, r] of [...profile].reverse()) if (r > 0) points.push([-r, d]);
  const shape = shapeFrom(points);
  return {
    id: kind,
    name,
    side: 'A',
    z,
    x: 0,
    y,
    w: radius * 2,
    h,
    shape,
    needs,
    mat,
    body,
    lampMesh: { kind, profile, radius },
    thick: radius * 2,
    elev: axis - radius,
    icon: kind === 'bulb' ? '💡' : kind === 'socket' ? '🔌' : kind === 'shade' ? '🌙' : '🪵',
    draw(c, s) {
      c.save();
      c.clip(shape);
      if (kind === 'stem') walnut(c, radius * 2, h);
      else {
        const g = c.createLinearGradient(-radius, 0, radius, 0);
        const colors =
          kind === 'socket'
            ? ['#75451a', '#ffe6a2', '#bd8039']
            : s.power
              ? ['#ffba58', '#fffbd5', '#ffbf64']
              : ['#e6b88c', '#fff8dc', '#dfaf87'];
        colors.forEach((col, i) => g.addColorStop(i / 2, col));
        c.fillStyle = g;
        c.fill(shape);
        if (kind === 'shade') {
          for (let i = -6; i <= 6; i++) {
            c.beginPath();
            c.moveTo(i * 3, -h / 2);
            c.quadraticCurveTo(i * 13, -18, i * 13, h / 2);
            c.strokeStyle = '#bd7c463b';
            c.lineWidth = 2;
            c.stroke();
          }
        }
        if (kind === 'socket') {
          c.fillStyle = '#452f24';
          for (let j = -10; j < 14; j += 5) c.fillRect(-radius, j, 2 * radius, 1.8);
        }
      }
      c.restore();
      c.lineWidth = 1.4;
      c.strokeStyle = '#613920';
      c.stroke(shape);
    },
  };
}

const shade = turned(
  'shade',
  { en: 'Fluted opal dome', vi: 'Chụp kính mờ' },
  -72,
  [
    [-44, 0],
    [-43, 15],
    [-40, 29],
    [-35, 42],
    [-28, 54],
    [-19, 64],
    [-9, 72],
    [3, 77],
    [15, 80],
    [28, 82],
    [37, 82],
    [41, 80],
    [44, 76],
  ],
  [],
  7,
  'glass',
  '#fff2d4',
);
const bulb = turned(
  'bulb',
  { en: 'Warm LED bulb', vi: 'Bóng LED vàng ấm' },
  -66,
  [
    [-32, 0],
    [-30, 10],
    [-25, 17],
    [-18, 21],
    [-9, 22],
    [0, 19],
    [8, 13],
    [14, 10],
    [29, 10],
    [32, 7],
  ],
  ['shade'],
  6,
  'glass',
  '#ffedbd',
);
const socket = turned(
  'socket',
  { en: 'Brass socket', vi: 'Đui đèn đồng' },
  -25,
  [
    [-17, 16],
    [-14, 18],
    [-10, 18],
    [-9, 16],
    [7, 16],
    [10, 19],
    [15, 19],
    [17, 16],
  ],
  ['bulb'],
  5,
  'metal',
  brass,
);
const stem = turned(
  'stem',
  { en: 'Walnut stem', vi: 'Thân gỗ óc chó' },
  24,
  [
    [-32, 20],
    [-29, 21],
    [-24, 18],
    [-17, 15],
    [-3, 14],
    [10, 16],
    [18, 21],
    [24, 30],
    [27, 36],
    [32, 36],
  ],
  ['socket'],
  4,
  'plastic',
  wood,
);

const base: PartDef = {
  id: 'base',
  name: { en: 'Wooden plinth', vi: 'Đế gỗ' },
  side: 'A',
  z: 0,
  x: 0,
  y: 84,
  w: 134,
  h: 60,
  needs: ['stem', 'board'],
  shape: rrPath(0, 0, 134, 60, 16),
  elev: 41,
  thick: 82,
  round: 11,
  wall: 10,
  cavity: 20,
  body: wood,
  draw(c) {
    c.save();
    c.clip(this.shape);
    walnut(c, 134, 60);
    c.fillStyle = '#533122';
    c.fill(rrPath(0, 0, 115, 41, 9));
    c.fillStyle = '#926841';
    c.fill(rrPath(0, 0, 107, 34, 7));
    c.restore();
  },
};
const board: PartDef = {
  id: 'board',
  name: { en: 'LED driver', vi: 'Bo nguồn LED' },
  side: 'A',
  z: 1,
  x: 0,
  y: 84,
  w: 84,
  h: 32,
  icon: '🟩',
  shape: rrPath(0, 0, 84, 32, 4),
  needs: ['panel'],
  elev: 105,
  thick: 3,
  round: 1,
  mat: 'pcb',
  body: '#286456',
  bumps: [
    { kind: 'box', x: 0, y: 0, w: 17, h: 13, height: 5, color: '#302e39' },
    ...[-27, 27].map((x) => ({ kind: 'cyl' as const, x, y: 0, w: 10, height: 8, color: '#adb6bb', metal: true })),
  ],
  draw(c) {
    pcb(c, 84, 32, 47, '#216245');
  },
};
const panel: PartDef = {
  id: 'panel',
  name: { en: 'Control plate', vi: 'Nắp điều khiển' },
  side: 'A',
  z: 2,
  x: 0,
  y: 84,
  w: 114,
  h: 41,
  needs: ['leftBolt', 'rightBolt', 'dial'],
  elev: 118,
  thick: 6,
  round: 3,
  shape: rrPath(0, 0, 114, 41, 10),
  mat: 'metal',
  body: jade,
  draw(c) {
    c.fillStyle = jade;
    c.fill(this.shape);
    c.strokeStyle = '#ffcf78';
    c.lineWidth = 1.3;
    c.stroke(rrPath(0, 0, 109, 36, 8));
    c.fillStyle = '#172f2e';
    c.fill(ellPath(0, 0, 9, 9));
    for (let i = 0; i <= 8; i++) {
      const a = -Math.PI * 0.95 + (i * Math.PI * 0.9) / 8;
      c.fillStyle = '#ffe0a1';
      c.fill(ellPath(Math.cos(a) * 18, Math.sin(a) * 16, 1, 1));
    }
  },
};
const dial: PartDef = {
  id: 'dial',
  name: { en: 'Rotary dimmer', vi: 'Núm chỉnh sáng' },
  side: 'A',
  z: 3,
  x: 0,
  y: 84,
  w: 26,
  h: 26,
  shape: ellPath(0, 0, 13, 13),
  elev: 124,
  thick: 10,
  round: 2,
  mat: 'metal',
  body: brass,
  icon: '🎛️',
  draw(c, s) {
    c.fillStyle = '#efb354';
    c.fill(this.shape);
    c.strokeStyle = '#fff1b1';
    c.lineWidth = 1.5;
    c.stroke(ellPath(0, 0, 10, 10));
    c.rotate(-1 + s.power * 1.9);
    c.fillStyle = '#49311e';
    c.fillRect(-1.4, -12, 2.8, 8);
  },
};

export const lamp: DeviceDef = {
  id: 'lamp',
  name: { en: 'Opal mushroom light', vi: 'Đèn ngủ nấm' },
  w: 172,
  h: 240,
  hasBack: false,
  parts: [
    base,
    board,
    panel,
    dial,
    stem,
    socket,
    bulb,
    shade,
    { ...screw('leftBolt', -42, 84, 'A'), elev: 124 },
    { ...screw('rightBolt', 42, 84, 'A'), elev: 124 },
  ],
  working(c, t, k) {
    const glow = c.createRadialGradient(0, -59, 10, 0, -59, 132);
    glow.addColorStop(0, '#fff9be');
    glow.addColorStop(0.58, '#ffb64c88');
    glow.addColorStop(1, '#ffac3100');
    c.save();
    c.globalCompositeOperation = 'lighter';
    c.globalAlpha = k * (0.28 + 0.018 * Math.sin(t * 2));
    c.fillStyle = glow;
    c.fillRect(-135, -195, 270, 270);
    c.restore();
  },
  workFx: { kind: 'spark', x: 0, y: -57, height: 144, color: '#ffe2a0', dir: -Math.PI / 2 },
};
