import { readFileSync, writeFileSync } from 'node:fs';
const [,, guidePath, manPath, out] = process.argv;
const md = readFileSync(guidePath, 'utf8');
const SHOP = JSON.parse(readFileSync(new URL('./shop_meta.json', import.meta.url), 'utf8'));
const TOOLS = JSON.parse(readFileSync(new URL('./tools_meta.json', import.meta.url), 'utf8'));
const man = JSON.parse(readFileSync(manPath, 'utf8')).assets;
const block = (after) => { const i = md.indexOf(after); const a = md.indexOf('```', i); const b = md.indexOf('```', a + 3); return md.slice(md.indexOf('\n', a) + 1, b).trim(); };
const STYLE = block('### Khối STYLE');
const STYLE_BG = STYLE.replace(/light chibi proportions:[^,]*,[^,]*,[^,]*,[^,]*,\s*/s, '');
const FRAME = block('Dán đoạn FRAME này');
const SAME = block('Dòng mở đầu (luôn có)');
const STREET = block('Prompt chung (thay `<TIME>`)');
const UI_TAIL = block('Tất cả **nền trong suốt**');
const ICON_TAIL = 'Game icon, single object, isolated on a transparent background (PNG with real alpha), centered, chunky soft 3D toy style, glossy, warm colors, no text.';
const TEX_TAIL = 'Seamless tileable texture, top-down flat view, even lighting, no shadows, no objects, square.';
const NINE = 'the border thickness is even on all sides, corners identical, the middle area plain and flat so it can be stretched';
const flat = s => s.replace(/\s*\n\s*/g, ' ');
// table rows: | `file` | ... | prompt |
const rowPrompt = {};
for (const line of md.split('\n')) {
  const m = line.match(/^\| `([a-z_A-Z0-9<>]+\.png)`[^|]*\|(.*)\|\s*$/);
  if (!m) continue;
  const cells = m[2].split('|').map(s => s.trim());
  const last = cells[cells.length - 1];
  const q = last.match(/`([^`]+)`/);
  if (q) rowPrompt[m[1]] = q[1];
}
const states = {};
for (const s of ['idle','happy','sad','surprised','hold','cheer','annoyed','wink']) states[s] = rowPrompt[`char_<id>_${s}.png`];
const refDesc = id => block(`**\`char_${id}_ref.png\``);
const names = {};
for (const line of md.split('\n')) { const m = line.match(/^\| `([a-z]+)` \| ([^|]+) \| [^|]+ \| \*\*([^*]+)\*\*/); if (m) names[m[1]] = `${m[2].trim()} – ${m[3].trim()}`; }
const rows = [['Tên file','Ưu tiên','Trạng thái','Kích thước','Nền trong suốt','Nhóm','Mục','Prompt (dán vào ChatGPT)','Ghi chú']];
const groupVi = { shop: 'Cửa tiệm', tool: 'Dụng cụ', detail: 'Chi tiết đồ vật', character: 'Nhân vật', background: 'Bối cảnh', ui: 'UI', brand: 'Thương hiệu', texture: 'Texture', icon: 'Icon' };
for (const a of man) {
  let p = '', item = a.use, note = '';
  const cm = a.file.match(/^char_([a-z]+)_([a-z]+)\.png$/);
  if (a.group === 'shop') {
    const f = a.file, base = rowPrompt[f], sm = SHOP[f];
    item = sm[3];
    const STORE = 'Part of the art set of a cozy repair shop in an anthropomorphic animal and fruit town. ';
    if (f.startsWith('bg_shop_')) p = `${base}\n\n${flat(STYLE_BG)}`;
    else if (f.startsWith('ui_reno_')) { p = `${base.replace(/9-slice( horizontally)?\./, m => `${m.slice(0, -1)} (${NINE}).`)}\n\n${flat(UI_TAIL)}`; if (/9-slice/.test(base)) note = 'Khung co giãn 9-slice.'; }
    else if (f.startsWith('icon_up_')) p = `${base} ${ICON_TAIL}`;
    else if (f.startsWith('fx_reno_')) p = `${base} Game effect sprite, stylized 3D animated feature film look, soft and readable at small size, no text, no watermark.`;
    else if (!a.alpha) p = `${STORE}${base} Flat even lighting across the surface, no perspective distortion, no text, no letters, no watermark.\n\n${flat(STYLE_BG)}`;
    else p = `${STORE}${base} Isolated on a transparent background (PNG with real alpha), centered, no ground, no cast shadow, no text, no letters, no watermark.\n\n${flat(STYLE_BG)}`;
    if (/EMPTY/.test(base) && !f.startsWith('bg_') && !note) note = 'Chừa trống chỗ chữ, game tự viết chữ lên.';
    note = [`${sm[4]}${sm[5] === "–" ? "" : " · " + sm[5]}. Thay: ${sm[6]}.`, note].filter(Boolean).join(' ');
  } else if (cm) {
    const [, id, st] = cm; item = `${names[id]} · ${st}`;
    if (st === 'ref') { p = `${flat(refDesc(id))}\n\n${flat(FRAME)}\n\n${flat(STYLE)}`; note = 'Làm đầu tiên, trong 1 cuộc chat riêng cho nhân vật này. Chỉ để tham chiếu, không đưa vào game. Nếu đạt khung hình có thể lưu thêm bản y hệt làm _idle.'; }
    else { p = `${flat(SAME)}\n${states[st]}\n\n${flat(FRAME)}\n\n${flat(STYLE)}`; note = `Gửi trong cùng chat với ảnh char_${id}_ref.png (hoặc upload lại ảnh ref trước khi dán).`; }
  } else if (a.file.startsWith('bg_street_')) {
    const t = a.file.slice(10, -4); item = `Phố qua cửa sổ – ${t}`;
    p = `${flat(STREET).replace('<TIME>', rowPrompt[a.file])}\n\n${flat(STYLE_BG)}`;
  } else if (/^(decal|screen|fx|tool)_/.test(a.file)) {
    const tail = a.file.startsWith('fx_') ? 'Game asset, stylized 3D animated feature film look, soft and readable at small size, no text, no watermark.'
      : a.file.startsWith('screen_') ? 'Game asset: a bright, cheerful, readable screen image in a cozy pastel style, no text, no watermark.'
      : 'Game asset, isolated on a transparent background (PNG with real alpha), centered, chunky soft 3D toy style, glossy, warm cozy colors, no text, no watermark.';
    p = `${rowPrompt[a.file]} ${tail}`;
    if (a.file.startsWith('tool_')) p += ` Only the tool, no hands, no table.

${flat(STYLE_BG)}`;
    if (a.file.startsWith('tool_')) { const m = TOOLS[a.file]; note = m ? `${m[1]}. Hướng đặt: ${m[2]}.` : 'Dụng cụ nhìn từ trên xuống, đầu làm việc hướng xuống dưới ảnh.'; }
    if (a.file.startsWith('fx_')) note = 'Chỉ có lớp bẩn trên nền trong suốt.';
  } else if (a.file.startsWith('tex_')) { p = `${rowPrompt[a.file]} ${TEX_TAIL}\n\n${flat(STYLE_BG)}`; note = 'Texture lặp liền mạch.'; }
  else if (a.file === 'bg_collection.png') { p = `${flat(block('### 5.3'))}\n\n${flat(STYLE_BG)}`; }
  else if (a.file === 'logo_title.png' || a.file === 'app_icon.png') { p = `${rowPrompt[a.file]}\n\n${flat(STYLE).replace(' No outlines, no text, no letters, no watermark, no logo.', a.file === 'logo_title.png' ? ' No watermark.' : ' No outlines, no text, no letters, no watermark.')}`; }
  else if (a.file.startsWith('ui_')) { const base = rowPrompt[a.file]; p = `${base.replace(/9-slice( horizontally)?\./, m => `${m.slice(0, -1)} (${NINE}).`)}\n\n${flat(UI_TAIL)}`; if (/9-slice/.test(base)) note = 'Khung co giãn 9-slice.'; }
  else if (a.file.startsWith('icon_')) { p = `${rowPrompt[a.file]} ${ICON_TAIL}`; }
  { const [w,h]=a.size.split("x"); const orient = w===h ? "square 1:1" : (+w>+h ? "landscape 3:2" : "portrait 2:3");
    p += `

OUTPUT: exactly ${w}x${h} pixels (${orient}), PNG file, ${a.alpha ? "fully transparent background with a real alpha channel (no checkerboard pattern, no white or colored background)" : "full opaque background filling the whole image"}. ${a.group==="character" ? "Keep exactly the framing described in FRAME; do not add borders, padding or extra canvas." : /^tex_|^fx_(dust|grime)_tile|^shop_(wall|shutter)_/.test(a.file) ? "The texture fills the whole image edge to edge and tiles seamlessly; no borders or frame." : "Keep the whole subject inside the frame; do not add borders, padding or extra canvas."}`; }
  if (!p || p.includes('undefined')) throw new Error('no prompt for ' + a.file);
  rows.push([a.file, `P${a.priority}`, 'Chưa làm', a.size, a.alpha ? 'Có' : 'Không', groupVi[a.group], item, p, note]);
}
const esc = v => /[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;
writeFileSync(out.replace(/.csv$/, '.json'), JSON.stringify(rows));
writeFileSync(out, rows.map(r => r.map(esc).join(',')).join('\r\n') + '\r\n');
console.log(rows.length - 1, 'rows');
