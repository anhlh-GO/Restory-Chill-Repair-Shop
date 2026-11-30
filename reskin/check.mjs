// Kiểm tra ảnh reskin trong reskin/inbox so với reskin/manifest.json.
// Chạy:  node reskin/check.mjs        (từ thư mục restory)
//        node reskin/check.mjs --missing   chỉ liệt kê file còn thiếu
// Không cần cài thêm gì: đọc trực tiếp header PNG (kích thước, kênh alpha).

import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const man = JSON.parse(readFileSync(join(here, 'manifest.json'), 'utf8'));
const inbox = join(here, 'inbox');
const onlyMissing = process.argv.includes('--missing');

/** PNG header: width, height, colour type, and whether a tRNS chunk exists. */
function pngInfo(path) {
  const b = readFileSync(path);
  if (b.length < 33 || b.readUInt32BE(0) !== 0x89504e47) return null;
  const w = b.readUInt32BE(16), h = b.readUInt32BE(20), type = b[25];
  let trns = false;
  for (let p = 8; p + 8 <= b.length;) {
    const len = b.readUInt32BE(p), name = b.toString('ascii', p + 4, p + 8);
    if (name === 'tRNS') { trns = true; break; }
    if (name === 'IDAT' || name === 'IEND') break;
    p += 12 + len;
  }
  return { w, h, alpha: type === 4 || type === 6 || trns };
}

const files = existsSync(inbox) ? readdirSync(inbox).filter(f => !f.startsWith('.')) : [];
const have = new Set(files);
const known = new Set(man.assets.map(a => a.file));
const rows = { ok: [], warn: [], missing: [] };

for (const a of man.assets) {
  if (!have.has(a.file)) { rows.missing.push(a); continue; }
  const info = pngInfo(join(inbox, a.file));
  const issues = [];
  if (!info) issues.push('không phải PNG');
  else {
    const [ew, eh] = a.size.split('x').map(Number);
    if (Math.abs(info.w / info.h - ew / eh) > 0.02) issues.push(`tỉ lệ ${info.w}x${info.h}, cần ${a.size}`);
    else if (info.w < ew * 0.75) issues.push(`nhỏ quá ${info.w}x${info.h}, cần ${a.size}`);
    if (a.alpha && !info.alpha) issues.push('cần nền trong suốt (PNG có alpha)');
  }
  (issues.length ? rows.warn : rows.ok).push({ ...a, issues });
}
const unknown = files.filter(f => !known.has(f));

const pr = p => man.assets.filter(a => a.priority === p);
if (!onlyMissing) {
  console.log(`Inbox: ${inbox}`);
  for (const p of [1, 2, 3]) {
    const all = pr(p), got = all.filter(a => have.has(a.file)).length;
    console.log(`  P${p}: ${got}/${all.length}`);
  }
  console.log(`  Đạt: ${rows.ok.length}  Cần sửa: ${rows.warn.length}  Thiếu: ${rows.missing.length}  Tên lạ: ${unknown.length}\n`);
  if (rows.warn.length) {
    console.log('CẦN SỬA:');
    for (const r of rows.warn) console.log(`  ${r.file}: ${r.issues.join('; ')}`);
    console.log('');
  }
  if (unknown.length) {
    console.log('TÊN FILE KHÔNG CÓ TRONG DANH SÁCH (đổi tên cho đúng):');
    for (const f of unknown) console.log(`  ${f}`);
    console.log('');
  }
}
console.log('CÒN THIẾU:');
for (const p of [1, 2, 3]) {
  const m = rows.missing.filter(a => a.priority === p);
  if (m.length) console.log(`  P${p} (${m.length}): ${m.map(a => a.file).join(', ')}`);
}
