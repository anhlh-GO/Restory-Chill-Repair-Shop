import { sculpt } from './sculpt';
import { THREE } from './stage';
import { outlineOf } from '../core/draw';
import type { PartDef } from '../content/device';

type MaterialFactory = (
  color: THREE.ColorRepresentation,
  kind?: string,
  extra?: THREE.MeshStandardMaterialParameters,
) => THREE.MeshStandardMaterial;
// Batch the teeth, pins and ridges of each finish into one draw per material.
// All positions are local to the removable part, including its tray pose.
export function hardware(group: THREE.Group, p: PartDef, top: number, material: MaterialFactory) {
  const { w, h, detail: k } = p;
  if (p.kind === 'screw') return;
  if (!p.appliance && !k && !p.bay && !p.bores && !p.hardware && !p.form && !p.sockets && !p.finish) return;
  const batches = new Map<string, { pos: number[]; norm: number[]; kind: string }>();
  function add(g: THREE.BufferGeometry, color: string, kind = 'metal') {
    if (!batches.has(color)) batches.set(color, { pos: [], norm: [], kind });
    const dst = batches.get(color)!,
      a = g.getAttribute('position'),
      n = g.getAttribute('normal'),
      ix = g.index;
    for (let i = 0; i < (ix?.count ?? a.count); i++) {
      const j = ix ? ix.getX(i) : i;
      dst.pos.push(a.getX(j), a.getY(j), a.getZ(j));
      dst.norm.push(n.getX(j), n.getY(j), n.getZ(j));
    }
    g.dispose();
  }
  const steel = '#becbd4',
    bronze = '#dc9054',
    gold = '#efbd69',
    black = '#252932',
    ink = '#404957';
  const r = Math.min(w, h) * 0.5;
  function block(
    x: number,
    z: number,
    width: number,
    height: number,
    rise: number,
    col: string,
    turn = 0,
    y = top,
  ) {
    add(
      new THREE.BoxGeometry(width, rise + 0.35, height).rotateY(turn).translate(x, y + rise / 2 - 0.17, z),
      col,
      col === black ? 'plastic' : 'metal',
    );
  }
  function rim(rad: number, tube: number, y: number, col: string, kind = 'metal') {
    add(new THREE.TorusGeometry(rad, tube, 8, 44).rotateX(Math.PI / 2).translate(0, top + y, 0), col, kind);
  }
  function boss(rad: number, rise: number, col: string, x = 0, z = 0) {
    add(
      new THREE.CylinderGeometry(rad * 0.92, rad, rise + 0.35, 28).translate(x, top + rise * 0.5 - 0.17, z),
      col,
    );
  }
  // Hardware is built in the part's own frame, so it also turns over with it.
  // Leave the centre free on through-bolted hubs.
  const radial = (n: number, radius: number, width: number, length: number, color: string, rise = 1) => {
    for (let i = 0; i < n; i++) {
      const a = (2 * Math.PI * i) / n;
      block(Math.sin(a) * radius, Math.cos(a) * radius, width, length, rise, color, a);
    }
  };
  const long = w >= h,
    L = Math.max(w, h);
  function strip(u: number, v: number, l: number, b: number, rise: number, color: string) {
    const x = long ? u : v,
      z = long ? v : u,
      width = long ? l : b,
      height = long ? b : l;
    if (
      p.bores?.some((hole) => Math.abs(x - hole.x) < width / 2 + 5 && Math.abs(z - hole.y) < height / 2 + 5)
    )
      return;
    block(x, z, width, height, rise, color);
  }
  switch (p.finish) {
    case 'optic': {
      const ring = new THREE.LatheGeometry(
        [
          [0.41, 0],
          [0.42, 1.6],
          [0.47, 2.4],
          [0.5, 2.3],
          [0.54, 0],
        ].map(([x, y]) => new THREE.Vector2(x * r, y)),
        40,
      );
      add(ring.translate(0, top, 0), ink);
      rim(0.45 * r, 0.018 * r, 2.35, steel);
      add(
        new THREE.SphereGeometry(0.4 * r, 32, 12)
          .scale(1, Math.min(0.5, 7 / r), 1)
          .translate(0, top + 0.15, 0),
        '#284766',
        'glass',
      );
      add(
        new THREE.TorusGeometry(0.29 * r, 0.016 * r, 5, 14, 1.24)
          .rotateX(-Math.PI / 2)
          .translate(0, top + 1.98, 0),
        '#91dce7',
      );
      break;
    }
    case 'flange':
      rim(0.81 * r, 0.035 * r, 0.42, steel);
      rim(0.74 * r, 0.019 * r, 0.27, black, 'rubber');
      radial(6, 0.774 * r, 0.045 * r, 0.064 * r, ink);
      break;
    case 'index':
    case 'dial': {
      const ticks = p.finish === 'index';
      const n = ticks ? 20 : 40;
      for (let i = 0; i < n; i++) {
        const a = ticks ? (i / (n - 1) - 0.5) * 4.85 + Math.PI : (2 * Math.PI * i) / n;
        const major = ticks && (i === 0 || i === n - 1 || i % 5 === 0);
        const d = (ticks ? 0.73 : 0.91) * r;
        block(
          Math.sin(a) * d,
          Math.cos(a) * d,
          r * 0.041,
          r * (major ? 0.22 : 0.105),
          ticks ? 0.85 : 1.22,
          major ? gold : ink,
          a,
        );
      }
      if (!ticks) rim(0.83 * r, 0.016 * r, 0.59, steel);
      break;
    }
    case 'surround':
      radial(16, 0.82 * r, r * 0.028, r * 0.086, steel);
      rim(0.748 * r, 0.045 * r, 0.82, black, 'rubber');
      rim(0.64 * r, 0.022 * r, 0.48, ink);
      if (!k) {
        add(new THREE.SphereGeometry(0.36 * r, 24, 12).scale(1, 0.34, 1).translate(0, top, 0), ink);
        rim(0.38 * r, 0.025 * r, 0.6, bronze);
      }
      break;
    case 'bearing':
      rim(0.39 * r, 0.045 * r, 1.2, bronze);
      rim(0.29 * r, 0.034 * r, 1, black);
      boss(0.22 * r, 2.8, steel);
      boss(0.12 * r, 3.2, ink);
      radial(10, 0.62 * r, 0.055 * r, 0.22 * r, ink, 1.3);
      break;
    case 'coil':
      if (L < 2.65 * r) {
        for (let i = 0; i < 6; i++)
          rim(((p.bores?.length ? 0.2 : 0.36) + i * 0.081) * r, r * 0.033, 0.74, bronze);
        boss(0.21 * r, 1.7, ink);
      } else {
        for (let i = -7; i <= 7; i++) strip(i * 0.04 * L, 0, 0.029 * L, r * 1.26, 1.5, i % 3 ? bronze : gold);
        for (const s of [-1, 1]) strip(s * L * 0.32, 0, L * 0.033, r * 1.5, 1.84, ink);
      }
      break;
    case 'sink':
    case 'comb':
    case 'vent':
    case 'drain':
    case 'tread': {
      const deep = p.finish === 'sink',
        teeth = p.finish === 'comb';
      const count = deep ? 12 : teeth ? 17 : 10;
      for (let i = 0; i < count; i++) {
        const u = ((i + 0.5) / count - 0.5) * L * 0.8;
        const l = teeth ? 1.05 + i * 0.022 : 1.2;
        strip(
          u,
          teeth ? (l - 1.4) * r * 0.5 : 0,
          (L * (deep ? 0.39 : 0.47)) / count,
          r * l,
          deep ? 3.1 : teeth ? 1.15 : 0.58,
          deep || teeth ? steel : black,
        );
      }
      if (p.finish === 'drain' || p.finish === 'tread' || deep)
        for (const s of [-1, 1])
          strip(
            0,
            s * r * 0.66,
            0.76 * L,
            r * 0.067,
            1.1,
            deep ? bronze : p.finish === 'tread' ? ink : steel,
          );
      break;
    }
    case 'jack':
      for (let i = -1; i <= 1; i++) {
        const u = i * L * 0.245,
          x = long ? u : 0,
          z = long ? 0 : u,
          a = Math.min(r * 0.32, L * 0.087);
        boss(a, 1.2, black, x, z);
        add(
          new THREE.TorusGeometry(a, 0.18 * a, 6, 20).rotateX(Math.PI / 2).translate(x, top + 1.12, z),
          i === 1 ? bronze : steel,
        );
      }
      break;
    case 'rail':
      for (const s of [-1, 1]) strip(0, s * r * 0.72, L * 0.72, 0.07 * r, 1.1, steel);
      break;
    case 'terminal':
    case 'contact': {
      const edge = p.finish === 'terminal';
      const n = edge ? 4 : 11;
      strip(0, 0.62 * r, L * 0.57, 0.33 * r, 0.36, edge ? black : ink);
      for (let i = 0; i < n; i++)
        strip(
          ((i + 0.5) / n - 0.5) * L * 0.52,
          r * 0.62,
          (L * 0.34) / n,
          r * (edge ? 0.22 : 0.31),
          0.81,
          gold,
        );
      break;
    }
    case 'pipe':
    case 'spring': {
      const spring = p.finish === 'spring';
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= 96; i++) {
        const u = (i / 96 - 0.5) * L * 0.75,
          a = (16 * Math.PI * i) / 96;
        const v = spring ? 0.36 * r * Math.cos(a) : 0.53 * r * Math.sin(a * 0.25);
        pts.push(
          new THREE.Vector3(long ? u : v, top + (spring ? 0.36 * r * (1 + Math.sin(a)) : 0.7), long ? v : u),
        );
      }
      add(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 96, Math.min(1.45, r * 0.081), 6, false),
        spring ? steel : bronze,
      );
      break;
    }
  }
  // Blind threaded inserts in the mating half, coaxial with the through-holes.
  for (const [x, z] of p.sockets ?? []) {
    add(new THREE.CylinderGeometry(5.7, 6.4, 10, 24).translate(x, 12, z), p.body ?? ink, 'plastic');
    add(new THREE.TorusGeometry(3.5, 1, 8, 24).rotateX(Math.PI / 2).translate(x, 17, z), bronze);
    add(new THREE.CylinderGeometry(2.5, 2.5, 0.3, 20).translate(x, 17, z), black);
  }
  for (const { x, y } of p.bores ?? []) {
    // The shaft is 4.2 wide, with a 5.8 clearance bore and a turned metal seat.
    add(new THREE.TorusGeometry(4.55, 0.75, 6, 24).rotateX(Math.PI / 2).translate(x, top - 0.25, y), steel);
    const seat = new THREE.LatheGeometry(
      [
        [5.15, Math.max(0, top - (p.round ?? 7))],
        [5.15, top - 0.4],
        [4.8, top - 0.12],
        [2.93, top - 0.35],
        [2.93, 0.03],
      ].map(([r, h]) => new THREE.Vector2(r, h)),
      24,
    );
    add(seat.translate(x, 0, y), ink);
    for (let i = 0; i < 3; i++)
      add(
        new THREE.TorusGeometry(3, 0.21, 4, 18).rotateX(Math.PI / 2).translate(x, top * (0.25 + i * 0.29), y),
        ink,
      );
  }
  if (p.bay) {
    // Form a continuous side wall between the two skins around the electronics.
    const pts = outlineOf(p.shape)!.pts;
    const loop = (f: number) => pts.map(([x, y]) => new THREE.Vector2(x * f, y * f));
    const shape = new THREE.Shape(loop(0.994));
    shape.holes.push(new THREE.Path(loop(0.923).reverse()));
    const wall = (depth: number, y: number, color: string) =>
      add(
        new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false })
          .rotateX(Math.PI / 2)
          .translate(0, -y, 0),
        color,
        'plastic',
      );
    wall(p.bay - 1, top - 0.3, p.body!);
    wall(1.8, top + p.bay - 1.3, black);
  }
  // Raised components stay on the parent when it is lifted or turned over.
  // Keep these fittings on their removable carriers; all meshes enter the existing material batches.
  switch (p.form) {
    case 'bell':
    case 'dish': {
      const horn = p.form === 'bell';
      const section = horn
        ? [
            [5, 0],
            [6, 20],
            [9, 37],
            [16, 52],
            [28, 62],
            [43, 68],
            [44, 70],
            [42, 71],
            [27, 65],
            [14, 54],
            [7, 38],
            [4, 20],
            [3, 0],
            [5, 0],
          ]
        : [
            [1, 0],
            [19, 3],
            [36, 12],
            [42, 20],
            [43, 22],
            [40, 21],
            [34, 15],
            [18, 6],
            [1, 3],
            [1, 0],
          ];
      const profile = section.map(([x, y]) => new THREE.Vector2(x, y));
      const shape = new THREE.LatheGeometry(profile, 64);
      const pos = shape.getAttribute('position');
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i),
          y = pos.getY(i),
          z = pos.getZ(i);
        const f = horn ? 1 + 0.085 * Math.cos(10 * Math.atan2(z, x)) * Math.pow(y / 71, 2) : 1;
        pos.setXYZ(i, x * f, y, z * f);
      }
      shape.computeVertexNormals();
      if (horn) {
        shape.rotateX(-0.32).rotateZ(-0.22);
        add(shape.translate(0, top, 0), '#df9b42');
        for (let j = 0; j < 10; j++) {
          const a = (j * Math.PI) / 5;
          const rib = profile
            .slice(7, 12)
            .map(
              ({ x, y }) =>
                new THREE.Vector3(
                  x * Math.cos(a) * (1 + 0.085 * (y / 71) ** 2),
                  y,
                  x * Math.sin(a) * (1 + 0.085 * (y / 71) ** 2),
                ),
            );
          add(
            new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rib), 14, 0.65, 5)
              .rotateX(-0.32)
              .rotateZ(-0.22)
              .translate(0, top, 0),
            '#ffe594',
          );
        }
        rim(9, 2, 1, bronze);
        rim(6, 1.3, 11, gold);
      } else {
        add(shape.translate(0, top, 0), steel);
        boss(2.4, 24, ink);
        boss(4, 28, gold);
      }
      break;
    }
    case 'barrel':
      for (let i = 0; i < 4; i++) rim(43, 1.8, -top + 5 + 6 * i, ink);
      rim(43, 1.4, -9, bronze);
      break;
    case 'knurl':
      for (let i = 0; i < 44; i++) {
        const a = (i * Math.PI) / 22;
        block(Math.sin(a) * 42, Math.cos(a) * 42, 2.7, 2.6, 6, black, a, 0);
      }
      break;
    case 'hinge':
      for (const y of [-3, top + 2.5])
        add(
          new THREE.CylinderGeometry(41, 41, 6.2, 48, 1, true).scale(1, 1, 1.28).translate(0, y, 0),
          ink,
          'rubber',
        );
      add(new THREE.CylinderGeometry(7, 7, 16, 24).rotateX(Math.PI / 2).translate(0, 10, -70), bronze);
      for (const sign of [-1, 1]) boss(6, 2, steel, sign * 53, 0);
      break;
    case 'beacon':
      for (let i = -1; i <= 1; i++) {
        boss(6.5, 1.2, black, i * 17);
        boss(4.7, 2.4, i === 0 ? gold : '#63c5c1', i * 17);
      }
      break;
    case 'stick':
      boss(7, 18, black);
      add(new THREE.SphereGeometry(14, 24, 14).translate(0, top + 26, 0), '#d93235', 'plastic');
      rim(14, 2, 1, steel);
      break;
    case 'brush':
      for (let i = 0; i < 2; i++) {
        const path = Array.from({ length: 61 }, (_, j) => {
          const a = i * Math.PI + (j * Math.PI) / 12;
          return new THREE.Vector3((j / 60 - 0.5) * w * 0.9, top + Math.cos(a) * 3, Math.sin(a) * 10);
        });
        add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(path), 70, 2.5, 6), i ? bronze : ink);
      }
      break;
    case 'louvres':
      for (let j = -1; j <= 1; j++) block(0, j * 7, w * 0.96, 3, 3, steel);
      for (const x of [-0.38, 0, 0.38]) block(x * w, 0, 3, h * 0.86, 3.3, ink);
      break;
    case 'spool':
      rim(r * 0.93, 2.2, 1, steel);
      rim(r * 0.28, 1.6, 1, bronze);
      for (let j = 0; j < 5; j++) {
        const a = j * Math.PI * 0.4;
        block(Math.sin(a) * r * 0.59, Math.cos(a) * r * 0.59, 5, r * 0.62, 2.4, steel, a);
      }
      break;
    case 'typebars':
      for (let j = 0; j < 4; j++)
        for (let i = 0; i < 10; i++) {
          const x = (i - 4.5) * 21 + (j % 2 ? 4 : -4),
            z = (j - 1.5) * 18;
          boss(8, 4, bronze, x, z);
          boss(7, 5, ink, x, z);
          block(x, z, 4, 1, 5.3, steel, j * 0.4);
        }
      break;
    case 'turret':
      for (let i = -1; i <= 1; i++) {
        const tube = (l: number, y: number, d: number, c: string) =>
          add(
            new THREE.CylinderGeometry(d, d, l, 20)
              .translate(0, y, 0)
              .rotateX(0.94)
              .rotateY(i * 0.78)
              .translate(0, top, 0),
            c,
          );
        tube(31, 23, 7, steel);
        tube(6, 40, 7.5, black);
        tube(3, 32, 7.5, i === 0 ? gold : bronze);
      }
      break;
    case 'boiler':
      add(
        new THREE.CylinderGeometry(34, 34, 135, 40).rotateZ(Math.PI / 2).translate(-43, top + 2, -14),
        '#297878',
      );
      for (const x of [-107, -83, -42, 18])
        add(new THREE.TorusGeometry(34, 2.1, 8, 40).rotateY(Math.PI / 2).translate(x, top + 2, -14), gold);
      block(-32, 23, 182, 7, 8, ink);
      break;
  }
  switch (p.hardware) {
    case 'nichrome':
      for (let i = -6; i <= 6; i++) {
        const loop = new THREE.TorusGeometry(1, 0.035, 5, 36).scale(19, 13, 19).rotateY(Math.PI / 2);
        add(loop.translate((i * (w - 14)) / 12, top / 2, 0), '#bd7450');
      }
      break;
    case 'springs':
      for (const s of [-1, 1]) {
        const path = Array.from({ length: 65 }, (_, i) => {
          const t = i / 64,
            r = 5.4 - t * 2.2;
          return new THREE.Vector3(
            s * 17 + r * Math.cos(t * 8 * Math.PI),
            top + 4 * t,
            r * Math.sin(t * 8 * Math.PI),
          );
        });
        add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(path), 64, 0.64, 6), steel);
      }
      break;
    case 'induction':
      for (let i = -5; i <= 5; i++)
        add(
          new THREE.TorusGeometry(1, 0.073, 6, 28).scale(10.6, 7.2, 10).translate(0, top / 2, i * 1.95),
          bronze,
        );
      break;
    case 'antenna':
      for (let j = 0; j < 3; j++) block(0, h * 0.34 + j * 3, w * 0.85, 1.4, 0.84, black);
      boss(4, 1.1, steel, 0, h * 0.44);
      break;

    case 'hinge':
      for (const s of [-1, 1]) {
        add(
          new THREE.CylinderGeometry(5.3, 5.3, 43, 20)
            .rotateZ(Math.PI / 2)
            .translate(s * w * 0.375, top * 0.65, 0),
          ink,
        );
        for (const end of [-1, 1])
          add(
            new THREE.CylinderGeometry(5.5, 5.5, 2, 20)
              .rotateZ(Math.PI / 2)
              .translate(s * w * 0.375 + end * 20.5, top * 0.65, 0),
            steel,
          );
      }
      break;
    case 'pcie':
      for (let j = 0; j < 48; j++)
        if (j !== 8 && j !== 9) block(((j - 23.5) * w) / 50, h * 0.13, w / 65, h * 0.66, 0.53, gold);
      break;
    case 'cutter':
      for (let j = 0; j < 36; j++) {
        const a = (j * Math.PI) / 18;
        block(Math.sin(a) * r * 0.61, Math.cos(a) * r * 0.61, 0.92, r * 0.31, 0.43, ink, a + 0.3);
      }
      boss(0.22 * r, 0.65, steel);
      break;
  }
  switch (k) {
    case 'window':
      for (const s of [-1, 1]) {
        block(s * (w / 2 - 3), 0, 4, h - 12, 0.7, ink);
        block(0, s * (h / 2 - 3), w - 12, 4, 0.7, ink);
      }
      break;
    case 'ball':
      add(new THREE.SphereGeometry(r, 24, 16).translate(0, r, 0), steel);
      break;
    case 'foil':
      for (const f of [0.29, 0.4, 0.81, 0.94]) rim(r * f, 1.1, 0.2, steel);
      break;
    case 'lens':
    case 'lamp':
    case 'dial':
    case 'speaker':
    case 'disc':
    case 'wheel':
    case 'reel':
    case 'fan': {
      const tire = p.name.vi.startsWith('Bánh');
      rim(r * 0.885, r * 0.047, 0.3, tire ? black : steel, tire ? 'rubber' : 'metal');
      if (k === 'lens' || k === 'lamp') {
        rim(0.7 * r, 0.057 * r, 0.6, ink);
        rim(0.59 * r, 0.024 * r, 0.45, bronze);
        if (k === 'lens') {
          rim(0.42 * r, 0.022 * r, 0.35, '#567d9b');
          // Interrupted focus ring with a pale index line.
          for (let i = 0; i < 36; i++) {
            const a = (Math.PI * i) / 18;
            block(
              Math.sin(a) * r * 0.8,
              Math.cos(a) * r * 0.8,
              r * 0.023,
              r * (i % 3 ? 0.062 : 0.107),
              0.65,
              i === 18 ? '#ffead4' : ink,
              a,
            );
          }
        }
      }
      if (k === 'fan') {
        // Curved impeller blades, with an open centre for the captive bolt.
        const blade = new THREE.Shape();
        blade.moveTo(0.22 * r, 0);
        blade.quadraticCurveTo(0.45 * r, 0.14 * r, 0.71 * r, -0.23 * r);
        blade.quadraticCurveTo(0.85 * r, -0.08 * r, 0.78 * r, 0.13 * r);
        blade.quadraticCurveTo(0.59 * r, 0.35 * r, 0.21 * r, 0.12 * r);
        blade.closePath();
        const count = p.id.startsWith('front') ? 9 : 7;
        const bladeGeo = new THREE.ExtrudeGeometry(blade, {
          depth: 1.7,
          curveSegments: 5,
          bevelEnabled: false,
        }).rotateX(-Math.PI / 2);
        for (let i = 0; i < count; i++)
          add(
            bladeGeo
              .clone()
              .rotateY((2 * Math.PI * i) / count)
              .translate(0, top + 0.08, 0),
            '#728597',
            'plastic',
          );
        bladeGeo.dispose();
        rim(0.205 * r, 0.029 * r, 1.25, steel);
        if (!p.bores) boss(r * 0.19, 2.4, ink);
      }
      if (k === 'speaker') {
        rim(0.7 * r, 0.08 * r, 0.2, black, 'rubber');
        // The cone slopes down from the soft surround to the voice coil.
        const rise = Math.min(4, r * .15);
        const cone = new THREE.LatheGeometry([
          new THREE.Vector2(.25*r, top+.08),
          new THREE.Vector2(.34*r, top+.22),
          new THREE.Vector2(.62*r, top+rise),
          new THREE.Vector2(.71*r, top+rise*.5),
        ], 36);
        add(cone, ink, 'rubber');
        rim(0.34 * r, 0.025 * r, 0.25, ink);
        // Centre dust cap and concentric flexible surround.
        add(
          new THREE.SphereGeometry(0.29 * r, 24, 10).scale(1, Math.min(0.29, 8 / r), 1).translate(0, top, 0),
          ink,
          'rubber',
        );
        for (let i = 0; i < 3; i++) rim((0.43 + i * 0.068) * r, 0.013 * r, (.33 + i * .24) * rise + .16, black, 'rubber');
      }
      if (k === 'wheel' || k === 'dial') {
        for (let i = 0; i < 32; i++) {
          const a = (i * Math.PI) / 16;
          block(
            Math.sin(a) * r * 0.978,
            Math.cos(a) * r * 0.978,
            r * 0.087,
            r * 0.079,
            top * 0.72,
            tire ? black : steel,
            a,
            top * 0.09,
          );
        }
        rim(r * 0.53, 0.037 * r, 0.3, steel);
      }
      if (k === 'reel' || k === 'disc' || k === 'wheel') rim(0.2 * r, 0.03 * r, 0.25, gold);
      break;
    }
    case 'gear':
    case 'valve':
      rim(0.35 * r, 0.045 * r, 1, bronze);
      rim(0.72 * r, 0.038 * r, 0.4, steel);
      break;
    case 'pack':
    case 'cell':
      if (k === 'cell' && p.id.startsWith('bay')) {
        for (let i = -1; i <= 1; i++) block(i * w * 0.12, h * 0.445, w * 0.06, h * 0.08, 1.1, gold);
        block(0, 0, w * 0.72, h * 0.52, 0.8, ink);
        block(0, 0, w * 0.34, 1.2, 1.25, steel);
        block(-w * 0.11, 0, 1.2, h * 0.15, 1.25, steel);
        break;
      }
      for (const s of [-1, 1]) block(s * w * 0.4, 0, w * 0.044, h * 0.75, 1.2, gold);
      break;
    case 'motor':
    case 'coil': {
      for (let i = 0; i < 6; i++) rim((0.29 + i * 0.096) * r, Math.min(0.039 * r, 1.6), 0.5, bronze);
      boss(0.2 * r, 2.5, steel);
      if (k === 'motor') {
        rim(0.26 * r, 0.034 * r, 1.2, black);
        for (let i = 0; i < 9; i++) {
          const a = (i * Math.PI * 2) / 9;
          block(Math.sin(a) * r * 0.85, Math.cos(a) * r * 0.85, r * 0.19, r * 0.105, 1.1, ink, a);
        }
      }
      break;
    }
    case 'port':
    case 'contacts':
    case 'flex': {
      const horizontal = w >= h;
      for (const s of [-1, 1]) {
        block(
          horizontal ? s * w * 0.36 : 0,
          horizontal ? 0 : s * h * 0.36,
          horizontal ? w * 0.11 : w * 0.85,
          horizontal ? h * 0.85 : h * 0.11,
          1.4,
          black,
        );
        for (let j = -4; j <= 4; j++)
          block(
            horizontal ? s * w * 0.439 : w * j * 0.091,
            horizontal ? h * j * 0.091 : s * h * 0.439,
            horizontal ? w * 0.07 : w * 0.044,
            horizontal ? h * 0.044 : h * 0.07,
            1.1,
            gold,
          );
      }
      break;
    }
    case 'pipe':
      for (const s of [-1, 1]) {
        const along = w > h;
        const cyl = new THREE.CylinderGeometry(2, 2, Math.max(w, h) * 0.87, 12);
        if (along) cyl.rotateZ(Math.PI / 2);
        else cyl.rotateX(Math.PI / 2);
        add(cyl.translate(along ? 0 : s * w * 0.2, top, along ? s * h * 0.2 : 0), bronze);
      }
      break;
    case 'board': {
      // Leave the centre for the screw passing through the board.
      for (const s of [-1, 1]) {
        const x = w * 0.24 * s,
          z = -h * 0.21 * s;
        block(x, z, 0.23 * w, 0.26 * h, 2.4, black);
        // Pin 1, copper bus, paired decouplers, ceramic SMD parts and solder ends.
        boss(0.024 * r, 2.58, steel, x - 0.075 * w, z - 0.079 * h);
        block(0.08 * w * s, 0.28 * h * s, 0.027 * w, 0.19 * h, 0.34, bronze);
        for (let j = 0; j < 3; j++) {
          const u = (0.14 + 0.056 * j) * w * s,
            v = 0.29 * h * s;
          block(u, v, 0.032 * w, 0.099 * h, 1.13, bronze);
          for (const end of [-1, 1]) block(u, v + end * 0.049 * h, 0.033 * w, 0.023 * h, 1.2, steel);
        }
        for (const off of [-1, 1]) {
          const u = 0.38 * w * s,
            v = 0.065 * h * off;
          boss(0.074 * r, 1.86, ink, u, v);
          boss(0.056 * r, 2.13, steel, u, v);
          block(u, v, r * 0.072, r * 0.015, 2.22, black);
        }
        for (const side of [-1, 1])
          for (let i = -3; i <= 3; i++)
            block(x + i * 0.03 * w, z + side * h * 0.157, w * 0.014, h * 0.062, 0.86, steel);
        for (let j = -2; j <= 2; j++)
          block(w * 0.31 * s, h * (0.24 + j * 0.041) * s, w * 0.09, h * 0.022, 1.35, gold);
      }
      break;
    }
    case 'filter':
    case 'shield':
    case 'grill':
    case 'solar': {
      if (k === 'grill' && p.id.startsWith('bay')) {
        for (let i = -3; i <= 3; i++) block(i * w * 0.15, 0, 1.1, h * 0.74, 1.32, steel);
        break;
      }
      const n = Math.min(27, Math.floor(w / 6));
      for (let i = 1; i < n; i++)
        block(w * (i / n - 0.5) * 0.9, 0, 1.1, h * 0.75, 1.32, k === 'filter' ? gold : steel);
      break;
    }
    case 'lcd':
    case 'pixel':
    case 'field':
    case 'tank':
      for (const side of [-1, 1]) {
        block(w * 0.46 * side, 0, 2, h * 0.83, 1.55, ink);
        block(0, h * 0.42 * side, w * 0.9, 2, 1.55, ink);
      }
      break;
    case 'rail':
    case 'slider':
    case 'keys':
    case 'bar':
    case 'plate':
    case 'bracket':
      if (p.id.startsWith('bay') && k === 'plate') {
        for (const s of [-1, 1]) {
          if (p.bores?.some((b) => Math.abs(b.x) > 1)) block(0, s * h * 0.32, w * 0.72, h * 0.07, 1.3, steel);
          else block(s * w * 0.32, 0, w * 0.07, h * 0.72, 1.3, steel);
        }
      }
      if (!p.form && w > 26 && h > 15)
        for (const s of [-1, 1]) boss(1.55, 0.68, steel, s * (w * 0.5 - 6), h * 0.5 - 6);
      break;
  }
  sculpt(p, top, add);
  for (const [color, { pos, norm, kind }] of batches) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
    group.add(new THREE.Mesh(geo, material(color, kind)));
  }
}
