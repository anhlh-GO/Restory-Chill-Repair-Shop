import type { Level, PuzzleSpec } from './story';
import { servicePlans } from './servicePlans';

type WorkshopKind = 'patch' | 'sequence' | 'tune' | 'paste' | 'keypad' | 'untangle';
export type WorkshopSpec = { [K in WorkshopKind]: {kind: K; tier: number; seed: number} }[WorkshopKind];
export type BenchSpec = PuzzleSpec | WorkshopSpec;

// Stock describes the purchased material and the existing time budget. Resolve
// the actual interaction independently so changing a board never changes prices.
export function repairPlan(level: Level, part: string, stock: PuzzleSpec): BenchSpec[] {
  const id = level.device.id;
  const plan = servicePlans[id]?.repairs.find(([key]) => key === part);
  const original = stock.kind === 'fault' ? stock.stock : stock;
  const seed = Array.from(id + '/' + part).reduce((v, ch) => (31 * v + ch.charCodeAt(0)) >>> 0, 17);
  const cleaning = stock.kind === 'slime' || stock.kind === 'blow' ||
    (stock.kind === 'service' && stock.mode === 'contacts');
  // These three service plans used to substitute bespoke calibrations.
  const recipe = plan?.[1];
  const tier = plan?.[2] ?? (level.device.parts.length >= 23 ? 2 : 1);
  const variant = (seed ^ (seed >>> 12)) & 7;
  const solder = (): BenchSpec => ({ kind: 'trace', layout: tier, variant });
  const traces = (): BenchSpec => ({ kind: 'flow', grid: tier, variant });
  const rotate = (): BenchSpec => ({ kind: 'rotate', size: [2,3,4,5][tier], seed });
  const patch = (): BenchSpec => ({ kind: 'patch', tier, seed });
  function interaction(): BenchSpec {
    switch (recipe) {
      case 'solder': return solder();
      case 'traces': return traces();
      case 'tape': case 'gears': return patch();
      case 'rotate': case 'phase': case 'focus': return rotate();
    }
    if (cleaning) return original;
    // Restory-only components use the closest equivalent workshop operation.
    switch (original.kind) {
      case 'blow': return id==='gpu' ? {kind:'paste',seed,tier} : {kind:'tune',seed,tier};
      case 'popit': return { kind: 'keypad', seed, tier };
      case 'wind': return { kind: 'tune', seed, tier };
      case 'service':
        if (original.mode === 'seal') return patch();
        if (original.mode === 'ribbon') return traces();
        return { kind: 'tune', seed, tier };
      case 'electronics':
        if(original.mode==='wirecut')return {kind:'untangle',seed,tier};
        if(['gpu','laptop','toytrain','synth','mixingdesk','djcontroller','microscope'].includes(id))return rotate();
        return { kind: 'paste', seed, tier };
      case 'wire': case 'flow': return traces();
      case 'rotate': return rotate();
      case 'trace': case 'solder': return solder();
      case 'peel': return { kind: 'sequence', seed, tier };
      default: return patch();
    }
  }
  const job = interaction();
  return cleaning && job !== original ? [original, job] : [job];
}
