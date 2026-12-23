// Device model shared by every gadget: parts with a home position, a side, a
// draw order, and the parts that must come off before them ("Screws first").

import type { C } from '../core/draw';
import { type Pts, screwHead, ellPath, outlineOf, ellPts, shapeFrom } from '../core/draw';
import type { Txt } from '../core/i18n';

export type Side = 'F' | 'B' | 'A';

export interface DrawState {
  /** Which face of the DEVICE the camera looks at (only matters for side 'A' parts). */
  view: 'F' | 'B';
  inDevice: boolean;
  time: number;
  broken: boolean;
  /** 0..1 — the device is switched on (done celebration). */
  power: number;
}

export interface PartDef {
  appliance?: string;
  finish?: import('./finishing').Finish;
  id: string;
  name: Txt;
  kind?: 'screw' | 'part';
  /** Turned night-light parts share one axial profile for geometry, touch and dirt. */
  lampMesh?: { kind: 'shade' | 'bulb' | 'socket' | 'stem'; profile: Pts; radius: number };
  side: Side;
  z: number;
  /** Home offset from the device centre, device units. */
  x: number;
  y: number;
  /** Footprint for tray fitting. */
  w: number;
  h: number;
  /** Local outline centred on (0,0): hit test, dirt clip, ghost. */
  shape: Path2D;
  needs?: string[];
  draw(c: C, s: DrawState): void;
  /** Little glyph for the checklist. */
  icon?: string;
  /** Cleaning tool when this part is dirty. */
  tool?: 'brush' | 'sponge';

  // ---- 3D ----
  /** Detached electrical assemblies must only see the brush and bulb blower. */
  dryOnly?: boolean;
  care?: 'grooves' | 'kitchen' | 'vents';
  detail?: import('./workshop').Finish | 'foil' | 'window' | 'ball' | 'flex' | 'shield' | 'pack' | 'pipe' | 'belt' | 'valve' | 'gear' | 'contacts' | 'filter' | 'bracket';
  rpm?: number;
  bay?: number;
  flushBores?: boolean;
  sockets?: [number,number][];
  bores?: { x:number; y:number; bolt:string }[];
  mount?: string;
  carrier?: string;
  pitch?:number;
  joint?: 'optics'|'left'|'right'|'tube';
  form?: 'barrel'|'knurl'|'hinge'|'beacon'|'bell'|'brush'|'louvres'|'spool'|'typebars'|'stick'|'turret'|'dish'|'boiler';
  hardware?: 'nichrome'|'springs'|'induction'|'antenna'|'hinge'|'pcie'|'cutter';
  /** Cylindrical cells laid along the long axis, positive ends alternate. */
  cells?: { count: number; reverse?: boolean };
  /** Thickness in device units (default by role). */
  thick?: number;
  /** Height it sits at inside the device (default: stacked on what is under it). */
  elev?: number;
  /** For base shells: how deep the inside is (inner parts sit that much lower). The body becomes a hollow tub. */
  cavity?: number;
  /** Radius of the rounded top edges. Up to half the part's width: a half tube / dome. */
  round?: number;
  /** Horizontal barrel fittings with an elliptical cross-section. */
  fitting?: 'nozzle' | 'intake' | 'collar' | 'sleeve';
  /** Rim width of a hollow base shell (default 8). */
  wall?: number;
  /** Raised details modelled on top of the face (buttons, keys…). */
  bumps?: Bump[];
  /** Side colour of the extruded body (default: the face's main colour, darker). */
  body?: string;
  /** Surface feel. */
  mat?: 'plastic' | 'metal' | 'rubber' | 'glass' | 'pcb';
}

export interface Bump {
  kind: 'cyl' | 'box' | 'cross';
  x: number;
  y: number;
  w: number;
  h?: number;
  height: number;
  color: string;
  /** Only on this face of a two-faced part. */
  view?: 'F' | 'B';
  metal?: boolean;
  /** Carry the painted legend and cleaning overlays onto a raised key or chip. */
  printed?: boolean;
  /** Clockwise angle on the device face, in radians. */
  angle?: number;
}

export interface DeviceDef {
  id: string;
  name: Txt;
  w: number;
  h: number;
  hasBack: boolean;
  parts: PartDef[];
  /** Overlay drawn on the assembled device when it powers on. */
  working(c: C, t: number, k: number): void;
  /** Extra particles while working (device-space positions to emit from). */
  workFx?: {
    kind: 'steam' | 'note' | 'spark' | 'flash';
    x: number; y: number; color: string; dir: number;
    /** Height of a side outlet in 3D. By default, effects sit on the front face. */
    height?: number;
  };
}

export const SCREW_R = 7;

export function screw(id: string, x: number, y: number, side: Side, z = 9, needs?: string[]): PartDef {
  const shape = ellPath(0, 0, SCREW_R + 3, SCREW_R + 3);
  return {
    id, kind: 'screw', side, z, x, y, w: 16, h: 16, shape, needs, thick: 3, mat: 'metal',
    name: { en: 'Screw', vi: 'Con vít' },
    icon: '⚙',
    draw(c) { screwHead(c, 0, 0, SCREW_R, 0.6); },
  };
}

// Bind each fastener to its real carrier, in that part's local coordinates.
// Back-side coordinates already use the view seen after the half turn.
export function drillMounts(device:DeviceDef){
 for(const bolt of device.parts){
  if(bolt.kind!=='screw')continue;
  const carrier=bolt.mount ? device.parts.find(p=>p.id===bolt.mount) : device.id==='remote' && bolt.id==='r3'
   ?device.parts.find(p=>p.id==='board')
   :device.parts.find(p=>p.needs?.includes(bolt.id)&&(p.side===bolt.side||p.side==='A'));
  if(!carrier)throw new Error('Missing screw carrier '+device.id+'/'+bolt.id);
  const shape=outlineOf(carrier.shape)!;
  const x=bolt.x-carrier.x,y=bolt.y-carrier.y;
  bolt.mount=carrier.id;
  (carrier.bores??=[]).push({x,y,bolt:bolt.id});
  carrier.shape=shapeFrom(shape.pts,[...(shape.holes??[]),ellPts(x,y,2.95,2.95,16)]);
  // Do not leave an opaque cosmetic hub blocking the shaft.
  if(carrier.bumps)carrier.bumps=carrier.bumps.filter(b=>Math.abs(b.x-x)>b.w/2+2.9||Math.abs(b.y-y)>(b.h??b.w)/2+2.9);
 }
}
