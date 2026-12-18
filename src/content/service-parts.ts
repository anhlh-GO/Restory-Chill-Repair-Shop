import { ellPath, rrPath, slab, shapeFrom, rrPts, ellPts } from '../core/draw';
import type { PartDef } from './device';
import type { Level, Service, Task } from './story';

type Assembly = 'flex' | 'shield' | 'pack' | 'pipe' | 'belt' | 'valve' | 'gear' | 'contacts' | 'filter' | 'bracket';
type Access = [string, Assembly, Service?];
// Removable subassemblies between the service cover and electronics.
const access: Record<string, Access> = {
  doorbell: ['Cáp camera', 'flex', 'ribbon'],
  pixelspeaker: ['Cụm pin loa', 'pack', 'contacts'],
  petegg: ['Còi áp điện', 'contacts'],
  router: ['Tấm chắn nhiễu', 'shield'],
  steamiron: ['Van cấp nước', 'valve', 'seal'],
  shaver: ['Giá đỡ dao', 'bracket'],
  projector: ['Bộ lọc gió', 'filter'],
  laptop: ['Ống đồng dẫn nhiệt', 'pipe'],
  gramophone: ['Dây curoa mâm', 'belt'],
  robovac: ['Bộ lọc bụi mịn', 'filter'],
  tealtv: ['Dây tín hiệu hình', 'flex', 'ribbon'],
  microwave: ['Khớp truyền động', 'gear'],
  ricecooker: ['Cảm biến nhiệt', 'contacts'],
  redespresso: ['Van một chiều', 'valve'],
  aircon: ['Ống dẫn môi chất', 'pipe'],
  synth: ['Cáp phím đàn', 'flex', 'ribbon'],
  reelrecorder: ['Dây curoa cối', 'belt'],
  gpu: ['Tấm dẫn nhiệt', 'shield'],
  creamtypewriter: ['Bánh cóc kéo giấy', 'gear'],
  miniarcade: ['Giắc cần điều khiển', 'contacts', 'contacts'],
  stickercamcorder: ['Cáp màn gập', 'flex', 'ribbon'],
  toytrain: ['Bánh răng truyền lực', 'gear'],
  djcontroller: ['Cáp bàn phím đệm', 'flex', 'ribbon'],
  pinball: ['Khung giữ cuộn hút', 'bracket'],
  gamingpc: ['Ổ lưu trữ SSD', 'pack', 'contacts'],
  drone: ['Cáp chống rung', 'flex', 'ribbon'],
  robotarm: ['Bánh răng servo', 'gear'],
  microscope: ['Giá đỡ đèn soi', 'bracket'],
  marsrover: ['Bộ truyền động bánh', 'gear'],
  mixingdesk: ['Cáp bàn fader', 'flex', 'ribbon'],
};
export const serviceTask = (p: PartDef, mode: Service, index: number): Task => ({
  part: p.id,
  puzzle: {
    kind: 'service',
    mode,
    label: p.name.vi,
    seed: index * 31 + p.id.length,
    count: mode === 'align' ? (index >= 35 ? 3 : 2) : mode === 'ribbon' ? 3 : index >= 35 ? 6 : 4,
  },
});

export function subassembly(id: string, w: number, h: number, elev: number): [PartDef, Service?] {
  const [vi, kind, job] = access[id];
  const horizontal = w >= h,
    major = Math.max(w, h),
    minor = Math.min(w, h);
  const round = kind === 'valve' || kind === 'gear';
  const length = round ? minor * 0.53 : Math.min(major * 0.61, minor * 1.6);
  const breadth = round
    ? length
    : Math.min(minor * 0.42, length * (kind === 'pipe' || kind === 'flex' ? 0.29 : 0.54));
  const width = horizontal ? length : breadth,
    height = horizontal ? breadth : length;
  const shape =
    kind === 'gear'
      ? shapeFrom(
          Array.from({ length: 64 }, (_, j) => {
            const r = (j % 4 < 2 ? 0.49 : 0.41) * length;
            return [Math.cos((j * Math.PI) / 32) * r, Math.sin((j * Math.PI) / 32) * r];
          }),
          [ellPts(0, 0, length * 0.12, length * 0.12, 20)],
        )
      : round
        ? ellPath(0, 0, length / 2, length / 2)
        : kind === 'belt' || kind === 'bracket'
          ? shapeFrom(rrPts(0, 0, width, height, breadth * 0.44), [
              rrPts(0, 0, width - 12, height - 12, breadth * 0.44 - 6),
            ])
          : rrPath(0, 0, width, height, kind === 'pipe' ? breadth * 0.43 : 4);
  const body = {
    flex: '#d98731',
    gear: '#beb191',
    shield: '#8293a6',
    pack: '#384756',
    pipe: '#bc643b',
    belt: '#323037',
    filter: '#d3c1a4',
    bracket: '#5d7688',
    valve: '#bb9150',
    contacts: '#3e7257',
  }[kind];
  const thick = kind === 'flex' ? 2 : kind === 'shield' ? 3 : 7;
  const part: PartDef = {
    id: 'insert',
    name: { vi, en: kind },
    detail: kind,
    side: 'B',
    z: 3.5,
    elev,
    thick,
    round: 1.4,
    x: 0,
    y: 0,
    w: width,
    h: height,
    body,
    shape,
    needs: ['lid'],
    dryOnly: !['valve', 'bracket', 'gear'].includes(kind),
    mat: kind === 'belt' ? 'rubber' : kind === 'filter' ? 'plastic' : kind === 'contacts' ? 'pcb' : 'metal',
    draw(c) {
      slab(c, shape, body, -height / 2, height / 2);
      c.save();
      c.clip(shape);
      if (!horizontal) c.rotate(Math.PI / 2);
      const bar = (x: number, y: number, w: number, h: number, color: string) => {
        c.fillStyle = color;
        c.fillRect(x - w / 2, y - h / 2, w, h);
      };
      if (kind === 'gear' || kind === 'valve') {
        for (const [f, color] of [
          [0.36, '#534434'],
          [0.32, body],
          [0.2, '#ffe1a0'],
          [0.15, '#292732'],
        ] as const) {
          c.beginPath();
          c.arc(0, 0, length * f, 0, Math.PI * 2);
          c.fillStyle = color;
          c.fill();
        }
        for (let j = 0; j < 6; j++) {
          c.rotate(Math.PI / 3);
          bar(length * 0.26, 0, length * 0.07, length * 0.08, '#625444');
        }
      } else if (kind === 'flex' || kind === 'contacts') {
        for (let j = -4; j <= 4; j++) bar(0, j * breadth * 0.095, length, breadth * 0.054, '#ffda72');
        for (const s of [-1, 1])
          bar(s * length * 0.37, 0, length * 0.088, breadth, kind === 'flex' ? '#277699' : '#172234');
      } else if (kind === 'pack') {
        bar(0, 0, length * 0.66, breadth * 0.71, '#ede9cd');
        bar(0, -breadth * 0.15, length * 0.52, 3, '#566277');
        for (let j = -8; j <= 8; j++)
          bar(length * j * 0.026, breadth * 0.12, j % 3 ? 1 : 2, breadth * 0.19, '#232831');
        for (let j = 0; j < 5; j++) bar(length * 0.44, breadth * (j - 2) * 0.15, 8, breadth * 0.1, '#ffcf63');
      } else if (kind === 'pipe') {
        for (const s of [-1, 1]) bar(0, s * breadth * 0.21, length, breadth * 0.08, '#ffcf94');
      } else {
        const n = Math.floor(length / 5);
        for (let i = 1; i < n; i++)
          bar(-length / 2 + (i * length) / n, 0, 2, breadth * 0.8, kind === 'filter' ? '#9c825e' : '#434552');
      }
      c.restore();
    },
  };
  return [part, job];
}

// Contact cleaning, calibration and dry bench tools use existing stock.
export function tuneEarly(jobs: Level[]) {
  const replace: Record<number, Service> = { 3: 'align', 4: 'align', 5: 'contacts' };
  const extra: Record<number, [string, Service]> = {
    6: ['dial', 'align'],
    8: ['lid', 'seal'],
    10: ['case', 'seal'],
    11: ['spinner', 'align'],
    13: ['cable', 'contacts'],
    15: ['coin', 'contacts'],
    17: ['battery', 'contacts'],
    18: ['cylinder', 'align'],
  };
  for (const [i, level] of jobs.entries()) {
    const no = i + 1,
      part = (id: string) => level.device.parts.find((p) => p.id === id)!;
    if (replace[no]) level.puzzle = serviceTask(part(level.broken), replace[no], i).puzzle;
    if (extra[no]) {
      const [id, mode] = extra[no];
      (level.tasks ??= []).push({ ...serviceTask(part(id), mode, i), benchTool: true });
    }
    if (no === 8 || no === 17) {
      // Scale and brush residue belong on the part, not in a generic keyboard gel puzzle.
      if (no === 8) {
        level.tasks = level.tasks!.filter((t) => t.part !== 'plate');
        level.dirty = ['plate', 'lid', 'body'];
        part('plate').tool = 'sponge';
      } else {
        level.dirty.push('head');
        part('head').tool = 'sponge';
        level.broken = 'board';
        level.puzzle = level.tasks!.shift()!.puzzle;
      }
    }
    if (no === 19) {
      level.puzzle = serviceTask(part('spring'), 'contacts', i).puzzle;
    }
    for (const p of level.device.parts) {
      if (p.mat === 'pcb' || ['battery', 'motor', 'speaker', 'coil', 'batt', 'jack'].includes(p.id))
        p.dryOnly = true;
    }
  }
}
