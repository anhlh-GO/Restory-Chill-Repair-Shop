import type { Level, PuzzleSpec } from './story';

export interface Supply {
  label: string;
  icon: string;
  count: number;
  unit: number;
  target: string;
  partId: string;
}

// One-based diary numbers, stable across retries. Each visit uses that job's actual tasks.
const visits = new Set([3, 6, 9, 12, 16, 19, 23, 26, 30, 33, 36, 39, 42, 45, 48, 50]);
export const needsSupplies = (index: number) => visits.has(index + 1);

export function supplyOrder(index: number, job: Level): Supply[] {
  if (!needsSupplies(index)) return [];
  function material(id: string, puzzle: PuzzleSpec): Supply {
    if(puzzle.kind==='fault')return material(id,puzzle.stock);
    const part = job.device.parts.find((p) => p.id === id)!;
    const make = (label: string, icon: string, count = 1, unit = 2) => ({
      label,
      icon,
      count,
      unit,
      target: part.name.vi,
      partId: id,
    });
    switch (puzzle.kind) {
      case 'insulate': return make('Băng cách điện', '🛠️');
      case 'electronics': return make(part.name.vi, '⚙️');
      case 'service':
        if (puzzle.mode === 'seal') return make('Gioăng cao su', '⭕');
        if (puzzle.mode === 'contacts') return make('Tăm vệ sinh', '🧹', 1, index === 18 ? 3 : 2);
        if (puzzle.mode === 'ribbon') return make('Cáp dẹt', '🔌', 1, 5);
        return make(part.name.vi, '⚙️', 1, part.name.vi === 'Cơ cấu thoát' ? 2 : 5);
      case 'rotate':
        return make(part.name.vi, '⚙️', 1, 5);
      case 'wire':
        return make('Dây điện', '🔌', puzzle.wires, 1);
      case 'solder':
        return make('Thiếc hàn', '🧵', Math.ceil(puzzle.pads / 6));
      case 'blow':
        return make('Bóng thổi bụi', '💨');
      case 'peel':
        return make('Phim bảo vệ', '🛡️');
      case 'slime':
        return make('Gel vệ sinh', '🫧');
      case 'popit':
        return make('Đệm phím', '🔘');
      case 'wind':
        return puzzle.look === 'spring' ? make('Dầu lò xo', '💧') : make('Băng từ', '📼');
      case 'trace':
      case 'flow':
        return make(part.name.vi, part.icon ?? '⚙️');
    }
  }
  const list = [
    material(job.broken, job.puzzle),
    ...(job.tasks ?? []).filter((t) => !t.benchTool).map((t) => material(t.part, t.puzzle)),
  ];
  if (job.dirty.length && list.length < 4) {
    const target = job.device.parts.find((p) => p.id === job.dirty[0])!.name.vi;
    list.push({ label: 'Khăn lau', icon: '🧽', count: 1, unit: 1, target, partId: job.dirty[0] });
  }
  return list;
}
