import { shapeFrom, ellPts, ellPath, rrPath, rrc, outlineOf, type Pts } from '../core/draw';
import { cylH } from './kit';
import { screw, type PartDef } from './device';
import type { Level, PuzzleSpec } from './story';
import { needsSupplies } from './supplies';
import { servicePlans, type ServicePlan } from './servicePlans';

const finishes: Record<string, [PartDef['detail'], string, number, boolean?]> = {
  pack: ['pack', '#34576a', 6],
  shield: ['shield', '#9caeba', 2],
  filter: ['filter', '#69757b', 3],
  led: ['lamp', '#94e0ec', 3, true],
  window: ['window', '#344459', 2],
  speaker: ['speaker', '#222735', 4, true],
  flex: ['flex', '#c77931', 1.5],
  mic: ['speaker', '#454753', 3, true],
  encoder: ['dial', '#a9acb6', 4, true],
  switch: ['keys', '#3f536b', 3],
  contacts: ['contacts', '#30765e', 2],
  coil: ['coil', '#934d28', 3, true],
  motor: ['motor', '#555e6c', 5, true],
  foam: ['plate', '#414552', 2],
  magnet: ['valve', '#63585a', 4, true],
  capacitor: ['cell', '#26354e', 6],
  rail: ['rail', '#94a2a8', 3],
};

// Service plans also describe a suggested walkthrough. Only a shared
// fastener, a covering layer or a mechanical connection should block a lift.
// The original device definitions already supply the shell and mounting graph.
const couplings: Record<string, string[]> = {
  walkman: ['motor:tape'],
  phone: ['lcd:kit_flex'],
  gamepad: ['shoulderL:bottom', 'shoulderR:bottom'],
  radio: ['spkL:board', 'spkR:board'],
  steamiron: ['base0:core'],
  projector: ['kit_engine:front0'],
  gramophone: ['base0:kit_neck'],
  robovac: ['core:front1'],
  ricecooker: ['core:front0'],
  synth: ['kit_contacts:front0'],
  reelrecorder: ['kit_deck:front0', 'kit_deck:front1', 'kit_deck:front2'],
  toytrain: ['core:front7', 'base0:core'],
  robotarm: ['kit_baseservo:front0', 'front0:kit_tower', 'kit_tower:front1'],
};

function overlaps(a: PartDef, b: PartDef, margin = 0) {
  return (a.side === b.side || a.side === 'A' || b.side === 'A')
    && Math.abs(a.x - b.x) < (a.w + b.w) / 2 + margin
    && Math.abs(a.y - b.y) < (a.h + b.h) / 2 + margin;
}

function addInserts(parts: PartDef[], plan: ServicePlan) {
  for (const [id, parent, style, vi, en] of plan.extras) {
    const p = parts.find((a) => a.id === parent)!;
    const siblings = plan.extras.filter((a) => a[1] === parent);
    const count = siblings.length,
      index = siblings.findIndex((a) => a[0] === id);
    const [detail, body, thick, circular] = finishes[style];
    const cells = /^kit_batt[0-5]$/.test(id);
    const cols = cells ? 3 : Math.min(count, Math.max(1, Math.round(Math.sqrt((count * p.w) / p.h))));
    const rows = Math.ceil(count / cols);
    const dx = (p.w * 0.81) / cols,
      dy = (p.h * 0.81) / rows;
    let x = p.x + ((index % cols) - (Math.min(cols, count - Math.floor(index / cols) * cols) - 1) / 2) * dx;
    let y = p.y + (Math.floor(index / cols) - (rows - 1) / 2) * dy;
    let w = circular ? Math.min(dx, dy, 66) * 0.85 : Math.min(dx * 0.9, style === 'rail' ? 165 : 110);
    let h = circular
      ? w
      : Math.min(dy * 0.88, style === 'rail' ? 14 : style === 'flex' ? 22 : style === 'pack' ? w * 2.2 : 84);
    if (cells) {
      x = p.x + 30 * ((index % 3) - 1);
      y = p.y + (index < 3 ? -9.5 : 9.5);
      w = 27;
      h = 16;
    }
    // Keep the pull tab clear of the cartridge bus, and the contact board
    // left of the strain relief and the PCB's captive screw.
    if (plan.key === 'arcadehandheld' && id === 'kit_hinge') {
      x = 8; w = 78; h = 22;
    }
    if (plan.key === 'dualpad' && id === 'kit_touchpad') {
      x = -54; w = 70; h = 32;
    }
    if (plan.key === 'boombox' && id === 'kit_bdoor') {
      x = 0;
      y = 46;
      w = 100;
      h = 46;
    }
    if (plan.key === 'boombox' && id === 'kit_handle') {
      x = 0;
      y = -66;
      w = 154;
      h = 15;
    }
    if (plan.key === 'bellclock' && id === 'kit_batdoor') {
      x = p.x;
      y = p.y + 55;
      w = 66;
      h = 29;
    }
    if (plan.key === 'bellclock' && id === 'kit_battery') {
      w = 42;
      h = 16;
    }
    if (plan.key === 'keyboard' && id === 'kit_foam') {
      w = 266;
      h = 86;
    }
    if (plan.key === 'doorbell' && id === 'kit_ring') {
      w = h = 56;
    }
    if (plan.key === 'mixingdesk' && id === 'kit_armrest') {
      w = 234;
      y = p.y + 99;
    }

    const metal = ['rail', 'shield', 'coil', 'motor', 'magnet', 'filter'].includes(style);
    const extra: PartDef = {
      id,
      name: { vi, en },
      x,
      y,
      w,
      h,
      side: p.side,
      z: p.z + 0.13,
      body,
      thick,
      detail,
      round: Math.min(1.3, thick * 0.4),
      carrier: parent,
      mat: metal ? 'metal' : style === 'window' ? 'glass' : style === 'foam' ? 'rubber' : 'plastic',
      dryOnly: !['shield', 'rail', 'window', 'filter', 'foam'].includes(style),
      needs: [],
      shape:
        id === 'kit_ring'
          ? shapeFrom(ellPts(0, 0, w / 2, h / 2), [ellPts(0, 0, w * 0.39, h * 0.39)])
          : circular
            ? ellPath(0, 0, w / 2, h / 2)
            : rrPath(0, 0, w, h, Math.min(w, h) * 0.14),
      draw(c) {
        if (cells) {
          c.save();
          if (index % 2) c.rotate(Math.PI);
          cylH(c, 27, 16, '#c2402f', '#d9dde3');
          c.fillStyle = '#e8e2d6';
          c.fillRect(-6, -8, 10, 16);
          c.restore();
          return;
        }
        c.save();
        c.beginPath();
        if (circular) c.arc(0, 0, w / 2, 0, Math.PI * 2);
        else rrc(c, 0, 0, w, h, Math.min(w, h) * 0.14);
        c.clip();
        const g = c.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2);
        g.addColorStop(0, body);
        g.addColorStop(0.36, metal ? '#e1e6eb' : body);
        g.addColorStop(1, '#202632');
        c.fillStyle = g;
        c.fillRect(-w / 2, -h / 2, w, h);
        if (style === 'pack' || style === 'capacitor') {
          c.fillStyle = '#f4ba6a';
          c.fillRect(-w / 2, -h * 0.39, w, h * 0.13);
          c.fillStyle = '#fff';
          c.fillRect(-w * 0.14, -h * 0.12, w * 0.28, 1.3);
          c.fillRect(-0.65, -h * 0.12 - w * 0.14, 1.3, w * 0.28);
          c.fillRect(-w * 0.14, h * 0.29, w * 0.28, 1.3);
        }
        if (style === 'switch' || style === 'foam') {
          c.fillStyle = '#191d26';
          for (let i = -2; i <= 2; i++)
            for (let j = -1; j <= 1; j++) {
              c.beginPath();
              c.arc(
                i * w * 0.17,
                j * h * 0.26,
                Math.min(w, h) * (style === 'foam' ? 0.024 : 0.05),
                0,
                Math.PI * 2,
              );
              c.fill();
            }
        }
        c.restore();
      },
    };
    if (cells) {
      extra.cells = { count: 1, reverse: !!(index % 2) };
      extra.round = 5;
      extra.thick = 10;
      extra.detail = undefined;
    }
    if (plan.key === 'bellclock' && id === 'kit_battery') {
      extra.cells = { count: 1 };
      extra.detail = undefined;
      extra.thick = 11;
    }
    // A clip-on module sits ABOVE its carrier. Inherit the lid covering
    // it, not all the screws and neighbouring modules holding the carrier.
    const blockers = new Set<string>();
    for (const key of p.needs ?? []) {
      if (key.startsWith('kit_')) continue;
      const q = parts.find(a => a.id === key)!;
      if (q.kind !== 'screw' && overlaps(extra, q)) blockers.add(key);
      else for (const outer of q.needs ?? []) {
        const cover = parts.find(a => a.id === outer)!;
        if (overlaps(extra, cover)) blockers.add(outer);
      }
    }
    extra.needs = [...blockers];
    if (id === 'kit_ring') extra.detail = undefined;
    parts.push(extra);
    (p.needs ??= []).push(id);
  }
}

// Resolve clips after finishDevice has moved the final screw seats.
// A fastener under a clip is exposed by lifting the clip, not vice versa.
export function coverFasteners(parts: PartDef[]) {
  for (const bolt of parts) {
    if (bolt.kind !== 'screw' || !bolt.mount) continue;
    for (const clip of parts) {
      if (clip.carrier !== bolt.mount || clip.side !== bolt.side || clip.needs?.includes(bolt.id)) continue;
      const shape = outlineOf(clip.shape)!;
      const x = bolt.x - clip.x, y = bolt.y - clip.y;
      if (!solid(shape.pts, x, y) || shape.holes?.some(h => solid(h, x, y))) continue;
      const needs = (bolt.needs ??= []);
      if (!needs.includes(clip.id)) needs.push(clip.id);
    }
  }
}

// Test the actual rim of a curved housing and its cutouts.
function solid(loop: Pts, x: number, y: number) {
  let inside = false;
  for (let i = 0, j = loop.length - 1; i < loop.length; j = i++) {
    const [a, b] = loop[i],
      [c, d] = loop[j];
    if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a) inside = !inside;
  }
  return inside;
}
function fasten(parts: PartDef[], plan: ServicePlan) {
  const old = parts.filter((p) => p.kind === 'screw');
  const byId = (id: string) => parts.find((p) => p.id === id);
  const snapFits: Record<string, string[]> = {
    calculator: ['s5'],
    petegg: ['fix1_-1', 'fix1_1'],
    shaver: ['latch', 'hub1', 'hub2', 'hub4'],
    projector: ['anchor'],
    creamtypewriter: ['anchor'],
    drone: ['hub2', 'hub3', 'hub4', 'hub5', 'latch', 'anchor'],
  };
  // A clip releases with its cover. Keep everything obstructing it as a prerequisite.
  for (const key of snapFits[plan.key] ?? []) {
    const b = byId(key)!;
    for (const p of parts)
      if (p.needs?.includes(key))
        p.needs = [...new Set(p.needs.flatMap((n) => (n === key ? (b.needs ?? []) : [n])))];
    parts.splice(parts.indexOf(b), 1);
    old.splice(old.indexOf(b), 1);
  }
  // Captive mounts only. No quota or fallback to a different part.
  const bosses:Record<string,[string,number,number][]>={
    keyboard:[['plate',-.38,-.35],['plate',.38,-.35]],
    laptop:[['lid',0,-.37],['lid',0,.37]],
    boombox:[['board',-.41,0],['board',.41,0]],
    toytrain:[['front2',-.38,0],['front2',.38,0]],
    pinball:[['front9',-.4,0],['front9',.4,0]],
    microscope:[['front2',-.4,0],['front2',.4,0]],
    marsrover:[['base0',0,.34],['base1',0,.34]],
    robotarm:[['front1',0,-.38],['front2',.33,0]],
    gpu:[['bay1',0,-.4],['bay1',0,.4]],
    robovac:[['lid',0,-.4],['lid',0,.4]],
  };
  // Tall or wide service panels flex between corner clips. Fit a matching pair of edge screws.
  const specs=bosses[plan.key]??[];
  for (const [index,[m,u,v]] of specs.entries()) {
    const id='seat'+index;
    const p=byId(m);
    {
      if (
        !p ||
        p.z === 0 ||
        p.lampMesh ||
        p.carrier ||
        (p.detail &&
          !['plate', 'board', 'shield', 'bar', 'dial', 'wheel', 'slider', 'rail', 'port'].includes(p.detail))
      )
        continue;
      const outline = outlineOf(p.shape)!;
      const available = (x: number, y: number) => {
        if (p.detail === 'board' && Math.abs(x) < p.w * 0.42 && Math.abs(y) < p.h * 0.41) return false;
        if ((p.detail === 'wheel' || p.detail === 'dial') && Math.hypot(x, y) > 1) return false;
        if (p.detail === 'port' && Math.abs(x) > p.w * 0.21) return false;
        if (
          old.some(
            (b) =>
              b.side === p.side &&
              
              Math.hypot(b.x - p.x - x, b.y - p.y - y) < 20,
          )
        )
          return false;
        for (let i = 0; i < 12; i++) {
          const a = x + Math.cos((i * Math.PI) / 6) * 7,
            b = y + Math.sin((i * Math.PI) / 6) * 7;
          if (!solid(outline.pts, a, b) || outline.holes?.some((h) => solid(h, a, b))) return false;
        }
        return !outline.holes?.some((h) => solid(h, x, y));
      };
      const point=[u*p.w,v*p.h];
      if(!available(point[0],point[1]))continue;
      const bolt = screw(
        'pin_' + id,
        p.x + point[0],
        p.y + point[1],
        p.side,
        p.z + 0.25,
        (p.needs ?? []).filter((k) => {
          const q = byId(k)!;
          return q.kind !== 'screw' && !q.carrier && Math.abs(q.x - p.x - point[0]) < q.w / 2 + 7
            && Math.abs(q.y - p.y - point[1]) < q.h / 2 + 7;
        }),
      );
      bolt.mount = p.id;
      for (const q of parts)
        if (
          q.carrier === p.id &&
          Math.abs(q.x - bolt.x) < q.w / 2 + 6 &&
          Math.abs(q.y - bolt.y) < q.h / 2 + 6
        )
          (bolt.needs ??= []).push(q.id);
      parts.push(bolt);
      old.push(bolt);
      (p.needs ??= []).push(bolt.id);
    }
  }
}

function repair(game: string, tier: number, seed: number, label: string): PuzzleSpec {
  switch (game) {
    case 'traces':
      return { kind: 'trace', layout: tier };
    case 'gears': case 'phase': case 'focus':
      return {kind:'rotate',size:3,seed,calibration:game};
    case 'rotate':
      return { kind: 'rotate', size: tier > 1 ? 4 : 3, seed };
    case 'solder':
      return { kind: 'solder', pads: 4 + tier * 2, seed };
    case 'tape':
      return { kind: 'insulate', count: 2 + Math.min(tier, 2), seed };
    case 'seal':
    case 'align':
      return { kind: 'service', mode: game, count: 3, seed, label };
    default:
      throw new Error(game);
  }
}
export function refit(level: Level, index: number) {
  const { id, parts } = level.device;
  const plan = servicePlans[id];
  if (!plan) return;
  addInserts(parts, plan);
  const details: Record<string, Record<string, PartDef['hardware']>> = {
    dryer: { heater: 'nichrome' },
    remote: { springs: 'springs' },
    toothbrush: { coil: 'induction' },
    shaver: { front1: 'cutter', front2: 'cutter', front4: 'cutter' },
    router: { front0: 'antenna', front1: 'antenna', front3: 'antenna', front4: 'antenna' },
    laptop: { front1: 'hinge' },
    gpu: { front4: 'pcie' },
  };
  for (const p of parts) if (details[id]?.[p.id]) p.hardware = details[id][p.id];
  fasten(parts, plan);
  const find = (k: string) => parts.find((p) => p.id === k)!;
  // Never invert an existing physical interlock on a different Restory housing.
  function requires(p: PartDef, k: string, seen = new Set<string>()): boolean {
    if (p.id === k) return true;
    if (seen.has(p.id)) return false;
    seen.add(p.id);
    return !!p.needs?.some((n) => requires(find(n), k, seen));
  }
  for (const [a, b] of plan.links) {
    const p = find(a),
      q = find(b);
    const covers = q.z > p.z && q.side === p.side && overlaps(p, q);
    if (!covers && !couplings[id]?.includes(a + ':' + b)) continue;
    if (q.z !== 0 && !requires(q, a) && !requires(p, b)) (p.needs ??= []).push(b);
  }
  if(id==='flashlight'){
    for(const p of parts)p.joint=['head','lens','bezel','led','reflector','f3','f4'].includes(p.id)?'optics':'tube';
    Object.assign(find('kit_charger'),{carrier:undefined,x:17,y:0,elev:4,z:1.5});
    find('led').needs=['f3','f4'];
    find('kit_charger').needs=['led','batB'];
    find('head').needs=['kit_charger'];
    find('shell').needs=['head'];
  }
  if(id==='headphones'){
    for(const p of parts)if(p.id!=='headband'&&p.id!=='frame')p.joint=(p.side==='B'?-p.x:p.x)<0?'left':'right';
    find('board').needs=['kit_mic'];find('kit_mic').needs=['coverR'];
    find('cupL').needs=['driverL','battery'];find('cupR').needs=['driverR','board'];
  }
  for (const k of plan.dust) find(k).dryOnly = true;
  for (const k of plan.grime) {
    const p = find(k);
    if (p.mat !== 'pcb' && !p.dryOnly) p.tool = 'sponge';
  }
  // Recessed parts collect grease between ribs. Keep liquids away from live assemblies.
  for (const k of plan.grime) {
    const p=find(k);
    if(p.dryOnly || p.mat==='pcb' || p.mat==='glass')continue;
    if((id==='flashlight' && k==='head') || k==='kit_grid' || k==='kit_reflector')p.care='grooves';
    else if(['microwave','ricecooker','redespresso'].includes(id))p.care='kitchen';
    else if(['gpu','aircon','robovac','gamingpc','router'].includes(id))p.care='vents';
  }
  // Keep the named target of the cloth already on the shop list.
  const primary = level.dirty[0];
  level.dirty = [...new Set([...plan.dust, ...plan.grime])];
  if (primary && needsSupplies(index)) level.dirty = [primary, ...level.dirty.filter((k) => k !== primary)];
  for (const [k, game, tier] of plan.repairs) {
    const puzzle = repair(game, tier, index * 71 + k.length, find(k).name.vi);
    const current = k === level.broken ? level.puzzle : level.tasks?.find((t) => t.part === k)?.puzzle;
    if (!current) (level.tasks ??= []).push({ part: k, puzzle, benchTool: true });
    else if (current.kind !== puzzle.kind || (puzzle.kind==='rotate' && puzzle.calibration)) (level.finishing ??= {})[k] = puzzle;
  }
}
