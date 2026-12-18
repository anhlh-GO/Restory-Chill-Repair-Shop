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
const { faultGame, keyPos, bayX } = load('src/scenes/faultGame.ts');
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
      const steps = recipeFor(def, { has: { dust: f.dust > 0, grime: f.grime > 0, prints: f.prints > 0 } });
      if (def.dryOnly || def.mat === 'pcb')
        assert.deepEqual(
          steps.map((t) => t.act),
          ['brush', 'air'],
        );
      if (f.grime > 0) assert(steps[0].act === 'foam' && steps[1].act === 'scrub');
      assert(steps.length);
      tested++;
    }
  }
  for (const spec of [level.puzzle, ...(level.tasks ?? []).map((t) => t.puzzle)]) {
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
