import { casing, sculpt } from './casings';
import { fitBay } from './fixtures';
import {
  outlineOf,
  shapeFrom,
  rrPts,
  ellPts,
  ellPath,
  rrPath,
  slab,
  rrc,
  shade,
  polyPath,
} from '../core/draw';
import { screw, type PartDef, type DeviceDef } from './device';
import { serviceTask, subassembly } from './service-parts';
import { pcb } from './kit';
import { plans, type Module, type Operation, type Plan } from './workshop';
import { marks, paintFor, roundFace, bumps, bounds } from './workshop-art';
import type { Level, PuzzleSpec, Task } from './story';

function puzzle(op: Operation, n: number, offset: number, color: string): PuzzleSpec {
  const seed = 179 * n + offset * 37,
    tier = Math.floor(n / 10);
  switch (op) {
    case 'wire':
      return { kind: op, wires: n < 17 ? 3 : 4, seed };
    case 'solder':
      return { kind: op, pads: 6 + 2 * tier + (n % 2), seed };
    case 'trace':
      return { kind: op, layout: n % 3 };
    case 'flow':
      return { kind: op, grid: n < 10 ? 1 : n < 20 ? 2 : 3 };
    case 'blow':
      return { kind: op, look: 'grille', dust: 32 + 7 * tier, seed };
    case 'spring':
    case 'tape':
      return { kind: 'wind', look: op, turns: 6 + tier };
    case 'slime':
      return { kind: op, crumbs: 22 + tier * 7, seed, color: '#7de3c5' };
    case 'rotate':
      return { kind: op, size: n < 18 ? 3 : 4, seed };
    case 'peel':
      return {
        kind: op,
        shape: offset === 0 && n !== 7 ? 'round' : n === 7 || n === 10 ? 'wide' : 'screen',
        color,
      };
    case 'popit':
      return { kind: op, cols: 4 + tier, rows: 3 + tier, color };
  }
}
function attachment(m: Module, id: string, side: 'F' | 'B', z: number, elev: number, thick: number): PartDef {
  const [vi, kind, x, y, w, h] = m,
    body = paintFor(m),
    a = [
      'Cụm phím',
      'Cánh đảo gió',
      'Chổi cuốn',
      'Loa kèn',
      'Cần gạt',
      'Ăng-ten chảo',
      'Đèn định vị',
    ].includes(vi)
      ? []
      : marks(m);
  const mat =
    kind === 'board'
      ? 'pcb'
      : ['lens', 'lcd', 'tank', 'lamp'].includes(kind)
        ? 'glass'
        : ['motor', 'coil', 'grill', 'wheel', 'reel'].includes(kind)
          ? 'metal'
          : kind === 'pads'
            ? 'rubber'
            : 'plastic';
  let shape =
    kind === 'rotor'
      ? polyPath(
          [
            -0.5, -0.06, -0.36, -0.16, -0.06, -0.1, 0.33, -0.36, 0.42, -0.24, 0.1, 0.05, 0.16, 0.49, 0, 0.47,
            -0.1, 0.1,
          ].map((u) => u * w),
          4,
        )
      : roundFace(kind)
        ? ellPath(0, 0, w / 2, h / 2)
        : rrPath(0, 0, w, h, Math.min(10, w / 4, h / 4));
  // Body silhouettes follow the component even on the mat and in its assembly ghost.
  if (id.startsWith('bay') || id.startsWith('base')) {
    if (kind === 'motor' || kind === 'coil') shape = ellPath(0, 0, w / 2, h / 2);
    if (kind === 'board' || kind === 'cell' || kind === 'port') {
      const edge = kind === 'board' ? 0.31 : 0.22;
      shape = polyPath(
        [
          -0.5,
          -0.36,
          -0.36,
          -0.5,
          0.45,
          -0.5,
          0.5,
          -0.45,
          0.5,
          0.38,
          edge,
          0.38,
          edge,
          0.5,
          -edge,
          0.5,
          -edge,
          0.38,
          -0.5,
          0.38,
        ].map((t, i) => t * (i % 2 ? h : w)),
        2,
      );
    }
    if (kind === 'fan' || kind === 'grill') {
      const holes = Array.from({ length: kind === 'fan' ? 8 : 5 }, (_, j) => {
        if (kind === 'grill') return rrPts((j - 2) * w * 0.15, 0, w * 0.08, h * 0.64, 2);
        const a = (j * Math.PI) / 4;
        return ellPts(0, 0, w * 0.049, w * 0.105, 14).map(([x, y]): [number, number] => [
          (x + w * 0.28) * Math.cos(a) - y * Math.sin(a),
          (x + w * 0.28) * Math.sin(a) + y * Math.cos(a),
        ]);
      });
      shape = shapeFrom(kind === 'fan' ? ellPts(0, 0, w * 0.5, h * 0.5) : rrPts(0, 0, w, h, 6), holes);
    }
    if (kind === 'plate') shape = shapeFrom(rrPts(0, 0, w, h, 6), [rrPts(0, 0, w * 0.41, h * 0.41, 4)]);
  }
  return {
    id,
    name: { vi, en: kind === 'board' ? 'Circuit board' : kind },
    x,
    y,
    w,
    h,
    side,
    z,
    elev,
    thick,
    shape,
    body,
    detail: kind,
    dryOnly: [
      'board',
      'motor',
      'port',
      'cell',
      'coil',
      'fan',
      'speaker',
      'pixel',
      'lcd',
      'keys',
      'slider',
      'knobs',
      'rail',
      'lamp',
      'solar',
    ].includes(kind),
    mat,
    needs: [],
    round: Math.min(3, thick * 0.4),
    tool: mat === 'metal' ? 'sponge' : 'brush',
    bumps: kind === 'rotor' ? [] : bumps(a),
    draw(c, s) {
      if (kind === 'board') {
        pcb(c, w, h, z * 47 + w, body);
        return;
      }
      slab(c, this.shape, body, -h / 2, h / 2);
      c.save();
      c.clip(this.shape);
      for (const q of a) {
        c.save();
        c.translate(q.x, q.y);
        c.rotate(q.angle);
        c.fillStyle = q.fill;
        c.beginPath();
        rrc(c, 0, 0, q.w, q.h, q.r);
        c.fill();
        c.restore();
      }
      if (mat === 'glass' || kind === 'pixel') {
        const glow = c.createLinearGradient(-w * 0.4, -h / 2, w * 0.38, h / 2);
        glow.addColorStop(0, '#ffffff62');
        glow.addColorStop(0.4, '#ffffff08');
        glow.addColorStop(0.41, '#ffffff2a');
        glow.addColorStop(1, '#ffffff00');
        c.fillStyle = glow;
        c.fillRect(-w / 2, -h / 2, w, h);
      }
      if (s.broken) {
        c.fillStyle = '#fd4d39';
        c.beginPath();
        c.arc(0, h * 0.32, 2.5, 0, Math.PI * 2);
        c.fill();
      }
      c.restore();
    },
  };
}
function assemble(p: Plan, n: number) {
  const [w, h, color, r] = p.shell,
    b = bounds(p);
  const tasks: Task[] = [];
  function add(part: string, op?: Operation, offset = -1) {
    if (op) tasks.push({ part, puzzle: puzzle(op, n, offset, color) });
  }
  const contour: Record<string, number[]> = {
    steamiron: [
      0, -0.5, 0.24, -0.33, 0.44, -0.07, 0.5, 0.24, 0.43, 0.47, 0, 0.5, -0.43, 0.47, -0.5, 0.24, -0.44, -0.07,
      -0.24, -0.33,
    ],
    shaver: [
      -0.5, -0.5, 0.5, -0.5, 0.48, -0.22, 0.36, 0.03, 0.43, 0.38, 0.24, 0.5, -0.24, 0.5, -0.43, 0.38, -0.36,
      0.03, -0.48, -0.22,
    ],
    drone: [-0.3, -0.5, 0.3, -0.5, 0.5, -0.31, 0.42, 0.21, 0.27, 0.5, -0.27, 0.5, -0.42, 0.21, -0.5, -0.31],
    miniarcade: [
      -0.5, -0.5, 0.5, -0.5, 0.5, -0.33, 0.44, -0.24, 0.48, 0.1, 0.5, 0.26, 0.43, 0.5, -0.43, 0.5, -0.5, 0.26,
      -0.48, 0.1, -0.44, -0.24, -0.5, -0.33,
    ],
    creamtypewriter: [-0.42, -0.5, 0.42, -0.5, 0.5, 0.26, 0.49, 0.5, -0.49, 0.5, -0.5, 0.26],
    microscope: [
      -0.44, -0.5, 0.44, -0.5, 0.5, -0.27, 0.45, 0.15, 0.5, 0.5, -0.5, 0.5, -0.45, 0.15, -0.5, -0.27,
    ],
    robotarm: [
      -0.5, -0.27, -0.32, -0.5, 0.32, -0.5, 0.5, -0.27, 0.5, 0.29, 0.33, 0.5, -0.33, 0.5, -0.5, 0.29,
    ],
  };
  const caseShape =
    casing(p.id, w, h) ??
    (contour[p.id]
      ? polyPath(
          contour[p.id].map((q, i) => q * (i % 2 ? h : w)),
          12,
        )
      : r
        ? rrPath(0, 0, w, h, r)
        : ellPath(0, 0, w / 2, h / 2));
  const depths: Record<string, number> = {
    laptop: 4,
    creamtypewriter: 24,
    gramophone: 23,
    toytrain: 28,
    pinball: 25,
    marsrover: 20,
    robotarm: 22,
    reelrecorder: 19,
    steamiron: 21,
    microscope: 17,
    doorbell: 17,
    shaver: 17,
    gpu: 5,
    petegg: 6,
    router: 6,
    drone: 7,
    synth: 7,
    mixingdesk: 9,
    djcontroller: 7,
    pixelspeaker: 47,
    robovac: 15,
    tealtv: 67,
    gamingpc: 48,
    miniarcade: 54,
    microwave: 49,
    redespresso: 50,
    ricecooker: 52,
    aircon: 25,
    projector: 36,
    stickercamcorder: 27,
  };
  const thickness = depths[p.id] ?? 13;
  const shell: PartDef = {
    id: 'shell',
    name: { vi: 'Thân ' + p.vi.toLowerCase(), en: 'Chassis' },
    side: 'A',
    x: 0,
    y: 0,
    w,
    h,
    z: 0,
    thick: thickness,
    round: Math.min(
      thickness,
      (
        {
          tealtv: 21,
          ricecooker: 30,
          shaver: 14,
          doorbell: 12,
          pixelspeaker: 18,
          petegg: 6,
          redespresso: 16,
          projector: 17,
          aircon: 14,
          toytrain: 15,
        } as Record<string, number>
      )[p.id] ?? 6,
    ),
    body: color,
    shape: caseShape,
    needs: ['board', 'core'],
    tool: 'sponge',
    draw(c, s) {
      slab(c, caseShape, color, -h / 2, h / 2);
      if (s.view === 'B') {
        c.save();
        c.scale(0.94, 0.94);
        c.fillStyle = shade(color, -0.37);
        c.fill(caseShape);
        c.restore();
      }
    },
  };
  const parts = [shell];
  // Fit electronics inside the service panel, including the curved shoulders of oval cases.
  const tall = h >= w,
    span = (tall ? h : w) * (r ? 0.78 : 0.66),
    cross = (tall ? w : h) * (r ? 0.7 : 0.57);
  const radius = Math.min(cross, span * 0.36),
    long = span - radius - 5;
  const board = attachment(
    [
      'Bo mạch chính',
      'board',
      tall ? 0 : -(radius + 5) / 2,
      tall ? -(radius + 5) / 2 : 0,
      tall ? cross : long,
      tall ? long : cross,
    ],
    'board',
    'B',
    1,
    thickness,
    8,
  );
  const core = attachment(
    [
      p.core[0],
      p.core[1],
      tall ? 0 : span / 2 - radius / 2,
      tall ? span / 2 - radius / 2 : 0,
      radius,
      radius,
    ],
    'core',
    'B',
    1,
    thickness,
    9,
  );
  if (p.id === 'creamtypewriter') {
    const escapement = attachment(
      ['Cơ cấu thoát', 'rail', board.x, board.y, board.w, board.h],
      'board',
      'B',
      1,
      thickness,
      8,
    );
    Object.assign(board, escapement);
    tasks.push(serviceTask(board, 'align', n + 20));
  } else add('board', p.board);
  add('core', p.core[2]);
  const [insert, extra] = subassembly(p.id, w, h, thickness + 14);
  const { panel, dirty } = fitBay(p, n, insert, parts, tasks, attachment);
  shell.bay = panel - thickness;
  const lid: PartDef = {
    id: 'lid',
    side: 'B',
    z: 4,
    x: 0,
    y: 0,
    w,
    h,
    round: 4,
    elev: panel,
    thick: 9,
    needs: [],
    body: shade(color, -0.14),
    shape: caseShape,
    tool: 'sponge',
    name: { vi: 'Nắp sau', en: 'Service cover' },
    draw(c) {
      slab(c, caseShape, shade(color, -0.14), -h / 2, h / 2);
      c.save();
      c.clip(caseShape);
      c.fillStyle = '#232937';
      for (let i = -3; i <= 3; i++) {
        c.beginPath();
        rrc(c, i * w * 0.06, -h * 0.18, Math.min(5, w * 0.035), h * 0.19, 2);
        c.fill();
      }
      c.beginPath();
      rrc(c, 0, h * 0.15, w * 0.5, 32, 5);
      c.fill();
      c.textAlign = 'center';
      c.fillStyle = '#fff4d8';
      c.font = 'bold 10px sans-serif';
      c.fillText('RESTORY', 0, h * 0.15 - 2, w * 0.42);
      c.font = '8px monospace';
      c.fillText('RX · ' + (n + 21), 0, h * 0.15 + 9);
      c.restore();
    },
  };
  parts.push(board, core, insert, lid);
  board.needs = ['insert'];
  core.needs = ['insert'];
  // A removable locking plate sits above the rear access cover.
  const hatch = [
    'petegg',
    'shaver',
    'doorbell',
    'robotarm',
    'marsrover',
    'drone',
    'stickercamcorder',
  ].includes(p.id);
  if (hatch) {
    const door = attachment(
      ['Nắp bảo trì', 'plate', core.x, core.y, radius + 6, radius + 6, undefined, shade(color, -0.27)],
      'hatch',
      'B',
      5,
      panel + 9,
      5,
    );
    lid.needs!.push(door.id);
    parts.push(door);
  }
  const at = contour[p.id] ? 0.28 : r ? 0.36 : 0.295;
  const screws = [
    [-w * (p.id === 'steamiron' ? 0.16 : at), -h * at],
    [w * at, h * at],
    [w * (p.id === 'steamiron' ? 0.16 : at), -h * at],
    [-w * at, h * at],
  ];
  for (const [i, [x, y]] of screws.entries()) {
    const bolt = screw('bolt' + i, x, y, 'B');
    bolt.elev = panel + 9;
    if (hatch && Math.abs(x - core.x) < radius / 2 + 12 && Math.abs(y - core.y) < radius / 2 + 12)
      bolt.needs = ['hatch'];
    lid.needs!.push(bolt.id);
    parts.push(bolt);
  }
  if (hatch) {
    const latch = screw('latch', core.x, core.y, 'B');
    latch.elev = panel + 14;
    parts.find((p) => p.id === 'hatch')!.needs!.push(latch.id);
    parts.push(latch);
  }
  if (n >= 15 || ['pixelspeaker', 'router', 'steamiron', 'projector', 'laptop'].includes(p.id)) {
    const anchor = screw('anchor', board.x, board.y, 'B', 3, ['insert']);
    anchor.elev = thickness + 8;
    board.needs = ['anchor'];
    parts.push(anchor);
  }
  const face: PartDef[] = [];
  function support(m: Module) {
    const part = attachment(m, 'base' + face.length, 'F', 0.5, thickness, m[1] === 'motor' ? 12 : 6);
    shell.needs!.push(part.id);
    parts.push(part);
    face.push(part);
  }
  if (p.id === 'laptop') support(['Lưng màn hình', 'plate', 0, -68, 246, 129, undefined, '#38425d']);
  if (p.id === 'pixelspeaker') support(['Khung ma trận', 'plate', 0, -24, 195, 151, undefined, '#303a42']);
  if (p.id === 'gramophone') support(['Mâm đỡ đĩa', 'disc', -23, -8, 184, 184, undefined, '#bba474']);
  if (p.id === 'ricecooker') support(['Đế gia nhiệt', 'coil', 0, -28, 181, 181]);
  if (p.id === 'aircon') support(['Máng thoát nước', 'bar', 0, 38, 274, 30]);
  if (p.id === 'marsrover') {
    for (const sign of [-1, 1])
      support([sign < 0 ? 'Càng trái' : 'Càng phải', 'rail', sign * 91, 0, 34, 189]);
    support(['Trụ camera', 'bar', 0, -92, 28, 81]);
  }
  if (p.id === 'toytrain') support(['Giá trục bánh', 'rail', 0, 49, 225, 32]);
  if (p.id === 'creamtypewriter') support(['Dàn cần chữ', 'grill', 0, -44, 129, 65]);
  if (p.id === 'gamingpc') support(['Khung gá bo mạch', 'plate', 0, 0, 204, 266]);
  if (p.id === 'stickercamcorder') support(['Đai cầm tay', 'bar', 105, 8, 32, 134]);
  if (p.id === 'robovac') support(['Gờ chống va', 'plate', 0, 0, 245, 245]);
  if (p.id === 'miniarcade') support(['Đèn biển', 'lamp', 0, -114, 95, 30]);
  if (p.id === 'steamiron') support(['Đế ủi', 'plate', 0, 0, w, h, undefined, '#bbc1c7']);
  if (p.id === 'steamiron' || p.id === 'robovac') {
    face[0].shape = caseShape;
    face[0].mat = 'metal';
    face[0].bumps = [];
  }
  if (p.id === 'robovac') face[0].shape = shapeFrom(ellPts(0, 0, 127, 127), [ellPts(0, 0, 108, 108)]);
  if (p.id === 'gamingpc')
    face[0].shape = shapeFrom(
      rrPts(0, 0, 204, 266, 10),
      [-1, 1].map((sign) => rrPts(sign * 48, 0, 78, 232, 7)),
    );
  if (p.id === 'steamiron') {
    face[0].shape = shapeFrom(
      outlineOf(caseShape)!.pts,
      [-1, 1].flatMap((sign) => [-60, -20, 20, 60].map((y, j) => ellPts(sign * (28 + 7 * j), y, 4, 5, 12))),
    );
    face[0].name.vi = 'Đế phun hơi';
  }
  const supports = face.length;
  p.front.forEach((m, i) => {
    if (p.id === 'drone' && i >= 2 && i <= 5) {
      const motor = attachment(
        ['Mô tơ ' + m[0].slice(5), 'motor', m[2], m[3], 44, 44],
        'base' + i,
        'F',
        i + 0.5,
        thickness + 10,
        12,
      );
      face[i % 2].needs!.push(motor.id);
      motor.needs!.push('front' + i);
      parts.push(motor);
    }
    const id = 'front' + i;
    const part = attachment(
      m,
      id,
      'F',
      i + 1,
      thickness,
      m[1] === 'lens'
        ? 21
        : m[1] === 'rotor' || m[1] === 'disc'
          ? 5
          : ['dial', 'wheel', 'speaker', 'motor', 'lamp'].includes(m[1])
            ? 15
            : 8,
    );
    if (p.id === 'drone' && i < 2) {
      const sign = i === 0 ? -1 : 1;
      const pts = [
        [-37, -19],
        [6, -75],
        [28, -75],
        [28, -52],
        [4, 0],
        [28, 52],
        [28, 75],
        [6, 75],
        [-37, 19],
      ];
      part.shape = polyPath(
        pts.flatMap(([x, y]) => [x * sign, y]),
        7,
      );
      part.bumps = [];
    }
    if (p.id === 'robotarm' && (i === 1 || i === 2)) {
      const [x, y] = [part.w, part.h];
      part.shape = shapeFrom(rrPts(0, 0, x, y, Math.min(x, y) * 0.42), [rrPts(0, 0, x * 0.43, y * 0.42, 10)]);
      part.bumps = [];
    }
    if (p.id === 'shaver' && m[1] === 'wheel') {
      part.detail = 'foil';
      part.mat = 'metal';
      part.dryOnly = true;
      part.shape = shapeFrom(
        ellPts(0, 0, m[4] / 2, m[5] / 2, 48),
        Array.from({ length: 16 }, (_, j) => {
          const a = (j * Math.PI) / 8;
          return ellPts(0, 0, 4.9, 1.65, 10).map(([x, y]): [number, number] => [
            (x + 19) * Math.cos(a) - y * Math.sin(a),
            (x + 19) * Math.sin(a) + y * Math.cos(a),
          ]);
        }),
      );
    }
    if (p.id === 'pinball' && m[0] === 'Bi thép') {
      part.mat = 'metal';
      part.bumps = [];
      part.detail = 'ball';
      part.thick = 13;
      part.round = 11;
      part.draw = (c) => {
        c.fillStyle = '#c8d2de';
        c.fillRect(-12, -12, 24, 24);
      };
    }
    sculpt(p.id, i, part);
    // A module covering another must be removed first. Independent modules stay freely selectable.
    for (const under of face) {
      if (
        Math.abs(under.x - part.x) * 2 >= under.w + part.w ||
        Math.abs(under.y - part.y) * 2 >= under.h + part.h
      )
        continue;
      under.needs!.push(id);
      part.elev = Math.max(
        part.elev!,
        under.elev! +
          under.thick! +
          Math.max(under.detail === 'lens' ? 5 : 2, ...under.bumps!.map((t) => t.height)),
      );
    }
    if (p.id === 'drone' && m[1] === 'rotor') part.elev = thickness + 25;
    if (p.id === 'shaver' && i === 0)
      part.shape = polyPath([-81, -64, 81, -64, 80, -7, 26, 64, -26, 64, -80, -7], 22);
    shell.needs!.push(id);
    face.push(part);
    parts.push(part);
    if (['Đĩa xoay', 'Lòng nồi', 'Đầu lọc', 'Chổi cuốn', 'Van hơi'].includes(m[0])) {
      part.mat = 'metal';
      part.tool = 'sponge';
      part.dryOnly = false;
    }
    if (['Cối cấp', 'Cối thu', 'Kẹp dưới', 'Ăng-ten chảo'].includes(m[0])) part.dryOnly = true;
    if (m[1] === 'fan' || m[1] === 'rotor') part.rpm = (i % 2 ? -1 : 1) * (m[1] === 'fan' ? 135 : 185);
    if (
      ['reelrecorder', 'djcontroller', 'gramophone', 'microwave'].includes(p.id) &&
      ['disc', 'reel'].includes(m[1])
    )
      part.rpm = p.id === 'microwave' ? 7 : 33;
    add(id, m[6], i);
  });
  face.splice(0, supports);
  // Front hubs retain the wheel or rotor separately from the electronics.
  const hubs = [
    'drone',
    'gpu',
    'marsrover',
    'gamingpc',
    'toytrain',
    'reelrecorder',
    'robotarm',
    'shaver',
    'djcontroller',
  ];
  if (hubs.includes(p.id)) {
    for (const [i, m] of p.front.entries()) {
      if (!['rotor', 'wheel', 'fan', 'reel', 'disc'].includes(m[1])) continue;
      if (p.id === 'marsrover' && m[3] !== 0) continue;
      const hub = face[i];
      const pin = screw('hub' + i, hub.x, hub.y, 'F', hub.z + 0.5, [...hub.needs!]);
      pin.elev = hub.elev! + hub.thick!;
      hub.needs!.push(pin.id);
      parts.push(pin);
    }
  }
  if (p.id === 'mixingdesk') {
    for (const [i, rail] of [face[6], face[7]].entries()) {
      for (const y of [-92, 92]) {
        const bolt = screw('rail' + i + '_' + y, rail.x, y, 'F', 12);
        bolt.elev = rail.elev! + rail.thick!;
        rail.needs!.push(bolt.id);
        parts.push(bolt);
      }
    }
  }
  // A removable clear panel lets the player see the fasteners below, but
  // access is blocked until the lockbar or the two captive screws come off.
  if (p.id === 'pinball' || p.id === 'gamingpc') {
    const pc = p.id === 'gamingpc';
    const cover = attachment(
      [
        pc ? 'Kính hông' : 'Kính bàn bi',
        'tank',
        pc ? 0 : -4,
        pc ? 0 : 19,
        pc ? 210 : 166,
        pc ? 273 : 216,
        undefined,
        '#a3deec',
      ],
      'glass',
      'F',
      18,
      0,
      4,
    );
    cover.draw = (c) => {
      c.save();
      c.clip(cover.shape);
      const g = c.createLinearGradient(-80, -80, 65, 65);
      for (const [x, col] of [
        [0, '#87b7c9'],
        [0.32, '#ffffff'],
        [0.33, '#9acddb'],
        [0.54, '#bdd8f2'],
        [0.55, '#779dc9'],
        [1, '#c9e7f9'],
      ] as const)
        g.addColorStop(x, col);
      c.fillStyle = g;
      c.fillRect(-cover.w / 2, -cover.h / 2, cover.w, cover.h);
      c.restore();
    };
    cover.detail = 'window';
    cover.mat = 'glass';
    cover.bumps = [];
    const lock = pc ? undefined : face.at(-1);
    const inside = face.filter((q) => q !== lock && (pc || q.id !== 'front1'));
    cover.elev = Math.max(
      ...inside.map(
        (q) => q.elev! + q.thick! + Math.max(q.detail === 'ball' ? 12 : 5, ...q.bumps!.map((b) => b.height)),
      ),
    );
    for (const q of inside) q.needs!.push(cover.id);
    for (const q of parts) if (q.id.startsWith('hub')) q.needs!.push(cover.id);
    if (lock) {
      lock.elev = cover.elev + 4;
      lock.z = 19;
      cover.needs!.push(lock.id);
    } else
      for (const sign of [-1, 1]) {
        const bolt = screw('glass' + sign, sign * 94, -125, 'F', 19);
        bolt.elev = cover.elev + 4;
        cover.needs!.push(bolt.id);
        parts.push(bolt);
      }
    parts.push(cover);
  }
  if (p.id === 'laptop') {
    // Lay the service bay under the keyboard. Both screen layers pivot on the same hinge.
    for (const q of parts) {
      if (q.side === 'B' || q === shell) q.y += 68;
      if (q.id === 'base0' || q.id === 'front0') {
        const tilt = 0.57,
          offset = q.elev! - thickness;
        q.pitch = tilt;
        q.elev = thickness + offset * Math.cos(tilt) - q.y * Math.sin(tilt);
        q.y = q.y * Math.cos(tilt) + offset * Math.sin(tilt);
      }
    }
  }
  if (p.id === 'toytrain') shell.form = 'boiler';

  const find = (id: string) => parts.find((q) => q.id === id)!;
  // Match mechanical failures to a physical action instead of rotating PCB tiles.
  for (const t of tasks) {
    const part = find(t.part),
      k = part.detail;
    if (t.puzzle.kind === 'rotate' && p.id !== 'pixelspeaker' && k !== 'board') {
      const action = k === 'lcd' || p.id === 'gamingpc' ? 'ribbon' : k === 'port' ? 'contacts' : 'align';
      t.puzzle = serviceTask(part, action, n + 20).puzzle;
    }
    if (p.id === 'microscope' && t.part === 'front6')
      Object.assign(t, serviceTask(find('front7'), 'align', n + 20));
    if (p.id === 'redespresso' && t.part === 'front2') t.puzzle = serviceTask(part, 'seal', n + 20).puzzle;
    if (p.id === 'ricecooker' && t.part === 'front0') t.puzzle = serviceTask(part, 'seal', n + 20).puzzle;
    if (p.id === 'mixingdesk' && t.part === 'front3') t.puzzle = serviceTask(part, 'contacts', n + 20).puzzle;
  }
  if (p.id === 'microscope')
    tasks.push({
      part: 'front6',
      puzzle: { kind: 'blow', dust: 40, seed: 109, look: 'reflector' },
      benchTool: true,
    });
  if (p.id === 'marsrover') tasks.push({ ...serviceTask(find('front8'), 'ribbon', n + 20), benchTool: true });
  if (extra) tasks.push({ ...serviceTask(insert, extra, n + 20), benchTool: true });
  const adjust: Record<string, string> = { projector: 'front2', miniarcade: 'front3', robovac: 'front3' };
  if (adjust[p.id]) tasks.push({ ...serviceTask(find(adjust[p.id]), 'align', n + 20), benchTool: true });
  const focus = face.find((q) => q.mat === 'glass') ?? face[0];
  const device: DeviceDef = {
    id: p.id,
    name: { vi: p.vi, en: p.en },
    w: b.w,
    h: p.id === 'laptop' ? 272 : b.h,
    parts,
    hasBack: true,
    working(c, t, k) {
      c.save();
      c.globalAlpha = k * (0.52 + 0.36 * Math.sin(t * 5));
      c.shadowColor = '#6fffd8';
      c.shadowBlur = 9;
      c.fillStyle = '#bffff0';
      c.beginPath();
      c.arc(focus.x, focus.y, 4, 0, Math.PI * 2);
      c.fill();
      c.restore();
    },
    workFx: {
      kind: ['synth', 'reelrecorder', 'gramophone', 'mixingdesk', 'pixelspeaker', 'djcontroller'].includes(
        p.id,
      )
        ? 'note'
        : ['steamiron', 'ricecooker', 'redespresso'].includes(p.id)
          ? 'steam'
          : 'spark',
      x: focus.x,
      y: focus.y,
      color: '#ffdd92',
      dir: -Math.PI / 2,
    },
  };

  const wash: Record<string, string[]> = {
    doorbell: ['lid', 'board'],
    pixelspeaker: ['front0', 'front1'],
    petegg: ['lid', 'front1'],
    router: ['lid', 'core'],
    steamiron: ['shell', 'base0', 'front0'],
    shaver: ['front0', 'lid', 'insert'],
    projector: ['front0', 'insert', 'lid'],
    laptop: ['front0', 'insert', 'board'],
    gramophone: ['front0', 'front2', 'lid'],
    robovac: ['insert', 'front3', 'front1'],
    tealtv: ['front0', 'front2', 'core'],
    microwave: ['front0', 'front1', 'front4'],
    ricecooker: ['front0', 'front1', 'front2'],
    redespresso: ['front0', 'front2', 'insert'],
    aircon: ['front1', 'front4', 'front2'],
    synth: ['front0', 'front2', 'front3'],
    reelrecorder: ['core', 'front0', 'front1'],
    gpu: ['front0', 'front1', 'front3'],
    creamtypewriter: ['front0', 'insert', 'front2'],
    miniarcade: ['front1', 'front4', 'insert'],
    stickercamcorder: ['front0', 'front1', 'core'],
    toytrain: ['front4', 'front5', 'insert'],
    djcontroller: ['front0', 'front2', 'front4'],
    pinball: ['front0', 'front2', 'front3'],
    gamingpc: ['front1', 'front2', 'board'],
    drone: ['base2', 'base4', 'lid', 'front6'],
    robotarm: ['front1', 'front0', 'shell', 'front7'],
    microscope: ['front5', 'front6', 'front2', 'front3'],
    marsrover: ['front4', 'front6', 'front8', 'insert'],
    mixingdesk: ['front0', 'front3', 'front4', 'board'],
  };
  return {
    device,
    dirty: [...wash[p.id], ...dirty],
    broken: tasks[0].part,
    puzzle: tasks[0].puzzle,
    tasks: tasks.slice(1),
  };
}
// Keep the original 21–35 reward schedule and repeat it for the final chapter.
const rates = [
  [50, 14],
  [52, 14],
  [50, 14],
  [54, 15],
  [52, 15],
  [56, 16],
  [54, 15],
  [56, 16],
  [55, 16],
  [58, 16],
  [60, 17],
  [58, 15],
  [60, 17],
  [62, 17],
  [75, 20],
];
export function advancedJobs(first: Level[]): Level[] {
  return plans.map((p, n) => {
    const { voice, look, name, timeIn, timeOut } = first[(n + 2) % first.length];
    const [pay, partPrice] = rates[n % rates.length];
    const symptom = { vi: p.fault, en: p.issue };
    return {
      name,
      voice,
      look,
      tag: p.shell[2],
      timeIn,
      timeOut,
      pay,
      partPrice,
      day: 16 + n,
      symptom,
      ...assemble(p, n),
      arrive: [symptom],
      leave: [{ vi: 'Chạy tốt rồi, cảm ơn bạn!', en: 'Good as new, thanks!' }],
    };
  });
}
