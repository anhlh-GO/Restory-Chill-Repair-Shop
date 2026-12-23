import { THREE } from './stage';
import { cellDimensions } from './volume';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { outlineOf } from '../core/draw';
import type { PartDef } from '../content/device';

type Add = (g: THREE.BufferGeometry, color: string, kind?: string) => void;
const brass = '#e6ad50',
  nickel = '#b6c5ca',
  iron = '#3b4855',
  tyre = '#222932',
  copper = '#c47a43',
  cream = '#fff0bd',
  blue = '#31667c',
  red = '#cb4934',
  enamel = '#216969',
  led = '#86e1d7',
  wood = '#875135';
const pi = Math.PI,
  signs = [-1, 1];
// X across, Z down, Y out of the local face. Everything here travels with
// the real part, even when the player turns it over or puts it on the mat.
export function sculpt(p: PartDef, t: number, emit: Add) {
  const { id: k, w, h, appliance: d } = p;
  const rear = k === 'lid',
    half = w / 2,
    high = h / 2;
  function add(g: THREE.BufferGeometry, c: string) {
    if (p.bores?.length) {
      g.computeBoundingBox();
      const { min, max } = g.boundingBox!;
      if (p.bores.some((b) => b.x > min.x - 3 && b.x < max.x + 3 && b.y > min.z - 3 && b.y < max.z + 3)) {
        g.dispose();
        return;
      }
    }
    emit(
      g,
      c,
      c === tyre
        ? 'rubber'
        : c === blue || c === led
          ? 'glass'
          : [nickel, iron, copper, brass].includes(c)
            ? 'metal'
            : 'plastic',
    );
  }
  function box(x: number, y: number, z: number, a: number, b: number, c: number, color: string, r = 1) {
    const geo =
      r > 0
        ? new RoundedBoxGeometry(a, b, c, 1, Math.min(r, a / 2, b / 2, c / 2))
        : new THREE.BoxGeometry(a, b, c);
    add(geo.translate(x, y, z), color);
  }
  function cyl(
    x: number,
    y: number,
    z: number,
    r: number,
    len: number,
    color: string,
    axis: 'x' | 'y' | 'z' = 'y',
    r2 = r,
  ) {
    const g = new THREE.CylinderGeometry(r2, r, len, r > 14 ? 36 : 18);
    if (axis === 'x') g.rotateZ(-pi / 2);
    if (axis === 'z') g.rotateX(pi / 2);
    add(g.translate(x, y, z), color);
  }
  function bar(a: number[], b: number[], r: number, color: string) {
    const v = new THREE.Vector3().fromArray(a),
      delta = new THREE.Vector3().fromArray(b).sub(v);
    const g = new THREE.CylinderGeometry(r, r, delta.length(), 10);
    v.addScaledVector(delta, 0.5);
    add(
      g
        .applyQuaternion(
          new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), delta.normalize()),
        )
        .translate(v.x, v.y, v.z),
      color,
    );
  }
  function ring(x: number, y: number, z: number, r: number, gauge: number, c: string) {
    add(new THREE.TorusGeometry(r, gauge, 6, 36).rotateX(pi / 2).translate(x, y, z), c);
  }
  function panel(x: number, z: number, a: number, b: number, c: string, depth = 4, y = t) {
    box(x, y + depth / 2 - 0.5, z, a, depth + 1, b, c, Math.min(4, depth * 0.49));
  }
  function jack(x: number, z: number, r = 6, y = t) {
    cyl(x, y + 1, z, r, 4, nickel);
    cyl(x, y + 3, z, r * 0.73, 1.6, tyre);
    cyl(x, y + 4, z, r * 0.23, 1, brass);
  }
  function slots(x: number, z: number, a: number, b: number, n: number, y = t, vertical = false) {
    for (let i = 0; i < n; i++) {
      const f = (i - (n - 1) / 2) / n;
      panel(
        x + (vertical ? f * a : 0),
        z + (vertical ? 0 : f * b),
        vertical ? (a / n) * 0.45 : a,
        vertical ? b : (b / n) * 0.45,
        tyre,
        1.6,
        y,
      );
    }
  }
  function edge(s: number, z: number, n: number, span: number) {
    // Trace the real mould line instead of assuming a rectangular side wall.
    const pts = outlineOf(p.shape)?.pts ?? [];
    for (let j = 0; j < n; j++) {
      const row = z + ((j + 0.5) / n - 0.5) * span;
      let x = 0;
      pts.forEach(([u, v], i) => {
        const [a, b] = pts[(i + 1) % pts.length];
        if (v > row !== b > row) x = Math.max(x, s * (u + ((a - u) * (row - v)) / (b - v)));
      });
      if (x) box(s * (x - 3), 0, row, 9, t * 1.45, (span / n) * 0.48, iron, 0.8);
    }
  }
  function sockets(x: number, z: number, n: number, pitch: number, y = t) {
    panel(x, z, n * pitch + 5, pitch * 0.92, iron, 3, y);
    for (let i = 0; i < n; i++) {
      const u = x + (i - (n - 1) * 0.5) * pitch;
      panel(u, z, pitch * 0.76, pitch * 0.59, tyre, 2, y + 3);
      for (let j = -2; j <= 2; j++)
        box(u + pitch * j * 0.102, y + 5, z + pitch * 0.13, 1.4, 2, pitch * 0.21, brass, 0);
    }
  }
  function speaker(x: number, z: number, r: number, y = t) {
    cyl(x, y + 2, z, r, 7, iron);
    cyl(x, y + 6, z, r * 0.84, 4, tyre);
    ring(x, y + 8, z, r * 0.73, r * 0.06, nickel);
    cyl(x, y + 10, z, r * 0.5, 6, iron, 'y', r * 0.34);
    cyl(x, y + 14, z, r * 0.23, 3, brass);
  }
  function pads(x: number, z: number, y = t) {
    for (const s of signs)
      for (const j of signs) box(s * x, y + 1, j * z, Math.min(w * 0.17, 38), 5, 10, tyre, 2);
  }
  function spool(x: number, z: number, r: number, y = t) {
    cyl(x, y + 1, z, r, 3, iron);
    cyl(x, y + 4, z, r * 0.8, 5, copper);
    for (const f of [0.38, 0.55, 0.72]) ring(x, y + 7, z, r * f, r * 0.055, brass);
    cyl(x, y + 6, z, r * 0.27, 7, nickel);
  }
  // Split barrels leave the upper half open so the batteries and the PCB
  // remain accessible when the removable grip is off.
  function trough(x: number, r: number, length: number, color: string) {
    const arc = (radius: number) =>
      Array.from(
        { length: 25 },
        (_, i) => new THREE.Vector2(-radius * Math.sin((pi * i) / 24), radius * Math.cos((pi * i) / 24)),
      );
    const profile = new THREE.Shape([...arc(r), ...arc(r - 2).reverse()]);
    add(
      new THREE.ExtrudeGeometry(profile, { depth: length, bevelEnabled: false })
        .rotateZ(pi / 2)
        .rotateY(pi / 2)
        .translate(x - length / 2, 1, 0),
      color,
    );
  }
  function pinion(x: number, z: number, r: number, y = t) {
    cyl(x, y + 1, z, r * 0.88, 4, brass);
    cyl(x, y + 4, z, r * 0.67, 3, iron);
    cyl(x, y + 6, z, r * 0.24, 3, nickel);
    for (let i = 0; i < 16; i++) {
      const a = (i * pi) / 8;
      add(
        new THREE.BoxGeometry(0.23 * r, 3, 0.24 * r)
          .rotateY(-a)
          .translate(x + 0.91 * r * Math.cos(a), y + 2, z + 0.91 * r * Math.sin(a)),
        brass,
      );
    }
  }
  if (p.cells) {
    const { count, vertical, pitch, r, half } = cellDimensions(p, t);
    for (let i = 0; i < count; i++) {
      const offset = (i - (count - 1) / 2) * pitch;
      const sign = (i % 2 ? -1 : 1) * (p.cells.reverse ? -1 : 1);
      const end = (u: number, radius: number, length: number, color: string) =>
        cyl(vertical ? -offset : u * sign, t / 2, vertical ? u * sign : offset,
          radius, length, color, vertical ? 'z' : 'x');
      end(-half, r * .91, .65, nickel);
      end(-half - .35, r * .66, .38, iron);
      end(-half - .56, r * .56, .4, nickel);
      end(half, r * .92, .7, nickel);
      end(half + .32, r * .74, .35, tyre);
      end(half + .68, r * .38, 1.2, nickel);
      end(half - 1.6, r * 1.012, .66, brass);
    }
    if (count > 1) {
      // Two insulating retainers bind the four cells as a removable cassette.
      for (const s of signs) box(s * 33, .45, 0, 6, 1.5, h - 1, iron, .65);
    }
    return;
  }
  // The back of a driver carries its magnet and basket. Use a stepped
  // section on other rotating assemblies rather than a flat end cap.
  if (!p.bores?.length && !p.form && p.z > 0) {
    const r = Math.min(w, h) / 2;
    const depth = Math.min(3, t * .3);
    if (p.detail === 'speaker' && r > 10) {
      cyl(0, -.35 * depth, 0, .44 * r, depth, iron, 'y', .61 * r);
      cyl(0, -depth, 0, .38 * r, .75 * depth, nickel);
      ring(0, -1.3 * depth, 0, r * .29, .65, tyre);
      for (let i = 0; i < 6; i++) {
        const angle = i * pi / 3;
        bar([Math.sin(angle)*r*.45,-depth*.6,Math.cos(angle)*r*.45],
          [Math.sin(angle)*r*.86,0,Math.cos(angle)*r*.86], .8, iron);
      }
    }
    if ((p.detail === 'motor' || p.detail === 'wheel' || p.detail === 'dial') && r > 9) {
      cyl(0, -.32 * depth, 0, .36*r, depth, iron, 'y', .44*r);
      ring(0, -.77 * depth, 0, .23*r, .65, nickel);
      cyl(0, -depth, 0, .12*r, depth, brass);
    }
    if ((p.detail === 'pack' || p.detail === 'cell' || k === 'battery') && w > 24 && h > 22 && !p.hardware) {
      box(0, -.28, 0, .57*w, .8, .52*h, iron, .4);
      for (let i = -1; i <= 1; i++)
        box(i*w*.1, -.51, -.32*h, .057*w, 1.3, .11*h, brass, .5);
    }
  }
  // Exposed rear solder pads and folded traces. Only span the central
  // laminate: clips and the drilled mounting lands must stay clear.
  if ((p.detail === 'board' || /^(board|pcb|cboard|wboard|aboard)$/.test(k)) && Math.min(w, h) > 20) {
    const n = Math.min(9, Math.floor(w / 7));
    for (let i = 0; i < n; i++) {
      const x = ((i - (n - 1) / 2) * w * 0.65) / n,
        z = (i % 2 ? 1 : -1) * h * 0.29;
      const u = x * 0.6,
        v = z * 0.28;
      bar([x, -0.16, z], [x, -0.16, z * 0.64], 0.55, copper);
      bar([x, -0.16, z * 0.64], [u, -0.16, v], 0.55, copper);
      for (const [a, b] of [
        [x, z],
        [u, v],
      ])
        cyl(a, -0.33, b, 1.5, 1, nickel);
    }
  }
  if (d === 'toytrain') {
    if (k === 'front0') {
      // Cab above the firebox, wrapping all the way to the opposite running board.
      box(0, -48, -26, 93, 115, 60, red, 5);
      box(0, -105, -7, 93, 9, 96, red, 4);
      for (const s of signs) {
        box(s * 46, -48, -28, 3, 67, 42, brass);
        box(s * 46, -48, -28, 4, 60, 35, blue);
        box(s * 47, -48, -28, 4, 4, 37, brass);
        box(s * 42, -106, -5, 4, 9, 89, brass);
      }
      box(0, -111, -15, 62, 6, 56, brass, 3);
      box(0, -114, -15, 55, 6, 49, iron, 3);
      box(0, -117, -15, 48, 4, 42, blue);
      box(0, -119, -15, 3, 3, 43, brass);
      box(0, -110, 24, 88, 5, 4, brass);
    }
    if (k === 'front2') {
      // The two bolt passages run through the whole width of the canopy.
      box(0, -67, 0, 78, 148, 17, iron, 3);
      for (const side of signs) {
        box(side * 53, -67, 0, 10, 148, 17, iron, 2);
        for (const lip of signs) box(side * 44, -67, lip * 6.6, 13, 148, 4, iron, 1);
      }
      for (const s of signs) box(s * 55, -67, 4, 3, 146, 4, brass);
      for (let i = -2; i <= 2; i++) box(i * 14, -66, -8, 5, 131, 4, tyre, 2);
    }
    if (k === 'front3') {
      for (const [r, l, z, r2, c] of [
        [15, 55, -1, 11, iron],
        [21, 10, -30, 19, tyre],
        [19, 3, -34, 19, brass],
        [15, 2, -36, 15, tyre],
        [18, 8, 20, 20, brass],
      ] as const)
        cyl(0, 4, z, r, l, c, 'z', r2);
      box(0, 4, 18, 23, 27, 9, iron);
    }
    if (k === 'shell') {
      // Boiler crown, saddle, front smoke box and buffers.
      cyl(-51, -20, -40, 31, 138, enamel, 'x');
      for (const x of [-112, -83, -42, 13]) cyl(x, -20, -40, 33, 4, brass, 'x');
      cyl(-119, -20, -14, 46, 13, iron, 'x');
      cyl(-127, -20, -14, 38, 7, brass, 'x');
      cyl(-132, -20, -14, 33, 6, enamel, 'x');
      cyl(-136, -20, -14, 19, 6, tyre, 'x');
      for (const s of signs) {
        box(131 * s, -21, 36, 15, 118, 20, red, 4);
        for (const f of signs) cyl(143 * s, -21 + f * 36, 36, 9, 16, tyre, 'x');
      }
      box(0, -20, 55, 230, 108, 12, iron, 3);
      for (const x of [-84, 65]) cyl(x, -22, x < 0 ? 64.5 : 54, 8, 117, nickel);
    }
    if (k === 'front4') {
      // The lamp and its conductor lift off together, leaving the empty socket.
      box(-18, -34, 4, 5, 75, 6, brass);
      cyl(-24, -71, 4, 16, 7, brass, 'x');
      cyl(-29, -71, 4, 14, 6, cream, 'x', 15);
    }
    if (rear) {
      cyl(38, t - 5, -16, 29, 110, enamel, 'x');
      for (const x of [-14, 42, 83, 92]) cyl(x, t - 5, -16, 30, 4, brass, 'x');
      panel(-66, -17, 68, 64, red, 4);
      panel(-69, -9, 51, 20, brass, 7);
      panel(-69, -9, 43, 14, iron, 8);
      for (const s of signs) cyl(-69 + s * 15, t + 9, -9, 2, 3, brass);
      for (const x of [65, -84]) cyl(-x, t, x < 0 ? 64.5 : 54, 8, 7, nickel);
      panel(0, 39, 241, 16, iron, 4);
      panel(0, 33, 235, 3, brass, 6);
    }
    if (k === 'kit_dome') {
      cyl(0, -19, -3, 16, 39, brass, 'z');
      cyl(0, -19, -22, 17, 6, copper, 'z');
      box(0, -10, 8, 27, 25, 14, brass);
    }
    if (k === 'kit_pilot') {
      for (let i = 0; i < 4; i++) panel(0, -17 + i * 11, 21, 5, iron);
      box(8, -54, 18, 9, 115, 11, red);
    }
    if (k === 'kit_rodR') {
      for (const x of [-75, 74]) {
        cyl(x, t, 0, 9, 6, copper);
        cyl(x, t + 4, 0, 5, 4, nickel);
      }
    }
    if (k.startsWith('wheelR') || k === 'front5' || k === 'front6') {
      ring(0, t - 4, 0, half - 2, 3, tyre);
      for (let i = 0; i < 12; i++) {
        const a = (i * pi) / 6;
        bar(
          [9 * Math.cos(a), 0, 9 * Math.sin(a)],
          [half * 0.78 * Math.cos(a), 0, half * 0.78 * Math.sin(a)],
          1.8,
          iron,
        );
      }
      if (k.startsWith('wheelR')) {
        cyl(0, t, 0, 10, 5, brass);
        cyl(0, t + 4, 0, 6, 4, nickel);
      }
      for (let j = 0; j < 12; j++) {
        const a = (j * pi) / 6;
        bar(
          [10 * Math.cos(a), t + 1, 10 * Math.sin(a)],
          [half * 0.76 * Math.cos(a), t + 1, half * 0.76 * Math.sin(a)],
          1.6,
          nickel,
        );
      }
    }
    if (k === 'core') {
      pinion(-9, 0, 18, t + 3);
      pinion(18, 0, 10, t + 3);
    }
    return;
  }

  // Same underside plane as the workbench and reward turntable.
  const back = -Math.max(t * 0.3, Math.min(t, p.round ?? t * 0.5));
  switch (d) {
    case 'dryer':
      if (k === 'lower') {
        for (const x of [-78, 68]) cyl(x, 17, -72, 41, 4, brass, 'x');
        box(-24, back, 18, 34, 8, 107, iron, 4);
        for (let i = 0; i < 8; i++) box(-24, back - 5, 1 + 8 * i, 28, 3, 3, tyre);
        box(-5, back, -72, 77, 6, 22, iron, 3);
        box(-5, back - 3, -72, 66, 3, 4, brass);
        for (let i = 0; i < 5; i++) box(-67 + 6 * i, back - 1, -74, 3, 4, 29, tyre);
      }
      if (k === 'motor') {
        cyl(0, t, 0, 12, 3, copper);
        ring(0, t + 2, 0, 9, 1.2, brass);
        cyl(0, t + 3, 0, 4, 5, nickel);
      }
      break;
    case 'handheld':
      if (k === 'back') {
        // Sunken battery well, with the springs fixed to the housing.
        box(0, -4, 78, 111, 1.5, 80, tyre);
        for (const sign of signs) {
          box(sign * 55, 5, 78, 4, 17, 80, iron);
          box(0, 5, 78 + sign * 38, 110, 17, 3, iron);
          box(sign * 55, 12.8, 78, 4, 2, 78, '#39647d');
        }
        for (let i = 0; i < 4; i++) {
          const sign = i % 2 ? -1 : 1, z = 51 + i * 18;
          box(sign * 51, 5.25, z, 4, 10, 9, nickel);
          const turns = Array.from({length: 41}, (_, j) => {
            const a = j * Math.PI / 5, r = 5 - j * .05;
            return new THREE.Vector3(sign * (-53 + j * .13), 5.25 + Math.cos(a) * r, z + Math.sin(a) * r);
          });
          add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(turns), 48, .65, 6), nickel);
        }
        ring(0, 13, 125, 5, 1.3, iron);
        cyl(0, 9, 125, 5, 8, blue);
        // A hollow perimeter reaches the front rim without filling the PCB cavity.
        const pts = outlineOf(p.shape)!.pts;
        const loop = (scale: number) => pts.map(([x, z]) => new THREE.Vector2(x * scale, z * scale));
        const skirt = new THREE.Shape(loop(.986));
        skirt.holes.push(new THREE.Path(loop(.94).reverse()));
        emit(new THREE.ExtrudeGeometry(skirt, { depth: 17, bevelEnabled: false }).rotateX(pi / 2), '#6a8da9', 'plastic');
      }
      for (const b of p.bores ?? []) {
        emit(new THREE.TorusGeometry(8.6, 1, 6, 32).rotateX(pi / 2).translate(b.x, t, b.y), brass, 'metal');
      }
      if (k === 'kit_hinge') {
        panel(0, 0, 58, 20, '#f7a137', 1.4);
        for (let i = -5; i <= 5; i++) panel(i * 4, 0, 1.5, 18, cream, .5, t + 1.4);
        panel(-31, 0, 10, 21, blue, 2);
      }
      if (k === 'front') {
        box(-90, 0, -45, 6, 18, 56, iron, 3);
        cyl(-93, 0, -44, 9, 5, tyre, 'x');
        box(89, 0, 2, 6, 16, 48, tyre);
        for (let i = 0; i < 6; i++) box(92, 0, -13 + 5 * i, 3, 10, 1, nickel, 0);
        cyl(0, 0, 149, 7, 5, iron, 'z');
        cyl(0, 0, 152, 5, 3, tyre, 'z');
      }
      if (k === 'buttons') {
        for (const bump of p.bumps ?? []) {
          if (bump.kind !== 'cyl' || bump.w < 12) continue;
          ring(bump.x, t + .6, bump.y, bump.w / 2, 1.3, '#16615d');
          cyl(bump.x, -.25, bump.y, bump.w * .39, 1.2, tyre);
        }
      }
      if (k === 'lcd') {
        for (const sign of signs) {
          box(sign * 60, t, 0, 3, 3, 99, nickel);
          box(0, t, sign * 50, 119, 3, 3, nickel);
        }
        box(0, -.25, 0, 112, 1.1, 90, blue, .5);
      }
      if (k === 'cart') {
        for (const sign of signs) {
          box(sign * 51, t, 7, 4, 2, 89, '#e3922c');
          for (let i = 0; i < 4; i++) panel(sign * 39, 43 + 4*i, 19, 2, '#c37728', 1);
        }
        for (let i = -9; i <= 9; i++) box(i * 5, -0.5, 51, 3, 2, 15, brass, 0);
        box(0, -1, -49, 93, 3, 5, iron);
      }
      if (k === 'door') {
        for (let i = -2; i <= 2; i++) panel(0, -26 + i * 4, 43, 2, '#75cdda', 1.6);
        for (const sign of signs) box(sign * 54, -2, 0, 4, 6, 78, '#204963');
      }
      break;
    case 'camera':
      if (k === 'body') {
        for (const s of signs) box(0, back, s * 70, 289, 8, 27, nickel, 4);
        box(0, back, 0, 224, 9, 110, iron, 5);
        box(0, back - 5, 0, 210, 6, 103, tyre, 4);
        box(78, back - 5, -63, 53, 20, 30, tyre, 5);
        box(78, back - 16, -63, 39, 6, 20, nickel, 3);
        box(78, back - 20, -63, 31, 4, 15, blue, 2);
        box(-54, back - 9, 3, 73, 5, 46, wood, 4);
        box(-54, back - 12, 3, 62, 3, 34, cream);
        for (let i = 0; i < 5; i++) box(-127, back + 1, i * 21 - 42, 9, 11, 18, nickel);
        for (const s of signs) {
          box(s * 150, 7, -38, 9, 19, 18, nickel);
          ring(s * 157, 7, -38, 9, 2, brass);
        }
        cyl(0, 6, 87, 10, 5, nickel, 'z');
        cyl(0, 6, 90, 6, 2, tyre, 'z');
      }
      if (k === 'shutter') {
        ring(0, -1, 0, 36, 2, brass);
        for (let i = 0; i < 7; i++) {
          const a = (i * pi * 2) / 7;
          add(
            new THREE.BoxGeometry(28, 2, 16)
              .rotateY(a + 0.5)
              .translate(24 * Math.sin(a), -1, 24 * Math.cos(a)),
            iron,
          );
        }
      }
      break;
    case 'walkman':
      if (k === 'shell') {
        cyl(88, 0, -135, 9, 12, nickel, 'z');
        cyl(88, 0, -142, 6, 4, tyre, 'z');
        box(-100, 0, -35, 5, 18, 61, iron);
        box(-103, 0, -48, 7, 13, 24, tyre);
        edge(-1, 63, 8, 62);
      }
      if (k === 'motor') {
        pinion(-13, 26, 15);
        pinion(11, 26, 10);
        spool(0, -26, 19);
      }
      if (k === 'clip') {
        for (const s of signs) box(25 * s, t, 0, 5, 9, 133, nickel);
        cyl(0, t, -65, 6, 56, iron, 'x');
      }
      break;
    case 'remote':
      if (k === 'back')
        for (const s of signs) for (let i = 0; i < 8; i++) box(s * 43, t - 2, -48 + i * 6, 9, 7, 3, iron);
      if (k === 'window')
        for (const s of signs) {
          cyl(s * 13, 17, -7, 6, 9, iron, 'z');
          cyl(s * 13, 17, -11, 5, 4, '#9e3044', 'z');
        }
      if (k === 'membrane')
        for (const s of signs) for (let i = -4; i <= 4; i++) cyl(s * 21, -0.6, 23 * i, 6, 2, tyre);
      break;
    case 'lamp':
      if (k === 'base') {
        box(0, back, 0, 89, 7, 32, wood, 3);
        box(0, back - 4, 0, 39, 5, 18, brass);
        box(0, back - 7, 0, 26, 5, 10, iron);
        box(0, back - 10, 0, 17, 3, 3, nickel);
        for (const s of signs) {
          cyl(s * 40, back - 4, 0, 3, 6, brass);
          box(s * 42, 29, 30, 25, 78, 5, tyre);
        }
      }
      if (k === 'board') sockets(0, 0, 2, 14);
      break;
    case 'phone':
      if (k === 'chassis') {
        for (const z of [-67, -39]) box(-63, 0, z, 5, 13, 23, nickel, 2);
        box(0, 0, 145, 42, 14, 6, iron);
        for (let i = -3; i <= 3; i++) box(i * 5, 0, 149, 3, 7, 3, brass, 0);
      }
      if (k === 'bcover') {
        panel(0, 94, 42, 9, iron);
        for (let i = 0; i < 3; i++) panel(0, 64 + i * 6, 39 - i * 6, 3, '#a34c55', 2);
      }
      if (k === 'antenna') for (let j = -3; j <= 3; j++) panel(j * 12, 0, 9, 19, copper, 1.4);
      break;
    case 'kettle':
      if (k === 'base') {
        cyl(0, -1, 0, 71, 3, nickel);
        for (const r of [16, 30, 65]) ring(0, -1, 0, r, 3, iron);
        cyl(0, -3, 0, 11, 6, tyre);
        for (const f of [0, 2, 4]) cyl(54 * Math.sin(f), -3, 54 * Math.cos(f), 8, 8, tyre);
      }
      if (k === 'body') {
        for (const y of [5, 65]) ring(0, y, 0, 65, 2, nickel);
        box(0, 36, 65, 18, 47, 6, blue, 3);
        for (let j = 0; j < 5; j++) box(0, 20 + 8 * j, 69, 10, 2, 2, cream, 0);
      }
      if (k === 'plate') ring(0, -1, 0, 31, 2, copper);
      break;
    case 'headphones':
      if (k === 'headband') {
        for (let i = 0; i < 28; i++) {
          const f = ((i + 0.5) * pi) / 28;
          add(
            new RoundedBoxGeometry(12, 9, 28, 1, 3)
              .rotateY(f)
              .translate(96 * Math.cos(f), 0, -95 * Math.sin(f)),
            wood,
          );
        }
      }
      if (k === 'coverL' || k === 'coverR') {
        ring(0, t, 0, 23, 2, brass);
        ring(0, t, 0, 18, 1, iron);
      }
      if (k === 'driverL' || k === 'driverR') {
        cyl(0, -2, 0, 18, 5, iron);
        ring(0, -5, 0, 14, 1.8, copper);
        cyl(0, -5, 0, 10, 3, nickel);
      }
      break;
    case 'watch':
      if (k === 'strapT') {
        box(0, -2, -40, 49, 8, 6, nickel);
        for (const s of signs) box(22 * s, 0, -32, 5, 8, 22, nickel);
        box(0, 5, -32, 4, 5, 22, nickel);
      }
      if (k === 'strapB') for (let j = 0; j < 8; j++) cyl(0, -0.3, 39 - 10 * j, 3, 1.6, iron);
      if (k === 'back') {
        ring(0, t, 0, 28, 2, nickel);
        for (const s of signs) for (const j of signs) cyl(s * 9, t + 1, 9 * j, 4, 4, blue);
      }
      if (k === 'board') for (const s of signs) box(s * 14, -1, 0, 5, 3, 30, copper);
      break;
    case 'fan':
      if (k === 'housing') {
        for (const r of [36, 54, 72, 91, 105]) ring(0, back, -24, r, 2.4, iron);
        for (let i = 0; i < 28; i++) {
          const a = (i * pi) / 14;
          bar(
            [31 * Math.cos(a), back - 5, -24 + 31 * Math.sin(a)],
            [102 * Math.cos(a), back, -24 + 102 * Math.sin(a)],
            1.65,
            nickel,
          );
        }
        cyl(0, back - 12, -24, 41, 28, '#50847a', 'y', 46);
        cyl(0, back - 27, -24, 32, 6, iron);
        for (let i = -3; i <= 3; i++) box(0, back - 31, -24 + i * 6, 47 - Math.abs(i) * 4, 3, 3, nickel);
        box(0, back - 1, 78, 37, 17, 80, '#50847a', 6);
        box(0, back - 2, 119, 133, 9, 24, iron, 4);
      }
      if (k === 'motor') spool(0, 0, 23);
      break;
    case 'keyboard':
      if (k === 'case') {
        box(0, back, 0, 257, 6, 90, wood, 4);
        for (const s of signs) {
          box(s * 97, back - 5, -37, 58, 8, 15, tyre);
          box(s * 105, back - 4, 36, 38, 6, 10, tyre);
        }
        box(0, back - 4, 0, 67, 5, 25, brass);
        box(0, back - 7, 0, 56, 3, 17, wood);
        box(96, 8, -62, 26, 14, 6, tyre);
        box(96, 8, -66, 18, 5, 3, nickel);
      }
      if (k === 'usb') sockets(0, -7, 1, 17);
      if (k === 'space') for (const x of [-44, 0, 44]) cyl(x, -2, 0, 5, 6, cream);
      break;
    case 'gamepad':
      if (k === 'kit_touchpad') {
        for (const sign of signs) panel(sign * 30, 0, 7, 28, '#f8b64a', 2);
      }
      if (k === 'bottom')
        for (const s of signs)
          for (let i = 0; i < 6; i++) box(s * (107 - i * 2), t - 1, 10 + i * 6, 21, 5, 3, iron);
      if (k.startsWith('rumble')) {
        cyl(0, t / 2, 0, 4, 55, nickel, 'x');
        cyl(21, t / 2, 0, 8, 6, iron, 'x');
      }
      if (k === 'cable') for (let i = 0; i < 5; i++) cyl(0, 6, -29 + i * 5, 9, 3, tyre, 'z');
      break;
    case 'toaster':
      if (k === 'chassis') {
        box(0, back, 0, 227, 8, 147, iron, 6);
        for (const s of signs) {
          box(0, 11, 77 * s, 206, 115, 9, '#de9293', 4);
          box(0, 56, 82 * s, 202, 6, 3, nickel);
          for (const j of signs) box(s * 91, back - 5, j * 57, 24, 12, 18, tyre);
        }
        for (let i = -5; i <= 5; i++) box(i * 14, back - 5, 0, 7, 3, 70, tyre);
      }
      if (k === 'timer') pinion(0, 28, 12);
      break;
    case 'calculator':
      if (k === 'back') {
        panel(0, 82, 117, 26, iron, 3);
        panel(0, 82, 104, 17, tyre, 4);
        for (const s of signs) cyl(s * 48, t + 4, 82, 3, 4, nickel);
      }
      if (k === 'solar') for (let j = -2; j <= 2; j++) box(14 * j, -1, 0, 2, 3, 16, copper);
      if (k === 'coin') ring(0, -1, 0, 13, 1.8, nickel);
      break;
    case 'clock':
      if (k === 'bellL' || k === 'bellR') {
        cyl(0, -7, 0, 29, 18, nickel, 'y', 32);
        cyl(0, -17, 0, 25, 6, nickel, 'y', 29);
        ring(0, -17, 0, 24, 1.5, brass);
        cyl(0, -21, 0, 6, 5, iron);
      }
      if (k === 'movement') {
        pinion(-19, -14, 17);
        pinion(10, -14, 13);
        pinion(28, 3, 11);
      }
      if (k === 'key') for (const s of signs) ring(s * 16, t + 1, 0, 8, 2.4, brass);
      break;
    case 'toothbrush':
      if (k === 'shell') {
        trough(-34, 21, 135, '#b7d6d2');
        for (let i = 0; i < 11; i++) trough(-82 + i * 8, 22, 2, enamel);
      }
      if (k === 'head') {
        box(36, 0, 0, 34, 9, 17, '#a1cace', 4);
        for (let i = 0; i < 5; i++) box(24 + 6 * i, -5, 0, 3, 3, 13, blue);
      }
      if (k === 'motor') cyl(25, t / 2, 0, 4, 15, nickel, 'x');
      break;
    case 'musicbox':
      if (k === 'box') {
        box(0, back, 0, 230, 7, 167, wood, 6);
        box(0, back - 4, 0, 210, 4, 147, brass);
        box(0, back - 7, 0, 203, 4, 140, '#62382d');
        for (const s of signs) {
          for (const j of signs) cyl(s * 96, back - 9, j * 63, 8, 9, brass);
          cyl(s * 64, 43, -87, 6, 43, brass, 'x');
        }
        ring(-46, back - 9, 48, 16, 2, brass);
        cyl(-46, back - 12, 48, 5, 9, brass);
        box(-46, back - 18, 48, 36, 6, 11, brass);
        box(0, 38, 88, 35, 26, 6, brass);
        box(0, 37, 92, 15, 12, 5, iron);
      }
      if (k === 'spring') pinion(-22, 0, 17);
      break;
    case 'flashlight':
      if (k === 'shell') {
        trough(-32, 24, 167, '#455130');
        for (let j = 0; j < 13; j++) trough(-103 + j * 11, 25, 3, iron);
      }
      if (k === 'cap') {
        cyl(-12, 18, 0, 19, 6, iron, 'x');
        cyl(-16, 18, 0, 13, 5, tyre, 'x');
      }
      if (k === 'led') {
        cyl(0, -2, 0, 13, 5, copper);
        for (let i = -2; i <= 2; i++) box(i * 5, -5, 0, 2, 5, 18, brass);
      }
      break;
    case 'radio':
      if (k === 'back') {
        for (const s of signs) ring(s * 94, t, 26, 38, 2, iron);
        for (let i = 0; i < 3; i++) jack(-42 + i * 18, -26, 6);
      }
      if (k === 'shell') for (const s of signs) edge(s, 28, 7, 68);
      if (k.startsWith('spk')) {
        cyl(0, -2, 0, 22, 7, iron);
        ring(0, -6, 0, 17, 2, copper);
      }
      break;
  }

  // Deep chassis: functional rear panels and the corresponding service assemblies.
  const shell = k === 'shell',
    core = k === 'core',
    front = (n: number) => k === 'front' + n;
  const baseY = -(p.bay || 0) / 2;
  const feet = (a: number, b: number, deep: number) => {
    for (const s of signs) box(s * a, baseY, b, 24, deep, 13, tyre, 4);
  };
  function grille(x: number, z: number, r: number, y = t) {
    cyl(x, y, z, r, 4, tyre);
    ring(x, y + 3, z, r - 1, 2, nickel);
    for (let i = -4; i <= 4; i++)
      box(x, y + 3, z + i * r * 0.18, 1.9 * Math.sqrt(r * r - (i * r * 0.18) ** 2), 3, 2, iron, 0.6);
  }
  function heatsink(n: number) {
    for (let i = 0; i < n; i++)
      panel(((i - (n - 1) / 2) * w * 0.74) / n, 0, (w * 0.36) / n, h * 0.64, nickel, 4);
  }
  switch (d) {
    case 'doorbell':
      if (rear) {
        panel(0, -45, 72, 109, iron, 5);
        panel(0, -60, 58, 52, tyre, 7);
        for (const s of signs) {
          cyl(15 * s, t + 8, -62, 10, 6, brass);
          panel(15 * s, -62, 12, 3, iron, 2, t + 11);
          panel(s * 30, -22, 10, 22, nickel, 7);
        }
        slots(0, 5, 52, 19, 4);
      }
      if (shell) for (const s of signs) box(s * 62, -5, -44, 5, 31, 82, iron, 2);
      if (core) speaker(0, 0, 23);
      break;
    case 'pixelspeaker':
      if (rear) {
        grille(0, -52, 41);
        sockets(-20, 44, 2, 24);
        jack(26, 44, 11);
        slots(0, 79, 88, 14, 3);
      }
      if (shell) {
        feet(62, 112, 85);
        for (const s of signs) edge(s, -18, 8, 65);
      }
      if (k === 'bay0') speaker(0, 0, 30);
      if (core) {
        cyl(0, -2, 0, 20, 6, iron);
        ring(0, -6, 0, 16, 2, copper);
      }
      break;
    case 'petegg':
      if (shell) {
        ring(0, 0, -125, 14, 5, brass);
        box(0, 0, -116, 28, 14, 14, '#c1a3d9', 5);
      }
      if (rear) {
        for (let i = -2; i <= 2; i++)
          for (let j = -2; j <= 2; j++) if (i * i + j * j < 7) cyl(i * 12, t, -36 + j * 12, 4, 4, iron);
        ring(0, t, -36, 37, 2, '#efe1fc');
        jack(47, 11, 5);
      }
      if (core) {
        cyl(0, -1, 0, 24, 4, nickel);
        panel(0, 0, 10, 51, brass, 2);
      }
      break;
    case 'router':
      if (rear) {
        sockets(-19, 5, 4, 36);
        sockets(77, 5, 1, 36);
        jack(-109, 5, 10);
        slots(0, -37, 173, 19, 24, t, true);
        for (let i = 0; i < 5; i++) box(-73 + i * 36, t + 2, 31, 9, 4, 4, i === 4 ? brass : led);
      }
      if (shell) {
        for (const s of signs) edge(s, 0, 9, 62);
        box(0, -11, 72, 182, 21, 5, iron);
      }
      if (p.hardware === 'antenna') {
        cyl(0, -3, high - 11, 9, 13, iron);
        box(0, -2, 0, w * 0.69, 6, h * 0.86, tyre, 3);
      }
      if (core) sockets(0, 2, 2, 28);
      if (k === 'bay0') heatsink(10);
      break;
    case 'steamiron':
      if (rear) {
        // Steam channels follow the changing width of the pointed sole.
        for (const s of signs) {
          for (let i = 0; i < 11; i++) {
            const x = s * (24 + 32 * Math.sin(i * 0.19)),
              z = -84 + i * 18;
            cyl(x, t, z, 4.6, 3, iron);
            ring(x, t + 1, z, 4.6, 0.9, nickel);
          }
          bar([s * 7, t, -102], [s * 33, t, -25], 2, nickel);
          bar([s * 33, t, -25], [s * 39, t, 86], 2, nickel);
        }
        panel(0, 78, 48, 12, nickel);
      }
      if (shell) {
        cyl(0, -16, 146, 13, 31, tyre, 'z', 9);
        for (let i = 0; i < 5; i++) cyl(0, -16, 144 + i * 4, 12, 2, iron, 'z');
      }
      if (front(1)) for (const s of signs) box(s * 20, t * 0.45, 9, 7, t, 115, iron, 3);
      if (core) {
        spool(0, 0, 19);
        for (const s of signs) panel(s * 24, 0, 5, 31, brass);
      }
      if (k === 'bay0') for (const s of signs) cyl(s * 31, t, 0, 6, 21, brass, 'x');
      break;
    case 'shaver':
      if (front(0))
        for (const [x, z] of [
          [-37, -26],
          [37, -26],
          [0, 31],
        ]) {
          cyl(x, -8, z, 32, 21, iron);
          cyl(x, -19, z, 26, 9, tyre);
          ring(x, -24, z, 21, 2, nickel);
          cyl(x, -24, z, 14, 6, iron);
        }
      if (rear) {
        for (let i = 0; i < 8; i++) panel(0, -48 + i * 7, 56 - i, 4, tyre, 3);
        panel(0, -72, 56, 20, nickel);
        slots(0, -72, 48, 16, 12, t + 4, true);
      }
      if (shell) {
        box(0, -8, 127, 42, 22, 5, tyre);
        for (const s of signs) cyl(s * 10, -8, 132, 4, 9, nickel, 'z');
      }
      if (core) {
        pinion(0, -9, 13);
        for (const s of signs) pinion(s * 16, 8, 11);
      }
      break;
    case 'projector':
      if (shell) {
        for (const s of signs) edge(s, 0, 13, 91);
        feet(86, 82, 74);
      }
      if (rear) {
        grille(-72, 0, 38);
        sockets(39, -17, 3, 39);
        jack(4, 27, 10);
        jack(34, 27);
        panel(79, 26, 33, 21, tyre);
        panel(79, 26, 22, 10, red, 7);
      }
      if (core) heatsink(11);
      if (front(0)) for (const r of [42, 51]) ring(0, -0.4, 0, r, 2, iron);
      break;
    case 'laptop':
      if (rear) {
        pads(93, 49);
        slots(-56, -18, 79, 27, 13, t, true);
        slots(56, -18, 79, 27, 13, t, true);
        panel(0, 29, 173, 26, iron, 2);
      }
      if (front(0)) {
        box(0, -1, 0, 230, 5, 110, '#475976', 2);
        for (const s of signs) box(s * 8, -5, 0, 11, 4, 23, s === 1 ? nickel : led, 2);
        for (const s of signs) cyl(s * 80, 0, 55, 7, 48, iron, 'x');
      }
      if (shell)
        for (const s of signs)
          for (const z of [-22, 12]) {
            box(s * 127, -12, z, 6, 11, 24, tyre);
            box(s * 130, -10, z, 3, 3, 19, nickel);
          }
      if (core || k === 'bay0') {
        cyl(0, -2, 0, 13, 4, iron);
        ring(0, -4, 0, 11, 2, copper);
      }
      break;
    case 'gramophone':
      if (shell) {
        for (const z of [-98, 98]) box(0, baseY, z, 258, 121, 12, wood, 5);
        for (const s of signs) {
          box(s * 120, baseY, 0, 9, 102, 183, wood, 4);
          box(s * 125, baseY, 0, 4, 82, 156, brass);
          box(s * 127, baseY, 0, 4, 78, 151, '#593629');
        }
        feet(88, 108, 85);
      }
      if (rear) {
        for (const s of signs) {
          box(s * 85, t, 0, 14, 7, 148, wood);
          for (const j of signs) cyl(s * 85, t + 4, 68 * j, 5, 4, brass);
        }
        slots(0, 67, 101, 25, 4);
      }
      if (k === 'kit_fret') {
        for (let j = -4; j <= 4; j++) panel(j * 11, 0, 6, 78, wood, 4);
        ring(0, t + 4, 0, 32, 2, brass);
      }
      if (core) pinion(0, 0, 23);
      break;
    case 'robovac':
      if (rear) {
        for (const s of signs) {
          box(s * 87, t, -5, 31, 11, 76, iron, 5);
          for (let i = -4; i <= 4; i++) box(s * 87, t + 6, i * 8, 25, 6, 5, tyre);
          panel(s * 34, -83, 16, 29, brass);
        }
        cyl(0, t, -79, 17, 9, iron);
        cyl(0, t + 6, -79, 10, 23, tyre, 'x');
        panel(0, 68, 118, 32, tyre);
        cyl(0, t + 4, 68, 10, 108, copper, 'x');
        for (let i = -6; i <= 6; i++) cyl(i * 8, t + 5, 68, 11, 3, iron, 'x');
      }
      if (shell) {
        ring(0, -6, 0, 125, 4, tyre);
        ring(0, -17, 0, 125, 2, nickel);
      }
      if (core) grille(0, 0, 21);
      break;

    case 'tealtv':
      if (rear) {
        // Stepped CRT neck and shield sit behind the picture tube.
        box(26, t + 6, 0, 147, 21, 116, iron, 9);
        box(26, t + 22, 0, 118, 21, 94, tyre, 10);
        box(26, t + 34, 0, 87, 12, 72, iron, 6);
        slots(26, 0, 66, 49, 9, t + 40, true);
        for (let i = -1; i <= 1; i++) jack(-88, i * 26, 8);
        slots(-63, 0, 15, 92, 10);
      }
      if (shell) {
        for (const s of signs) {
          edge(s, -8, 9, 71);
          box(s * 90, -37, 96, 45, 92, 22, iron, 4);
        }
      }
      if (front(5)) cyl(0, -2, 0, 5, 85, nickel, 'z', 6);
      if (core) {
        panel(0, 0, 47, 40, nickel);
        jack(0, 0, 12, t + 4);
      }
      if (k === 'bay0') spool(0, 0, 23);
      break;
    case 'microwave':
      if (rear) {
        panel(22, 0, 123, 103, iron, 6);
        grille(22, 0, 42, t + 6);
        slots(-81, 0, 45, 77, 9);
        panel(104, 14, 24, 34, tyre);
        cyl(104, t + 6, 14, 9, 8, iron);
      }
      if (shell) {
        edge(-1, -8, 13, 103);
        feet(97, 85, 82);
        box(149, -14, 5, 6, 72, 105, '#aa4036', 3);
      }
      if (front(2)) for (const s of signs) box(0, -5, s * 42, 16, 14, 21, nickel, 3);
      if (core) {
        panel(0, 0, 55, 51, iron);
        for (const s of signs) for (let i = -4; i <= 4; i++) box(14 * s, t + 6, i * 4, 19, 8, 3, copper);
      }
      break;
    case 'ricecooker':
      if (shell) {
        for (const s of signs) {
          box(s * 122, -10, 0, 14, 54, 60, iron, 6);
          box(s * 134, -10, 0, 16, 73, 25, wood, 7);
        }
      }
      if (rear) {
        grille(0, -55, 42);
        panel(0, 56, 83, 40, iron, 8);
        panel(0, 56, 57, 26, tyre, 10);
        for (const s of signs) {
          cyl(s * 13, t + 11, 56, 4, 6, nickel);
          box(s * 75, t + 2, 20, 18, 9, 60, tyre, 4);
        }
      }
      if (front(2)) for (const s of signs) box(s * 49, -9, 0, 19, 25, 22, iron, 4);
      if (core) spool(0, 0, 27);
      break;
    case 'redespresso':
      if (rear) {
        box(0, t + 11, -10, 117, 28, 189, '#396276', 8);
        box(0, t + 24, -7, 97, 11, 164, '#6ea5ac', 6);
        box(0, t + 15, -100, 130, 39, 15, iron, 5);
        box(0, t + 18, 83, 133, 41, 21, iron, 4);
        for (let i = 0; i < 8; i++) box(26, t + 30, 54 - i * 17, i % 2 ? 11 : 23, 3, 3, cream, 0);
        box(-26, t + 31, 0, 12, 8, 128, nickel, 3);
        jack(-32, 106, 9);
      }
      if (shell) {
        feet(64, 132, 84);
        for (const s of signs) edge(s, 58, 5, 31);
      }
      if (front(2)) cyl(0, t - 6, 34, 9, 24, nickel, 'z');
      if (core) {
        cyl(0, t, 0, 13, 57, nickel, 'x');
        for (const s of signs) cyl(29 * s, t, 0, 7, 14, brass, 'x');
      }
      break;
    case 'aircon':
      if (rear) {
        for (const s of signs) {
          panel(0, s * 41, 202, 9, nickel, 5);
          panel(s * 97, 0, 9, 88, nickel, 6);
          for (const f of signs) cyl(s * 97, t + 6, f * 40, 4, 4, iron);
        }
        for (let i = 0; i < 2; i++) {
          bar([-50, t + 2, 15 + i * 11], [-139, t + 2, 15 + i * 11], 4, i ? copper : cream);
          cyl(-137, t + 3, 15 + i * 11, 6, 9, brass, 'x');
        }
      }
      if (shell) for (let i = -12; i <= 12; i++) box(i * 9, -10, -66, 4, 41, 6, iron);
      if (k === 'bay0') {
        heatsink(8);
        for (const s of signs) cyl(s * 24, t + 3, 0, 3, 58, copper, 'z');
      }
      if (core) pinion(0, 0, 23);
      break;
    case 'synth':
      if (rear) {
        pads(108, 58);
        for (let i = 0; i < 3; i++) {
          const x = -97 + i * 36;
          jack(x, -19, 13);
          for (let j = -2; j <= 2; j++)
            cyl(x + 6 * Math.sin(j), t + 4, -19 + 6 * Math.cos(j), 1.6, 2, nickel);
        }
        sockets(36, -19, 2, 27);
        jack(99, -19, 10);
        slots(0, 28, 171, 19, 24, t, true);
      }
      if (shell) for (const s of signs) box(s * 156, baseY, 0, 10, 51, 157, wood, 4);
      if (core)
        for (let i = -1; i <= 1; i++) {
          cyl(i * 21, t, 0, 8, 7, iron);
          cyl(i * 21, t + 5, 0, 4, 9, nickel);
        }
      if (k === 'bay2') jack(0, 0, 12);
      break;
    case 'reelrecorder':
      if (rear) {
        for (const s of signs) {
          grille(58 * s, -71, 25);
          panel(s * 85, 0, 13, 86, iron, 8);
          for (let i = -1; i <= 1; i++) jack(s * 85, i * 25, 6, t + 8);
        }
        sockets(0, 72, 3, 31);
      }
      if (shell) {
        edge(1, 0, 11, 105);
        feet(78, 117, 59);
      }
      if (front(0) || front(1)) {
        cyl(0, -2, 0, 30, 6, iron);
        ring(0, -5, 0, 28, 2, copper);
      }
      if (k === 'bay0') pinion(0, 0, 17);
      if (core) {
        panel(0, 0, 42, 27, nickel);
        for (const s of signs) panel(s * 6, 0, 5, 24, tyre, 6);
      }
      break;
    case 'gpu':
      if (rear) {
        panel(0, 0, 78, 76, tyre, 4);
        panel(0, 0, 60, 60, nickel, 5);
        panel(0, 0, 42, 42, iron, 7);
        for (const s of signs) {
          for (const j of signs) cyl(32 * s, t + 5, 32 * j, 4, 5, nickel);
          slots(88 * s, 0, 66, 53, 9, t, true);
        }
      }
      if (shell) {
        box(-155, baseY, 0, 10, 64, 134, nickel);
        for (let i = -1; i <= 1; i++) box(-161, baseY, i * 33, 6, 24, 21, tyre);
        for (const s of signs) cyl(0, baseY + 9 * s, -62, 4, 223, copper, 'x');
      }
      if (k === 'bay0') sockets(0, 0, 3, 18);
      if (core) sockets(0, 0, 2, 25);
      break;
    case 'creamtypewriter':
      if (front(0)) {
        cyl(0, 0, 0, 15, 276, tyre, 'x');
        for (const s of signs) {
          cyl(s * 142, 0, 0, 9, 22, nickel, 'x');
          cyl(s * 155, 0, 0, 19, 13, iron, 'x');
          cyl(s * 162, 0, 0, 12, 4, brass, 'x');
        }
      }
      if (rear) {
        pads(86, 74);
        for (const s of signs) {
          bar([s * 78, t, 60], [s * 25, t, 8], 3, iron);
          panel(0, 34 * s, 185, 6, iron);
        }
        cyl(0, t + 3, 52, 16, 8, brass);
        cyl(0, t + 8, 52, 5, 5, iron);
        slots(0, -55, 101, 22, 6);
      }
      if (shell) for (const s of signs) box(s * 98, -4, -99, 16, 78, 21, iron, 5);
      if (k === 'bay0') {
        cyl(0, t + 5, 0, 32, 15, brass, 'y', 15);
        cyl(0, t + 14, 0, 6, 6, nickel);
      }
      if (core) pinion(0, 0, 23);
      break;
    case 'miniarcade':
      if (shell) {
        box(0, -18, 136, 180, 156, 18, tyre, 6);
        for (const s of signs) {
          box(s * 86, -16, 0, 16, 118, 235, '#814f94', 4);
          cyl(s * 95, -14, -22, 31, 6, brass, 'x');
          cyl(s * 99, -14, -22, 24, 5, '#472e61', 'x');
          box(s * 95, 39, 58, 20, 52, 53, iron, 4);
        }
      }
      if (k === 'kit_grille') grille(0, 0, 29, t + 1);
      if (k === 'kit_kick') {
        panel(0, 0, 65, 40, tyre, 6);
        sockets(0, 0, 1, 26, t + 6);
        jack(51, 0);
      }
      if (core) sockets(0, 0, 2, 24);
      break;

    case 'stickercamcorder':
      if (shell) {
        for (const s of signs) box(s * 53, baseY, -83, 19, 58, 17, iron);
        box(0, -17, -93, 129, 32, 16, tyre, 6);
        box(0, 11, -86, 118, 46, 16, iron, 4);
        for (let i = -3; i <= 3; i++) box(i * 12, -17, -101, 5, 29, 3, iron);
      }
      if (rear) {
        panel(-39, 0, 72, 97, iron, 10);
        panel(-39, 0, 62, 88, tyre, 17);
        for (let j = 0; j < 4; j++) panel(-39, -29 + 8 * j, 44, 3, iron, 19);
        panel(-39, 29, 32, 9, nickel, 19);
        jack(12, -39, 6);
      }
      if (front(4)) cyl(0, -16, 0, 14, 39, iron);
      if (front(0)) {
        cyl(0, -16, 0, 51, 37, iron);
        cyl(0, -35, 0, 44, 8, tyre);
        ring(0, -40, 0, 37, 3, nickel);
      }
      if (core) for (const s of signs) cyl(12 * s, t + 2, 0, 7, 6, nickel);
      break;
    case 'djcontroller':
      if (rear) {
        pads(111, 64);
        for (let i = 0; i < 6; i++) jack(-99 + i * 23, -42, 7);
        slots(-65, 37, 103, 28, 14, t, true);
      }
      if (k === 'kit_panel') {
        sockets(0, -14, 3, 28);
        for (let j = -1; j <= 1; j++) jack(25 * j, 17, 8);
      }
      if (shell) for (const s of signs) box(s * 154, baseY, 0, 13, 51, 147, tyre, 5);
      if (k === 'bay0' || k === 'bay2') {
        cyl(0, t, 0, 24, 6, iron);
        ring(0, t + 4, 0, 21, 2, copper);
        cyl(0, t + 6, 0, 6, 9, nickel);
      }
      if (core) sockets(0, 0, 2, 23);
      break;
    case 'pinball':
      if (shell) {
        for (const s of signs) {
          box(88 * s, -2, 0, 12, 118, 244, iron, 4);
          box(s * 94, baseY, 0, 3, 9, 204, brass);
        }
      }
      if (rear) {
        for (const s of signs) {
          for (const j of signs) {
            box(s * 56, t + 9, j * 99, 22, 23, 30, iron, 4);
            cyl(s * 56, t + 29, j * 99, 8, 22, nickel);
            cyl(s * 56, t + 41, j * 99, 12, 6, tyre);
          }
          bar([s * 34, t + 2, 75], [s * 13, t + 2, 49], 4, brass);
          cyl(s * 34, t + 2, 75, 8, 7, iron);
        }
        slots(0, -69, 92, 28, 6);
      }
      if (front(9)) box(0, -19, 0, 164, 42, 13, iron, 3);
      if (k === 'kit_backbox') grille(0, 0, 31, t + 2);
      if (front(4) || front(5)) cyl(front(4) ? -14 : 14, -3, 0, 6, 8, nickel);
      if (core) {
        cyl(0, t, 0, 7, 62, nickel, 'x');
        for (let i = -6; i <= 6; i++) cyl(i * 3, t, 0, 13, 2.7, copper, 'x');
      }
      break;
    case 'gamingpc':
      if (rear) {
        grille(-32, -76, 38);
        sockets(43, -68, 2, 29);
        sockets(43, -37, 2, 29);
        for (let i = 0; i < 5; i++) {
          panel(-22, -20 + i * 12, 93, 9, iron, 3);
          slots(-22, -20 + i * 12, 70, 6, 9, t + 3, true);
        }
        grille(-29, 79, 32);
        panel(39, 73, 37, 36, tyre);
        panel(39, 73, 19, 22, red, 7);
      }
      if (shell) {
        edge(1, 0, 22, 193);
        feet(72, 140, 108);
        for (const s of signs) {
          box(s * 103, 58, 0, 9, 36, 268, iron, 2);
          box(0, 58, s * 133, 207, 36, 8, iron, 2);
          cyl(94 * s, 60, -125, 7, 30, nickel);
        }
      }
      if (core) {
        sockets(0, -12, 2, 25);
        for (let i = -2; i <= 2; i++) panel(i * 9, 14, 5, 21, nickel);
      }
      if (front(4)) for (const s of signs) ring(17 * s, -2, 0, 12, 1.5, copper);
      break;
    case 'drone':
      if (front(0) || front(1)) {
        const s = front(0) ? -1 : 1;
        for (const j of signs) {
          bar([-26 * s, -5, 26 * j], [20 * s, -5, 84 * j], 7, iron);
          bar([-13 * s, -11, 52 * j], [20 * s, -11, 84 * j], 3, nickel);
          cyl(s * 20, -3, j * 84, 18, 28, iron);
          cyl(s * 20, -18, j * 84, 12, 6, copper);
        }
        bar([-9 * s, -8, 50], [-9 * s, -51, 45], 4, tyre);
        bar([-9 * s, -8, -50], [-9 * s, -51, -45], 4, tyre);
        bar([-9 * s, -51, -55], [-9 * s, -51, 55], 5, iron);
      }
      if (rear) {
        for (const s of signs) {
          cyl(16 * s, t + 2, -27, 12, 6, iron);
          cyl(16 * s, t + 6, -27, 9, 4, blue);
          ring(16 * s, t + 9, -27, 7, 1.5, nickel);
        }
        slots(0, -51, 42, 9, 6, t, true);
      }
      if (core) for (let j = -2; j <= 2; j++) panel(j * 6, 13, 4, 7, brass);
      break;
    case 'robotarm':
      if (front(1)) {
        for (const s of signs) {
          box(s * 22, -13, -25, 13, 31, 108, brass, 4);
          bar([s * 17, -31, -67], [s * 17, -31, 14], 4, nickel);
        }
        cyl(0, -11, -67, 29, 31, iron);
        cyl(0, -28, -67, 19, 8, brass);
        cyl(0, -33, -67, 11, 6, nickel);
      }
      if (front(2)) {
        for (const s of signs) {
          box(0, -11, s * 16, 137, 28, 11, brass, 3);
          bar([-53, -27, s * 12], [55, -27, s * 12], 3, iron);
        }
        cyl(59, -10, 0, 22, 29, iron);
        cyl(59, -26, 0, 13, 9, nickel);
      }
      if (front(5)) box(9, 9, 0, 22, 24, 52, iron, 5);
      if (front(8)) {
        cyl(0, -22, 0, 12, 48, iron);
        box(0, -36, 0, 27, 18, 28, brass, 4);
      }
      if (k === 'bay0' || k === 'bay2') pinion(0, 0, 11);
      if (core) sockets(0, 0, 1, 23);
      if (shell) feet(47, 65, 78);
      break;
    case 'microscope':
      if (front(0)) {
        box(0, -41, 0, 211, 94, 34, '#93afad', 6);
        for (const s of signs) box(s * 77, -37, 19, 48, 75, 11, iron, 4);
      }
      if (front(4)) {
        cyl(0, -4, 0, 29, 117, iron, 'z');
        for (const z of [-43, -21, 27, 43]) cyl(0, -4, z, 31, 6, nickel, 'z');
      }
      if (front(5)) {
        cyl(0, -19, 0, 30, 43, tyre);
        cyl(0, -42, 0, 21, 9, blue);
        ring(0, -47, 0, 17, 2, nickel);
      }
      if (front(2)) box(0, -14, 0, 198, 31, 24, iron, 4);
      if (k === 'kit_drawer') {
        cyl(0, t, 0, 31, 11, iron);
        cyl(0, t + 6, 0, 22, 5, nickel);
        cyl(0, t + 9, 0, 12, 6, tyre);
      }
      if (rear) {
        panel(0, 23, 30, 116, iron);
        for (let i = 0; i < 8; i++) panel(0, 10 + i * 6, 26, 3, brass, 6);
        jack(39, 65, 8);
      }
      if (core) {
        cyl(0, t, 0, 16, 7, iron);
        cyl(0, t + 5, 0, 6, 10, brass);
      }
      break;
    case 'marsrover':
      if (k === 'base0' || k === 'base1') {
        const s = k === 'base0' ? -1 : 1;
        for (const j of signs) {
          bar([12 * s, -5, 0], [18 * s, -38, j * 77], 6, iron);
          bar([12 * s, -6, j * 77], [18 * s, -38, j * 77], 6, brass);
        }
      }
      if (/^front[0-5]$/.test(k)) {
        for (let i = 0; i < 16; i++) {
          const a = (i * pi) / 8;
          add(
            new THREE.BoxGeometry(5, 22, 8).rotateY(-a).translate(29 * Math.cos(a), 5, 29 * Math.sin(a)),
            tyre,
          );
        }
        ring(0, -4, 0, 23, 3, iron);
      }
      if (rear) {
        for (const s of signs) {
          for (const j of signs) {
            bar([s * 42, t + 7, 0], [s * 103, t + 7, j * 74], 5, iron);
            bar([s * 103, t + 8, 0], [s * 103, t + 8, j * 74], 4, brass);
          }
          for (const z of [-77, 0, 77]) {
            bar([s * 77, t - 2, z], [s * 103, t + 6, z], 6, iron);
            cyl(s * 103, t + 9, z, 11, 8, iron);
            cyl(s * 103, t + 14, z, 6, 5, nickel);
          }
        }
        slots(0, -44, 79, 51, 9);
      }
      if (front(8)) {
        cyl(0, -17, 0, 23, 36, iron);
        cyl(0, -36, 0, 18, 6, nickel);
        cyl(0, -40, 0, 13, 4, blue);
      }
      if (k === 'bay0') pinion(0, 0, 16);
      if (core) for (const s of signs) panel(s * 10, 0, 12, 41, copper);
      break;
    case 'mixingdesk':
      if (rear) {
        for (let i = 0; i < 8; i++) {
          const x = -104 + i * 29.5;
          cyl(x, t + 1, -58, 12, 5, iron);
          ring(x, t + 4, -58, 10, 1, nickel);
          for (let j = 0; j < 3; j++)
            cyl(x + 5 * Math.sin(j * 2.094), t + 4, -58 + 5 * Math.cos(j * 2.094), 1.5, 3, brass);
          jack(x, -20);
          jack(x, 4);
        }
        sockets(-62, 49, 3, 29);
        slots(57, 49, 82, 30, 7);
      }
      if (front(6) || front(7)) {
        for (let i = -4; i <= 4; i++) box(0, -29, i * 25, 17, 63, 26, wood, 1.2);
      }
      if (core || k === 'bay2') sockets(0, 0, 2, Math.min(w, h) * 0.33);
      break;
  }
}
