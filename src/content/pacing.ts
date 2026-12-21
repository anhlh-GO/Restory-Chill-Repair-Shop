import type { Level, PuzzleSpec } from './story';
import { supplyOrder } from './supplies';

// Estimated active seconds. Keep the clock independent of player progress,
// purchases and ad availability. Tune against real completion times when available.
function puzzleSeconds(p: PuzzleSpec): number {
  switch (p.kind) {
    case 'fault':
      return 24;
    case 'flow':
      return 8 + p.grid * 3;
    case 'rotate':
      return 8 + p.size * 4;
    case 'solder':
      return 6 + p.pads * 1.6;
    case 'wire':
      return 7 + p.wires * 3;
    case 'popit':
      return 4 + p.cols * p.rows * 0.5;
    case 'wind':
      return 5 + p.turns * 2;
    case 'peel':
      return 8;
    case 'electronics':
    case 'service':
    case 'insulate':
      return 7 + 2 * p.count;
    default:
      return 14;
  }
}

const challenges = new Set([10, 16, 20, 26, 30, 35, 39, 42, 45, 48, 50]);
function pacing(index: number, level: Level) {
  const parts = level.device.parts;
  const screws = parts.filter((p) => p.kind === 'screw').length;
  const handling = (parts.length - screws) * 6.5 + screws * 4.5 + (level.device.hasBack ? 13 : 0);
  const cleaning = level.dirty.reduce((sum, id) => {
    const p = parts.find((p) => p.id === id)!;
    const seconds = p.dryOnly || p.mat === 'pcb' ? 17 : p.care ? 36 : p.tool === 'sponge' ? 32 : 22;
    return sum + seconds + Math.min(8, Math.sqrt(p.w * p.h) * 0.04);
  }, 0);
  const puzzles = [
    level.puzzle,
    ...(level.tasks ?? []).map((t) => t.puzzle),
    ...Object.values(level.finishing ?? {}),
  ];
  const repairs = puzzles.reduce((sum, p) => sum + puzzleSeconds(p), 0);
  const order = supplyOrder(index, level);
  const shopping = order.length ? 9 + order.reduce((sum, p) => sum + 3.4 * p.count, 0) : 0;
  // Allow time to inspect the device and find tools between work phases.
  const estimate = Math.round(58 + handling + cleaning + repairs + shopping);
  const challenge = challenges.has(index + 1);
  const margin = challenge ? -20 : index < 4 ? 68 : index < 12 ? 38 : index < 25 ? 22 : 12;
  const seconds = Math.max(270, estimate + margin);
  return {
    seconds,
    estimate,
    challenge,
    screws,
    units: order.reduce((n, p) => n + p.count, 0),
    repairs: puzzles.length,
  };
}

export function schedule(levels: Level[]) {
  const used = new Set<number>();
  return levels.map((level, index) => {
    const plan = pacing(index, level);
    // Avoid identical timers for similar jobs without changing earlier levels.
    while (used.has(plan.seconds)) plan.seconds++;
    used.add(plan.seconds);
    return plan;
  });
}
