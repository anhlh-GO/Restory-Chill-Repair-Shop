import { drivers } from '../content/drivers';
// Individual transparent shop sprites, shared by the shelf, basket and counter.
const repeat = (n: number, fn: (i: number) => string) => Array.from({ length: n }, (_, i) => fn(i)).join('');
const art: Record<string, string> = {
  'Cơ cấu thoát':
    '<rect x="7" y="27" width="82" height="18" rx="4" fill="url(#metal)"/><circle cx="49" cy="35" r="25" fill="url(#gold)"/><circle cx="49" cy="35" r="11" fill="#3c3741"/>',
  'Gioăng cao su':
    '<ellipse cx="46" cy="38" rx="36" ry="21" fill="none" stroke="#272434" stroke-width="12"/><ellipse cx="46" cy="35" rx="36" ry="21" fill="none" stroke="#686477" stroke-width="4"/>',
  'Tăm vệ sinh':
    '<path d="M19 56L77 16" stroke="#338588" stroke-width="8"/><g transform="rotate(-35 48 36)" fill="#fff6df"><rect x="2" y="26" width="29" height="19" rx="10"/><rect x="65" y="26" width="29" height="19" rx="10"/></g>',
  'Cáp dẹt':
    '<path d="M17 13H79V60H17Z" fill="url(#gold)"/><path d="M17 13H79V26H17Z" fill="url(#aqua)"/>' +
    repeat(9, (i) => '<path stroke="#bc7222" d="M' + (24 + i * 6) + ' 28v31"/>'),
  'Dây điện': `<g fill="none" stroke-width="9">${repeat(4, (i) => `<ellipse cx="47" cy="${47 - i * 7}" rx="34" ry="13" stroke="#641b1a"/><ellipse cx="47" cy="${46 - i * 7}" rx="34" ry="13" stroke="url(#red)" stroke-width="6"/>`)}</g><path d="M41 39h12v25H41z" fill="url(#metal)"/><path d="M78 46l11 11" stroke="#ec6041" stroke-width="5"/><path d="M89 57l5 5" stroke="#ffd27b" stroke-width="4"/> `,
  'Khăn lau': `<g transform="rotate(-12 48 36)"><rect x="13" y="22" width="68" height="36" rx="8" fill="#0c898e"/><rect x="13" y="13" width="68" height="36" rx="7" fill="url(#aqua)"/><path d="M20 19h54v24H20z" stroke="#e1fff3" stroke-width="2" stroke-dasharray="3 4" fill="none"/><path d="M25 15v32m5-32v32" stroke="#fffad3" stroke-width="3"/><path d="M48 37v-7l19 1v8" fill="#fbdf94"/></g>`,
  'Thiếc hàn': `<ellipse cx="47" cy="58" rx="29" ry="8" fill="#395cc1"/><path d="M23 15v42q23 8 48 0V15" fill="url(#metal)"/>${repeat(8, (i) => `<path d="M24 ${20 + i * 4.7}q22 6 46 0" fill="none" stroke="#504254" stroke-width="1.3"/>`)}<ellipse cx="47" cy="15" rx="29" ry="9" fill="#739af6"/><ellipse cx="47" cy="15" rx="12" ry="4" fill="#22294d"/><path d="M69 48q20 -3 20 13" stroke="#dbdae2" fill="none" stroke-width="4"/>`,
  'Gel vệ sinh': `<rect x="19" y="19" width="58" height="43" rx="11" fill="url(#aqua)"/><rect x="17" y="12" width="62" height="13" rx="5" fill="url(#gold)"/><path d="M20 34h56v19H20" fill="#fff4d5"/><circle cx="46" cy="44" r="8" fill="#67dbe0"/><circle cx="57" cy="37" r="4" fill="white"/>`,
  'Đệm phím': `<g transform="rotate(10 48 36)"><rect x="12" y="10" width="72" height="53" rx="8" fill="url(#metal)"/>${repeat(6, (i) => `<rect x="${18 + (i % 3) * 22}" y="${15 + Math.floor(i / 3) * 23}" width="16" height="17" rx="5" fill="url(#aqua)"/>`)}</g>`,
  'Bóng thổi bụi': `<path d="M60 39L84 8 52 30" fill="url(#gold)"/><path d="M49 24l16 13-8 9-16-14z" fill="#494052"/><ellipse cx="36" cy="46" rx="26" ry="17" transform="rotate(-32 36 46)" fill="url(#red)"/><path d="M19 49q5-12 18-14" fill="none" stroke="#ffb79d" stroke-width="4"/>`,
  'Dầu lò xo': `<path d="M42 25l3-21h6l3 21" fill="#ffeaba"/><rect x="35" y="19" width="26" height="10" rx="3" fill="#de5938"/><rect x="25" y="28" width="46" height="38" rx="10" fill="url(#gold)"/><path d="M48 33q-20 24 0 26 20-2 0-26" fill="#995225"/>`,
  'Phim bảo vệ': `<g transform="rotate(-15 48 36)"><rect x="16" y="16" width="58" height="44" rx="5" fill="#46759c"/><path d="M22 10h47l11 11v32H22z" fill="url(#aqua)"/><path d="M69 10v12h11" fill="white"/><path d="M31 40L54 17M38 46l15-15" stroke="#fff" stroke-width="4"/></g>`,
  'Lá màn trập': `<circle cx="48" cy="36" r="31" fill="url(#metal)"/><circle cx="48" cy="36" r="24" fill="#565467"/>${repeat(6, (i) => `<path transform="rotate(${i * 60} 48 36)" d="M48 12l12 20-7 14" stroke="#242637" fill="none"/>`)}<circle cx="48" cy="36" r="9" fill="#232234"/>`,
};
const colours = {
  metal: ['#646078', '#fffcef', '#a198a4', '#635d70'],
  red: ['#c42326', '#ff8260', '#f53225', '#a51619'],
  gold: ['#c57027', '#ffed94', '#ffb138', '#bd5a20'],
  aqua: ['#1aa298', '#b5fff1', '#51dacf', '#279eae'],
};
import { plans, type Module } from '../content/workshop';
import { artModule } from '../content/workshop-art';
for (const p of plans) {
  const extras: Module[] = [
    ['Bo mạch chính', 'board', 0, 0, 85, 58],
    [p.core[0], p.core[1], 0, 0, 56, 56, p.core[2]],
  ];
  for (const m of [...extras, ...p.front]) {
    if (!['rotate', 'flow', 'trace'].includes(m[6] ?? '') && m[1] !== 'board' && m[0] !== 'Núm chỉnh') continue;
    const s = Math.min(77 / m[4], 56 / m[5]);
    art[m[0]] =
      '<g transform="translate(48 36) rotate(-8) scale(' +
      s +
      ') translate(' +
      -m[2] +
      ' ' +
      -m[3] +
      ')">' +
      artModule(m) +
      '</g>';
  }
}
for(const tool of drivers)art[tool.label]=`<g transform="rotate(45 48 36)"><path stroke="#67687b" stroke-width="6" d="M48 27v46"/><rect x="37" y="-1" width="22" height="40" rx="8" fill="#${tool.color.toString(16)}"/><path stroke="#24243a" stroke-width="5" d="M43 10v15m10-15v15m-15 7h20"/></g>`;
const defs = Object.entries(colours)
  .map(
    ([key, colors]) =>
      `<linearGradient id="${key}">${colors.map((color, i) => `<stop offset="${i / 3}" stop-color="${color}"/>`).join('')}</linearGradient>`,
  )
  .join('');
export const supplySprites = Object.fromEntries(
  Object.entries(art).map(([label, body]) => [
    label,
    'url("data:image/svg+xml,' +
      encodeURIComponent(
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 72"><defs>${defs}</defs><g stroke="#562d1b" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round">${body}</g></svg>`,
      ) +
      '")',
  ]),
);
