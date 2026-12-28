import ts from 'typescript';
import fs from 'node:fs';
import assert from 'node:assert/strict';
// Use real geometry, stacks, camera rays and dependencies. Textures only need a canvas stub.
globalThis.document = { createElement: () => ({ getContext: () => fakeCtx, setAttribute:()=>{} }) };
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
          ? { THREE, resizeStage:fake, renderStockView:scene=>scene.updateMatrixWorld(true) }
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

// Use real supply meshes and camera rays, including orders with four identical wires.
const { StockScene } = load('src/three/stockScene.ts');
const { supplyOrder } = load('src/content/supplies.ts');
let stockCount = 0;
globalThis.window = { devicePixelRatio: 1 };
globalThis.requestAnimationFrame = () => 1;
for (const [index, level] of LEVELS.entries()) {
  const labels = supplyOrder(index,level).flatMap(item=>Array(item.count).fill(item.label));
  if(!labels.length) continue;
  labels.push(load('src/content/drivers.ts').driverFor(level.device.id).label);
  let height=640;
  const sheet = {isConnected:true,append:fake,addEventListener:fake,getBoundingClientRect:()=>({width:360,height,left:0,top:0})};
  const order=labels.map((_,i)=>i).reverse(),placed=new Set();
  const anchors=labels.map((_,i)=>({getBoundingClientRect:()=>({width:43,height:36,left:100+30*(i%4),top:300})}));
  const shop = new StockScene(sheet,labels,anchors,order,placed,true,labels.length);
  for (height of [580,703,824]){
    placed.clear();
    shop.layout();
    shop.draw(0);
    for(const id of order.slice().reverse()){
      const {x,y}=shop.items[id].pose;
      assert.equal(shop.pick(x,y/shop.aspect),id,level.device.id+' '+id);
      shop.drag(id,33,50);
      shop.settle(id);
      shop.draw(performance.now()+500);
      assert.equal(shop.pick(x,y/shop.aspect),id);
      placed.add(id);
      shop.settle(id);
      shop.draw(performance.now()+500);
      assert.notEqual(shop.pick(x,y/shop.aspect),id);
      stockCount++;
    }
  }
}
console.log('PASS 3D supply picks, cancelled drags and checkout',stockCount);
delete globalThis.requestAnimationFrame;
delete globalThis.window;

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
  initStage: () => false,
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
  n === '../scenes/grime' ? load('src/scenes/grime.ts') :
  n === './toolContact' ? load('src/three/toolContact.ts') :
  n === './models' ? { computeStacks } :
  n === './handTools' ? { handTool } :
  n === '../content/drivers' ? load('src/content/drivers.ts') : n === './mount' ? load('src/three/mount.ts') : n === '../content/device'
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
  n === '../core/tween' ? {...load('src/core/tween.ts'),cancelTag:fake,wait:fake} :
  n === '../core/audio' ? {sfx:{stopDevice:fake,fanfare:fake},haptic:fake} : n === './clean' ? load('src/scenes/clean.ts') : n === '../core/fx'
    ? { stepHeart: () => hearts++ }
    : n === '../core/view'
      ? { view: size }
      : n === '../core/draw'
        ? load('src/core/draw.ts')
        : {},
);
// Final assembly should go straight to one win, even after a pause or a tap.
{
  const previous=size.over;
  size.over=175;
  for(const zoom of [.8,1,1.5]){
    let wins=0;
    const bench=Object.create(bmodule.Bench.prototype);
    Object.assign(bench,{phase:'rebuild',deviceZoom:zoom,powerTime:0,drag:{kind:'none'},
      g3:{ok:true,resetPose:fake},interruptInput:fake,host:{onComplete:()=>wins++}});
    bench.advance();
    assert.equal(bench.phase,'done');
    bench.down(size.W/2,size.H*.8);
    assert.equal(bench.drag.kind,'none');
    bench.updateReveal(.8);
    assert.equal(bench.center.y,(size.H-size.over)/2);
    assert.equal(bench.deviceZoom,1.14);
    assert(bench.revealTurn>.29);
    bench.updateReveal(0);
    assert.equal(bench.powerTime,.8);
    bench.updateReveal(1.45);
    assert(bench.revealTurn<-.29);
    bench.updateReveal(.74);
    assert.equal(wins,0);
    bench.updateReveal(.02);
    bench.updateReveal(1);
    assert.equal(wins,1);
    assert(Math.abs(bench.revealTurn)<1e-6);
  }
  size.over=previous;
  console.log('PASS centered 3s reveal, zoom limits, pause, tap and single win');
}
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
Object.assign(bench, { g3: g, host: {}, time: 0, trayLayout: new Map() });
g.b = bench;
g.driver = new THREE.Group();
g.seatedDriver = new THREE.Quaternion();
g.driverAxis = new THREE.Vector3(0,1,0);
let turns=0;
{
  const drag = Object.create(bmodule.Bench.prototype);
  const heads = [90,100,135].map(x=>({def:{kind:'screw',side:'A'},x,y:150,state:'in'}));
  let hit;
  Object.assign(drag, {phase:'apart',parts:heads,driver:{busy:false},home:p=>p,
    canRemove:p=>p!==heads[0],isTopAt:()=>true,unscrew:p=>{hit=p}});
  drag.tryScrew(89,150);
  assert.equal(hit,heads[1]); // a blocked neighbour must not eat the drag
  drag.tryScrew(182,152,31,{x:45,y:152});
  assert.equal(hit,heads[2]); // fast swipe
  hit=null;
  drag.tryScrew(182,205,31,{x:45,y:205});
  assert.equal(hit,null);
  drag.drag={kind:'driver',moved:true};
  drag.driver.held=true;
  drag.up(100,150);
  assert.equal(hit,heads[1]); // finger on head rather than the offset tip
  console.log('PASS screwdriver sweep, blocked neighbour, miss and direct drop');
}
// The first two levels guide a moving player without mistaking a spin for progress.
{
  const guide=Object.create(bmodule.Bench.prototype);
  let shown=0;
  Object.assign(guide,{
    phase:'apart',host:{tutorial:true},drag:{kind:'spin'},driver:{busy:false},
    idle:0,hintT:0,suggestion:()=>({}),drawTutorial:()=>shown++,
  });
  for(const [seconds,expected] of [[4.99,0],[5.1,1],[8.5,1],[10.1,2]]){
    guide.apartWait=seconds;
    guide.drawHints(fakeCtx);
    assert.equal(shown,expected);
  }
  guide.host.apartGuideInterval=2;
  shown=0;
  for(const [seconds,expected] of [[1.99,0],[2.1,1],[3.6,1],[4.1,2]]){
    guide.apartWait=seconds;
    guide.drawHints(fakeCtx);
    assert.equal(shown,expected);
  }
  guide.host.tutorial=false;
  guide.drawHints(fakeCtx);
  assert.equal(shown,2);
  for(const delay of [10,15,20]){
    guide.host.guideDelay=delay;
    for(const phase of ['apart','repair','rebuild']){
      guide.phase=phase;
      for(const elapsed of [delay-.1,delay+.1,delay+4,2*delay+.1]){
        guide.stalled=guide.apartWait=guide.assemblyWait=elapsed;
        const before=shown;
        guide.drawHints(fakeCtx);
        assert.equal(shown-before,Number(elapsed>=delay && elapsed%delay<3));
      }
    }
  }
  const recipe=['blower','brush','blower','cloth'].map(tool=>({tool}));
  guide.host.tutorial=true;
  guide.shuffleRack({side:0,recipes:[recipe]});
  assert.deepEqual(guide.rack,recipe.map(step=>step.tool));
  for(let i=1;i<recipe.length;i++)assert(guide.slotX(i)>guide.slotX(i-1));
  guide.host.tutorial=false;
  guide.shuffleRack({side:0,recipes:[recipe]});
  assert.deepEqual(guide.rack.slice().sort(),['blower','brush','cloth']);
  const {profileFor,recipeFor}=load('src/scenes/clean.ts');
  let cases=0;
  for(const [index,level] of LEVELS.entries())for(const id of level.dirty){
    const part=level.device.parts.find(p=>p.id===id);
    for(const seed of [.1,.5,.92]){
      const f=profileFor(part,()=>seed);
      const plan=recipeFor(part,{has:{loose:!!f.loose,dust:!!f.dust,prints:!!f.prints,grime:!!f.grime}});
      const order=plan.map(s=>s.tool), unique=[...new Set(order)];
      guide.host.tutorial=index<2;
      guide.shuffleRack({side:0,recipes:[plan]});
      if(index<2)assert.deepEqual(guide.rack,order);
      else{
        if(unique.length>1)assert.notDeepEqual(guide.rack,unique);
        assert.deepEqual(guide.rack.slice().sort(),unique.sort());
      }
      guide.rack.forEach((tool,i)=>{
        const x=guide.slotX(i);
        assert(x>0 && x<size.W);
        assert.equal(guide.rack[Math.round((x-guide.slotX(0))/guide.slotWidth())],tool);
      });
      cases++;
    }
  }
  console.log('PASS recipe-only tool racks and slot positions',cases);
  console.log('PASS rotating tutorial cadence, ordered repeat slots and regular rack');
}
// The lower meter belongs to the active tool, independent of recipe length.
{
  const meter=Object.create(bmodule.Bench.prototype);
  const goal={goal:['dust'],tool:'brush',act:'brush'};
  const focus={dirt:[{left:{dust:1}}],recipes:[[goal,goal,goal]],stepI:1,side:0};
  Object.assign(meter,{focus,host:{tutorial:false},toolPos:{},rack:[],time:1,showStepDoneUntil:0});
  const labels=[];
  const ctx=new Proxy({fillText:s=>labels.push(s)},{get:(o,k)=>o[k]??(()=>fakeCtx)});
  meter.beginStep(focus);
  meter.focusUI(ctx);
  assert.equal(labels.at(-1),'0%');
  focus.dirt[0].left.dust=.55;
  meter.focusUI(ctx);
  assert.equal(labels.at(-1),'50%');
  focus.dirt[0].left.dust=1-.96*.9;
  assert(meter.toolProgress(focus,goal)<1);
  focus.dirt[0].left.dust=1-.97*.9;
  assert.equal(meter.toolProgress(focus,goal),1);
  meter.focusUI(ctx);
  assert.equal(labels.at(-1),'100%');
  meter.showStepDoneUntil=1.3;
  meter.focusUI(ctx);
  assert.equal(labels.at(-1),'100%');
  meter.time=1.5;focus.stepI++;
  meter.beginStep(focus);
  meter.focusUI(ctx);
  assert.equal(labels.at(-1),'0%');
  console.log('PASS independent cleaning meter',labels.join(' '));
}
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
// A raised key under just one edge of the pad must lift it immediately.
// Use the actual hand models, and rotate the workpiece under the pointer.
{
  const p={def:{id:'test'},side:0,sc:1,dirt:[0,1].map(()=>({left:{loose:0},x0:-68,y0:-45,w:136,h:90,grid:{loose:[],dust:[],foam:[],grime:[],prints:[],water:[]}}))};
  const group=new THREE.Group();
  const shell=new THREE.Mesh(new THREE.BoxGeometry(136,14,90));
  const key=new THREE.Mesh(new THREE.BoxGeometry(8,22,10));
  key.position.set(15,14,0);
  group.add(shell,key);
  const part={group,thick:14};
  const b={L:LEVELS[0],toolAim:-.7,scrubPhase:1,time:0,
    toolPos:{x:180,y:240,rest:false,scrub:1},step:()=>({tool:b.chosen,act:'foam'})};
  const scene=new exp.Bench3D(b);
  scene.models.set(p,part);
  [scene.brush,scene.cloth,scene.sponge]=tools;
  for (const tool of tools.slice(0,3)) scene.measureTool(tool);
  group.updateMatrixWorld(true);
  const keyPt=stage.toScreen(new THREE.Vector3(15,25,0));
  assert(Math.abs(scene.cleanPoint(p,keyPt.x,keyPt.y).height-25)<.001);
  key.visible=false;
  assert(scene.cleanPoint(p,keyPt.x,keyPt.y).height<8);
  key.visible=true;
  const up=new THREE.Vector3(0,1,0);
  const pad=scene.sponge, bounds=scene.bounds.get(pad);
  assert.equal(scene.collision.clearance(pad,bounds,group,up),25);
  pad.position.set(0,25,0);
  assert.equal(scene.collision.clearance(pad,bounds,group,up),0);
  let tests=0;
  for(const name of ['brush','cloth','sponge','mister','foamer','blower','hose','dryer']) {
    b.chosen=name;
    b.spraying=Number(!['brush','cloth','sponge'].includes(name));
    for(const angle of [0,.4,1.55,2.4,Math.PI,4.7,5.2,6.28]){
      p.side=Number(Math.cos(angle)<0);
      group.rotation.set(.27,.09,angle);
      group.updateMatrixWorld(true);
      for(const x of [180,190,205,254,300,180]){
        b.time+=1/60;
        b.toolPos.x=x;
        const objs=[];
        scene.cleanTools(p,part,objs);
        const tool=objs[0];
        const eye=cam.position.clone().sub(tool.position).normalize();
        const gap=scene.collision.clearance(tool,scene.bounds.get(tool),group,eye);
        assert(gap<.001,name+' clipped '+gap+' at '+angle);
        const pos=stage.toScreen(tool.position);
        assert(Math.abs(pos.x-x-(b.spraying?Math.cos(b.toolAim)*30*size.U:0))<.01,name+' tip drift');
        tests++;
      }
    }
  }
  const driver=load('src/three/models.ts').makeScrewdriver();
  scene.measureTool(driver);
  scene.driver=driver;
  scene.devRoot.add(scene.devInner);
  scene.devInner.add(group);
  group.rotation.set(0,0,0);
  b.parts=[];
  b.driver={x:95,y:245,held:true,ang:0,twist:0,stand:0};
  scene.placeDriver();
  assert(scene.heldTip>16,'shaft must clear key even if bit is outside the part');
  assert(Math.abs(stage.toScreen(driver.position).x-b.driver.x)<.01);
  console.log('PASS raised key, hidden mesh, sweeping and reversing on rotating surfaces',tests);
}
g.desk = new THREE.Group();
g.layoutDesk();
assert.equal(g.desk.children.length, 2);
const [wood, mat] = g.desk.children;
assert(wood.renderOrder < mat.renderOrder && mat.renderOrder < g.devRoot.renderOrder);
assert.equal(mat.material.length, 6);
for (const material of [wood.material, ...mat.material]) assert.equal(material.depthWrite, false);
console.log('PASS desk and all 6 mat faces render behind rotating models');
const contact = new (load('src/three/toolContact.ts').ToolContact)();
const samplePad = makeSponge();
const sampleBounds = new THREE.Box3().setFromObject(samplePad,true);
const towardsCamera = new THREE.Vector3(.15,1,.43).normalize();
let contacts=0;
// Remove only the prerequisites of each target. A fixed walkthrough can
// accidentally hide a blocked grip by taking an unrelated part out first.
let independent = 0, recessed = 0, roundCells = 0;
function checkAccess(device) {
  const by = id => bench.parts.find(p => p.def.id === id);
  const reset = () => { for (const q of bench.parts) q.state = 'in'; };
  function expose(p) {
    for (const q of bench.blockers(p)) {
      q.state = 'out';
      expose(q);
    }
  }
  for (const face of device.hasBack ? [0, Math.PI] : [0]) {
    g.orient.setFromEuler(new THREE.Euler(.5, 0, face));
    g.syncDevice();
    for (const p of bench.parts) {
      if (!bench.visibleOnSide(p) || !p.def.z) continue;
      reset();
      expose(p);
      const pool = bench.parts.filter(q => q.state === 'in' && bench.visibleOnSide(q));
      const pt = g.grip(p, pool);
      const label = device.id + '/' + p.def.id;
      assert(pt, label + ' unreachable with just its own blockers removed');
      assert.equal(bench.hitDevice(pt.x, pt.y, true)?.def.id, p.def.id, label);
      independent++;
    }
  }
  reset();
  if (device.id === 'gamepad') {
    const contact = by('kit_touchpad');
    assert(!bench.canRemove(contact));
    expose(by('bottom'));
    by('bottom').state = 'out';
    for (const id of ['kit_touchpad','g5','cable','rumbleL','rumbleR','shoulderL','shoulderR'])
      assert(bench.canRemove(by(id)), id);
    // Both shoulder lips are reachable from the back without flipping.
    for (const id of ['shoulderL', 'shoulderR']) {
      const shoulder = by(id);
      const pool = bench.parts.filter(p => p.state === 'in');
      const point = g.grip(shoulder, pool);
      assert(point && bench.hitDevice(point.x, point.y, true) === shoulder, id + ' rear lip');
    }
    const pos = g.homeScreen(contact);
    const off = pos.y + contact.def.h * bench.k / 2 + 5;
    assert.notEqual(bench.hitDevice(pos.x, off)?.def.id, 'kit_touchpad');
    assert.equal(bench.hitDevice(pos.x, off, true)?.def.id, 'kit_touchpad');
    const drag = Object.create(bmodule.Bench.prototype);
    let lifted;
    Object.assign(drag, { g3: g, removePart: p => { lifted = p; }, returnHome: () => { lifted = null; } });
    for (const stroke of [4, 18]) {
      // Some devices coalesce the move into pointer-up.
      drag.drag = { kind: 'part', from: 'device', rt: contact, sx: pos.x, sy: off };
      drag.up(pos.x + stroke * size.U, off);
      assert(lifted === (stroke === 4 ? null : contact), 'contact pull ' + stroke);
    }
    for (const id of ['cable','kit_touchpad','g5']) {
      assert(!bench.canRemove(by('board')));
      by(id).state = 'out';
    }
    assert(bench.canRemove(by('board')));
    reset();
  }
  if (device.id === 'handheld') {
    assert(bench.canRemove(by('cart')) && bench.canRemove(by('sd')));
    assert(!bench.canRemove(by('battery')));
    const cells = g.stack(by('battery'));
    assert(cells.elev < g.stack(by('back')).top && cells.top < g.stack(by('door')).elev);
    assert.equal(g.models.get(by('battery')).frontMesh.geometry.userData.cells, 4);
    expose(by('back'));
    by('back').state = 'out';
    assert(bench.canRemove(by('kit_hinge')) && bench.canRemove(by('b1')) && bench.canRemove(by('b2')));
    assert(!bench.canRemove(by('board')));
    reset();
  }
}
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
    const geo = m.frontMesh?.geometry;
    if (geo?.userData.recess) {
      const { position } = geo.attributes;
      const group = geo.groups[1];
      let depth = 0;
      for (let i = group.start; i < group.start + geo.userData.undersideCount; i++)
        depth = Math.max(depth, position.getY(geo.index.getX(i)));
      assert(depth > .1, device.id + '/' + p.def.id + ' flat interior');
      recessed++;
    }
    if (p.def.cells) {
      const count = p.def.cells.count;
      assert.equal(geo.userData.cells, count);
      const centre = count === 1 ? 0 : p.def.h / count / 2;
      const crest = m.surface.heightAt(0, centre);
      assert(crest > m.thick * .9);
      if (count > 1) assert.equal(m.surface.heightAt(0, 0), 0, 'gap between cans');
      const rays = new THREE.Raycaster(new THREE.Vector3(0,100,centre),new THREE.Vector3(0,-1,0));
      const hit = rays.intersectObject(m.frontMesh)[0];
      assert(hit && Math.abs(hit.point.y - crest) < .1, device.id + ' curved cell body');
      roundCells += count;
    }
    if (level.dirty.includes(p.def.id)) {
      for(const angle of [0,1.3,Math.PI]){
        m.group.rotation.set(.22,.11,angle);
        m.group.updateMatrixWorld(true);
        samplePad.position.set(0,0,0);
        const raise=contact.clearance(samplePad,sampleBounds,m.group,towardsCamera);
        assert(Number.isFinite(raise) && raise>=0);
        samplePad.position.addScaledVector(towardsCamera,raise+.45);
        const remaining=contact.clearance(samplePad,sampleBounds,m.group,towardsCamera);
        assert(remaining<.001,device.id+' '+p.def.id+' pad clipped '+remaining);
        contacts++;
      }
      m.group.rotation.set(0,0,0);
    }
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
      const layer = new Float32Array(400).fill(.5);
      const grid = {loose:layer,dust:layer,foam:layer,prints:layer,water:layer,grime:layer};
      for(const side of p.dirt) Object.assign(side,{grid,x0:-250,y0:-250,w:500,h:500});
      bench.prepareRim(p, {act:'air'});
      g.paintRim(m,'air');
      p.dirtVer++;
      g.paintRim(m,'brush');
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
    bench.phase='apart';
    bench.driver={busy:false};
    if (H === 499 && !opening) checkAccess(device);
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
          if(p.def.kind==='screw'){
            let caught=null;
            bench.unscrew=q=>{caught=q};
            bench.tryScrew(pt.x,pt.y);
            assert(caught===p,device.id+' missed '+p.def.id);
            bench.screw=p;
            bench.screwFeed=4;
            const point=bench.home(p);
            Object.assign(bench.driver,point,{ang:.9,stand:1,twist:1.18});
            g.partInDevice(p);
            const driver=g.placeDriver();
            const screw=g.models.get(p).group;
            const axis=new THREE.Vector3(0,1,0).applyQuaternion(screw.getWorldQuaternion(new THREE.Quaternion()));
            const tool=new THREE.Vector3(1,0,0).applyQuaternion(driver.quaternion);
            assert(axis.dot(tool)>.999,device.id+' axis '+p.def.id);
            const notch=new THREE.Vector3(1,0,0).applyQuaternion(screw.getWorldQuaternion(new THREE.Quaternion()));
            const bit=new THREE.Vector3(0,0,1).applyQuaternion(driver.quaternion);
            assert(notch.dot(bit)>.999,device.id+' slot '+p.def.id);
            bench.screw=null;bench.screwFeed=0;
            turns++;
          }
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
    const index=LEVELS.indexOf(level);
    bench.host.delayedAssembly=index>=2;
    bench.host.guideDelay=index<5?10:index<14?15:20;
    bench.resetAssemblyGuide();
    for (const p of disassembled.reverse()) {
      assert(bench.canFit(p));
      bench.updateAssemblyGuide(bench.host.guideDelay-.01);
      if (bench.host.delayedAssembly) {
        assert(!bench.parts.some(q=>bench.showAssemblyGuide(q)));
        bench.updateAssemblyGuide(.01);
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
console.log('PASS independent grip points', independent, 'recesses', recessed, 'cylindrical cells', roundCells);
console.log('PASS driver locks and axial turns',turns);
console.log('PASS raycast removal and reverse assembly', runs, 'coated meshes', rimCount, 'bores', holes);

console.log('PASS cleaning contact on real parts',contacts);
