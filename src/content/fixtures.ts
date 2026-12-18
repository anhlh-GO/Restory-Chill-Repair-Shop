import type { Finish, Module, Plan } from './workshop';
import type { PartDef } from './device';
import { screw } from './device';
import type { Task } from './story';

type Job = 'wirecut' | 'populate' | 'clean' | 'fasten';
type ModuleSpec = [string, Finish, Job?, string?];
// Removable units in the service bay, in order along its long axis.
// Keep repairs tied to the damaged subassembly, and use bench stock for these steps.
const bays: Record<string, ModuleSpec[]> = {
  doorbell: [
    ['Cảm biến chuyển động', 'lens', 'clean'],
    ['Pin chuông', 'cell'],
  ],
  pixelspeaker: [
    ['Màng cộng hưởng', 'speaker', 'clean'],
    ['Bo sạc USB', 'board', 'populate'],
  ],
  petegg: [
    ['Tiếp điểm pin', 'port', 'clean'],
    ['Kẹp giữ pin', 'rail', 'fasten'],
  ],
  router: [
    ['Tản nhiệt chipset', 'grill', 'clean'],
    ['Bo chia mạng', 'board', 'populate'],
  ],
  steamiron: [
    ['Bơm hơi', 'motor'],
    ['Chắn nhiệt', 'plate', 'fasten', '#bec5c7'],
  ],
  shaver: [
    ['Cụm sạc', 'port', 'clean'],
    ['Pin sạc', 'cell'],
  ],
  projector: [
    ['Quạt đèn chiếu', 'fan', 'clean'],
    ['Chip xử lý ảnh', 'board', 'populate'],
    ['Nguồn đèn', 'coil'],
  ],
  laptop: [
    ['Quạt GPU', 'fan', 'clean'],
    ['Thanh RAM', 'board', 'populate'],
    ['Pin máy', 'cell'],
  ],
  gramophone: [
    ['Mạch mô tơ mâm', 'board', 'populate'],
    ['Loa thùng', 'speaker', 'clean'],
  ],
  robovac: [
    ['Pin robot', 'cell'],
    ['Bó dây quạt hút', 'port', 'wirecut'],
    ['Cửa hút', 'grill', 'clean'],
  ],
  tealtv: [
    ['Cuộn lái tia', 'coil'],
    ['Bo đuôi đèn hình', 'board', 'populate'],
    ['Loa trong', 'speaker', 'clean'],
  ],
  microwave: [
    ['Quạt làm mát', 'fan', 'clean'],
    ['Khối phát sóng', 'grill'],
    ['Bo biến áp', 'board', 'populate'],
  ],
  ricecooker: [
    ['Bo mâm nhiệt', 'board', 'populate'],
    ['Tấm cách nhiệt', 'plate', 'fasten', '#9faeba'],
  ],
  redespresso: [
    ['Bình nước', 'tank', 'clean'],
    ['Nồi hơi', 'coil'],
    ['Giắc bơm', 'port', 'wirecut'],
  ],
  aircon: [
    ['Dàn trao đổi nhiệt', 'grill', 'clean'],
    ['Quạt gió', 'fan'],
    ['Giắc quạt', 'port', 'wirecut'],
  ],
  synth: [
    ['Mạch phím trầm', 'board', 'populate'],
    ['Mạch phím cao', 'board', 'clean'],
    ['Cổng MIDI', 'port'],
  ],
  reelrecorder: [
    ['Mô tơ kéo băng', 'motor'],
    ['Bo khuếch đại', 'board', 'populate'],
    ['Loa kiểm âm', 'speaker', 'clean'],
  ],
  gpu: [
    ['Cổng xuất hình', 'port', 'clean'],
    ['Gông giữ GPU', 'plate', 'fasten', '#b1bcc7'],
    ['Mạch nguồn phụ', 'board', 'populate'],
  ],
  creamtypewriter: [
    ['Chuông báo lề', 'disc', 'clean', '#da9942'],
    ['Thanh răng xe chữ', 'rail', 'fasten'],
  ],
  miniarcade: [
    ['Loa thùng', 'speaker', 'clean'],
    ['Giắc đèn biển', 'port', 'wirecut'],
    ['Mạch nhận xu', 'board'],
  ],
  stickercamcorder: [
    ['Pin máy quay', 'cell'],
    ['Bản lề màn hình', 'rail', 'fasten'],
    ['Mạch ghi hình', 'board', 'populate'],
  ],
  toytrain: [
    ['Pin trái', 'cell'],
    ['Loa còi', 'speaker', 'clean'],
    ['Pin phải', 'cell'],
  ],
  djcontroller: [
    ['Mã hóa trái', 'motor', 'clean'],
    ['Bo trượt âm', 'board', 'populate'],
    ['Mã hóa phải', 'motor'],
  ],
  pinball: [
    ['Pin lưu điểm', 'cell'],
    ['Bo điều khiển bi', 'board', 'populate'],
    ['Loa hiệu ứng', 'speaker', 'clean'],
  ],
  gamingpc: [
    ['Quạt xả', 'fan', 'clean'],
    ['Cụm dây nguồn', 'port', 'wirecut'],
    ['Bơm tản nhiệt', 'motor'],
  ],
  drone: [
    ['Bộ điều tốc', 'board', 'populate'],
    ['Đầu nối pin', 'port', 'clean'],
  ],
  robotarm: [
    ['Servo vai', 'motor', 'clean'],
    ['Dây tín hiệu tay', 'port', 'wirecut'],
    ['Servo khuỷu', 'motor'],
  ],
  microscope: [
    ['Thấu kính tụ quang', 'lens', 'clean'],
    ['Mạch đèn soi', 'board', 'populate'],
  ],
  marsrover: [
    ['Mô tơ lái', 'motor', 'clean'],
    ['Dây cột camera', 'port', 'wirecut'],
    ['Bo đo xa', 'board'],
  ],
  mixingdesk: [
    ['Bo kênh trái', 'board', 'clean'],
    ['Bo kênh phải', 'board', 'populate'],
    ['Dãy giắc tín hiệu', 'port', 'wirecut'],
  ],
};
type MakePart = (m: Module, id: string, side: 'F' | 'B', z: number, elev: number, thick: number) => PartDef;
export function fitBay(p: Plan, n: number, insert: PartDef, parts: PartDef[], tasks: Task[], make: MakePart) {
  const [w, h, , r] = p.shell,
    horizontal = w > h,
    modules = bays[p.id];
  const pitch = (Math.max(w, h) * (r ? 0.72 : 0.64)) / modules.length;
  const base = insert.elev! + insert.thick! + 3;
  let panel = base;
  const dirty: string[] = [];
  insert.needs = [];
  modules.forEach(([name, finish, job, tint], i) => {
    const at = pitch * (i - (modules.length - 1) / 2);
    let a = pitch - 5,
      b = Math.min(Math.min(w, h) * (r ? 0.56 : 0.5), a * 1.45);
    if (['motor', 'lens', 'speaker', 'disc', 'fan', 'coil'].includes(finish)) a = b = Math.min(a, b);
    if (finish === 'rail' || finish === 'port') b = Math.min(b, a * 0.51);
    if (finish === 'cell') b = Math.min(b, a * 0.63);
    const thick = finish === 'board' ? 3 : finish === 'plate' ? 4 : finish === 'cell' ? 9 : 8;
    const part = make(
      [
        name,
        finish,
        horizontal ? at : 0,
        horizontal ? 0 : at,
        horizontal ? a : b,
        horizontal ? b : a,
        undefined,
        tint,
      ],
      'bay' + i,
      'B',
      3.75,
      base,
      thick,
    );
    part.dryOnly = !['tank', 'plate', 'rail', 'disc'].includes(finish);
    part.needs = ['lid'];
    if (job === 'fasten') {
      part.mat = 'metal';
      for (const sign of [-1, 1]) {
        const bolt = screw(
          'fix' + i + '_' + sign,
          part.x + (horizontal ? sign * a * 0.34 : 0),
          part.y + (horizontal ? 0 : sign * a * 0.34),
          'B',
          3.9,
          ['lid'],
        );
        bolt.elev = base + thick;
        parts.push(bolt);
        part.needs.push(bolt.id);
      }
    }
    parts.push(part);
    insert.needs!.push(part.id);
    // Include raised hubs and retainer heads in cover clearance.
    panel = Math.max(panel, base + thick + (job === 'fasten' ? 5 : finish === 'lens' ? 6 : 4));
    if (job === 'clean') dirty.push(part.id);
    if (job === 'wirecut' || job === 'populate')
      tasks.push({
        part: part.id,
        benchTool: true,
        puzzle: {
          kind: 'electronics',
          mode: job,
          label: name,
          seed: 97 * n + 17 * i + 11,
          count: n < 10 ? 3 : n < 21 ? 4 : 5,
        },
      });
  });
  const controls: Record<string, string> = {
    toytrain: 'Bo điều khiển còi',
    gamingpc: 'Bo cấp nguồn',
    robotarm: 'Bo nguồn servo',
  };
  if (controls[p.id]) {
    const control = make([controls[p.id], 'board', 0, 0, w * 0.46, h * 0.38], 'bayControl', 'B', 3.94, panel, 3);
    control.needs = ['lid'];
    parts.filter((q) => q.id.startsWith('bay')).forEach((q) => q.needs!.push(control.id));
    parts.push(control);
    tasks.push({
      part: control.id,
      benchTool: true,
      puzzle: { kind: 'electronics', mode: 'populate', label: control.name.vi, count: 5, seed: 71 + n },
    });
    panel += 7;
  }
  return { panel, dirty };
}
