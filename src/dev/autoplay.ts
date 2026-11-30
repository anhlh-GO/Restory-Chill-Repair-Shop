// Dev-only helpers for automated play-throughs (loaded from game.ts in dev builds only).
// In the console: await __play.toBench(); __play.open('body'); __play.sweep(); __play.state()

type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any

const w = window as unknown as { __chill: Any; __play: Any };
const cv = () => document.getElementById('game') as HTMLCanvasElement;
const ptr = (type: string, x: number, y: number) =>
  cv().dispatchEvent(new PointerEvent(type, { clientX: x, clientY: y, bubbles: true, pointerId: 1, isPrimary: true }));
const run = (sec: number) => w.__chill.step(Math.round(sec * 60));
const tap = (x: number, y: number) => { ptr('pointerdown', x, y); run(0.05); ptr('pointerup', x, y); run(0.05); };

w.__play = {
  ptr, run, tap,
  /** Through the day card and the customer's lines to the bench, box opened, diagnosis skipped, all parts out. */
  toBench(): string {
    for (let i = 0; i < 80; i++) {
      run(0.5);
      const c = w.__chill.counter;
      if (c && c.li >= 0 && c.chars > 20) break;
      if (c && c.dayCard > 0) tap(innerWidth / 2, innerHeight / 2);
    }
    for (let i = 0; i < 60 && w.__chill.scene !== 'bench'; i++) { tap(innerWidth / 2, innerHeight * 0.74); run(0.6); }
    run(2);
    const b = w.__chill.bench;
    for (let i = 0; i < 6 && b.phase === 'box'; i++) { tap(b.center.x, b.center.y); run(2.5); }
    if (b.diag) { b.diag.finish('skip'); run(2); }
    let k = 0;
    for (const p of b.parts) { p.state = 'out'; if (p.def.kind !== 'screw') p.slot = k++; }
    if (b.phase === 'apart') b.advance();
    run(1);
    return b.phase;
  },
  /** Tap a part on the mat (opens its repair or cleaning). */
  open(id: string): string | null {
    const b = w.__chill.bench;
    const p = b.parts.find((q: Any) => q.def.id === id);
    const s = b.trayPos(p);
    tap(s.x, s.y);
    run(1.2);
    return b.focus ? b.focus.def.id : b.mini ? 'mini' : null;
  },
  /** Drag the finger over the whole part in focus, frame by frame. */
  sweep(rows = 9, cols = 14, perStep = 2): void {
    const b = w.__chill.bench;
    const p = b.focus;
    if (!p) return;
    const pw = p.def.w * p.sc, ph = p.def.h * p.sc;
    ptr('pointerdown', p.x, p.y);
    w.__chill.step(1);
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const cc = r % 2 ? cols - 1 - c : c;
      const lift = b.step()?.mode === 'rub' ? 20 : 0;
      ptr('pointermove', p.x + (cc / (cols - 1) - 0.5) * pw * 0.9, p.y + (r / (rows - 1) - 0.5) * ph * 0.9 + lift);
      w.__chill.step(perStep);
    }
    ptr('pointerup', p.x, p.y);
    run(0.3);
  },
  /** Hold the tool still on a point for a few frames (to look at a spray). */
  hold(dx = 0, dy = 0, frames = 30): void {
    const p = w.__chill.bench.focus;
    if (!p) return;
    ptr('pointerdown', p.x + dx, p.y + dy);
    for (let i = 0; i < frames; i++) { ptr('pointermove', p.x + dx + i, p.y + dy); w.__chill.step(1); }
  },
  release(): void { ptr('pointerup', 0, 0); run(0.2); },
  /** The part in focus: its step and what is left of each layer. */
  state(): Any {
    const b = w.__chill.bench;
    const p = b?.focus;
    if (!p) return { focus: null, phase: b?.phase, label: b?.phaseLabel().line };
    const st = b.step();
    const f = p.dirt && p.dirt[p.side];
    return {
      part: p.def.id, side: p.side, step: st && st.act, i: p.stepI,
      left: f && Object.fromEntries(Object.entries(f.left as Record<string, number>).map(([k, v]) => [k, +v.toFixed(2)])),
    };
  },
  /** Clean the part in focus to the end, step by step. */
  cleanAll(max = 40): string[] {
    const b = w.__chill.bench;
    const log: string[] = [];
    for (let i = 0; i < max && b.focus; i++) {
      const st = b.step();
      if (st) log.push(st.act);
      w.__play.sweep(9, 14, st?.mode === 'spray' ? 2 : 1);
    }
    run(2);
    return log;
  },
};
