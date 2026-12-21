// Small ink-and-gouache drawings for the paper diary. One 100-unit artboard per device.
const red = '#f2755e',
  gold = '#ffc565',
  mint = '#76d1bb',
  blue = '#81b6e0';
const milk = '#fff2cf',
  ink = '#4b4151',
  lilac = '#be98db',
  steel = '#adb7bf';
const path = (d: string, fill = 'none') => `<path d="${d}" fill="${fill}"/>`;
const circle = (x: number, y: number, r: number, fill = milk) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
const rect = (x: number, y: number, w: number, h: number, fill: string, r = 4) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"/>`;
const repeat = (n: number, draw: (i: number) => string) =>
  Array.from({ length: n }, (_, i) => draw(i)).join('');
const tilt = (angle: number, art: string) => `<g transform="rotate(${angle} 50 50)">${art}</g>`;
const keys = (x: number, y: number, nx: number, ny: number, w: number, h: number) =>
  `<g stroke-width="1.4">${repeat(nx * ny, (i) =>
    rect(x + (i % nx) * w, y + Math.floor(i / nx) * h, w - 2, h - 2, i % nx === nx - 1 ? gold : milk, 2),
  )}</g>`;
const lens = (x: number, y: number, r: number) =>
  circle(x, y, r, steel) +
  circle(x, y, r * 0.76, ink) +
  circle(x, y, r * 0.48, '#487696') +
  circle(x - r * 0.19, y - r * 0.23, r * 0.17, 'white');
const screen = (x: number, y: number, w: number, h: number) =>
  rect(x, y, w, h, ink) +
  rect(x + 4, y + 4, w - 8, h - 8, '#9ce3e2', 2) +
  `<path d="M${x + 9} ${y + h - 9}l${h - 17} -${h - 17}m-3 10l6 -6" stroke="#edfffb"/>`;
const cross = (x: number, y: number) => path(`M${x} ${y}h6v6h6v6h-6v6h-6v-6h-6v-6h6z`, ink);
const dial =
  circle(50, 51, 28) +
  repeat(12, (i) => tilt(i * 30, path('M50 28v3'))) +
  path('M39 42l11 9 13-5') +
  circle(50, 51, 3, red);
const speaker = (x: number) => circle(x, 59, 16, ink) + circle(x, 59, 12, steel) + circle(x, 59, 6, ink);
const art: Record<string, string> = {
  dryer:
    path('M35 77Q33 93 55 90T77 80') +
    rect(73, 73, 10, 9, ink, 2) +
    path('M76 73v-5m5 5v-5') +
    rect(27, 36, 16, 42, '#307484', 5) +
    rect(28, 53, 14, 15, ink, 2) +
    rect(25, 67, 20, 11, steel, 3) +
    path('M28 71h14m-14 3h14') +
    rect(32, 43, 6, 8, '#ffb078', 2) +
    path('M69 19L92 25V36L69 41Z', ink) +
    rect(7, 17, 10, 27, steel, 4) +
    rect(13, 15, 59, 30, '#307484', 6) +
    rect(66, 16, 5, 28, '#ffb078', 2) +
    path('M20 21h38', '#9ed6da') +
    rect(33, 29, 18, 5, '#ffb078', 2),
  handheld: tilt(
    10,
    rect(20, 9, 60, 84, ink, 10) +
      rect(20, 6, 60, 83, mint, 10) +
      screen(26, 13, 48, 36) +
      cross(36, 55) +
      circle(68, 58, 5, red) +
      circle(56, 65, 5, gold) +
      path('M40 79h6m5 0h6'),
  ),
  camera:
    rect(17, 20, 16, 9, steel) +
    path('M32 30l8-13h21l9 13', milk) +
    rect(6, 27, 88, 55, ink, 9) +
    rect(6, 26, 88, 20, milk, 7) +
    rect(12, 46, 12, 29, '#996456') +
    rect(73, 31, 14, 8, gold) +
    lens(51, 55, 25),
  walkman: tilt(
    -7,
    rect(16, 9, 68, 81, ink, 9) +
      rect(15, 8, 64, 79, blue, 8) +
      rect(23, 19, 49, 43, ink) +
      rect(26, 24, 43, 29, milk) +
      rect(31, 33, 33, 11, red) +
      circle(37, 38, 4) +
      circle(58, 38, 4) +
      keys(24, 69, 4, 1, 12, 11) +
      rect(80, 25, 7, 17, steel),
  ),
  remote: tilt(
    27,
    rect(30, 5, 41, 90, ink, 10) +
      rect(29, 4, 39, 87, steel, 9) +
      circle(39, 14, 4, red) +
      rect(50, 11, 11, 6, milk) +
      circle(49, 34, 12, ink) +
      circle(49, 34, 6, mint) +
      keys(35, 51, 3, 4, 10, 9),
  ),
  lamp:
    path('M40 44 Q49 65 32 73 H68 Q51 65 60 44Z', '#bc7540') +
    rect(20, 69, 60, 21, '#b16a3c', 8) +
    rect(25, 72, 50, 14, '#286668', 5) +
    circle(50, 79, 6, gold) +
    path('M50 79L52 75 M32 79h1 M67 79h1') +
    rect(39, 48, 22, 7, gold) +
    path('M11 46 C11 -4 89 -4 89 46 Q89 52 50 52 Q11 52 11 46Z', milk) +
    '<g stroke="#e0ab66" stroke-width="2">' +
    repeat(5, (i) => path('M50 10 Q' + (50 + 13 * (i - 2)) + ' 17 ' + (50 + 14 * (i - 2)) + ' 49')) +
    '</g>' +
    path('M11 45Q50 51 89 45L87 50Q50 57 13 50Z', gold) +
    path('M15 10l2 5 5 2-5 2-2 5-2-5-5-2 5-2Z M82 56l2 5 5 2-5 2-2 5-2-5-5-2 5-2Z', gold),
  phone: tilt(
    -10,
    rect(23, 5, 54, 90, ink, 14) +
      rect(23, 4, 51, 88, blue, 13) +
      path('M42 11h14') +
      screen(28, 16, 41, 35) +
      keys(32, 55, 3, 4, 12, 9),
  ),
  kettle:
    path('M63 28Q111 22 78 72L67 69Q92 36 63 41Z', ink) +
    path('M30 49L6 32L21 65H34', steel) +
    path('M31 28H61Q84 67 72 81Q52 90 22 81Q12 69 31 28Z', mint) +
    rect(25, 23, 42, 9, milk) +
    rect(39, 16, 15, 8, ink) +
    rect(22, 78, 52, 9, ink) +
    rect(44, 40, 10, 31, milk) +
    path('M48 48h5m-5 8h5m-5 8h5'),
  headphones:
    path('M9 62V47C9-5 91-5 91 47V62H82V46C82 7 18 7 18 46V62Z', lilac) +
    rect(6, 48, 24, 33, gold, 10) +
    rect(70, 48, 24, 33, gold, 10) +
    rect(20, 43, 15, 44, ink, 7) +
    rect(65, 43, 15, 44, ink, 7) +
    path('M12 57v10M88 57v10'),
  watch: tilt(
    12,
    rect(34, 4, 32, 92, '#cc8151', 7) +
      rect(77, 43, 9, 14, gold) +
      circle(50, 51, 33, gold) +
      dial +
      path('M43 12h14M43 88h14'),
  ),
  fan:
    rect(44, 58, 12, 32, mint) +
    rect(21, 83, 58, 10, mint) +
    circle(50, 41, 36, milk) +
    repeat(
      3,
      (i) => `<g transform="rotate(${i * 120} 50 41)">${path('M50 41Q19 9 50 12Q70 15 50 41', blue)}</g>`,
    ) +
    path('M18 41h64M50 8v66M28 19l44 44M28 63l44-44') +
    circle(50, 41, 9, gold),
  keyboard: tilt(
    -9,
    path('M51 30Q46 11 69 17T86 10') +
      rect(4, 29, 92, 49, '#a77252', 6) +
      rect(4, 25, 92, 48, mint, 6) +
      keys(9, 30, 9, 3, 9.3, 10) +
      rect(10, 60, 12, 8, lilac) +
      rect(25, 60, 46, 8, milk) +
      rect(74, 60, 15, 8, red),
  ),
  gamepad:
    path('M50 29Q19 11 11 41L4 74Q10 92 28 73L38 62H62L75 76Q99 91 94 64L87 35Q80 15 50 29Z', lilac) +
    cross(26, 33) +
    circle(76, 36, 5, red) +
    circle(65, 46, 5, mint) +
    circle(84, 48, 5, gold) +
    circle(39, 56, 7, ink) +
    circle(57, 56, 7, ink),
  toaster:
    path('M22 42V26Q8 8 44 9T64 28V42Z', gold) +
    rect(8, 33, 76, 52, red, 13) +
    rect(14, 79, 66, 9, ink) +
    rect(16, 39, 53, 6, ink) +
    rect(82, 48, 12, 8, milk) +
    circle(62, 64, 9, milk) +
    path('M62 63l4-5M21 54v13'),
  calculator: tilt(
    7,
    rect(18, 8, 65, 86, ink, 9) +
      rect(17, 5, 64, 85, lilac, 8) +
      screen(23, 11, 52, 25) +
      keys(24, 41, 4, 4, 13, 11),
  ),
  clock:
    path('M34 76L25 91M66 76L75 91M50 21V9M43 9H57') +
    path('M9 34Q10 5 38 13ZM62 13Q90 5 91 34Z', gold) +
    circle(50, 51, 35, red) +
    dial,
  toothbrush: tilt(
    32,
    rect(43, 27, 14, 28, milk) +
      rect(41, 5, 18, 31, mint, 8) +
      path('M47 12v15M53 12v15') +
      rect(37, 42, 26, 54, blue, 11) +
      rect(41, 42, 18, 46, milk, 9) +
      circle(50, 56, 4, mint) +
      path('M47 77h6'),
  ),
  musicbox:
    rect(16, 8, 68, 50, '#d38b69', 7) +
    rect(22, 14, 56, 37, '#b8e7ef') +
    path('M16 49H84L94 68H6Z', lilac) +
    rect(6, 65, 88, 24, '#ce7e5a', 6) +
    rect(42, 68, 16, 12, gold) +
    path('M49 59V32L65 28V46') +
    circle(44, 57, 6, red) +
    circle(60, 46, 6, red),
  flashlight: tilt(
    39,
    rect(36, 36, 28, 57, gold, 8) +
      rect(32, 41, 36, 12, ink) +
      path('M26 17L35 42H65L74 17Z', gold) +
      rect(24, 9, 52, 15, steel, 7) +
      rect(43, 59, 14, 22, ink) +
      circle(50, 66, 4, red) +
      path('M38 86h24'),
  ),
  radio:
    path('M16 31V12H84V31H77V19H23V31Z', ink) +
    rect(5, 27, 90, 57, mint, 7) +
    rect(12, 32, 52, 9, milk) +
    circle(76, 36, 5, red) +
    circle(87, 36, 4, gold) +
    speaker(24) +
    speaker(76) +
    rect(41, 52, 18, 18, milk) +
    path('M45 57h10M45 64h10'),
};

import { plans } from '../content/workshop';
import { sketch } from '../content/workshop-art';
for (const plan of plans) art[plan.id] = sketch(plan);

// Several instances of the same sticker can coexist during a page turn.
let serial = 0;
export function sticker(id: string) {
  const prefix = 'gouache-' + ++serial + '-';
  const pigments = new Map<string, string>();
  const drawing = art[id].replace(/fill="(#[0-9a-f]{6})"/gi, (_, color: string) => {
    if (!pigments.has(color)) pigments.set(color, prefix + pigments.size);
    return `fill="url(#${pigments.get(color)})"`;
  });
  const gradients = Array.from(pigments, ([color, key]) => {
    const shade = (target: number, amount: number) => {
      const channels = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16));
      return 'rgb(' + channels.map((c) => Math.round(c + (target - c) * amount)).join(',') + ')';
    };
    return `<linearGradient id="${key}" x2="26%" y2="100%">
      <stop stop-color="${shade(255, 0.42)}"/>
      <stop offset=".17" stop-color="${shade(255, 0.13)}"/>
      <stop offset=".52" stop-color="${color}"/>
      <stop offset=".86" stop-color="${shade(32, 0.11)}"/>
      <stop offset="1" stop-color="${shade(32, 0.26)}"/>
    </linearGradient>`;
  }).join('');
  return `<svg aria-hidden="true" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
    <defs>${gradients}</defs>
    <ellipse cx="50" cy="91" rx="33" ry="4" fill="#7a4234" opacity=".15"/>
    <g stroke="#604034" stroke-width="2.1" stroke-linejoin="round" stroke-linecap="round">
    ${drawing}</g></svg>`;
}
