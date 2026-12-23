import { outlineOf, rrPath } from '../core/draw';
import type { DeviceDef } from './device';

export type Finish =
  | 'contact'
  | 'optic'
  | 'bearing'
  | 'dial'
  | 'surround'
  | 'coil'
  | 'sink'
  | 'vent'
  | 'tread'
  | 'rail'
  | 'pipe'
  | 'flange'
  | 'jack'
  | 'spring'
  | 'comb'
  | 'terminal'
  | 'drain'
  | 'index';
// Keys belong to individual removable components, never the assembled scene.
// Cosmetic finishes must not impose a removal order on adjacent components.
const spec: Record<string, Record<string, Finish>> = {
  handheld: { cart: 'contact', lcd: 'rail' },
  camera: { ring: 'dial', dial: 'index', flash: 'vent' },
  walkman: { motor: 'bearing', jack: 'jack', clip: 'rail' },
  remote: { window: 'optic', board: 'contact' },
  lamp: { dial: 'index', socket: 'flange' },
  phone: { sim: 'contact', vibra: 'bearing' },
  kettle: { plate: 'coil', thermo: 'terminal' },
  headphones: { driverL: 'surround', driverR: 'surround', battery: 'contact' },
  watch: { crown: 'dial', battery: 'contact' },
  fan: { motor: 'bearing', spinner: 'dial' },
  keyboard: { usb: 'terminal', pcb: 'contact' },
  gamepad: { rumbleL: 'coil', rumbleR: 'coil', cable: 'terminal' },
  toaster: { knob: 'index', tray: 'rail', timer: 'bearing' },
  calculator: { solar: 'comb', coin: 'flange' },
  clock: { movement: 'bearing', bezel: 'flange' },
  toothbrush: { motor: 'coil', battery: 'terminal' },
  musicbox: { cylinder: 'coil', comb: 'comb', stage: 'flange' },
  flashlight: { reflector: 'flange', bezel: 'dial', cap: 'index' },
  radio: { spkL: 'surround', spkR: 'surround', dial: 'index' },
  doorbell: { front0: 'optic', core: 'surround' },
  pixelspeaker: { bay0: 'surround', bay1: 'terminal' },
  petegg: { core: 'flange', bay0: 'terminal' },
  router: { bay0: 'sink', core: 'terminal' },
  steamiron: { bay0: 'pipe', front2: 'index' },
  shaver: { core: 'bearing', bay0: 'terminal' },
  projector: { front0: 'optic', front1: 'vent', front2: 'index' },
  laptop: { bay1: 'contact', bay0: 'bearing' },
  gramophone: { front0: 'index', bay1: 'surround' },
  robovac: { front3: 'tread', front4: 'tread', front0: 'flange' },
  tealtv: { front1: 'index', bay0: 'coil', bay2: 'surround' },
  microwave: { bay1: 'sink', front2: 'rail' },
  ricecooker: { front3: 'vent', core: 'coil' },
  redespresso: { front0: 'drain', front4: 'flange', core: 'pipe' },
  aircon: { bay0: 'pipe', front4: 'vent' },
  synth: { front4: 'index', front5: 'index', front6: 'index', front7: 'index', bay2: 'jack' },
  reelrecorder: { bay0: 'bearing', front2: 'terminal', front4: 'index' },
  gpu: { bay1: 'rail', bay2: 'contact', front0: 'pipe' },
  creamtypewriter: { bay1: 'comb', front2: 'flange', front3: 'flange' },
  miniarcade: { front5: 'terminal', bay0: 'surround' },
  stickercamcorder: { front0: 'optic', front4: 'vent' },
  toytrain: { front4: 'optic', core: 'bearing' },
  djcontroller: { front0: 'dial', front1: 'dial', bay0: 'bearing', bay2: 'bearing' },
  pinball: { front6: 'spring', front2: 'flange', front3: 'flange', front7: 'flange' },
  gamingpc: { front5: 'contact', front6: 'terminal', bay2: 'pipe' },
  drone: { front6: 'optic', bay0: 'sink' },
  robotarm: { front3: 'flange', front4: 'flange', front5: 'flange', bay0: 'bearing', bay2: 'bearing' },
  microscope: { front5: 'optic', front7: 'index', front8: 'dial', bay0: 'optic' },
  marsrover: {
    front0: 'dial',
    front1: 'dial',
    front2: 'dial',
    front3: 'dial',
    front4: 'dial',
    front5: 'dial',
    front8: 'optic',
  },
  mixingdesk: { bay2: 'jack', front3: 'rail', front4: 'rail', front5: 'rail' },
};

export function finishDevice(device: DeviceDef) {
  const { parts, id } = device;
  if (!spec[id]) return;
  const get = (k: string) => parts.find((p) => p.id === k)!;
  for (const [k, f] of Object.entries(spec[id])) get(k).finish = f;
  // Place the service screws along the actual casing diagonals. Stop short of
  // the rolled edge, with extra land for the head and the moulded sleeve.
  const lid = get('lid');
  if (!lid || !get('bolt0')) return;
  if (id === 'toytrain') {
    // Rear view reverses the longitudinal axis. Both wheel sets share the same
    // track and crank spacing. The right rod unlocks its two driven wheels.
    Object.assign(get('front3'), { elev: -24, thick: 8 });
    const rod = get('kit_rodR');
    const fit = (part: typeof rod, x: number, y: number, w: number, h: number, body: string) => {
      const shape = rrPath(0, 0, w, h, Math.min(w, h) * 0.35);
      Object.assign(part, {
        x,
        y,
        w,
        h,
        body,
        shape,
        detail: undefined,
        draw(c: CanvasRenderingContext2D) {
          c.fillStyle = body;
          c.fill(shape);
        },
      });
    };
    fit(rod, 10, 68, 165, 12, '#edb654');
    rod.carrier = undefined;
    rod.elev = lid.elev! + lid.thick! + 17;
    rod.needs = [];
    for (const [i, vi, en] of [
      [5, 'trước', 'leading'],
      [6, 'sau', 'driving'],
    ] as const) {
      const wheel = get('front' + i);
      const key = 'wheelR' + i;
      parts.push({
        ...wheel,
        id: key,
        side: 'B',
        x: -wheel.x,
        carrier: 'lid',
        z: lid.z + 0.06,
        name: { vi: 'Bánh ' + vi + ' phải', en: 'Right ' + en + ' wheel' },
        needs: [rod.id],
        bores: undefined,
        mount: undefined,
        bumps: [],
        tool: undefined,
      });
      lid.needs!.push(key);
    }
    fit(get('kit_pilot'), 123, 39, 23, 51, '#b53d28');
    fit(get('kit_dome'), 9, -61, 34, 34, '#cc8732');
    for (const [i, x, y] of [
      [0, -104, -31],
      [1, 104, 7],
      [2, 98, -39],
      [3, -30, 28],
    ]) {
      Object.assign(get('bolt' + i), { x, y });
    }
    return;
  }
  const pts = outlineOf(lid.shape)!.pts;
  for (let i = 0; i < 4; i++) {
    const b = get('bolt' + i);
    if (!b) continue;
    const dx = b.x - lid.x,
      dy = b.y - lid.y;
    let t = Infinity;
    pts.forEach(([x, y], j) => {
      const [u, v] = pts[(j + 1) % pts.length],
        a = u - x,
        c = v - y;
      const det = dx * c - dy * a;
      if (Math.abs(det) < 1e-6) return;
      const hit = (x * c - y * a) / det,
        s = (x * dy - y * dx) / det;
      if (hit > 0 && s >= 0 && s <= 1) t = Math.min(t, hit);
    });
    if (!Number.isFinite(t)) continue;
    const margin = Math.max(13, Math.min(lid.w, lid.h) * 0.082);
    const scale = Math.max(1, t - margin / Math.min(Math.abs(dx), Math.abs(dy)));
    const x = lid.x + dx * scale,
      y = lid.y + dy * scale;
    if (
      parts.some(
        (p) => p !== b && p.side === b.side && p.kind === 'screw' && Math.hypot(x - p.x, y - p.y) < 20,
      )
    )
      continue;
    if (
      pts.some(([a, c], j) => {
        const [u, v] = pts[(j + 1) % pts.length],
          m = u - a,
          n = v - c;
        const rx = x - lid.x - a,
          ry = y - lid.y - c;
        const q = Math.min(1, Math.max(0, (m * rx + n * ry) / (m * m + n * n || 1)));
        return Math.hypot(rx - m * q, ry - n * q) < 11;
      })
    )
      continue;
    b.x = x;
    b.y = y;
  }
}
