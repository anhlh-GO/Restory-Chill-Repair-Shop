// Volumetric part bodies. Instead of a flat extruded slab, the top surface is
// a height field over the part's outline: its height follows the distance to
// the nearest edge through a quarter circle of radius `round`, so a wide
// `round` turns a strip into a half tube (the dryer barrel), a T into two
// joined tubes, and a box into a soft pillow. Base shells with a `cavity` get
// a real tub: a rounded rim `wall` wide, then a drop to the floor.
//
// Coordinates: device units, x right, device y → world +z, height → world +y.
// The cap keeps planar top-down UVs, so the part's painted face still fits.

import Delaunator from 'delaunator';
import { THREE } from './stage';
import { outlineOf, type Pts } from '../core/draw';
import type { PartDef } from '../content/device';

export interface Surface {
  /** Height of the top surface above the part's bottom, 0 outside the outline. */
  heightAt(x: number, y: number): number;
  undersideAt?(x: number, z: number): number;
  thick: number;
}

interface BB { x0: number; x1: number; y0: number; y1: number }

interface Profile extends Surface {
  dist(x: number, y: number): number;
  inside(x: number, y: number): boolean;
  height(d: number): number;
  hollow: boolean;
  wall: number;
  R: number;
  lip: number;
}

function polysOf(def: PartDef, bb: BB): Pts[] {
  const o = outlineOf(def.shape);
  if (!o) return [[[bb.x0, bb.y0], [bb.x1, bb.y0], [bb.x1, bb.y1], [bb.x0, bb.y1]]];
  return [o.pts, ...(o.holes ?? [])];
}

function inPoly(x: number, y: number, p: Pts): boolean {
  let c = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [xi, yi] = p[i], [xj, yj] = p[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
}

const cache = new WeakMap<PartDef, Map<number, Profile>>();

/** Shape of the top surface for a part at a given thickness (cached). */
export function surfaceOf(def: PartDef, thick: number, bb: BB): Profile {
  let m = cache.get(def);
  if (!m) cache.set(def, (m = new Map()));
  const hit = m.get(thick);
  if (hit) return hit;
  const polys = polysOf(def, bb);
  const hollow = def.cavity !== undefined && def.z === 0;
  const wall = def.wall ?? 8;
  const R = Math.max(0.5, def.round ?? (hollow ? thick * 0.5 : Math.min(thick * 0.45, 8)));
  const floor = hollow ? Math.max(1.5, thick - (def.cavity ?? 10)) : 0;
  // A small bevel on a deep box should keep a straight wall. Only wide
  // radii (barrels, cushions, handles) should turn the whole part into a dome.
  const lip = Math.max(Math.min(1, thick * 0.28), thick - R);
  const outer = (d: number) => {
    const t = Math.min(1, d / R);
    return lip + (thick - lip) * Math.sqrt(t * (2 - t));
  };
  // Machined bores cut through an already rounded shell. Keep the barrel profile at each rim.
  const segments = (def.flushBores ? polys.slice(0,1) : def.bores?.length ? polys.slice(0,-def.bores.length) : polys).flatMap(p => p.map(([ax, ay], i) => {
    const [bx, by] = p[(i + 1) % p.length];
    const dx = bx - ax, dy = by - ay;
    return { ax, ay, dx, dy, inv: 1 / (dx * dx + dy * dy || 1) };
  }));
  const dist = (x: number, y: number) => {
    let best = Infinity;
    for (const e of segments) {
      const rx = x - e.ax, ry = y - e.ay;
      const t = Math.max(0, Math.min(1, (rx * e.dx + ry * e.dy) * e.inv));
      const u = rx - e.dx * t, v = ry - e.dy * t;
      best = Math.min(best, u * u + v * v);
    }
    return Math.sqrt(best);
  };
  const holes = polys.slice(1);
  const inside = (x: number, y: number) => inPoly(x, y, polys[0]) && !holes.some((h) => inPoly(x, y, h));
  const s: Profile = {
    thick, dist, inside, hollow, wall, R, lip,
    heightAt(x, y) { return inside(x, y) ? this.height(dist(x, y)) : 0; },
    height(d) {
      if (!hollow || d <= wall) return outer(d);
      // inner wall falls to the floor over a few units
      const k = Math.min(1, (d - wall) / 3);
      const e = k * k * (3 - 2 * k);
      return outer(wall) * (1 - e) + floor * e;
    },
  };
  m.set(thick, s);
  return s;
}

function densify(p: Pts, step: number): Pts {
  const out: Pts = [];
  for (let i = 0; i < p.length; i++) {
    const [ax, ay] = p[i], [bx, by] = p[(i + 1) % p.length];
    const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / step));
    for (let k = 0; k < n; k++) out.push([ax + ((bx - ax) * k) / n, ay + ((by - ay) * k) / n]);
  }
  return out;
}

// Rolled can with crimped rims. Use the original label as a cylindrical
// print, with a separate strip for each cell. There is no slab between cells.
export function cellDimensions(def: PartDef, thick: number) {
  const count = def.cells!.count, vertical = def.h > def.w;
  const pitch = Math.min(def.w, def.h) / count;
  const r = Math.min(thick / 2, pitch * .48);
  const half = Math.max(def.w, def.h) / 2 - (count > 1 ? 5 : Math.min(2.2, r * .22));
  return { count, vertical, pitch, r, half };
}

function buildCells(def: PartDef, thick: number, bb: BB) {
  const { count, vertical, pitch, r, half } = cellDimensions(def, thick);
  const positions: number[] = [], uv: number[] = [], indices: number[] = [];
  const segments = 36;
  const shoulders = Math.min(1.4, r * .16);
  const section = [[-half, .88], [-half + shoulders * .35, .968], [-half + shoulders, 1],
    [half - shoulders, 1], [half - shoulders * .35, .968], [half, .88]];
  for (let i = 0; i < count; i++) {
    const centre = (i - (count - 1) / 2) * pitch;
    for (const [j, [u, radius]] of section.entries()) {
      for (let k = 0; k < segments; k++) {
        const angle = k * 2 * Math.PI / segments;
        const cross = centre + Math.sin(angle) * r * radius;
        const x = vertical ? -cross : u, z = vertical ? u : cross;
        const next = positions.length / 3;
        positions.push(x, thick / 2 + Math.cos(angle) * r * radius, z);
        uv.push((x - bb.x0) / (bb.x1 - bb.x0), (bb.y1 - z) / (bb.y1 - bb.y0));
        if (j) {
          const b = next + (k === segments - 1 ? 1 - segments : 1);
          indices.push(next - segments, b - segments, next, next, b - segments, b);
        }
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(indices);
  geo.addGroup(0, indices.length, 0);
  geo.computeVertexNormals();
  geo.userData.cells = count;
  const surface: Surface = {
    thick,
    heightAt(x, z) {
      const cross = (vertical ? -x : z) + count * pitch / 2;
      if (Math.abs(vertical ? z : x) > half || cross < 0 || cross >= count * pitch) return 0;
      const offset = cross % pitch - pitch / 2;
      return Math.abs(offset) > r ? 0 : thick / 2 + Math.sqrt(r * r - offset * offset);
    },
  };
  return { geo, surface };
}

/**
 * Body geometry: group 0 = the painted top, group 1 = bottom + edge lip.
 */
export function buildVolume(def: PartDef, thick: number, bb: BB): { geo: THREE.BufferGeometry; surface: Surface } {
  if (def.cells) return buildCells(def, thick, bb);
  const surf = surfaceOf(def, thick, bb);
  const polys = polysOf(def, bb);
  const w = bb.x1 - bb.x0, h = bb.y1 - bb.y0;
  // ~44 samples across the long side: smooth curves at a phone-friendly triangle count
  const step = Math.max(2.2, Math.min(7, Math.max(w, h) / 44));

  // sample points: the outline (d = 0) plus an interior grid, denser where the surface bends
  const rings = polys.map((p) => densify(p, step * 0.8));
  const xs: number[] = [];
  for (const r of rings) for (const [x, y] of r) xs.push(x, y);
  const nB = xs.length / 2;
  const { R, lip } = surf;
  const distances: number[] = new Array(nB).fill(0);
  // Put a continuous row of samples on the fillet, even on 1 mm rims
  // that would otherwise fall between grid points. Holes face the other way.
  const outward: [number, number][] = [];
  rings.forEach((r, index) => {
    let area = 0;
    for (let i = 0; i < r.length; i++) {
      const [x, y] = r[i], [a, b] = r[(i + 1) % r.length];
      area += x * b - y * a;
    }
    const sign = (area < 0 ? -1 : 1) * (index ? -1 : 1);
    r.forEach(([x, y], i) => {
      const [ax, ay] = r[(i + r.length - 1) % r.length], [bx, by] = r[(i + 1) % r.length];
      const len = Math.hypot(by - ay, bx - ax) || 1;
      const nx = sign * (by - ay) / len, nz = sign * (ax - bx) / len;
      outward.push([nx, nz]);
      const radius = Math.min(step, R);
      for (const offset of [0.21 * radius, 0.86 * radius]) {
        const u = x - nx * offset, v = y - nz * offset;
        if (!surf.inside(u, v)) continue;
        const d = surf.dist(u, v);
        if (d < offset * 0.8) continue;
        xs.push(u, v);
        distances.push(d);
      }
    });
  });
  for (let y = bb.y0 + step / 2; y < bb.y1; y += step / 2) {
    for (let x = bb.x0 + step / 2; x < bb.x1; x += step / 2) {
      const half = (Math.round((x - bb.x0) / (step / 2)) % 2) + (Math.round((y - bb.y0) / (step / 2)) % 2);
      if (!surf.inside(x, y)) continue;
      const d = surf.dist(x, y);
      if (d < Math.min(R, step) || d < step * 0.35) continue;
      // full density on the bends (edge fillet, the tub's inner wall), every other point on the flats
      const bend = d < Math.min(R, thick) + step || (surf.hollow && Math.abs(d - surf.wall - 1.5) < 4);
      if (!bend && (half !== 0 || Math.round((x - bb.x0) / step) % 2 || Math.round((y - bb.y0) / step) % 2)) continue;
      xs.push(x, y);
      distances.push(d);
    }
  }
  const tri = new Delaunator(xs).triangles;

  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  const nV = xs.length / 2;
  const U = (x: number) => (x - bb.x0) / w, V = (y: number) => (bb.y1 - y) / h;
  for (let i = 0; i < nV; i++) {
    const x = xs[i * 2], y = xs[i * 2 + 1];
    pos.push(x, surf.height(distances[i]), y);
    uv.push(U(x), V(y));
  }
  for (let t = 0; t < tri.length; t += 3) {
    const a = tri[t], b = tri[t + 1], c = tri[t + 2];
    const ax = xs[a * 2], ay = xs[a * 2 + 1], bx = xs[b * 2], by = xs[b * 2 + 1], cx = xs[c * 2], cy = xs[c * 2 + 1];
    // drop triangles that bridge across a notch or a hole
    if (!surf.inside((ax + bx + cx) / 3, (ay + by + cy) / 3)) continue;
    if (!surf.inside((ax + bx) / 2, (ay + by) / 2) && Math.hypot(ax - bx, ay - by) > step) continue;
    if (!surf.inside((bx + cx) / 2, (by + cy) / 2) && Math.hypot(bx - cx, by - cy) > step) continue;
    if (!surf.inside((cx + ax) / 2, (cy + ay) / 2) && Math.hypot(cx - ax, cy - ay) > step) continue;
    // face up (+y): in (x, z) the winding must be clockwise seen from above
    const cr = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
    if (cr < 0) idx.push(a, b, c);
    else idx.push(a, c, b);
  }
  const capCount = idx.length;

  // Reuse the clipped cap topology for the inside of a moulded cover.
  // Keep a full perimeter, solid screw bosses and a skin below the fillet.
  const moulded = def.z > 0 && !def.form && !def.cells && !def.lampMesh &&
    (/^(back|lid|door|bottom|cover|bcover|upper|case|shell|hatch|cart|kit_bdoor|kit_batdoor|kit_battcover)$/.test(def.id)
      || def.detail === 'shield' || def.detail === 'plate');
  const recess = moulded ? Math.min(thick * .64, 11) : 0;
  const rim = Math.min(6, Math.min(w, h) * .07);
  const shading: number[] = [];
  if (recess) {
    function depthAt(x: number, y: number, distance: number, height: number) {
      let land = distance - rim;
      for (const b of def.bores ?? []) land = Math.min(land, Math.hypot(x - b.x, y - b.y) - 6);
      const fraction = Math.max(0, Math.min(1, land / Math.max(2, step)));
      return Math.min(recess * fraction, Math.max(0, height - thick * .28));
    }
    surf.undersideAt = (x, y) => depthAt(x, y, surf.dist(x,y), surf.heightAt(x,y));
    for (let i = 0; i < nV; i++) {
      const x = xs[2*i], y = xs[2*i+1];
      const depth = depthAt(x, y, distances[i], pos[3*i+1]);
      const fraction = depth / recess;
      pos.push(x, depth, y);
      uv.push(U(x), V(y));
      const shade = .96 - .26 * fraction - .23 * Math.sin(Math.PI * fraction);
      shading.push(shade, shade, shade);
    }
    for (let i = 0; i < capCount; i += 3)
      idx.push(nV + idx[i], nV + idx[i+2], nV + idx[i+1]);
  } else {
    const bottom = polys.map(p => p.map(([x, y]) => new THREE.Vector2(x, y)));
    const faces = THREE.ShapeUtils.triangulateShape(bottom[0], bottom.slice(1));
    for (const p of bottom) for (const { x, y } of p) {
      pos.push(x, 0, y);
      uv.push(U(x), V(y));
    }
    for (const [a, b, c] of faces) idx.push(nV + a, nV + b, nV + c);
  }
  const undersideCount = idx.length - capCount;
  // Follow the actual outline, including openings. A shallow mould seam
  // catches the light on shells; thinner boards show the laminate edge.
  const colors: number[] = new Array(pos.length).fill(1);
  for (let i = 0; i < shading.length; i++) colors[nV * 3 + i] = shading[i];
  const shell = (def.mat ?? 'plastic') === 'plastic' && lip > 4;
  const pcb = def.mat === 'pcb';
  const inset = shell ? .34 : Math.min(.18, lip * .08);
  const profile = shell
    ? [[0, 0, .63], [.19, 0, .94], [.23, inset, .38], [.28, inset, .42], [.32, 0, 1], [1, 0, 1]]
    : [[0, 0, .65], [.13, 0, 1], [.87, 0, 1], [1, 0, .9]];
  const wallStart=pos.length/3;
  let ringStart = 0;
  for (const r of rings) {
    const n = r.length;
    const base = pos.length / 3;
    let along = 0;
    for (let i = 0; i <= n; i++) {
      const [x, y] = r[i % n];
      const [nx, nz] = outward[ringStart + i % n];
      if (i) along += Math.hypot(x - r[i - 1][0], y - r[i - 1][1]);
      for (const [t, bevel, shade] of profile) {
        pos.push(x - nx * bevel, t * lip, y - nz * bevel);
        uv.push(along / w, t * lip / w);
        if (pcb && t > 0 && t < 1) colors.push(1, .77, .42);
        else colors.push(shade, shade, shade);
      }
    }
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < profile.length - 1; j++) {
        const a = base + i * profile.length + j, b = a + profile.length;
        idx.push(a, a + 1, b, b, a + 1, b + 1);
      }
    }
    ringStart += n;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(idx);
  geo.userData.undersideCount = undersideCount;
  geo.userData.recess = recess;
  geo.userData.lipHeight = lip;
  geo.userData.wallStart=wallStart;
  geo.userData.wallStride=profile.length;
  geo.addGroup(0, capCount, 0);
  geo.addGroup(capCount, idx.length - capCount, 1);
  geo.computeVertexNormals();
  // Keep each fillet tangent at its join with the sidewall. A mesh-normal
  // average alone produces wavering bands of light near the perimeter.
  const normal = geo.getAttribute('normal');
  for (let i = 0; i < nB; i++) normal.setXYZ(i, outward[i][0], 0, outward[i][1]);
  for (let i = nB; i < nV; i++) {
    const d = distances[i];
    if (surf.hollow && d > surf.wall - 0.2 && d < surf.wall + 3.5) continue;
    const cos = Math.max(0, 1 - d / R);
    if (!cos || (surf.hollow && d > surf.wall)) { normal.setXYZ(i, 0, 1, 0); continue; }
    const nx = normal.getX(i), nz = normal.getZ(i);
    const l = Math.hypot(nx, nz);
    if (l < 1e-5) continue;
    const flat = Math.sqrt(1 - cos * cos), slope = cos * (thick - lip) / R;
    const mag = Math.hypot(flat, slope);
    normal.setXYZ(i, nx / l * slope / mag, flat / mag, nz / l * slope / mag);
  }
  return { geo, surface: surf };
}

/** Sweep the dryer's fittings along the barrel. Each station supplies its
 * axial position, vertical radius and transverse radius. The return path
 * inside the rim forms a real opening visible from either end. */
export function buildFitting(kind: NonNullable<PartDef['fitting']>, thick: number, bb: BB): THREE.BufferGeometry {
  const profile = {
    nozzle: [[-26,28,32],[-25,30,34],[-21,30,34],[-19,28,32],[-11,23,29],
      [10,11,20],[21,8,15],[27,8,14],[28,7,13],[28,5,11],[27,4,10],[20,4,11],
      [9,7,16],[-12,19,25],[-26,24,28],[-26,28,32]],
    sleeve:[[-19,23,23],[-18,25,25],[18,25,25],[19,23,23],[19,22,22],[-19,22,22],[-19,23,23]],
    collar: [[-7,0,0],[-7,29,37],[-4,31,40],[4,31,40],[6,30,39],[7,29,38],
      [7,20,33],[-7,20,33],[-7,24,39]],
    intake: Array.from({length: 25}, (_, i) => {
      const a = Math.PI * i / 24;
      return [-16 * Math.cos(a), 23 * Math.sin(a), 34 * Math.sin(a)];
    }),
  }[kind];
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  const N = 56;
  for (const [i, [x, ry, rz]] of profile.entries()) {
    for (let j = 0; j < N; j++) {
      const a = j * Math.PI * 2 / N, z = rz * Math.sin(a);
      if(kind==='sleeve'){
        pos.push(-z,thick/2+ry*Math.cos(a),x);
        uv.push((1-Math.sin(a))/2,(bb.y1-x)/(bb.y1-bb.y0));
      }else pos.push(x, thick / 2 + ry * Math.cos(a), z);
      if(kind!=='sleeve')uv.push((x - bb.x0) / (bb.x1 - bb.x0), (bb.y1 - z) / (bb.y1 - bb.y0));
      if (!i) continue;
      const u = (i - 1) * N + j, v = (i - 1) * N + (j + 1) % N;
      idx.push(u, v, u + N, v, v + N, u + N);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  const outer = (kind === 'nozzle' ? 9 : kind === 'collar' ? 5 : kind==='sleeve'?3:profile.length - 1) * N * 6;
  geo.addGroup(0, outer, 0);
  if (outer < idx.length) geo.addGroup(outer, idx.length - outer, 1);
  geo.computeVertexNormals();
  return geo;
}
