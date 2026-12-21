// Exercise the actual host, game event routing and analytics without a store or GPU.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import ts from 'typescript';

const noop = () => {};
const fake = new Proxy({}, { get: () => noop });
const turns = [];
let active = false,
  ready = false,
  native = false,
  current,
  journal,
  connected;
const sdk = {
  bridge: {
    isNative: () => true,
    gameReady() {
      ready = true;
    },
  },
  analytics: {
    turn: {
      isActive: () => active,
      begin({ level }) {
        turns.push(level);
        active = true;
      },
      end(result) {
        turns.push(result);
        active = false;
      },
    },
  },
  userData: { load: async () => {} },
};
const canvas = {
  addEventListener: noop,
  classList: {
    contains: () => native,
    toggle: (_, on) => {
      native = on;
    },
  },
};
class Journal {
  constructor(host) {
    this.host = host;
    journal = this;
  }
  boot() {
    this.page = 'diary';
  }
  connect(s) {
    connected = s;
  }
  clear() {
    this.supplyCost = 0;
  }
  repair(b) {
    this.page = 'repair';
    current = b;
  }
  win() {
    this.page = 'win';
  }
}
class Bench {
  constructor(level, host) {
    this.host = host;
    this.level = level;
  }
  dispose() {}
  interruptInput() {}
}
const levels = Array.from({ length: 50 }, (_, i) => ({ device: { id: String(i) }, day: i, pay: 25 }));
const modules = {
  '@falcongames/game-client-sdk': {
    __esModule: true,
    default: {
      init(options) {
        assert(options.ads && options.shop && options.removeAds && options.lives);
        return sdk;
      },
    },
  },
  './core/view': { canvas, resize: noop },
  './scenes/bench': { Bench },
  './scenes/journal': { Journal, storePacks: [] },
  './content/story': { LEVELS: levels },
  './content/supplies': { needsSupplies: () => false },
  './core/draw': { rng: () => () => 0.5 },
};
function compile(file) {
  const src = fs.readFileSync(file, 'utf8').replaceAll('import.meta', '({env:{DEV:false}})');
  const js = ts.transpile(src, { target: ts.ScriptTarget.ES2023, module: ts.ModuleKind.CommonJS });
  const out = {};
  Function(
    'exports',
    'require',
    'window',
    'document',
    'location',
    'localStorage',
    'requestAnimationFrame',
    js,
  )(out, (k) => modules[k] ?? fake, win, { addEventListener: noop }, { search: '' }, fake, noop);
  return out;
}
const win = { addEventListener: noop };
modules['./falcon-game'] = compile('src/falcon-game.ts');
modules['./game'] = compile('src/game.ts');
compile('src/main.ts');
const game = win.__FALCON_GAME__,
  publish = win.__FALCON_PUBLISH__;
let wins = 0;
const remove = game.on('win', () => wins++);
game.on('win', noop);
await Promise.resolve();
assert(ready);
assert.equal(connected, sdk);
assert.equal(journal.page, 'diary');
for (const index of [0, 1, 19]) {
  publish.startLevel(index);
  assert.equal(current.level, levels[index]);
  assert(native);
  assert.equal(journal.page, 'repair');
}
current.host.onComplete();
current.host.onComplete();
assert.equal(wins, 1);
assert.equal(journal.page, 'win');
remove();
journal.host.start(20);
assert.equal(journal.page, 'repair');
journal.host.lost();
journal.host.lost();
assert.deepEqual(turns, [1, 2, 20, 'Pass', 21, 'Fail']);
console.log('PASS: SDK boot, multiple win listeners, direct starts, Restory win and single Pass/Fail');
