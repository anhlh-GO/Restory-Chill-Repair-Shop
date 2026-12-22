// Dev-only helpers for automated play-throughs (loaded from game.ts in dev builds only).
// In the console: await __play.toBench(); __play.open('body'); __play.sweep(); __play.state()

import { view } from '../core/view';

type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any

const w = window as unknown as { __chill: Any; __play: Any };
const cv = () => document.getElementById('game') as HTMLCanvasElement;
const ptr = (type: string, x: number, y: number) =>
  cv().dispatchEvent(new PointerEvent(type, { clientX: cv().getBoundingClientRect().left + x, clientY: cv().getBoundingClientRect().top + view.over + y, bubbles: true, pointerId: 1, isPrimary: true }));
const run = (sec: number) => w.__chill.step(Math.round(sec * 60));
const tap = (x: number, y: number) => { ptr('pointerdown', x, y); run(0.05); ptr('pointerup', x, y); run(0.05); };

w.__play = {
  ptr, run, tap,
  /** Enter with ?level=N to start directly at the bench. */
  toBench(): string {
    const b = w.__chill.bench;
    if (!b) throw new Error('Start a level first');
    for (const p of b.parts) p.state = 'out';
    if (b.phase === 'apart') b.advance();
    run(1);
    return b.phase;
  },
  /** Tap a part on the mat (opens its repair or cleaning). */
  open(id: string): string | null {
    const b = w.__chill.bench;
    const p = b.parts.find((q: Any) => q.def.id === id);

    run(.1);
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
    if (b.cleanSideDone && p.dirt?.length === 2) { b.turnClean(); run(.85); }
    b.chosen = b.step()?.tool;
    const pw = p.def.w * p.sc, ph = p.def.h * p.sc;
    ptr('pointerdown', p.x, p.y);
    w.__chill.step(1);
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const cc = r % 2 ? cols - 1 - c : c;
      const lift = b.toolLift();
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
    dy += w.__chill.bench.toolLift();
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
