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
  if (!k && !p.bay && !p.bores) return;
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
    add(new THREE.CylinderGeometry(rad * 0.92, rad, rise + 0.35, 28).translate(x, top + rise * 0.5 - 0.17, z), col);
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
        new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false }).rotateX(Math.PI / 2).translate(0, -y, 0),
        color,
        'plastic',
      );
    wall(p.bay - 1, top - 0.3, p.body!);
    wall(1.8, top + p.bay - 1.3, black);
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
      if (k === 'speaker') {
        rim(0.7 * r, 0.08 * r, 0.2, black, 'rubber');
        rim(0.34 * r, 0.025 * r, 0.2, ink);
        // Centre dust cap and concentric flexible surround.
        add(
          new THREE.SphereGeometry(0.29 * r, 24, 10).scale(1, Math.min(0.29, 8 / r), 1).translate(0, top, 0),
          ink,
          'rubber',
        );
        for (let i = 0; i < 3; i++) rim((0.43 + i * 0.068) * r, 0.013 * r, 0.38, black, 'rubber');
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
      if (w > 26 && h > 15) for (const s of [-1, 1]) boss(1.55, 0.68, steel, s * (w * 0.5 - 6), h * 0.5 - 6);
      break;
  }
  for (const [color, { pos, norm, kind }] of batches) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
    group.add(new THREE.Mesh(geo, material(color, kind)));
  }
}
