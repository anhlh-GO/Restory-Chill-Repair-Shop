import assert from 'node:assert/strict';
import ts from 'typescript';
import fs from 'node:fs';
import path from 'node:path';
const noop = () => {};
let hearts = 0;
const stub = new Proxy({}, { get: () => noop });
globalThis.Path2D = class {
  constructor() {
    return new Proxy(this, { get: (o, k) => o[k] ?? noop });
  }
};
const cache = new Map();
function load(file) {
  file = path.resolve(file);
  if (file.endsWith('view.ts')) return { view: { U: 1, W: 337, H: 497, top: 0 } };
  if (file.endsWith('fx.ts')) return { emit: noop, stepHeart: () => hearts++ };
  if (file.endsWith('skins.ts')) return stub;
  if (file.endsWith('audio.ts')) return { sfx: stub, haptic: noop };
  if (!cache.has(file)) {
    const result = {};
    cache.set(file, result);
    const code = ts.transpile(fs.readFileSync(file, 'utf8'), {
      target: ts.ScriptTarget.ES2023,
      module: ts.ModuleKind.CommonJS,
    });
    Function('exports', 'require', code)(result, (k) => load(path.resolve(path.dirname(file), k + '.ts')));
  }
  return cache.get(file);
}
const { serviceGame } = load('src/scenes/service.ts');
const { LEVELS } = load('src/content/story.ts');
const counts = {};
const { Minigame } = load('src/scenes/minigames.ts');
const { electronicsGame, layout, loom } = load('src/scenes/electronics.ts');
const solderLevels = new Set();
let joints = 0;
const { profileFor, recipeFor } = load('src/scenes/clean.ts');
let tested = 0;
{
  const { apply, LAYERS } = load('src/scenes/grime.ts');
  const ctx = new Proxy({createRadialGradient:()=>({addColorStop:noop})},{get:(o,k)=>o[k]??noop});
  const each = fn => Object.fromEntries(LAYERS.map(k=>[k,fn()]));
  const face = {x0:0,y0:0,w:80,h:80,res:1,pending:new Set(),
    layers:each(()=>({getContext:()=>ctx})),grid:each(()=>new Float32Array(400).fill(.65)),left:each(()=>1)};
  for (const [act,target] of [['air','loose'],['brush','dust']]) {
    face.pending.clear();
    face.left.foam = 0;
    const got = apply(face,act,40,40,1,0,1,18,()=>.5);
    assert.deepEqual([...face.pending],[target]);
    assert(got[target]>0);
    assert.equal(got[target==='dust'?'loose':'dust'],0);
  }
  console.log('PASS separate air and brush masks');
}
const { faultGame, keyPos, bayX } = load('src/scenes/faultGame.ts');
const i18n = load('src/core/i18n.ts');
const { faultsUS } = load('src/content/faultsUS.ts');
for (const level of LEVELS) {
  const [story, title, instruction] = faultsUS[level.device.id];
  const spec = [level.puzzle, ...(level.tasks ?? []).map(t=>t.puzzle)].find(p=>p.kind==='fault');
  i18n.setLang('en');
  assert.equal(i18n.tr(level.symptom),story);
  const game = faultGame(spec.special);
  assert.equal(game.title,title);
  assert.equal(game.sub,instruction);
  i18n.setLang('vi');
  assert.equal(faultGame(spec.special).title,spec.special.title);
}
console.log('PASS US English and Vietnamese fault text', LEVELS.length);
const faults = new Set(),
  gestures = new Set();
const drawStub = new Proxy(
  { measureText: () => ({ width: 10 }), createLinearGradient: () => stub, createRadialGradient: () => stub },
  { get: (o, k) => o[k] ?? noop },
);
let tapCount = 0;
function testFault(f) {
  assert(!faults.has(f.title));
  faults.add(f.title);
  gestures.add(f.kind);
  for (const [w, h] of [
    [305, 260],
    [340, 452],
    [412, 510],
  ]) {
    const game = faultGame(f);
    const b = { x: 22, y: 198, w, h },
      s = Math.min(w / 320, h / 288);
    const send = (ev, x, y) => game[ev](b.x + w / 2 + x * s, b.y + h / 2 + y * s, b);
    const drag = (x, y, a = x, d = y) => {
      send('down', x, y);
      send('move', a, d);
      send('up', a, d);
    };
    const draw = () => {
      game.draw(drawStub, b, 1.3);
      game.hint(drawStub, b, 1.3);
    };
    draw();
    let t = 0;
    const v = f.values;
    if (f.kind === 'spring') {
      send('down', 105, 4);
      send('move', 105, 28);
      game.cancel();
      send('up', 105, 28);
      assert.equal(game.progress(), 0);
      for (const a of v) {
        drag(105, 4, 105, 4 + a * 100);
        draw();
        game.update(0.55, b);
      }
    } else if (f.kind === 'load') {
      send('down', 0, 82);
      game.update(0.6, b);
      game.cancel();
      send('up', 0, 82);
      assert.equal(game.progress(), 0);
      for (const a of v) {
        send('down', 0, 82);
        for (let i = 0; i < Math.round((a * 60) / 0.65); i++) game.update(1 / 60, b);
        draw();
        send('up', 0, 82);
      }
    } else if (f.kind === 'pump') {
      drag(65, 82);
      assert.equal(game.progress(), 0);
      for (const taps of [2, 3, 5]) {
        for (let i = 0; i < taps; i++) {
          drag(-65, 82);
          game.update(0.2, b);
        }
        drag(65, 82);
        draw();
      }
    } else if (f.kind === 'timing') {
      while (!game.solved() && t++ < 1000) {
        game.update(1 / 60, b);
        drag(0, 80);
      }
    } else if (f.kind === 'path') {
      send('down', v[0], v[1]);
      for (let i = 2; i < v.length; i += 2) {
        send('move', v[i], v[i + 1]);
        draw();
      }
      send('up', v.at(-2), v.at(-1));
    } else if (f.kind === 'keys') for (const k of v) drag(...keyPos(f, k));
    else if (f.kind === 'bank')
      for (const [i, a] of v.entries())
        drag((i - (v.length - 1) / 2) * Math.min(85, 270 / v.length), 78 - a * 152);
    else if (f.kind === 'tune') for (const a of v) drag(0, 80, 232 * a - 116, 80);
    else if (f.kind === 'dial')
      for (const a of v) drag(85, 0, 85 * Math.sin(a * 2 * Math.PI), -8 - 85 * Math.cos(a * 2 * Math.PI));
    else
      for (let i = 0; i < v.length; i += 2) {
        const x = v[i],
          y = v[i + 1];
        if (f.kind === 'place') drag(bayX(i / 2, v.length / 2), 92, x, y);
        if (f.kind === 'aim') drag(0, 20, x, y);
        if (f.kind === 'extract') drag(x, y, x, 121);
        draw();
      }
    draw();
    assert.equal(game.progress(), 1, f.id);
    assert(game.solved(), f.id);
  }
}

for (const [index, level] of LEVELS.entries()) {
  for (const id of level.dirty) {
    const def = level.device.parts.find((p) => p.id === id);
    for (const r of [0.1, 0.5, 0.92]) {
      const f = profileFor(def, () => r);
      const steps = recipeFor(def, { has: { loose: !!f.loose, dust: f.dust > 0, grime: f.grime > 0, prints: f.prints > 0 } });
      const air = steps.find(s=>s.act==='air');
      assert.equal(!!air, !!f.loose, level.device.id+'/'+id);
      if (air) assert.deepEqual(air.goal,['loose']);
      const brush = steps.find(s=>s.act==='brush');
      if (brush) {
        assert(f.dust > 0);
        assert.deepEqual(brush.goal,['dust']);
      }
      if (def.dryOnly || def.mat === 'pcb')
        assert(steps.every(s=>['brush','air'].includes(s.act)) && steps.at(-1).until===undefined);
      if (f.grime > 0 && steps.some(s=>s.act==='detail')) {
        assert.deepEqual(steps.slice(-3).map(s=>s.act),['mist','detail','wipe']);
      } else if (f.grime > 0) {
        const start=steps.findIndex(s=>s.act==='foam');
        assert(start>=0 && steps[start+1].act==='scrub' && steps.slice(start+2).some(s=>['wipe','rinse'].includes(s.act)));
      }
      assert(steps.length);
      tested++;
    }
  }
  for (const spec of [
    level.puzzle,
    ...(level.tasks ?? []).map((t) => t.puzzle),
    ...Object.values(level.finishing ?? {}),
  ]) {
    if (spec.kind === 'insulate') {
      for (const dir of [1, -1]) {
        let wins = 0;
        const mini = new Minigame(spec, { tutorial: false, onWin: () => wins++ });
        const b = mini.board(),
          g = mini.game;
        g.down(0, 0, b);
        g.up(b.w, b.h, b);
        assert.equal(g.progress(), 0);
        for (let i = 0; i < spec.count; i++) {
          const x = b.x + b.w * (0.42 + ((i * 7 + spec.seed) % 5) * 0.04),
            y = b.y + (b.h * (i + 1)) / (spec.count + 1);
          g.down(x - dir * 0.19 * b.w, y, b);
          g.move(x, y, b);
          g.cancel();
          g.up(x + dir * 0.19 * b.w, y, b);
          assert(!g.solved());
          g.draw(drawStub, b, 0);
          g.down(x, y, b);
          g.up(x + dir * 0.19 * b.w, y, b);
          assert.equal(g.progress(), (i + 1) / spec.count);
        }
        for (let j = 0; j < 75; j++) mini.update(1 / 60);
        assert.equal(wins, 1);
      }
    }
    if (spec.kind === 'fault') testFault(spec.special);
    if (spec.kind === 'solder') {
      solderLevels.add(index + 1);
      for (const hz of [30, 60, 120]) {
        let wins = 0;
        hearts = 0;
        const mini = new Minigame(spec, { tutorial: false, onWin: () => wins++ });
        const game = mini.game,
          b = mini.board();
        const pads = [];
        const ctx = new Proxy(
          {
            measureText: () => ({ width: 10 }),
            createRadialGradient(...a) {
              if (a[5] === 15) pads.push([a[3], a[4]]);
              return stub;
            },
          },
          { get: (o, k) => o[k] ?? noop },
        );
        game.draw(ctx, b, 0);
        if (hz === 60) {
          // Brief touches survive release, repeated pads do not duplicate heat,
          // cancellation preserves partial progress. Drain the whole queue.
          const alt = new Minigame(spec, { onWin: () => tapCount++, tutorial: false });
          alt.down(...pads[0]);
          alt.update(1 / 60);
          alt.game.cancel();
          const prev = alt.game.progress();
          for (let j = 0; j < 5; j++) alt.update(1 / 60);
          assert.equal(alt.game.progress(), prev);
          for (const pt of [...pads, ...pads]) {
            alt.down(...pt);
            alt.up(...pt);
          }
          for (let j = 0; j < 60 * (pads.length + 2); j++) {
            alt.update(1 / 60);
            if (j % 18 === 0) alt.game.draw(drawStub, b, j / 60);
          }
          assert(alt.game.solved());
          hearts = 0;
        }
        assert.equal(pads.length, spec.pads);
        for (const [i, [x, y]] of pads.entries()) {
          assert(!game.solved());
          if (i % 2) {
            mini.down(b.x + b.w * 0.8, b.y + b.h * 0.93, b);
            mini.move(x + 26, y + 58);
          } else mini.down(x, y);
          for (let j = 0; j < Math.ceil(0.75 * hz); j++) mini.update(1 / hz);
          mini.up(x, y);
          assert.equal(hearts, Number(i === pads.length - 1));
          assert.equal(game.progress(), (i + 1) / pads.length);
          joints++;
        }
        assert(game.solved());
        for (let i = 0; i < hz * 2; i++) mini.update(1 / hz);
        assert.equal(wins, 1);
        assert.equal(hearts, 1);
      }
    }
    if (spec.kind !== 'service' && spec.kind !== 'electronics') continue;
    (counts[spec.mode] ??= []).push(index + 1);
    for (const [w, h] of [
      [300, 260],
      [360, 380],
      [411, 482],
    ]) {
      const b = { x: 12, y: 95, w, h },
        s = Math.min(w / 320, h / 280);
      const game = spec.kind === 'electronics' ? electronicsGame(spec) : serviceGame(spec),
        ev = (e, x, y) => game[e](b.x + w / 2 + x * s, b.y + h / 2 + y * s, b);
      const drag = (x, y, u, v) => {
        ev('down', x, y);
        ev('move', u, v);
        ev('up', u, v);
      };
      const ctx = new Proxy(
        { createLinearGradient: () => stub, measureText: () => ({ width: 10 }) },
        { get: (o, k) => o[k] ?? noop },
      );
      game.draw(ctx, b, 0);
      game.hint(ctx, b, 0);
      drag(-149, -124, -128, -120);
      assert.equal(game.progress(), 0);
      switch (spec.mode) {
        case 'wirecut': {
          const { order, to, y } = loom(spec);
          drag(105, y(to[order[1]]), 105, y(to[order[1]]));
          assert.equal(game.progress(), 0);
          for (const i of order) drag(106, y(to[i]), 106, y(to[i]));
          break;
        }
        case 'populate': {
          for (const p of layout(spec)) {
            drag(p.home, 99, -140, -120);
            assert(!game.solved());
            for (let n = 0; n < (p.target + 4 - p.turn) % 4; n++) drag(p.home, 99, p.home, 99);
            drag(p.home, 99, p.x, p.y);
          }
          break;
        }
        case 'seal':
          drag(68, -20, 129, 0);
          drag(0, 99, 0, -20);
          for (let i = 0; i < spec.count; i++) {
            const a = (2 * Math.PI * i) / spec.count;
            drag(Math.sin(a) * 68, -20 - Math.cos(a) * 68, 0, 0);
          }
          break;
        case 'align':
          for (let i = 0; i < spec.count; i++) {
            const a = 0.66 + (spec.seed % 5) * 0.31 + i * 2.36;
            const start = i === 0 ? 0 : a - 2.36;
            drag(Math.cos(start) * 80, Math.sin(start) * 80, Math.cos(a) * 80, Math.sin(a) * 80);
          }
          break;
        case 'contacts':
          ev('down', -64, 91);
          for (let i = 0; i < spec.count; i++) {
            const x = ((i - (spec.count - 1) / 2) * 236) / spec.count;
            ev('move', x, -65);
            ev('move', x, 32);
          }
          ev('up', 0, 91);
          break;
        case 'ribbon':
          drag(0, 74, 0, -40);
          assert.equal(game.progress(), 0);
          drag(0, -45, 0, -45);
          drag(0, 74, 120, 60);
          assert.equal(game.progress(), 1 / 3);
          drag(0, 74, 0, -40);
          drag(0, -45, 0, -45);
          break;
      }
      assert(game.solved(), JSON.stringify(spec));
      game.draw(ctx, b, 2);
    }
  }
}
console.log('PASS solder levels', Array.from(solderLevels), joints, 'holds');
assert.equal(faults.size, 50);
console.log(
  'PASS faults',
  faults.size,
  gestures.size,
  'gesture groups, 3 sizes. Tap solder callbacks',
  tapCount,
);
console.log('PASS service controls', counts);

console.log('PASS cleaning recipes', tested);

// Use only hints and touch coordinates to solve the coupled controls.
const {calibration}=load('src/scenes/calibration.ts');
const variants=new Set();
for(const level of LEVELS){
  for(const spec of Object.values(level.finishing??{})){
    if(!spec.calibration)continue;
    variants.add(spec.calibration);
    for(const w of [255,320,440]){
      const b={x:14,y:180,w,h:w*.86};
      const game=calibration(spec.calibration,spec.seed);
      assert(!game.solved());
      for(let i=0;i<10 && !game.solved();i++){
        let pt;
        game.hint(new Proxy({arc:(x,y)=>{pt=[x,y]}},{get:(obj,key)=>obj[key]??noop}),b,i);
        assert(pt);
        game.down(...pt,b);
        for(let frame=0;frame<30;frame++)game.update(1/60,b);
      }
      assert(game.solved() && game.progress()===1,spec.calibration);
    }
  }
}
assert.equal(variants.size,3);
console.log('PASS calibration', ...variants);

import { checkWorkshop } from './check-workshop.mjs';
checkWorkshop(load, LEVELS, Minigame);
