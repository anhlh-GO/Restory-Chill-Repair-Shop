import ts from 'typescript';
import fs from 'node:fs';
import assert from 'node:assert/strict';
// Use real geometry, stacks, camera rays and dependencies. Textures only need a canvas stub.
globalThis.document = { createElement: () => ({ getContext: () => fakeCtx }) };
globalThis.Image = class {};
const fake = () => {};
import path from 'node:path';
const fakeCtx = new Proxy({}, { get: (o, k) => o[k] ?? (() => fakeCtx) });

globalThis.Path2D = class {
  constructor() {
    return new Proxy({}, { get: (o, k) => (k === 'outline' ? o[k] : (o[k] ?? fake)) });
  }
};
import * as THREE from 'three';
import * as RB from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import Delaunator from 'delaunator';
const modules = new Map();
function load(file) {
  if (file.endsWith('skins.ts')) return new Proxy({}, { get: () => () => null });
  if (!modules.has(file)) {
    const exp = {};
    modules.set(file, exp);
    const mod = ts.transpile(fs.readFileSync(file, 'utf8'), {
      target: ts.ScriptTarget.ES2023,
      module: ts.ModuleKind.CommonJS,
    });
    Function(
      'exports',
      'require',
      mod,
    )(exp, (name) =>
      name === 'three'
        ? THREE
        : name === './stage'
          ? { THREE }
          : name === 'delaunator'
            ? { __esModule: true, default: Delaunator }
            : name.startsWith('three/examples')
              ? RB
              : load(path.resolve(path.dirname(file), name + '.ts')),
    );
  }
  return modules.get(file);
}
const { LEVELS } = load('src/content/story.ts');

const { PartModel, computeStacks } = load('src/three/models.ts');
const { handTool } = load('src/three/handTools.ts');
const { makeBrush, makeCloth, makeSponge } = load('src/three/models.ts');
const tools = [
  makeBrush(),
  makeCloth(),
  makeSponge(),
  ...['iron', 'foamer', 'mister', 'blower', 'hose', 'dryer'].map(handTool),
];
for (const tool of tools) {
  const extent = new THREE.Box3().setFromObject(tool, true).getSize(new THREE.Vector3());
  assert(extent.toArray().every((x) => Number.isFinite(x) && x > 5));
}
console.log('PASS volumetric tools', tools.length);
const size = { W: 360, H: 499, U: 499 / 590 };
const ray = new THREE.Raycaster(),
  cam = new THREE.PerspectiveCamera(32, size.W / size.H, 1, 4000);
const stage = {
  rayAt(x, y) {
    ray.setFromCamera(new THREE.Vector2((x * 2) / size.W - 1, 1 - (y * 2) / size.H), cam);
    return ray;
  },
  THREE,
  TILT: 0.5,
  resizeStage: fake,
  toScreen(v) {
    const n = v.clone().project(cam);
    return { x: ((1 + n.x) * size.W) / 2, y: ((1 - n.y) * size.H) / 2 };
  },
  toWorld(x, y, h, out) {
    ray.setFromCamera(new THREE.Vector2((x * 2) / size.W - 1, 1 - (y * 2) / size.H), cam);
    return ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -h), out);
  },
};
const exp = {};
const mod = ts.transpile(fs.readFileSync('src/three/bench3d.ts', 'utf8'), {
  target: ts.ScriptTarget.ES2023,
  module: ts.ModuleKind.CommonJS,
});
Function(
  'exports',
  'require',
  mod,
)(exp, (n) =>
  n === './mount' ? load('src/three/mount.ts') : n === '../content/device'
    ? { SCREW_R: 7 }
    : n === './props'
      ? load('src/three/props.ts')
      : n === '../content/meta'
        ? { tierOf: () => 0 }
        : n === '../content/skins'
          ? { skin: () => null }
          : n === './stage'
            ? stage
            : n === '../core/view'
              ? { view: size }
              : n === '../core/tween'
                ? { follow: (r, t) => 1 - Math.exp(-r * t) }
                : {},
);
const g = Object.create(exp.Bench3D.prototype);
Object.assign(g, { tilt: new WeakMap(), dt: 1 / 60, paint: fake, smoothY: (p, y) => y, roll: 0, pitch: 0 });

let hearts = 0;
const bmodule = {};
Function(
  'exports',
  'require',
  ts.transpile(fs.readFileSync('src/scenes/bench.ts', 'utf8'), {
    target: ts.ScriptTarget.ES2023,
    module: ts.ModuleKind.CommonJS,
  }),
)(bmodule, (n) =>
  n === '../core/fx'
    ? { stepHeart: () => hearts++ }
    : n === '../core/view'
      ? { view: size }
      : n === '../core/draw'
        ? load('src/core/draw.ts')
        : {},
);
Object.assign(g, {
  deviceBounds: new THREE.Box3(),
  deviceHalf: new THREE.Vector3(),
  devRoot: new THREE.Group(),
  devInner: new THREE.Group(),
  orient: new THREE.Quaternion(),
});
g.devRoot.add(g.devInner);
g.coatings = new WeakMap();
let rimCount = 0,
  holes = 0;
g.trayPivot = new THREE.Vector3();
g.ok = true;
const bench = Object.create(bmodule.Bench.prototype);
Object.assign(bench, { g3: g, host: { journal: true }, time: 0, trayLayout: new Map() });
g.b = bench;
for (const reverse of [false, true]) {
  bench.phase = reverse ? 'rebuild' : 'apart';
  bench.parts = Array.from({ length: 5 }, () => ({ def: { kind: 'screw' }, state: reverse ? 'out' : 'in' }));
  hearts = 0;
  for (const [i, p] of bench.parts.entries()) {
    p.state = reverse ? 'in' : 'out';
    bench.assemblyHeart(true, 10, 10);
    assert.equal(hearts, Number(i === 4));
  }
}
console.log('PASS one heart after five screws, both ways');
cam.position.set(0, 850, 350);
cam.lookAt(0, 0, 0);
cam.updateMatrixWorld();
g.desk = new THREE.Group();
g.layoutDesk();
assert.equal(g.desk.children.length, 2);
const [wood, mat] = g.desk.children;
assert(wood.renderOrder < mat.renderOrder && mat.renderOrder < g.devRoot.renderOrder);
assert.equal(mat.material.length, 6);
for (const material of [wood.material, ...mat.material]) assert.equal(material.depthWrite, false);
console.log('PASS desk and all 6 mat faces render behind rotating models');
let runs = 0,
  minScale = 1,
  limit = 0;
for (const level of LEVELS) {
  if (process.argv[2] && level.device.id !== process.argv[2]) continue;
  const device = level.device;
  g.devInner.clear();
  g.owner = new Map();
  bench.L = level;
  bench.parts = device.parts.map((def) => ({ def, state: 'in', pop: 0, wig: 0, spot: null }));
  g.stacks = computeStacks(device);
  g.models = new Map();
  for (const p of bench.parts) {
    const m = new PartModel(p.def, g.stack(p).thick, device.hasBack && p.def.z === 0);
    for (const hole of p.def.bores ?? []) {
      m.group.updateMatrixWorld(true);
      holes++;
      for (const [dx, dy] of [
        [0, 0],
        [2, 0],
        [0, 2],
        [-2, 0],
        [0, -2],
      ]) {
        const shaft = new THREE.Raycaster(
          new THREE.Vector3(hole.x + dx, 200, hole.y + dy),
          new THREE.Vector3(0, -1, 0),
        );
        const hits = shaft.intersectObject(m.group);
        assert(!hits.length, device.id + ' blocked bore ' + p.def.id + ' ' + hole.bolt + ' ' + [dx, dy]);
      }
    }
    g.models.set(p, m);
    g.owner.set(m.group, p);
    g.partInDevice(p);
    if (level.day > 15) p.def.draw(fakeCtx, { view: 'F', inDevice: true });
    if (level.dirty.includes(p.def.id) && !p.def.lampMesh) {
      bench.focus = p;
      p.dirt = [{}, {}];
      p.dirtVer = 1;
      bench.prepareRim(p, { act: 'foam' });
      for (const pt of bench.rim) pt.amount = 1;
      g.paintRim(m, 'foam');
      for (const mesh of [m.frontMesh, m.back?.mesh].filter(Boolean)) {
        const geo = mesh.geometry,
          colors = geo.attributes.color;
        for (let i = geo.userData.wallStart; i < colors.count; i++) assert(colors.getX(i) > 0.7);
        rimCount++;
      }
      for (const pt of bench.rim) pt.scrub = 1;
      bench.prepareRim(p, { act: 'scrub' });
      g.paintRim(m, 'scrub');
      const wall = m.frontMesh.geometry;
      const sample = () => wall.attributes.film.getX(wall.userData.wallStart);
      assert(Math.abs(sample() - .22) < .001);
      const coating = m.frontMesh.material[1];
      if (!m.dual) m.paintUnderside(1, () => {});
      assert.equal(m.frontMesh.material[1], coating);
      bench.prepareRim(p, { act: 'rinse' });
      g.paintRim(m, 'rinse');
      assert(Math.abs(sample() - .22) < .001);
      for (const pt of bench.rim) pt.amount = 1;
      p.dirtVer++;
      g.paintRim(m, 'rinse');
      assert.equal(sample(), 0);
      bench.rim = [];
      g.paintRim(m, undefined);
      bench.focus = null;
    }
    if (level.dirty.includes(p.def.id) && !m.dual) {
      m.paintUnderside(1, () => {});
      const mesh = m.frontMesh;
      assert(mesh.geometry.groups.length === 3);
      assert.equal(
        mesh.geometry.groups.reduce((a, b) => a + b.count, 0),
        mesh.geometry.index.count,
      );
      assert.notEqual(m.underside.tex, m.tex);
      m.paintUnderside(-1, () => {});
    }
  }
  g.layoutStacks();
  for (const [W,H,opening=0] of [
    [360,499],
    [390,463],
    [360,590],
    ...(device.id==='headphones'?[[360,499,1],[390,463,1],[360,590,1]]:[]),
  ]) {
    g.opening=opening;
    Object.assign(size, { W, H, U: Math.min(W / 390, H / 590) });
    const D = H / 2 / Math.tan((Math.PI * 16) / 180);
    cam.aspect = W / H;
    cam.position.set(0, D * Math.cos(0.5), D * Math.sin(0.5));
    cam.up.set(0, 0, -1);
    cam.lookAt(0, 0, 0);
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();

    bench.trayKey = '';
    const loose = bench.parts.filter(p=>p.def.kind!=='screw');
    bench.trayPos(loose[0]);
    assert.equal(bench.trayLayout.size,loose.length,device.id+' tray '+W+'x'+H);
    bench.deviceZoom = 1;
    let disassembled = [];
    while (bench.countIn()) {
      let removed = 0;
      for (const face of device.hasBack ? [0, Math.PI] : [0]) {
        g.orient.setFromEuler(new THREE.Euler(0.5, 0, face));
        g.syncDevice();
        let pool = bench.parts.filter((p) => p.state === 'in' && bench.visibleOnSide(p));
        for (const p of pool) {
          if (!bench.canRemove(p)) continue;
          const pt = g.grip(p, pool);
          if (!pt) continue;
          if (g.pick(pt.x, pt.y, pool) !== p) continue;
          p.state = 'out';
          removed++;
          runs++;
          disassembled.push(p);
          pool = pool.filter((q) => q !== p);
        }
      }
      assert(removed, device.id + ' ' + bench.parts.filter((p) => p.state === 'in').map((p) => p.def.id));
    }
    bench.phase='rebuild';
    bench.driver={busy:false};
    bench.host.delayedAssembly=LEVELS.indexOf(level)>=4;
    bench.resetAssemblyGuide();
    for (const p of disassembled.reverse()) {
      assert(bench.canFit(p));
      bench.updateAssemblyGuide(6.99);
      if (bench.host.delayedAssembly) {
        assert(!bench.parts.some(q=>bench.showAssemblyGuide(q)));
        bench.updateAssemblyGuide(.011);
        const shown=bench.parts.filter(q=>bench.showAssemblyGuide(q));
        assert.equal(shown.length,1,device.id);
        assert(bench.canFit(shown[0]));
        bench.idle=0;
        bench.updateAssemblyGuide(1);
        assert(bench.showAssemblyGuide(shown[0]));
      }else assert(bench.showAssemblyGuide(p));
      p.state = 'in';
      bench.resetAssemblyGuide();
    }
  }
}
if (!process.argv[2])
  assert.equal(
    runs,
    LEVELS.reduce((n, l) => n + l.device.parts.length * (l.device.id==='headphones'?6:3), 0),
  );
console.log('PASS raycast removal and reverse assembly', runs, 'coated meshes', rimCount, 'bores', holes);
