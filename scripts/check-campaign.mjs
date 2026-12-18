// Run from the repository root. Evaluate the actual level definitions without a browser.
import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
import assert from 'node:assert/strict';
globalThis.Path2D = class {
  constructor() {
    return new Proxy(this, { get: (o, k) => o[k] ?? (() => {}) });
  }
};
const modules = new Map();
function load(file) {
  file = path.resolve(file);
  if (file.endsWith('skins.ts')) return { skin: () => null };
  if (!modules.has(file)) {
    const exp = {};
    modules.set(file, exp);
    const mod = ts.transpile(fs.readFileSync(file, 'utf8'), {
      target: ts.ScriptTarget.ES2023,
      module: ts.ModuleKind.CommonJS,
    });
    Function('exports', 'require', mod)(exp, (name) => load(path.resolve(path.dirname(file), name + '.ts')));
  }
  return modules.get(file);
}
const { LEVELS } = load('src/content/story.ts'),
  { supplyOrder } = load('src/content/supplies.ts');
const { sticker } = load('src/scenes/stickers.ts'),
  { supplySprites } = load('src/scenes/supplyArt.ts');
assert.equal(LEVELS.length, 50);
for (const key of [(l) => l.device.id, (l) => l.device.name.vi, (l) => sticker(l.device.id)])
  assert.equal(new Set(LEVELS.map(key)).size, 50);
const activities = {
  solder: 'Hàn điểm',
  rotate: 'Xoay mạch',
  wire: 'Đấu dây',
  trace: 'Nối đường mạch',
  flow: 'Nối cặp màu',
  wind: 'Cuộn băng',
  slime: 'Lấy bụi bằng gel',
  popit: 'Kiểm tra phím',
  blow: 'Thổi bụi',
  peel: 'Bóc phim',
};
// Compare the installed recipes to Restory by key, not by the internal slot number.
const originals = new Map();
for (const block of fs.readFileSync('docs/cozy-inventory.md', 'utf8').split('## Màn ').slice(1)) {
  const marker = block.match(/^(\d+) · (.*?) \(([^)]+)\)/);
  if (marker)
    originals.set(marker[3], {
      number: marker[1],
      name: marker[2],
      parts: block.match(/· (\d+) chi tiết/)[1],
      steps: block
        .split('\n')
        .filter((x) => /^-( Tháo| Bụi| Lỗi)/.test(x))
        .join('<br>'),
    });
}
assert.equal(originals.size, 100);
const peers = [
  'hairdryer',
  'arcadehandheld',
  'instantcamera',
  'pinkcassette',
  'remote',
  'ufolamp',
  'flipphone',
  null,
  'kittyheadset',
  'smartwatch2',
  null,
  'keyboard',
  'dualpad',
  'toaster2',
  'calculator',
  'bellclock',
  'toothbrush',
  null,
  null,
  'boombox',
];
let visits = 0;
const cards = LEVELS.map((l, i) => {
  const d = l.device,
    ps = d.parts,
    ids = new Map(ps.map((p) => [p.id, p.name.vi]));
  assert.equal(ids.size, ps.length, d.id);
  for (const bolt of ps.filter((p) => p.kind === 'screw')) {
    const part = ps.find((p) => p.id === bolt.mount);
    const hole = part?.bores?.find((b) => b.bolt === bolt.id);
    assert(
      hole && Math.abs(part.x + hole.x - bolt.x) < 1e-6 && Math.abs(part.y + hole.y - bolt.y) < 1e-6,
      d.id + ' missing bore ' + bolt.id,
    );
  }
  const pending = new Set(ids.keys()),
    order = [];
  while (pending.size) {
    const group = ps.filter(
      (p) =>
        pending.has(p.id) &&
        (p.needs ?? []).every((id) => {
          assert(ids.has(id), d.id + ': ' + id);
          return !pending.has(id);
        }),
    );
    assert(group.length, d.id + ' dependency cycle');
    group.forEach((p) => pending.delete(p.id));
    const bolts = group.filter((p) => p.kind === 'screw').length;
    order.push(
      [...(bolts ? [bolts + ' vít'] : []), ...group.filter((p) => p.kind !== 'screw').map((p) => p.name.vi)].join(
        ' + ',
      ),
    );
  }
  const tasks = [{ part: l.broken, puzzle: l.puzzle }, ...(l.tasks ?? [])];
  assert.equal(new Set(tasks.map((t) => t.part)).size, tasks.length);
  for (const id of [...l.dirty, ...tasks.map((t) => t.part)]) assert(ids.has(id), d.id + ' unknown ' + id);
  const cart = supplyOrder(i, l);
  if (cart.length) visits++;
  assert(cart.length <= 4 && cart.reduce((a, m) => a + m.count, 0) <= 8, d.id + ' shelf capacity');
  assert.equal(new Set(cart.map((x) => x.label)).size, cart.length);
  for (const item of cart) assert(supplySprites[item.label], item.label);
  const illustration = sticker(d.id);
  assert(!illustration.includes('undefined'));
  const jobs = tasks.map(
    ({ part, puzzle: p }) =>
      ids.get(part) +
      ' · ' +
      (p.kind === 'fault'
        ? p.special.title
        : p.kind === 'service' || p.kind === 'electronics'
          ? {
              populate: 'Ghép bo mạch',
              wirecut: 'Cắt dây',
              align: 'Căn trục',
              contacts: 'Lau tiếp điểm',
              seal: 'Thay gioăng',
              ribbon: 'Gắn cáp dẹt',
            }[p.mode]
          : p.look === 'spring'
            ? 'Lên dây cót'
            : activities[p.kind]) +
      (p.wires || p.pads ? ' × ' + (p.wires ?? p.pads) : ''),
  );
  const band =
    i < 2
      ? 'Hướng dẫn'
      : i < 10
        ? 'Cơ bản'
        : i < 20
          ? 'Thực hành'
          : i < 35
            ? 'Thành thạo'
            : i < 45
              ? 'Nâng cao'
              : 'Chuyên gia';
  console.log(i + 1, d.id, ps.length, l.dirty.length, tasks.length);
  const original = originals.get(i < 20 ? peers[i] : d.id);
  const compare = original
    ? `<details><summary>Cozy Repair · màn ${original.number}</summary><strong>${original.name} · ${original.parts} chi tiết</strong><p>${original.steps}</p></details>`
    : '<p>Thiết bị riêng của Restory, không có mẫu tương đương trực tiếp trong bộ 100.</p>';
  const changed = tasks
    .filter((t) => t.puzzle.kind === 'service' || t.puzzle.kind === 'electronics')
    .map((t) => jobs[tasks.indexOf(t)]);
  const attachments = ps.filter(
    (p) =>
      /^(base|bay)/.test(p.id) ||
      p.id === 'glass' ||
      (d.id === 'router' && (p.id === 'front3' || p.id === 'front4')) ||
      (p.id.startsWith('front') &&
        ({
          steamiron: 3,
          shaver: 4,
          robovac: 5,
          tealtv: 5,
          redespresso: 6,
          synth: 4,
          pinball: 7,
          robotarm: 8,
          microscope: 8,
        }[d.id] ?? Infinity) <= Number(p.id.slice(5))),
  );
  const unique = tasks.filter((t) => t.puzzle.kind === 'fault');
  assert.equal(unique.length, 1);
  const fault = unique[0].puzzle.special;
  const dry = l.dirty.filter((id) => ps.find((p) => p.id === id).dryOnly).map((id) => ids.get(id));
  return `<article id="level-${i + 1}" data-service="${tasks.map((t) => t.puzzle.special?.kind ?? t.puzzle.mode ?? t.puzzle.kind).join(' ')}"><small>${String(i + 1).padStart(2, '0')} &nbsp; · &nbsp; ${band}</small>${illustration}<h2>${d.name.vi}</h2><p>${l.symptom.vi}</p><b>${ps.length} chi tiết · ${tasks.length} việc sửa</b><h3>${ids.get(fault.part)} · ${fault.title}</h3><p>${fault.instruction}</p>${i >= 20 ? '<h3>Cụm tháo thêm</h3>' + attachments.map((p) => p.name.vi).join(', ') : ''}${changed.length ? '<h3>Thao tác mới</h3>' + changed.join('<br>') : ''}${dry.length ? '<h3>Chỉ dùng chổi và bóng thổi</h3>' + dry.join(', ') : ''}<details><summary>Quy trình</summary><h3>Tháo theo nhóm</h3>${order.join(' → ')}${cart.length ? '<h3>Mua vật tư</h3>' + cart.map((x) => x.count + ' × ' + x.label).join(', ') : ''}<h3>Vệ sinh</h3>${l.dirty.map((id) => ids.get(id)).join(', ')}<h3>Sửa</h3>${jobs.join('<br>')}<h3>Lắp lại</h3>${order.reverse().join(' → ')}</details>${compare}</article>`;
});
console.log('Validated', cards.length, 'devices and', visits, 'supply visits');
fs.writeFileSync(
  'docs/restory-50.html',
  `<!doctype html><html lang="vi"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Restory · 50 đồ vật</title><style>body{font:15px/1.5 system-ui;color:#57372e;background:#fbecd4;max-width:1250px;margin:auto;padding:22px}main{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:16px;align-items:start}nav{margin:0 0 18px}select{font:inherit;padding:8px;border-radius:10px}article{overflow-wrap:anywhere;background:#fffaf0;border:1px solid #d6ab81;border-radius:18px;box-shadow:0 4px #ecd0a3;padding:16px}svg{display:block;width:65%;margin:auto}small,summary{color:#08776a;font-weight:700}summary{cursor:pointer;margin-top:12px}h2,h3,p{margin:7px 0}p{min-height:3em}h2{font-size:18px}h3,b{font-size:14px;color:#a24830}h3{margin-top:16px}</style><h1>Restory · Nhật ký 50 món đồ</h1><p>Mở từng quy trình để xem linh kiện và vật tư. Các chi tiết cùng nhóm có thể đổi thứ tự nếu không che nhau. Số chi tiết bao gồm vít.</p><p>Đối chiếu theo mẫu thiết bị tương ứng hoặc cùng họ. Các mã như s0, s1 là tên linh kiện trong gói tham chiếu. Thiết bị của Restory dùng hình học và thứ tự riêng.</p>
<details><summary>Thử các thay đổi trong bản này</summary>
<p><b>Ca riêng</b> · Mỗi thẻ ghi linh kiện cần chọn, bệnh và thao tác. Màn 1 thử luồn dây, 3 xoay lá khẩu, 15 nhập 7 × 7 =, 26 gỡ râu kẹt, 27 lấy nét, 34 căn áp, 38 đặt đệm, 46 cân lực bốn mô tơ, 47 dạy điểm gắp.</p>
<p><b>Vệ sinh</b> · Kéo dụng cụ ra khỏi khay và xoay vỏ để xem bọt ở cạnh. Miếng mút phải đẩy bọt sang hai bên. Thử giữ bình xịt khi đồng hồ về 0, hồi sinh rồi kéo lại bình. Tiến độ giữ nguyên, ô trống chỉ xuất hiện khi đang cầm dụng cụ.</p>
<p><b>Hàn điểm</b> · Màn 23 có 6 chân, màn 46 có 11 chân. Thử kéo từ cán hoặc giữ trực tiếp 0,75 giây. Chạm thật nhanh vào vài chân liên tiếp rồi nhả. Mỏ hàn xử lý lần lượt các chân đã chọn. Chỉ chân đủ thiếc mới có dấu tích. Đủ số chân thì hiện một tim rồi trở về bàn.</p>
<p><b>Ghép mạch</b> · Thử màn 22, 38, 50. Chạm vào linh kiện trong khay để xoay, kéo vào cụm chân cùng màu. Thả sai thì linh kiện về khay. Bóng đèn gợi ý vị trí tiếp theo.</p>
<p><b>Cắt dây</b> · Thử màn 30, 45, 50. Theo thứ tự số ở phía trên, dò dây từ trái qua phải rồi chạm vùng kéo cắt. Thử cắt nhầm và kiểm tra tiến độ giữ nguyên.</p>
<p><b>Lỗ vít và thứ tự lắp</b> · Màn 26 thử ba lưỡi cạo. Màn 38 kiểm tra lỗ gông GPU. Màn 44 tháo thanh khóa trước kính. Màn 45 tháo hai vít kính hông. Màn 46 tháo vít trục, cánh, mô tơ rồi dầm. Khi lắp lại làm theo chiều ngược. Tim chỉ hiện ở vít cuối của lượt đang thao tác.</p></details>
<nav><label>Lọc thao tác <select onchange="for(const item of document.querySelectorAll('article'))item.hidden=this.value!==''&&!item.dataset.service.split(' ').includes(this.value)"><option value="">Tất cả</option><option value="path">Luồn dây và băng</option><option value="dial">Xoay trục</option><option value="bank">Cân mức</option><option value="tune">Dò tín hiệu</option><option value="keys">Thử phím</option><option value="place">Lắp chi tiết</option><option value="timing">Căn thời điểm</option><option value="extract">Gỡ vật kẹt</option><option value="aim">Căn tọa độ</option><option value="load">Thử tải</option><option value="pump">Bơm áp</option><option value="spring">Kéo lò xo</option><option value="solder">Hàn điểm</option><option value="align">Căn trục</option><option value="contacts">Lau tiếp điểm</option><option value="seal">Thay gioăng</option><option value="ribbon">Gắn cáp dẹt</option><option value="populate">Ghép bo mạch</option><option value="wirecut">Cắt dây</option></select></label></nav><main>${cards.join('')}</main></html>`,
);
