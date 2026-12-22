import { driverByName } from '../content/drivers';
import { THREE } from './stage';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

// Bake the little windings, contacts and strips of cane into two indexed
// meshes (matte and metal). No separate draw call per turn of a winding.
function model() {
  const group = new THREE.Group();
  const batches = [false, true].map((metal) => ({
    metal,
    pos: [] as number[],
    norm: [] as number[],
    rgb: [] as number[],
    ix: [] as number[],
  }));
  function put(g: THREE.BufferGeometry, hex: number, x = 0, y = 0, z = 0) {
    const b = batches[metals.has(hex) ? 1 : 0],
      color = new THREE.Color(hex);
    const p = g.getAttribute('position'),
      n = g.getAttribute('normal'),
      first = b.pos.length / 3;
    for (let i = 0; i < p.count; i++) {
      b.pos.push(p.getX(i) + x, p.getY(i) + y, p.getZ(i) + z);
      b.norm.push(n.getX(i), n.getY(i), n.getZ(i));
      b.rgb.push(color.r, color.g, color.b);
    }
    for (let i = 0; i < (g.index?.count ?? p.count); i++) b.ix.push(first + (g.index?.getX(i) ?? i));
    g.dispose();
  }
  function block(
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    r = 0.6,
    turn = 0,
  ) {
    put(
      (r ? new RoundedBoxGeometry(w, h, d, 1, r) : new THREE.BoxGeometry(w, h, d)).rotateY(turn),
      c,
      x,
      y,
      z,
    );
  }
  function drum(c: number, x: number, y: number, z: number, r: number, h: number, rTop = r) {
    put(new THREE.CylinderGeometry(rTop, r, h, 32), c, x, y, z);
  }
  function loop(c: number, x: number, y: number, z: number, r: number, t: number) {
    put(new THREE.TorusGeometry(r, t, 7, 36).rotateX(Math.PI / 2), c, x, y, z);
  }
  function pipe(c: number, r: number, points: number[][], closed = false) {
    const curve = new THREE.CatmullRomCurve3(
      points.map(([x, y, z]) => new THREE.Vector3(x, y, z)),
      closed,
    );
    put(new THREE.TubeGeometry(curve, Math.max(12, points.length * 2), r, 6, closed), c);
  }
  function finish() {
    for (const b of batches) {
      if (!b.ix.length) continue;
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3));
      geo.setAttribute('normal', new THREE.Float32BufferAttribute(b.norm, 3));
      geo.setAttribute('color', new THREE.Float32BufferAttribute(b.rgb, 3));
      geo.setIndex(b.ix);
      const mat = new THREE.MeshStandardMaterial({
        vertexColors: true,
        roughness: b.metal ? 0.31 : 0.52,
        metalness: b.metal ? 0.62 : 0.03,
        side: THREE.DoubleSide,
      });
      group.add(new THREE.Mesh(geo, mat));
    }
    return group;
  }
  return { block, drum, loop, pipe, put, finish };
}
const steel = 0xdde6ef,
  gold = 0xffbd49,
  copper = 0xd28038,
  iron = 0x47516b,
  dark = 0x222338,
  red = 0xe53226,
  aqua = 0x1ec8b9,
  white = 0xfff7d7,
  blue = 0x3863de;
const metals = new Set([steel, gold, copper, iron]);
const tau = Math.PI * 2;

// The rim slopes down towards the player, so even the last part can be reached.
export function wickerBasket() {
  const { put, block, pipe, finish } = model();
  const point = (a: number, k: number, offset = 0) => [
    (40 + 8 * k + offset) * Math.cos(a),
    -21 + 21 * k - 4 * k * Math.sin(a),
    (18 + 5 * k + offset) * Math.sin(a),
  ];
  const straw = [0xc66b2e, 0xe39745, 0xf3b457, 0xd8873a];
  put(new THREE.CylinderGeometry(1, 0.98, 2, 64).scale(40, 1, 18), 0x985024, 0, -21);
  for (let i = -6; i <= 6; i++)
    block(0xb96a2d, 0, -19, i * 2.55, 77 * Math.sqrt(1 - (i / 7) ** 2), 1.5, 2.35);
  for (let i = 0; i < 48; i++)
    pipe(straw[i % 4], 1.1, [
      point((tau * i) / 48, 0),
      point((tau * i) / 48, 0.55),
      point((tau * i) / 48, 1),
    ]);
  for (let j = 0; j <= 8; j++) {
    const rim = j === 8 || !j;
    pipe(
      straw[(j + 1) % 4],
      rim ? 1.84 : 1.38,
      Array.from({ length: 96 }, (_, i) =>
        point((tau * i) / 96, j / 8, rim ? 0 : 1.05 * Math.cos(Math.PI * (i / 2 + j))),
      ),
      true,
    );
  }
  for (let i = 0; i < 48; i += 2)
    pipe(0xffce75, 0.65, [
      point((tau * i) / 48, 0.91, 1.35),
      point((tau * (i + 0.28)) / 48, 1.09, 0),
      point((tau * (i + 0.56)) / 48, 0.92, -1.45),
    ]);
  for (const s of [-1, 1]) {
    pipe(0x9e481e, 2.3, [
      [s * 40, -6, -10],
      [s * 48, 6, -8],
      [s * 49, 11, 0],
      [s * 47, 7, 9],
      [s * 39, -8, 12],
    ]);
    pipe(0xffb956, 1.2, [
      [s * 41, -6, -10],
      [s * 49, 6, -8],
      [s * 50, 11, 0],
      [s * 48, 7, 9],
      [s * 40, -8, 12],
    ]);
  }
  block(0x7e3d21, 0, -12, 22, 19, 8, 2, 1.3);
  block(gold, 0, -12, 23, 14, 5, 1);
  for (const x of [-5, 5]) block(0x915021, x, -12, 23.6, 1, 1, 0.5);
  return finish();
}

// Match the cabinet openings and table in the 400 x 720 wall illustration.
// All bevels, tray lips and planks share a single indexed mesh.
export function shopFurniture() {
  const { put, finish } = model();
  const honey = 0xf0bc88,
    maple = 0xffda9d,
    edge = 0xd89a69;
  const board = (x: number, y: number, w: number, h: number, d: number, color: number, tilt = 0, z = -12) => {
    const geo = new RoundedBoxGeometry(w / 4, h / 4, d / 4, 2, 0.32);
    geo.rotateX(tilt);
    put(geo, color, x / 4, -y / 4, z);
  };
  for (const x of [30, 200, 370]) board(x, 220, 8, 156, 19, honey, 0.0);
  board(200, 145, 348, 8, 20, maple, 0.04);
  board(200, 221, 348, 6, 25, honey, 0.13);
  board(200, 297, 348, 9, 27, honey, 0.18);
  board(200, 336, 408, 22, 8, honey, 0.09);
  // Shallow tilted trays facing the player, with separate front rails.
  board(200, 477, 392, 15, 119, maple, 0.46, -30);
  board(200, 505, 395, 17, 13, honey, 0.1, -14);
  for (const x of [102, 297]) {
    board(x, 458, 180, 4, 95, honey, 0.5, -19);
    board(x, 436, 166, 11, 6, edge, 0.1, -28);
    board(x, 485, 182, 10, 7, edge, 0.08, -6);
    for (const side of [-1, 1]) {
      const bar = new RoundedBoxGeometry(1.55, 2.4, 25, 2, 0.24);
      bar.rotateY(0.085 * side).rotateX(0.49);
      put(bar, maple, (x + 85 * side) / 4, -459 / 4, -17);
    }
  }
  return finish();
}

export function stockModel(label: string) {
  const { put, block, drum, loop, pipe, finish } = model();
  const signs = [-1, 1];
  const tool = driverByName(label);
  if (tool) {
    drum(steel, 0, -5, 0, 0.79, 13);
    drum(dark, 0, 5, 0, 2.3, 12, 3.1);
    drum(tool.color, 0, 6, 0, 3.2, 9, 3.45);
    drum(tool.color, 0, 0.4, 0, 3.05, 1.3);
    drum(dark, 0, 11, 0, 3.45, 1.25, 2.9);
    drum(tool.color, 0, 12, 0, 2.9, 1, 2.35);
    for (let j = 0; j < 6; j++) {
      const a = (tau * j) / 6;
      block(dark, Math.sin(a) * 3.22, 6.3, Math.cos(a) * 3.22, 1.25, 6, 0.52, 0.24, a);
    }
    if (tool.bit === 'slot') block(iron, 0, -12, 0, 2.8, 2.6, 0.65, 0.1);
    else if (tool.bit === 'hex') put(new THREE.CylinderGeometry(1, 1, 2.8, 6), iron, 0, -12);
    else {
      const w = tool.bit === 'small' ? 1.3 : 2.2;
      for (const a of [0, Math.PI / 2]) block(iron, 0, -12, 0, w, 2.7, 0.55, 0.2, a);
    }
    return finish();
  }
  switch (label) {
    case 'Dây điện':
      for (let i = 0; i < 4; i++) loop(red, 0, i * 1.82, 0, 8.6, 1.17);
      block(white, -8.5, 2.8, 0, 3.6, 9.1, 4);
      pipe(red, 1.12, [
        [7, 5, 5],
        [11, 5, 3],
        [12, 3, 7],
      ]);
      pipe(copper, 0.62, [
        [12, 3, 7],
        [12.5, 2, 8],
        [13, 2, 9],
      ]);
      break;
    case 'Thiếc hàn':
    case 'Ruy băng trái': {
      const reel = label === 'Thiếc hàn';
      for (const s of signs) drum(reel ? blue : dark, 0, s * 6, 0, 9, 1.6);
      drum(reel ? iron : 0x823546, 0, 0, 0, 7.2, 11);
      for (let i = -4; i <= 4; i++) loop(reel ? steel : 0xad414e, 0, i * 1.1, 0, 7.25, 0.65);
      loop(reel ? 0x7595ff : gold, 0, 6.8, 0, 3.3, 0.6);
      drum(dark, 0, 6.85, 0, 2.75, 0.2);
      if (reel)
        pipe(steel, 0.46, [
          [6, -3, 4],
          [10, -4, 6],
          [13, -6, 5],
        ]);
      break;
    }
    case 'Khăn lau':
      for (let i = 0; i < 3; i++)
        block([0x037c86, 0x26afa9, 0x4ddcca][i], 0, i * 2, 0, 22, 2.5, 15, 1.2, 0.04 * i);
      for (const x of [-8, -6]) block(white, x, 5.27, -0.5, 0.85, 0.24, 14, 0.08, 0.08);
      block(gold, 6, 5.4, 4, 5, 0.35, 2.5);
      break;
    case 'Gel vệ sinh':
      drum(aqua, 0, 0, 0, 8, 10, 8.5);
      drum(white, 0, 0, 0, 8.55, 5.8);
      drum(0xffab32, 0, 6, 0, 9, 3.4);
      loop(gold, 0, 7.6, 0, 7, 0.42);
      block(aqua, 0, 0, 8.55, 4, 4, 0.55, 1);
      break;
    case 'Dầu lò xo':
      drum(0xff9925, 0, 0, 0, 7, 11);
      drum(gold, 0, 6.5, 0, 7, 3, 4);
      drum(red, 0, 9, 0, 4.3, 3.3);
      drum(white, 0, 14, 0, 1.8, 8, 0.7);
      block(white, 0, 0, 6.8, 7, 6, 0.6);
      block(copper, 0, 0, 7.3, 3, 4, 0.6);
      break;
    case 'Đệm phím':
      block(iron, 0, 0, 0, 24, 2.8, 17, 1.4);
      for (const x of [-7, 0, 7]) for (const z of [-3.8, 3.8]) block(aqua, x, 2.7, z, 6, 4, 6, 1.4);
      break;
    case 'Bóng thổi bụi':
      put(new THREE.SphereGeometry(7, 24, 14).scale(1.22, 0.94, 0.94), red, -4);
      put(new THREE.CylinderGeometry(3, 3, 4, 18).rotateZ(-Math.PI / 2), dark, 4);
      put(new THREE.CylinderGeometry(0.75, 2.3, 11, 18).rotateZ(-Math.PI / 2), gold, 11);
      break;
    case 'Phim bảo vệ':
      block(blue, 0, 0, 0, 22, 2, 16);
      block(0x63dbef, 0, 1.2, 0, 20, 0.7, 14);
      for (const x of [-4, -1]) block(white, x, 1.65, 0, 1, 0.22, 14, 0, -0.59);
      block(white, 8, 2, -6, 5, 1, 4);
      break;
    case 'Gioăng cao su':
      loop(dark, 0, 0, 0, 9, 1.85);
      loop(iron, 0, 1.2, 0, 9, 0.69);
      break;
    case 'Tăm vệ sinh':
      for (const z of [-2, 2]) {
        block(aqua, 0, 0, z, 21, 1.45, 1.45);
        for (const s of signs) put(new THREE.SphereGeometry(2.15, 14, 8).scale(2, 1, 1), white, s * 10, 0, z);
      }
      break;
    case 'Lá màn trập':
      drum(iron, 0, 0, 0, 10, 3);
      loop(steel, 0, 1.5, 0, 9.5, 1);
      for (let i = 0; i < 7; i++) {
        const a = (tau * i) / 7;
        block(
          i % 2 ? 0x525573 : dark,
          5 * Math.sin(a),
          2 + i * 0.055,
          5 * Math.cos(a),
          5,
          0.7,
          7,
          0,
          a + 0.42,
        );
      }
      drum(0x130f20, 0, 2.3, 0, 3.8, 0.6);
      break;
    case 'Cáp dẹt':
      block(copper, 0, 0, 0, 17, 1, 20);
      for (let i = -4; i <= 4; i++) block(gold, i * 1.7, 0.55, 0, 0.84, 0.28, 19, 0);
      block(aqua, 0, 1, -8, 18, 1.3, 5);
      break;
    case 'Núm chỉnh':
      drum(iron, 0, 0, 0, 9, 9);
      drum(gold, 0, 5, 0, 8, 2);
      for (let i = 0; i < 18; i++)
        drum(steel, 9 * Math.sin((tau * i) / 18), 0, 9 * Math.cos((tau * i) / 18), 0.5, 8);
      block(dark, 0, 6, 4, 1.6, 0.5, 6);
      break;
    case 'Cơ cấu thoát':
    case 'Hộp số':
      block(iron, 0, 0, 0, 24, 5, 15, 2);
      for (const s of signs) {
        const r = s < 0 ? 6 : 4;
        drum(s < 0 ? gold : steel, 5 * s, 4, 0, r, 3);
        for (let i = 0; i < 12; i++) {
          const a = (tau * i) / 12;
          block(s < 0 ? gold : steel, 5 * s + r * Math.cos(a), 4, r * Math.sin(a), 2.2, 2.8, 1.65, 0, -a);
        }
        drum(dark, 5 * s, 6, 0, r * 0.47, 2);
        drum(steel, 5 * s, 7, 0, 1.1, 1);
      }
      break;
    case 'Bo mạch chính':
    case 'Mạch chỉnh âm':
    case 'Cụm biến trở':
      block(0x147653, 0, 0, 0, 25, 1.8, 17);
      for (let i = -4; i <= 4; i++) block(gold, i * 2, 1, 6, 1, 0.4, 4, 0);
      if (label === 'Bo mạch chính') {
        block(dark, -3, 2, 0, 10, 3, 8);
        for (let i = 0; i < 3; i++) drum(steel, 7, 2, -5 + 4 * i, 1.8, 5);
      } else
        for (let i = -1; i <= 1; i++) {
          drum(iron, i * 7, 3, 0, 3.2, 5);
          drum(i ? steel : red, i * 7, 7, 0, 1.6, 5);
        }
      break;
    default:
      throw new Error('Missing supply model ' + label);
  }
  const item = finish();
  const box = new THREE.Box3().setFromObject(item);
  item.position.sub(box.getCenter(new THREE.Vector3()));
  const centered = new THREE.Group();
  centered.add(item);
  return centered;
}
