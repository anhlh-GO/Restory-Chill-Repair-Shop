import type { Finish, Module, Plan } from './workshop';
import type { Bump } from './device';
const ink = '#252a40',
  mint = '#60f4cb',
  ice = '#ccedf1',
  brass = '#ffbc52',
  chalk = '#fff4cc',
  rose = '#ff6755';
const colors: Partial<Record<Finish, string>> = {
  dial: brass,
  lcd: ink,
  lens: ink,
  plate: '#a2afbc',
  reel: '#bac9ce',
  tank: '#4ca3c2',
  coil: '#b35c32',
  board: '#348567',
  cell: '#8cad66',
  motor: '#b5c7cf',
  lamp: brass,
  bar: '#424052',
  port: '#545570',
  rail: '#364455',
  solar: '#30528a',
};
export const roundFace = (k: Finish) =>
  ['fan', 'speaker', 'lens', 'reel', 'wheel', 'disc', 'dial', 'lamp', 'rotor'].includes(k);
export const paintFor = (m: Module) => m[7] ?? colors[m[1]] ?? '#33344a';
export type Mark = {
  x: number;
  y: number;
  w: number;
  h: number;
  r: number;
  fill: string;
  angle: number;
  height: number;
};
// A single vector plate supplies the journal illustration, painted texture and raised keys.
export function marks(m: Module) {
  const [, k, , , w, h] = m,
    a: Mark[] = [];
  const box = (x: number, y: number, b: number, d: number, fill: string, r = 2, angle = 0, height = 0) =>
    a.push({ x, y, w: b, h: d, fill, r: Math.min(r, b / 2, d / 2), angle, height });
  const dot = (x: number, y: number, d: number, fill: string, height = 0) =>
    box(x, y, d, d, fill, d / 2, 0, height);
  const ring = (d: number, fill: string) => dot(0, 0, d * w, fill);
  const spokes = (n: number, r: number, f: (x: number, y: number, t: number, i: number) => void) => {
    for (let i = 0; i < n; i++) {
      const t = (i * Math.PI * 2) / n;
      f(Math.sin(t) * r, -Math.cos(t) * r, t, i);
    }
  };
  // Device-specific faces. These marks also appear in the diary.
  const label = m[0];
  if (label === 'Lòng nồi' || label === 'Đĩa xoay' || label === 'Ăng-ten chảo' || label === 'Đầu lọc') {
    const filter = label === 'Đầu lọc',
      dish = label === 'Ăng-ten chảo';
    ring(0.99, '#697784');
    ring(0.93, '#e2ebeb');
    ring(0.87, '#929fab');
    ring(0.76, '#bec9cb');
    if (filter)
      for (let i = 0; i < 4; i++)
        spokes(5 + 5 * i, w * (0.08 + i * 0.082), (x, y) => dot(x, y, w * 0.035, ink));
    else if (dish) {
      box(0, -h * 0.16, 4, h * 0.36, ink);
      dot(0, 0, w * 0.23, brass, 3);
    } else if (label === 'Lòng nồi') {
      ring(0.78, '#343643');
      ring(0.57, '#535764');
      for (let i = -2; i <= 2; i++) box(w * 0.24, i * h * 0.065, i % 2 ? 9 : 15, 2, chalk);
    } else {
      spokes(3, w * 0.28, (x, y) => dot(x, y, 9, ice));
      ring(0.18, '#72828d');
    }
    return a;
  }
  if (label === 'Đồng hồ áp' || label === 'Đồng hồ trái' || label === 'Đồng hồ phải') {
    const analog = k === 'dial';
    if (analog) ring(0.91, chalk);
    else box(0, 0, w * 0.92, h * 0.78, chalk);
    for (let i = -5; i <= 5; i++)
      box(w * i * 0.071, -h * 0.16 + h * i * i * 0.005, 1.6, h * 0.12, i > 2 ? rose : ink, 0, i * 0.14);
    box(0, h * 0.09, w * 0.74, 2, ink);
    box(w * 0.039, 0, 2.5, h * 0.51, rose, 1, 0.46);
    dot(0, h * 0.18, 5, ink);
    return a;
  }
  if (label === 'Bàn bi') {
    box(0, 0, w * 0.95, h * 0.97, '#1f4761', 12);
    for (let i = -1; i <= 1; i++) {
      dot(w * i * 0.23, 15 - Math.abs(i) * 27, 32, brass);
      dot(w * i * 0.23, 15 - Math.abs(i) * 27, 23, rose);
    }
    for (const sign of [-1, 1]) {
      box(w * 0.39 * sign, 0, 5, h * 0.84, brass);
      box(w * 0.26 * sign, h * 0.25, 6, h * 0.26, ice, 3, -sign * 0.6);
      for (let j = 0; j < 4; j++) dot(w * 0.25 * sign, -h * 0.41 + j * 13, 7, j % 2 ? mint : rose);
    }
    return a;
  }
  if (label === 'Màn hình' || label === 'Màn gập' || label === 'Màn đèn hình') {
    box(0, 0, w * 0.92, h * 0.88, '#5f93a7', 8);
    dot(w * 0.23, -h * 0.16, h * 0.26, '#ffdc8e');
    for (let j = 0; j < 3; j++)
      box(0, h * (0.14 + 0.09 * j), w * 0.88, h * 0.13, ['#83b299', '#437784', '#254464'][j], 4);
    if (label === 'Màn đèn hình')
      for (let j = -8; j <= 8; j++) box(0, j * h * 0.047, w * 0.86, 1, '#13273444');
    else {
      box(-w * 0.15, -h * 0.06, w * 0.46, h * 0.5, '#fcf8e3');
      box(-w * 0.15, -h * 0.27, w * 0.46, h * 0.09, '#db7453');
      for (let j = 0; j < 3; j++) box(-w * 0.18, h * (j * 0.096 - 0.12), w * 0.28, 2, '#81a2b7');
    }
    return a;
  }
  if (label === 'Chổi cuốn') {
    box(0, 0, w * 0.96, h * 0.83, '#495c64', 10);
    for (let j = -6; j <= 6; j++)
      box(w * 0.066 * j, 0, 5, h * 0.79, j % 2 ? mint : rose, 1, j < 0 ? 0.52 : -0.52, 2);
    return a;
  }
  switch (k) {
    case 'lens':
    case 'lamp':
      ring(0.94, '#778597');
      ring(0.86, ink);
      ring(0.7, k === 'lamp' ? brass : '#31517a');
      ring(0.55, k === 'lamp' ? chalk : '#142342');
      ring(0.33, k === 'lamp' ? '#ffffff' : '#426789');
      dot(-w * 0.13, -w * 0.15, w * 0.16, '#e2ffff');
      dot(w * 0.1, w * 0.12, w * 0.065, mint);
      break;
    case 'wheel':
    case 'reel':
    case 'disc':
    case 'speaker':
    case 'dial':
    case 'fan':
    case 'rotor': {
      ring(0.97, ice);
      ring(0.9, ink);
      if (k === 'disc' || k === 'speaker') {
        for (let i = 0; i < 10; i++) ring(0.87 - i * 0.05, i % 2 ? ink : '#404258');
        ring(0.34, k === 'disc' ? rose : '#797789');
      } else if (k === 'fan') {
        ring(0.8, '#202934');
        ring(0.33, '#616e80');
      } else if (k === 'rotor') ring(0.36, '#536174');
      else if (k === 'dial') {
        spokes(18, w * 0.39, (x, y, t) => box(x, y, 2, w * 0.07, chalk, 1, t));
        ring(0.61, paintFor(m));
        box(0, -w * 0.2, 3, w * 0.17, ink);
      } else {
        ring(0.79, k === 'wheel' ? '#6d768d' : '#bbc2cb');
        spokes(k === 'wheel' ? 12 : 5, w * 0.26, (x, y, t) =>
          box(x, y, w * (k === 'wheel' ? 0.066 : 0.21), w * 0.21, ink, w * 0.11, t),
        );
      }
      dot(0, 0, w * 0.18, brass, 2);
      dot(0, 0, w * 0.08, ink);
      break;
    }
    case 'lcd':
    case 'pixel':
    case 'field': {
      box(0, 0, w * 0.9, h * 0.82, '#16415a', 6);
      if (k === 'pixel') {
        const glyphs: Record<string,string[]> = {
          'Ma trận LED': ['0001000','0011010','1011010','1111011','1111111','1111111'],
          'Màn thú ảo': ['1000001','1100011','1111111','1011101','1110111','0111110'],
          'Màn trò chơi': ['0001000','0011100','0011100','1011101','1111111','0100010'],
          'Bảng điểm': ['111001001110111','101011001010101','101001001110101','101001001000101','111011101110111'],
        };
        const rows = glyphs[label];
        const u = Math.min(w / (rows[0].length + 2), h / (rows.length + 2));
        rows.forEach((s, y) =>
          [...s].forEach((pixel, x) => {
            const tint = label === 'Ma trận LED' ? (y<2?rose:y<4?brass:mint)
              : label === 'Màn thú ảo' ? mint : y<2 ? brass : rose;
            if (pixel === '1') box((x-(s.length-1)/2)*u,(y-(rows.length-1)/2)*u,u*.87,u*.87,tint,1);
          }),
        );
      } else
        for (let i = 0; i < 12; i++)
          box(
            ((i - 5.5) * w) / 15,
            0,
            w / 24,
            h * (0.15 + 0.4 * Math.abs(Math.cos(i * 0.71))),
            i > 8 ? brass : mint,
          );
      box(-w * 0.28, -h * 0.31, w * 0.2, 2, ice);
      break;
    }
    case 'keys':
    case 'pads':
    case 'knobs':
    case 'slider': {
      const n =
          k === 'slider'
            ? 3
            : k === 'keys'
              ? m[0] === 'Phím đàn'
                ? 15
                : 11
              : Math.max(2, Math.round(w / 32)),
        rows = k === 'keys' && h > 50 && m[0] !== 'Phím đàn' ? 4 : k === 'pads' && h > 60 ? 3 : 1;
      const dx = (w * 0.9) / n,
        dy = (h * 0.84) / rows;
      for (let i = 0; i < n; i++)
        for (let j = 0; j < rows; j++) {
          const x = (i - (n - 1) / 2) * dx,
            y = (j - (rows - 1) / 2) * dy;
          if (k === 'slider') {
            box(x, 0, 4, h * 0.8, ink);
            box(x, Math.sin(i * 4 + 1) * h * 0.23, dx * 0.78, 14, i === 2 ? rose : ice, 2, 0, 4);
          } else if (k === 'keys') {
            box(x, y, dx * 0.86, dy * 0.92, chalk, 2, 0, 2);
            if (m[0] === 'Phím đàn' && i % 7 !== 2 && i % 7 !== 6)
              box(x + dx * 0.5, -h * 0.18, dx * 0.52, h * 0.5, ink);
          } else dot(x, y, Math.min(dx, dy) * 0.78, [rose, brass, mint, ice][(i + j) % 4], 3);
        }
      break;
    }
    case 'tank':
      box(0, 0, w * 0.9, h * 0.85, '#35748d', 7);
      box(-w * 0.31, 0, w * 0.06, h * 0.68, ice, 5, 0.16);
      for (let i = -2; i <= 2; i++) box(w * 0.26, h * i * 0.12, w * 0.13, 2, ice);
      break;
    case 'grill':
    case 'rail':
    case 'port':
    case 'solar': {
      const n = Math.max(3, Math.floor(w / 11));
      for (let i = 0; i < n; i++)
        box(
          ((i - (n - 1) / 2) * w * 0.88) / n,
          0,
          (w * 0.54) / n,
          h * 0.72,
          k === 'rail' ? [mint, brass, rose][i % 3] : k === 'solar' ? '#669ce4' : '#151e30',
          2,
        );
      if (k === 'solar') for (let j = -2; j <= 2; j++) box(0, j * h * 0.14, w * 0.92, 2, ice);
      break;
    }
    case 'board':
      for (let i = -2; i <= 2; i++) box(0, h * i * 0.14, w * 0.88, 2, brass);
      box(0, 0, w * 0.35, h * 0.55, ink);
      box(0, 0, w * 0.18, h * 0.2, ice);
      break;
    case 'motor':
    case 'cell':
    case 'coil':
      for (let i = -4; i <= 4; i++)
        box(w * i * 0.091, 0, w * 0.055, h * 0.72, k === 'coil' ? brass : '#64738d');
      box(0, 0, w * 0.39, h * 0.42, ink);
      box(0, 0, w * 0.18, 3, mint);
      break;
    case 'plate':
    case 'bar':
      box(0, -h * 0.28, w * 0.77, Math.min(3, h * 0.08), '#ffffff88');
      break;
  }
  return a;
}
export function bumps(a: Mark[]): Bump[] {
  return a
    .filter((q) => q.height)
    .map((q) => ({
      kind: q.r === q.w / 2 && q.w === q.h ? 'cyl' : 'box',
      x: q.x,
      y: q.y,
      w: q.w,
      h: q.h,
      color: q.fill,
      angle: q.angle,
      height: q.height,
      printed: true,
    }));
}
const rect = (x: number, y: number, w: number, h: number, r: number, color: string) =>
  `<rect x="${x - w / 2}" y="${y - h / 2}" width="${w}" height="${h}" rx="${r}" fill="${color}"/>`;
export function artModule(m: Module) {
  const [, k, x, y, w, h] = m;
  if (k === 'rotor')
    return `<g transform="translate(${x} ${y})"><path d="M-49 -6 L-35 -16 -6 -10 32 -35 41 -23 10 5 16 48 0 46 -10 10 Z" fill="#425566"/><circle r="10" fill="#ffbd54"/></g>`;
  return `<g transform="translate(${x} ${y})">${rect(0, 0, w, h, roundFace(k) ? w / 2 : Math.min(10, w / 4, h / 4), paintFor(m))}<g stroke="none">${marks(
    m,
  )
    .map(
      (q) =>
        `<g transform="rotate(${(q.angle * 180) / Math.PI} ${q.x} ${q.y})">${rect(q.x, q.y, q.w, q.h, q.r, q.fill)}</g>`,
    )
    .join('')}</g></g>`;
}
export function bounds(p: Plan) {
  const [w, h] = p.shell,
    all: Module[] = [['', 'plate', 0, 0, w, h], ...p.front];
  const left = Math.min(...all.map((m) => m[2] - m[4] / 2)),
    right = Math.max(...all.map((m) => m[2] + m[4] / 2)),
    top = Math.min(...all.map((m) => m[3] - m[5] / 2)),
    bottom = Math.max(...all.map((m) => m[3] + m[5] / 2));
  return { w: right - left, h: bottom - top, x: (right + left) / 2, y: (bottom + top) / 2 };
}
export function sketch(p: Plan) {
  const b = bounds(p),
    scale = 80 / Math.max(b.w, b.h),
    [w, h, color, r] = p.shell;
  const shell = (y: number, tint: string) =>
    r ? rect(0, y, w, h, r, tint) : `<ellipse cy="${y}" rx="${w / 2}" ry="${h / 2}" fill="${tint}"/>`;
  return `<g transform="translate(50 48) rotate(-5) scale(${scale}) translate(${-b.x} ${-b.y})" stroke-width="${1.6 / scale}">${shell(7, '#955444')}${shell(0, color)}${p.front.map(artModule).join('')}</g>`;
}
