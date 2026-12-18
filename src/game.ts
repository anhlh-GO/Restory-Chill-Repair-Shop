// Restory — repair at the bench, then collect payment on completion.
import '@fontsource/patrick-hand/400.css';
import '@fontsource/baloo-2/latin-800.css';
import '@fontsource/baloo-2/latin-ext-800.css';
import '@fontsource/baloo-2/vietnamese-800.css';

import { createFalconEvents, type FalconGame } from './falcon-game';
import { canvas, ctx, view, resize, beginFrame } from './core/view';
import { updateTweens, clearTweens } from './core/tween';
import { updateFx, drawFx, drawToasts, clearFx, toast } from './core/fx';
import { unlockAudio, pauseAudio, audioSettings } from './core/audio';
import { LEVELS, CHAPTER1, type Level } from './content/story';
import type { DeviceDef } from './content/device';
import { rng } from './core/draw';
import { needsSupplies } from './content/supplies';
import { Journal } from './scenes/journal';
import { Bench } from './scenes/bench';
import { Settings } from './scenes/settings';
import { Collection, markRepaired, loadCollection } from './scenes/collection';
import { Results, type ResultKind } from './scenes/results';
import { Renovation } from './scenes/renovation';
import { affordable, currentDay, byId } from './content/renovation';

import { takeNewMemories, resetMeta, migrateToReno } from './content/meta';
import { t, tr } from './core/i18n';
import { noteFrame } from './three/stage';

export const LEVEL_COUNT = LEVELS.length;

// Dev-only test hooks: ?device=<id> swaps in any gadget from src/content/dev-*.ts,
// ?puzzle=<json> swaps the repair mechanic (e.g. ?puzzle={"kind":"popit","cols":4,"rows":3,"color":"#e8665a"}).
const devQuery = import.meta.env.DEV ? new URLSearchParams(location.search) : null;
const devDevices = import.meta.env.DEV ? import.meta.glob('./content/dev-*.ts', { eager: true }) as Record<string, Record<string, unknown>> : {};

function levelAt(i: number): Level {
  const L = LEVELS[i];
  if (!devQuery) return L;
  let out = L;
  const id = devQuery.get('device');
  if (id) {
    for (const m of Object.values(devDevices)) for (const v of Object.values(m)) {
      const d = v as DeviceDef;
      if (d && typeof d === 'object' && d.id === id && Array.isArray(d.parts)) {
        const part = d.parts.find((p) => p.kind !== 'screw' && p.z > 0) ?? d.parts[0];
        out = { ...out, device: d, broken: devQuery.get('broken') ?? part.id, dirty: (devQuery.get('dirty') ?? '').split(',').filter(Boolean), tasks: [] };
      }
    }
  }
  const pz = devQuery.get('puzzle');
  if (pz) out = { ...out, puzzle: JSON.parse(pz) };
  return out;
}

const events = createFalconEvents();

// Who listens for 'win'? registerFalconGame's analytics always does. When the studio layer
// is wired (a Falcon publish build) it listens too and runs its own win popup + next level;
// otherwise (dev, the web build, the APK) the game runs that flow itself.
let winListeners = 0;
const on: FalconGame['on'] = (event, fn) => {
  if (event === 'win') winListeners++;
  const off = events.on(event, fn);
  return () => { if (event === 'win') winListeners--; off(); };
};
const studioRunsFlow = () => winListeners > 1;

// ---------- persistent cash ----------

const CASH_KEY = 'chillfix_cash';
let cash = 5;
try {
  const v = Number(localStorage.getItem(CASH_KEY));
  if (Number.isFinite(v) && localStorage.getItem(CASH_KEY) !== null) cash = v;
} catch { /* storage blocked */ }
const saveCash = () => { try { localStorage.setItem(CASH_KEY, String(cash)); } catch { /* ignore */ } };
const pulse = { v: 0 };

// ---------- scene state ----------

type Scene = 'bench' | 'idle';
let level = 0;
let scene: Scene = 'idle';
let bench: Bench | null = null;
let playing = false;
let paused = false;
let won = false;
/** Money the current customer paid (repair + tip), for the result card and the collection. */
let levelEarned = 0;

const settings = new Settings(
  () => startLevel(level),
  () => { /* nothing */ },
  () => clearData(),
);

/** Settings → Clear data: cash, repairs, upgrades and keepsakes gone; back to the first customer. */
function clearData(): void {
  try {
    localStorage.removeItem(CASH_KEY);
    localStorage.removeItem('chillfix_collection');
  } catch { /* storage blocked */ }
  journal.reset();
  resetMeta();
  cash = 5;
  newMemories = [];
  memoryNews = [];
  shopNews = null;
  startLevel(0);
  setTimeout(() => toast(t('clearDone'), view.W / 2, view.H * 0.3, 16 * view.U, 2.2), 600);
}

const collection = new Collection(LEVELS);

const reno = new Renovation({
  money: () => cash,
  pay: (n) => {
    cash -= n; saveCash(); pulse.v = 1;
    return () => { cash += n; saveCash(); };
  },
  give: (n) => { cash += n; saveCash(); pulse.v = 1; },
  cashPulse: () => pulse.v,
  done: () => loadCollection(),
  onChanged: () => {},
});

// saves from before Renovation: the cash paid for the old Shop tiers comes back once
{
  const refund = migrateToReno();
  if (refund > 0) {
    cash += refund;
    saveCash();
    setTimeout(() => toast(t('renoRefund', refund), view.W / 2, view.H * 0.3, 15 * view.U, 3), 1500);
  }
}

/** The renovation sign is always on the wall. */
const shopOpen = () => true;
/** The cheapest upgrade the player could buy right now (for the result card's nudge). */
const nudge = () => affordable(currentDay(loadCollection()), cash);

const results = new Results({
  onContinue: () => {
    // the card offered an upgrade and the player went on: "later"
    if (results.upgrade) reno.track('shop_upgrade_skip', byId(results.upgrade.id) ?? null, { player_day: currentDay(loadCollection()) });
    results.hide();
    startLevel(results.kind === 'end' ? 0 : level + 1);
  },
  onCollection: () => collection.show(level),
  onShop: (id) => reno.show(id),
});

function showResults(): void {
  const L = LEVELS[level];
  const last = level === LEVEL_COUNT - 1;
  const dayEnds = last || LEVELS[level + 1].day !== L.day;
  const kind: ResultKind = last ? 'end' : level === CHAPTER1 - 1 ? 'chapter' : dayEnds ? 'day' : 'next';
  const done = loadCollection();
  const today = LEVELS.map((x, i) => ({ L: x, i }))
    .filter(({ L: x, i }) => x.day === L.day && i <= level && done[i])
    .map(({ L: x, i }) => ({ L: x, earned: done[i].earned }));
  const up = kind === 'end' ? null : nudge();
  if (up) reno.track('shop_upgrade_available', up, { player_day: currentDay(done), cash_before: cash });
  results.show(L, levelEarned, kind, today, shopOpen(), newMemories, up ? { id: up.id, name: tr(up.name), price: up.price } : null);
}

/** Keepsakes the last customer unlocked, announced once on the result card. */
let newMemories: ReturnType<typeof takeNewMemories> = [];

function layout(repair:boolean){
  if(canvas.classList.contains('repair')===repair)return;
  canvas.classList.toggle('repair',repair);
  resize();
}

const journal=new Journal({
  cash:()=>cash,
  credit:n=>{cash+=n;saveCash();pulse.v=1;},
  start:startLevel,
  home:()=>{
    clearTweens();clearFx();bench?.dispose();bench=null;
    playing=false;scene='idle';layout(false);
  },
  lost:()=>{playing=false;events.emit('lose',{canRevive:false});},
  legacy:kind=>{
    if(kind==='album')collection.show();
    if(kind==='settings')settings.show();
    if(kind==='reno')reno.show();
    if(kind==='results')showResults();
  },
});
let initial=true;
export function connectStore(sdk: Window['FalconSDK']) {
  journal.connect(sdk);
}

function goBench(): void {
  const L = levelAt(level);
  layout(!studioRunsFlow());
  bench = new Bench(L, {
    money: () => cash,
    spend: (n) => { cash = Math.max(0, cash - n); saveCash(); pulse.v = 1; },
    // the first two gadgets teach; after that the bulb shows the way on request
    journal: !studioRunsFlow(),
    tutorial: level < 2,
    needsSupplies: needsSupplies(level),
    onDisassembled: () => { if (bench) journal.requestSupplies(bench); },
    cashPulse: () => pulse.v,
    openSettings: () => settings.show(),
    onComplete: finishLevel,
  });
  scene = 'bench';
  if (!studioRunsFlow()) journal.repair(bench);
}

function finishLevel(): void {
  if (won) return;
  won = true;
  playing = false;
  scene = 'idle';
  const job = LEVELS[level];
  const tip = Math.round(1 + rng(job.pay * 7 + job.day)() * 4);
  levelEarned = job.pay + tip - journal.supplyCost;
  cash += levelEarned;
  saveCash();
  pulse.v = 1;
  bench?.dispose();
  bench = null;
  const stars=journal.stars;
  journal.clear(level);
  layout(false);
  markRepaired(level, levelEarned, stars);
  newMemories = takeNewMemories(loadCollection());
  // an upgrade is within reach: said on the result card, or as a toast when the studio runs the flow
  const up = nudge();
  shopNews = up ? t('renoCanUpgrade', tr(up.name), up.price) : null;
  events.emit('win');
  // without a studio layer nobody else moves the game on: show our own card
  if (!studioRunsFlow()) journal.win(levelEarned,stars);
  else memoryNews = newMemories.map((m) => `${m.icon} ${t('newMemory', tr(m.name))}`);
}

let shopNews: string | null = null;
/** Keepsake news for when the studio layer showed its own win popup instead of ours. */
let memoryNews: string[] = [];

function startLevel(index: number): void {
  level = Math.max(0, Math.min(LEVEL_COUNT - 1, Math.floor(index)));
  journal.clear(level);
  clearTweens();
  clearFx();
  settings.shown = false;
  settings.open = 0;
  results.hide();
  collection.shown = false;
  reno.shown = false;
  const news = [...memoryNews, ...(shopNews && studioRunsFlow() ? [shopNews] : [])];
  shopNews = null;
  memoryNews = [];
  news.forEach((s, i) => setTimeout(() => toast(s, view.W / 2, view.H * 0.3 + i * 40 * view.U, 15 * view.U, 2.8), 900));
  levelEarned = 0;
  bench?.dispose();
  bench = null;
  goBench();
  playing = true;
  paused = false;
  won = false;
  // two-gadget days are the hard ones (never shown to the player, only reported)
  const hardDay = LEVELS.filter((x) => x.day === LEVELS[level].day).length > 1 || level === LEVEL_COUNT - 1;
  events.emit('levelStart', { index: level, difficulty: hardDay ? 'hard' : level < 3 ? 'easy' : 'normal', levelId: `${LEVELS[level].device.id}-${level + 1}` });
}

// ---------- loop ----------

let last = performance.now();
function frame(now: number): void {
  const raw = (now - last) / 1000;
  // never backwards (a frame stamped before the last one would run every timer in reverse)
  const dt = Math.max(0, Math.min(0.05, raw));
  last = Math.max(last, now);
  noteFrame(raw);
  journal.syncLegacy(settings.shown||results.shown||collection.shown||reno.shown);
  if(!paused)journal.tick(Math.max(0,Math.min(raw,1)));
  if(bench && (paused||journal.blocking)&& !settings.shown && !results.shown && !collection.shown && !reno.shown && (activePointer!==-1||fingers.size||pendingTouch||bench?.chosen)) interruptInput();
  if (!paused&&!journal.blocking) {
    updateTweens(dt);

    bench?.update(dt);
    updateFx(dt);
    pulse.v = Math.max(0, pulse.v - dt * 3);
  }
  settings.update(dt);
  results.update(dt);
  collection.update(dt);
  reno.update(dt);
  if(!journal.blocking||journal.root.hidden)render();
  requestAnimationFrame(frame);
}

function render(): void {
  beginFrame();
  const { W, H } = view;
  ctx.fillStyle = '#1b2236';
  ctx.fillRect(0, 0, W, H);
  if (bench) bench.draw(ctx);
  else drawIdle();
  drawFx(ctx);
  drawToasts(ctx);
  results.draw(ctx);
  settings.draw(ctx);
  collection.draw(ctx);
  reno.draw(ctx);
}

function drawIdle(): void {
  // Neutral backdrop between levels when the studio owns the result screen.
  const { W, H } = view;
  ctx.fillStyle = '#243256';
  ctx.fillRect(0, 0, W, H);
}

// ---------- input ----------

function pos(e: PointerEvent): [number, number] {
  const r = canvas.getBoundingClientRect();
  return [e.clientX - r.left, e.clientY - r.top];
}

let activePointer = -1;
const fingers = new Map<number, [number, number]>();
let pinchDistance = 0;
let pendingTouch: (() => void) | undefined;
function interruptInput(){
  const captured=new Set([...fingers.keys(),activePointer]);
  activePointer=-1;pendingTouch=undefined;fingers.clear();pinchDistance=0;
  for(const id of captured)if(id>=0&&canvas.hasPointerCapture?.(id)) canvas.releasePointerCapture(id);
  bench?.interruptInput();
}
window.addEventListener('blur',interruptInput);
document.addEventListener('visibilitychange',()=>{if(document.hidden)interruptInput();});
canvas.addEventListener('lostpointercapture',e=>{
  if(activePointer===e.pointerId||fingers.has(e.pointerId))interruptInput();
});
function zoomable() {
  return playing && scene === 'bench' && !paused && !journal.blocking &&
    !settings.shown && !collection.shown && !results.shown && !reno.shown && bench?.canZoom;
}
function gap() {
  const [a, b] = Array.from(fingers.values());
  return Math.max(8, Math.hypot(a[0] - b[0], a[1] - b[1]));
}
canvas.addEventListener('wheel', e => {
  if (!zoomable() || activePointer !== -1 || fingers.size) return;
  e.preventDefault();
  const delta = e.deltaY * (e.deltaMode ? 16 : 1);
  bench!.setZoom(bench!.zoomTarget * Math.exp(-delta * .0015));
}, { passive: false });
canvas.addEventListener('pointerdown', (e) => {
  unlockAudio();
  if (fingers.size) {
    if (fingers.size === 1 && activePointer !== -1 && e.pointerType === 'touch' && zoomable()) {
      fingers.set(e.pointerId, pos(e));
      canvas.setPointerCapture?.(e.pointerId);
      pendingTouch = undefined;
      activePointer = -1;
      bench!.cancelForZoom();
      pinchDistance = gap();
    }
    return;
  }
  if (activePointer !== -1) return;
  if(journal.blocking && !journal.root.hidden && !settings.shown && !results.shown && !collection.shown && !reno.shown)return;
  activePointer = e.pointerId;
  canvas.setPointerCapture?.(e.pointerId);
  const [x, y] = pos(e);
  if (reno.down(x, y)) return;
  if (collection.down(x, y)) return;
  if (settings.down(x, y)) return;
  if (results.down(x, y)) return;
  if (!playing || paused || journal.blocking) return;
  if (e.pointerType === 'touch' && zoomable()) {
    fingers.set(e.pointerId, [x, y]);
    // Let a second finger start a pinch before committing a tap on a screw.
    const current = bench;
    const start = () => {
      if (pendingTouch !== start) return;
      pendingTouch = undefined;
      if (current === bench && zoomable()) current?.down(x, y);
    };
    pendingTouch = start;
    setTimeout(start, 75);
  } else if (scene === 'bench') bench?.down(x, y);
});
canvas.addEventListener('pointermove', (e) => {
  const [x, y] = pos(e);
  const prev = fingers.get(e.pointerId);
  if (prev) {
    if (fingers.size === 2) {
      fingers.set(e.pointerId, [x, y]);
      const distance = gap();
      if (zoomable()) bench!.setZoom(bench!.zoomTarget * distance / pinchDistance);
      pinchDistance = distance;
      return;
    }
    if (pendingTouch && Math.hypot(prev[0] - x, prev[1] - y) < 4) return;
    pendingTouch?.();
    fingers.set(e.pointerId, [x, y]);
  }
  if (e.pointerId !== activePointer) return;
  if (collection.move(x, y)) return;
  if (paused || journal.blocking) return;
  if (scene === 'bench') bench?.move(x, y);
});
const end = (e: PointerEvent) => {
  if (e.pointerId !== activePointer) {
    fingers.delete(e.pointerId);
    return;
  }
  if (e.type === 'pointercancel') {
    pendingTouch = undefined;
    fingers.delete(e.pointerId);
    activePointer = -1;
    interruptInput();
    return;
  }
  pendingTouch?.();
  fingers.delete(e.pointerId);
  activePointer = -1;
  const [x, y] = pos(e);
  if (reno.up(x, y)) return;
  if (collection.up(x, y)) return;
  if (results.up(x, y)) return;
  if (paused || journal.blocking) return;
  if (scene === 'bench') bench?.up(x, y);
};
canvas.addEventListener('pointerup', end);
canvas.addEventListener('pointercancel', end);

if (import.meta.env.DEV) {
  // test handle for automated play-throughs (dev builds only); helpers in src/dev/autoplay.ts
  void import('./dev/autoplay');
  (window as unknown as { __chill: object }).__chill = {
    get bench() { return bench; },
    get scene() { return scene; },
    get results() { return results; },
    get collection() { return collection; },
    get reno() { return reno; },
    setCash: (n: number) => { cash = n; },
    /** Step the game by hand (a hidden tab gets no animation frames): `n` frames of `ms` each. */
    step: (n = 1, ms = 1000 / 60) => {
      const raf = window.requestAnimationFrame;
      window.requestAnimationFrame = () => 0; // the manual frames must not queue real ones
      try { for (let i = 0; i < n; i++) frame(last + ms); } finally { window.requestAnimationFrame = raf; }
    },
  };
}

window.addEventListener('resize', resize);
resize();
requestAnimationFrame(frame);
// redraw once the embedded fonts arrive
void document.fonts?.load('20px "Patrick Hand"');
void document.fonts?.load('800 20px "Baloo 2"');

/** What the studio layer attaches to. See falcon-game.ts for every member. */
export const game: FalconGame = {
  getLevelCount: () => LEVEL_COUNT,
  startLevel(index){
    const query=new URLSearchParams(location.search);
    const menu=initial&&!studioRunsFlow()&&!['level','device','puzzle'].some(k=>query.has(k));
    initial=false;
    if(menu)journal.boot(index);
    else startLevel(index);
  },
  on,
  pause: () => { paused = true; pauseAudio(true); },
  resume: () => { paused = false; pauseAudio(false); last = performance.now(); },
  getProgress: () => {
    if (bench) return Math.round(10 + bench.progress() * 85);
    return 100;
  },
  audio: {
    set: (key, on) => audioSettings.set(key, on),
    get: (key) => audioSettings.get(key),
  },
};
