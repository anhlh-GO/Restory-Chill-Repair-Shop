import { ellPath, rrPath, roundedPts, shapeFrom, type Pts } from '../core/draw';
import type { PartDef } from './device';

// Each row describes the right side of a mould, from crown to foot.
// Coordinates are fractions of the existing service bay, not screen pixels.
const moulds: Record<string, number[][]> = {
  doorbell: [
    [0.29, -0.5],
    [0.47, -0.47],
    [0.5, -0.38],
    [0.49, 0.35],
    [0.44, 0.46],
    [0.23, 0.5],
  ],
  pixelspeaker: [
    [0.34, -0.5],
    [0.46, -0.45],
    [0.49, -0.3],
    [0.47, 0.15],
    [0.51, 0.24],
    [0.51, 0.43],
    [0.44, 0.5],
  ],
  petegg: [
    [0.09, -0.5],
    [0.27, -0.44],
    [0.43, -0.26],
    [0.5, 0.02],
    [0.48, 0.24],
    [0.34, 0.43],
    [0.14, 0.5],
  ],
  router: [
    [0.43, -0.5],
    [0.5, -0.39],
    [0.48, 0.24],
    [0.39, 0.46],
    [0.2, 0.5],
  ],
  projector: [
    [0.39, -0.5],
    [0.49, -0.34],
    [0.5, 0.24],
    [0.46, 0.44],
    [0.34, 0.5],
  ],
  gramophone: [
    [0.5, -0.5],
    [0.5, -0.41],
    [0.46, -0.36],
    [0.46, 0.35],
    [0.5, 0.4],
    [0.5, 0.5],
  ],
  tealtv: [
    [0.36, -0.5],
    [0.47, -0.44],
    [0.5, -0.26],
    [0.5, 0.29],
    [0.45, 0.46],
    [0.34, 0.5],
  ],
  microwave: [
    [0.44, -0.5],
    [0.5, -0.4],
    [0.5, 0.39],
    [0.46, 0.46],
    [0.41, 0.46],
    [0.41, 0.51],
    [0.31, 0.51],
    [0.3, 0.46],
  ],
  ricecooker: [
    [0.18, -0.5],
    [0.39, -0.42],
    [0.49, -0.23],
    [0.51, 0.01],
    [0.46, 0.31],
    [0.32, 0.49],
    [0.14, 0.5],
  ],
  redespresso: [
    [0.32, -0.5],
    [0.48, -0.44],
    [0.5, -0.22],
    [0.43, 0.04],
    [0.44, 0.24],
    [0.5, 0.34],
    [0.5, 0.5],
  ],
  aircon: [
    [0.45, -0.5],
    [0.5, -0.39],
    [0.48, 0.21],
    [0.42, 0.47],
    [0.31, 0.5],
  ],
  synth: [
    [0.47, -0.5],
    [0.5, -0.41],
    [0.5, 0.48],
    [0.45, 0.48],
    [0.44, 0.43],
  ],
  reelrecorder: [
    [0.39, -0.5],
    [0.49, -0.41],
    [0.5, -0.19],
    [0.46, 0.1],
    [0.47, 0.48],
    [0.39, 0.5],
  ],
  gpu: [
    [0.41, -0.5],
    [0.5, -0.3],
    [0.5, 0.31],
    [0.44, 0.5],
    [0.22, 0.5],
    [0.18, 0.44],
  ],
  stickercamcorder: [
    [0.41, -0.5],
    [0.49, -0.35],
    [0.5, 0.25],
    [0.4, 0.49],
    [0.24, 0.49],
    [0.21, 0.45],
  ],
  toytrain: [
    [0.39, -0.48],
    [0.47, -0.37],
    [0.47, 0.2],
    [0.52, 0.24],
    [0.52, 0.42],
    [0.44, 0.42],
    [0.41, 0.49],
  ],
  djcontroller: [
    [0.42, -0.5],
    [0.5, -0.38],
    [0.5, 0.2],
    [0.46, 0.48],
    [0.18, 0.48],
    [0.15, 0.41],
  ],
  pinball: [
    [0.5, -0.5],
    [0.5, -0.35],
    [0.46, -0.29],
    [0.5, 0.45],
    [0.41, 0.5],
  ],
  gamingpc: [
    [0.44, -0.5],
    [0.5, -0.45],
    [0.5, 0.45],
    [0.44, 0.45],
    [0.44, 0.51],
    [0.34, 0.51],
    [0.34, 0.45],
  ],
  marsrover: [
    [0.26, -0.5],
    [0.49, -0.37],
    [0.46, -0.11],
    [0.5, 0.02],
    [0.46, 0.36],
    [0.34, 0.5],
  ],
  mixingdesk: [
    [0.43, -0.5],
    [0.49, -0.39],
    [0.49, 0.29],
    [0.46, 0.48],
    [0.31, 0.5],
  ],
};
function bilateral(rows: number[][], w: number, h: number, r: number) {
  const right = rows.map(([x, y]): [number, number, number] => [x * w, y * h, r]);
  return shapeFrom(
    roundedPts([
      ...right,
      ...right
        .slice()
        .reverse()
        .map(([x, y, r]): [number, number, number] => [-x, y, r]),
    ]),
  );
}
export function casing(id: string, w: number, h: number) {
  const rows = moulds[id];
  if (!rows) return;
  return bilateral(
    rows,
    w,
    h,
    ['tealtv', 'petegg', 'ricecooker', 'doorbell', 'projector'].includes(id)
      ? 36
      : ['gramophone', 'gamingpc', 'microwave', 'gpu', 'toytrain'].includes(id)
        ? 5
        : 13,
  );
}

export function sculpt(id: string, i: number, p: PartDef) {
  const { w, h } = p;
  const profile = (points: number[][], r = 6) => bilateral(points, w, h, r);
  switch (id + '/' + i) {
    case 'doorbell/0':
      p.thick = 13;
      p.round = 6;
      break;
    case 'pixelspeaker/0':
    case 'tealtv/0':
      p.shape = rrPath(0, 0, w, h, h * 0.21);
      p.detail = undefined;
      p.thick = 17;
      p.round = 15;
      break;
    case 'petegg/0':
      p.detail = undefined;
      p.shape = rrPath(0, 0, w, h, 25);
      p.round = 6;
      break;
    case 'steamiron/0':
      p.shape = profile(
        [
          [0.12, -0.5],
          [0.4, -0.23],
          [0.5, 0.18],
          [0.45, 0.5],
        ],
        21,
      );
      p.thick = 22;
      p.round = 14;
      p.detail = undefined;
      break;
    case 'steamiron/1':
      p.shape = profile(
        [
          [0.42, -0.5],
          [0.5, -0.4],
          [0.36, -0.1],
          [0.38, 0.19],
          [0.5, 0.45],
          [0.41, 0.5],
        ],
        11,
      );
      p.thick = 30;
      p.round = 17;
      break;
    case 'shaver/0':
      p.thick = 15;
      p.round = 8;
      break;
    case 'projector/0':
    case 'stickercamcorder/0':
      p.thick = 34;
      p.round = 8;
      break;
    case 'toytrain/4':
      p.elev = 51;
      break;
    case 'drone/7':
      p.form = 'beacon';
      p.detail = undefined;
      break;
    case 'steamiron/3':
      p.thick = 10;
      break;
    case 'synth/0':
      p.shape = rrPath(0, 0, w, h, 4);
      p.thick = 13;
      break;
    case 'stickercamcorder/2':
      p.shape = shapeFrom(
        roundedPts([
          [-74, 13, 6],
          [-68, -18, 6],
          [67, -18, 6],
          [74, 13, 6],
          [56, 13, 4],
          [52, -4, 4],
          [-52, -4, 4],
          [-56, 13, 4],
        ]),
      );
      p.bumps = [];
      p.detail = undefined;
      break;
    case 'gramophone/3':
      p.shape = ellPath(0, 0, 19, 19);
      p.form = 'bell';
      p.detail = undefined;
      p.bumps = [];
      p.thick = 5;
      break;
    case 'robovac/1':
      p.shape = profile(
        [
          [0.5, -0.5],
          [0.45, 0.3],
          [0.29, 0.5],
        ],
        12,
      );
      p.round = 6;
      break;
    case 'robovac/2':
      p.form = 'brush';
      break;
    case 'tealtv/3':
    case 'tealtv/4':
      p.shape = profile(
        [
          [0.22, -0.5],
          [0.49, 0.5],
        ],
        3,
      );
      break;
    case 'microwave/2':
      p.thick = 21;
      p.round = 8;
      break;
    case 'ricecooker/1':
      p.shape = ellPath(0, 0, w / 2, h / 2);
      p.thick = 26;
      p.round = 25;
      break;
    case 'redespresso/1':
      p.shape = profile(
        [
          [0.5, -0.5],
          [0.47, -0.16],
          [0.34, -0.05],
          [0.32, 0.46],
          [0.18, 0.5],
        ],
        12,
      );
      p.thick = 21;
      break;
    case 'redespresso/3':
      p.thick = 16;
      p.round = 11;
      break;
    case 'aircon/2':
      p.round = 9;
      p.thick = 14;
      break;
    case 'aircon/4':
      p.form = 'louvres';
      p.detail = undefined;
      p.bumps = [];
      break;
    case 'reelrecorder/0':
    case 'reelrecorder/1':
      p.thick = 14;
      p.form = 'spool';
      break;
    case 'creamtypewriter/4':
      p.form = 'typebars';
      p.bumps = [];
      break;
    case 'miniarcade/3':
      p.form = 'stick';
      p.detail = undefined;
      p.bumps = [];
      break;
    case 'toytrain/3':
      p.shape = profile(
        [
          [0.5, -0.5],
          [0.5, -0.3],
          [0.32, -0.21],
          [0.3, 0.26],
          [0.47, 0.41],
          [0.47, 0.5],
        ],
        4,
      );
      p.thick = 18;
      p.round = 10;
      break;
    case 'toytrain/0':
      p.thick = 23;
      break;
    case 'pinball/4':
    case 'pinball/5': {
      const sign = i === 4 ? 1 : -1;
      const pts: Pts = [
        [-24, -8],
        [24, -3],
        [24, 3],
        [-24, 8],
      ];
      p.shape = shapeFrom(roundedPts(pts.map(([x, y]) => [x * sign, y + sign * x * 0.21, 4])));
      p.bumps = [];
      break;
    }
    case 'robotarm/6':
    case 'robotarm/7': {
      const s = i === 6 ? 1 : -1;
      p.shape = shapeFrom(
        roundedPts(
          [
            [-34, -8 * s],
            [18, -8 * s],
            [34, 8 * s],
            [27, 16 * s],
            [13, 6 * s],
            [-34, 8 * s],
          ].map(([x, y]) => [x, y, 3]),
        ),
      );
      p.bumps = [];
      break;
    }
    case 'microscope/4':
      p.shape = profile(
        [
          [0.46, -0.5],
          [0.46, -0.38],
          [0.31, -0.34],
          [0.31, 0.27],
          [0.5, 0.36],
          [0.5, 0.5],
        ],
        5,
      );
      p.thick = 26;
      p.round = 17;
      break;
    case 'microscope/6':
      p.form = 'turret';
      break;
    case 'marsrover/7':
      p.form = 'dish';
      break;
  }
}
