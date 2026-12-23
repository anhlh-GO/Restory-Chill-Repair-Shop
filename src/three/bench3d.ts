import { driverFor } from '../content/drivers';
import { mountPoint,mountAngle,mountPart } from './mount';
import { ToolContact } from './toolContact';
import { handTool, type Wand } from './handTools';
// Keeps the 3D models of one workbench in sync with the game state and
// renders them in two passes (behind / in front of the 2D overlays).

import { THREE, TILT, initStage, resizeStage, toWorld, toScreen, rayAt, renderPass,renderOnly, disposeObject } from './stage';
import { animate, ease, follow } from '../core/tween';
import { PartModel, computeStacks, makeScrewdriver, makeDish, makeScrewMesh, makeBrush, makeSponge, makeCloth, type Stack } from './models';
import { makeMat, woodTexture, artTex } from './props';
import { skin } from '../content/skins';
import { view } from '../core/view';
import { rng } from '../core/draw';
import type { Bench, RT } from '../scenes/bench';
import { cellAt } from '../scenes/grime';
import { SCREW_R } from '../content/device';
import { tierOf } from '../content/meta';
import { DoneFx } from './donefx';

/** Workbench upgrades: cutting mat, lamp, desk wood (index = tier). */
const MAT_COLORS = ['#389775', '#2f7a5e', '#2f7a5e', '#2a6a5a'];

const WOOD_COLORS = ['#6e4630', '#6e4630', '#6e4630', '#4a2c1e'];

const v = new THREE.Vector3();
const X = new THREE.Vector3(1, 0, 0);
const UP = new THREE.Vector3(0, 1, 0);
const Z = new THREE.Vector3(0, 0, 1);
// the bench camera looks down TILT from vertical: its screen-up and toward-viewer directions in the world
const SCREEN_UP = new THREE.Vector3(0, Math.sin(TILT), -Math.cos(TILT));
const TO_CAMERA = new THREE.Vector3(0, Math.cos(TILT), Math.sin(TILT));
const qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), qc = new THREE.Quaternion();

/** How deep the rounded underside of a one-faced gadget is. */
function bellyOf(round: number | undefined, thick: number): number {
  return Math.max(thick * 0.3, Math.min(thick, round ?? thick * 0.5));
}

export class Bench3D {
  ok: boolean;
  b: Bench;
  models = new Map<RT, PartModel>();
  stacks: Map<string, Stack>;
  driver!: THREE.Group;
  dish!: THREE.Group;
  dishScrews: THREE.Group[] = [];
  flyScrews: THREE.Group[] = [];
  brush!: THREE.Group;
  sponge!: THREE.Group;
  cloth!: THREE.Group;
  y3 = new WeakMap<RT, number>();
  private motionTime = 0;
  private dt = 0;
  tilt = new WeakMap<RT, { x: number; y: number; rx: number; rz: number }>();
  devTop = 0;
  desk = new THREE.Group();
  /** The assembled gadget: devRoot carries the pose, devInner holds the parts in device units. */
  devRoot = new THREE.Group();
  devInner = new THREE.Group();
  owner = new Map<THREE.Object3D, RT>();
  deskKey = '';

  constructor(b: Bench) {
    this.b = b;
    this.ok = initStage();
    this.stacks = computeStacks(b.L.device);
    if (b.L.device.id === 'handheld' || b.L.device.id === 'gamepad')
      this.orient.setFromEuler(new THREE.Euler(.36, 0, Math.PI));
    if (!this.ok) return;
    for (const p of b.parts) {
      const st = this.stacks.get(p.def.id)!;
      const base = p.def.z === 0;
      const two = b.L.device.hasBack;
      const m = new PartModel(p.def, st.thick, two && base, !two && base ? bellyOf(p.def.round, st.thick) : 0);
      this.models.set(p, m);
      this.owner.set(m.group, p);
    }
    this.devRoot.add(this.devInner);
    this.fx = new DoneFx(b.L.device);
    this.devInner.add(this.fx.root);
    this.layoutStacks();
    this.driver = makeScrewdriver(b.L.device.id);
    this.measureTool(this.driver);
    this.dish = makeDish();
    this.brush = makeBrush();
    this.sponge = makeSponge();
    this.cloth = makeCloth();
    for (const pad of [this.brush,this.cloth,this.sponge]) this.measureTool(pad);
    const screw = makeScrewMesh(b.L.device.id);
    const count = b.parts.filter(p => p.def.kind === 'screw').length;
    for (let i = 0; i < count; i++) this.dishScrews.push(screw.clone());
    for (let i = 0; i < 4; i++) this.flyScrews.push(screw.clone());
  }

  /** The switched-on celebration, riding on the gadget. */
  fx!: DoneFx;

  stack(p: RT): Stack { return this.stacks.get(p.def.id)!; }

  // ---------------- placement ----------------

  /** Put a model so its top face centre lands under screen (sx, sy). */
  place(o: THREE.Object3D, sx: number, sy: number, baseY: number, topH: number): void {
    toWorld(sx, sy, baseY + topH, v);
    o.position.set(v.x, baseY, v.z);
  }

  smoothY(p: RT, target: number): number {
    const cur = this.y3.get(p);
    const y = cur === undefined ? target : cur + (target - cur) * follow(30, this.dt);
    this.y3.set(p, y);
    return y;
  }

  // ---------------- the gadget: one rigid, two-faced body you can turn any way ----------------

  /** Free orientation of the gadget (trackball), identity = front up, as it came out of the box. */
  orient = new THREE.Quaternion();
  private opening = 0;
  private lightLevel=0;
  private get swivel(){return this.opening||0;}
  /** Height of the front stack above the base bottom, and of the back stack below it. */
  private deviceBounds=new THREE.Box3();
  fTop = 0;
  bTop = 0;

  /** Back-side parts of a two-faced gadget hang under the base, turned over. */
  mirrored(p: RT): boolean {
    return this.b.L.device.hasBack && p.def.side === 'B';
  }

  /** Lay out the stacks: front parts on top of the base, back parts under it. */
  layoutStacks(): void {
    const two = this.b.L.device.hasBack;
    let f = 0, bk = 0;
    for (const p of this.b.parts) {
      const st = this.stack(p);
      if (this.mirrored(p)) bk = Math.max(bk, st.top);
      else f = Math.max(f, st.top);
      if (two && p.def.z === 0) bk = Math.max(bk, st.thick);
      if (!two && p.def.z === 0) bk = Math.max(bk, bellyOf(p.def.round, st.thick));
    }
    this.fTop = f;
    this.bTop = bk;
    this.devTop = f;
    // Use the assembled envelope even with the last part still in the tray.
    // This keeps sockets still as pieces are picked up or returned.
    const bounds=this.deviceBounds.makeEmpty();
    for(const p of this.b.parts){
      const m=this.models.get(p)!;
      const box=m.trayBox.clone();
      if(m.cordIn)box.expandByObject(m.cordIn);
      if(p.def.pitch)box.applyMatrix4(new THREE.Matrix4().makeRotationX(p.def.pitch));
        const sign=this.mirrored(p)?-1:1;
      const st=this.stack(p);
      for(const corner of [box.min,box.max]){
        if(p.def.joint){
          for(const y of [box.min.y,box.max.y])for(const open of [0,1])
            bounds.expandByPoint(mountPoint(v.set(sign*(p.def.x+corner.x),sign*(st.elev+y),p.def.y+corner.z),p.def,open));
        }else bounds.expandByPoint(v.set(sign*(p.def.x+corner.x),sign*(st.elev+corner.y),p.def.y+corner.z));
      }
    }
  }

  /** Turn by a finger drag (screen pixels): sideways spins about the screen's vertical, up/down rolls it over. */
  turn(dx: number, dy: number): void {
    const k = 0.0077;
    qa.setFromAxisAngle(SCREEN_UP, dx * k);
    qb.setFromAxisAngle(X, dy * k);
    this.orient.premultiply(qb).premultiply(qa).normalize();
  }

  /** Double-tap: roll it over onto its other face. */
  flip(done?: () => void): void {
    const from = this.orient.clone();
    // roll about the gadget's own long axis as it lies now (its local z)
    const to = from.clone().multiply(qc.setFromAxisAngle(Z, Math.PI));
    animate(0.45, (k) => { this.orient.slerpQuaternions(from, to, k); }, ease.inOutSine, done, 'pose');
  }

  /** Ease back to front-up, squared to the mat. */
  resetPose(dur: number): void {
    const from = this.orient.clone();
    const to = new THREE.Quaternion();
    animate(dur, (k) => { this.orient.slerpQuaternions(from, to, k); }, ease.inOutCubic, undefined, 'pose');
  }

  /** Heading on the mat (radians, screen-clockwise negative) of the given face's x axis. */
  heading(view: 'F' | 'B' = this.b.viewSide): number {
    v.set(view === 'B' ? -1 : 1, 0, 0).applyQuaternion(this.orient);
    return Math.atan2(-v.z, v.x);
  }

  /**
   * Pose the assembled gadget and decide which face the player is looking at.
   * The pivot stays at the middle of the body while the desk renders behind it.
   */
  syncDevice(): void {
    if (!this.ok) return;
    const b = this.b;
    const { W, H, dpr, over } = view;
    resizeStage(W, H, dpr, over);
    const d = b.L.device;
    const s = b.k;
    // which face points at the camera?
    if (d.hasBack) {
      v.set(0, 1, 0).applyQuaternion(this.orient);
      const side = v.dot(TO_CAMERA) >= 0 ? 'F' : 'B';
      if (side !== b.viewSide) b.viewSide = side;
    }
    this.deviceBounds.getCenter(this.devInner.position).negate();
    this.devRoot.quaternion.copy(this.orient);
    if(b.phase==='done')this.devRoot.quaternion.premultiply(qa.setFromAxisAngle(SCREEN_UP,b.revealTurn));
    this.devRoot.scale.setScalar(s);
    const cc=b.center;
    // Keep the pivot at a fixed camera distance regardless of rotation or zoom.
    toWorld(cc.x,cc.y,(this.fTop+this.bTop)*.5*b.baseScale,this.devRoot.position);
    this.devRoot.updateMatrixWorld(true);
  }

  /** The middle of a part's outer face, in device-inner coordinates. */
  localTop(p: RT, out: THREE.Vector3): THREE.Vector3 {
    const st = this.stack(p);
    const top = st.top + (p === this.b.screw ? this.b.screwFeed : 0);
    const backOfBase = this.b.L.device.hasBack && p.def.z === 0 && this.b.viewSide === 'B';
    if (this.mirrored(p) || backOfBase) return mountPoint(out.set(-p.def.x, -top, p.def.y),p.def,this.swivel);
    if(p.def.pitch)return out.set(p.def.x,st.elev+Math.cos(p.def.pitch)*st.thick,p.def.y+Math.sin(p.def.pitch)*st.thick);
    return mountPoint(out.set(p.def.x, top, p.def.y),p.def,this.swivel);
  }

  /** Screen point over the middle of a part's outer face, as the gadget is posed now. */
  homeScreen(p: RT): { x: number; y: number } {
    this.devInner.localToWorld(this.localTop(p, v));
    return toScreen(v);
  }

  /** World height of a part's outer face (for the screwdriver tip). */
  topWorldY(p: RT): number {
    return this.devInner.localToWorld(this.localTop(p, v)).y;
  }

/** The removed part under a screen point, by a 3D ray: the nearest hit is the one on top. */
  pickTray(x: number, y: number, cands: RT[]): RT | null {
    const objs = cands.map((p) => this.models.get(p)!.group).filter((g) => g.parent);
    for (const h of rayAt(x, y).intersectObjects(objs, true)) {
      let o: THREE.Object3D | null = h.object;
      while (o && !this.owner.has(o)) o = o.parent;
      if (o && cands.includes(this.owner.get(o)!)) return this.owner.get(o)!;
    }
    return null;
  }

  /** The part under a screen point: screws by distance, the rest by a real 3D ray. */
  pick(x: number, y: number, cands: RT[], finger = false): RT | null {
    const objs: THREE.Object3D[] = [];
    for (const p of cands) if (p.def.kind !== 'screw') objs.push(this.models.get(p)!.group);
    const hits = rayAt(x, y).intersectObjects(objs, true);
    let part: RT | null = null;
    for (const h of hits) {
      let o: THREE.Object3D | null = h.object;
      while (o && !this.owner.has(o)) o = o.parent;
      if (o) { part = this.owner.get(o)!; break; }
    }
    // a screw wins if it is not buried under the part that was hit
    let screw: RT | null = null;
    let closest = Infinity;
    // Only the screwdriver needs magnetic capture around the bolt head.
    const R = (SCREW_R + (finger ? 0 : 6)) * this.b.k;
    for (const p of cands) {
      if (p.def.kind !== 'screw' || (part && part.def.z > p.def.z)) continue;
      const h = this.homeScreen(p);
      const distance = Math.hypot(h.x - x, h.y - y);
      if (distance >= R || distance >= closest || !this.b.canRemove(p)) continue;
      screw = p;
      closest = distance;
    }
    if (screw) return screw;
    // A fingertip centred in a belt or hub opening should lift the rim around
    // the hole rather than the board underneath. Only exposed inserts qualify.
    for(const p of cands){
      if(!['belt','bracket','gear'].includes(p.def.detail??'') || !this.b.visibleOnSide(p) || !this.b.canRemove(p)) continue;
      if (part && part !== p && (part.def.z >= p.def.z || this.b.canRemove(part))) continue;
      const h=this.homeScreen(p);
      if(Math.hypot(h.x-x,h.y-y)<Math.max(12*view.U,Math.min(p.def.w,p.def.h)*this.b.k*.38))return p;
    }
    return part;
  }

  /** Expand the grip of small parts into nearby empty/locked space only.
   * Every assisted hit must be confirmed by a ray on the exposed surface. */
  pickForLift(x: number, y: number, cands: RT[]): RT | null {
    const direct = this.pick(x, y, cands, true);
    if (direct && (direct.def.kind === 'screw' || this.b.canRemove(direct))) return direct;
    const pad = Math.max(13, 16 * view.U);
    const targets = new Set<RT>();
    let nearest = Infinity, centre: { x: number; y: number } | undefined;
    for (const p of cands) {
      const d = p.def;
      if (!d.z || d.kind === 'screw' || !this.b.canRemove(p)) continue;
      if (d.mat !== 'pcb' && !d.carrier && Math.min(d.w, d.h) * this.b.k > 52 * view.U) continue;
      const h = this.homeScreen(p);
      const distance = Math.hypot(h.x - x, h.y - y);
      if (distance > Math.hypot(d.w, d.h) * this.b.k * .6 + pad) continue;
      targets.add(p);
      if (distance < nearest) { nearest = distance; centre = h; }
    }
    if (!centre) return direct;
    // Sample towards the nearest centre first, then across the narrow
    // dimension of long boards, including when the device has been turned.
    const angle = Math.atan2(centre.y - y, centre.x - x);
    for (const radius of [pad * .48, pad]) {
      for (let i = 0; i < 4; i++) {
        const a = angle + i * Math.PI / 2;
        const r = i === 0 ? Math.min(radius, nearest) : radius;
        const hit = this.pick(x + r * Math.cos(a), y + r * Math.sin(a), cands, true);
        if (hit && targets.has(hit)) return hit;
      }
    }
    return direct;
  }

  /** Hollow bezels and headbands have no material at the centre of the box.
   * Only return a hint point if a real hit at that point picks this part. */
  grip(p:RT,cands:RT[]){
    const centre=this.homeScreen(p);
    if(this.pick(centre.x,centre.y,cands)===p)return centre;
    if(p.def.kind==='screw')return null;
    const mesh=this.models.get(p)?.frontMesh;
    if(!mesh)return null;
    const geo=mesh.geometry,index=geo.index;
    if(!index)return null;
    const n=Math.floor((geo.groups[0]?.count??index.count)/3);
    const point=new THREE.Vector3(),corner=new THREE.Vector3();
    for(let i=0;i<n;i+=Math.max(1,Math.floor(n/36))){
      point.set(0,0,0);
      for(let j=0;j<3;j++)point.add(corner.fromBufferAttribute(geo.attributes.position,index.getX(3*i+j)));
      const hit=toScreen(point.multiplyScalar(1/3).applyMatrix4(mesh.matrixWorld));
      if(this.pick(hit.x,hit.y,cands)===p)return hit;
    }
    return null;
  }

  partInDevice(p: RT): PartModel {
    const b = this.b;
    const m = this.models.get(p)!;
    const st = this.stack(p);
    if (m.group.parent !== this.devInner) this.devInner.add(m.group);
    m.group.visible = true;
    m.group.scale.setScalar(1 + p.pop * 0.012);
    const height = st.elev + (p === b.screw ? b.screwFeed : 0);
    const wig = p === b.screw ? b.driver.twist : Math.sin(b.time * 50) * p.wig * 0.05;
    const spin = p === b.screw ? 0 : wig;
    if (this.mirrored(p)) {
      // turned over under the base: its own top faces the back
      m.group.position.set(-p.def.x, -height, p.def.y);
      m.group.rotation.set(0, -spin, Math.PI);
    } else {
      m.group.position.set(p.def.x, height, p.def.y);
      m.group.rotation.set(p.def.pitch??0, spin, 0);
    }
    mountPart(m.group,p.def,this.swivel);
    // Turn about the mounted spindle, including angled headphone cups.
    if (p === b.screw) m.group.rotateY(wig);
    if (b.L.device.id === 'fan' && p.def.id === 'rotor' && b.power > 0) {
      // Integrate the motor speed as it spins up under the fixed cage.
      const t = b.powerTime;
      m.group.rotation.y -= 14 * (t - (1 - Math.exp(-4 * t)) / 4);
    }
    if (p.def.rpm && b.power > 0) {
      const t = b.powerTime;
      m.group.rotation.y -= p.def.rpm*Math.PI/30*(t-(1-Math.exp(-4*t))/4);
    }
    this.paint(p, m, true);
    return m;
  }

  private cleanTime = 0;
  private roll = 0;
  private pitch = 0;

  private poseCleaning(p: RT, m: PartModel, fx: number) {
    const b = this.b;
    const dt = Math.min(.05, this.dt);
    const tp = b.toolPos;
    const dx = (tp.x - p.x) / Math.max(1, p.def.w * p.sc * .5);
    const dy = (tp.y - p.y) / Math.max(1, p.def.h * p.sc * .5);
    const working = b.autoTurning && b.drag.kind === 'tool' && b.chosen === b.step()?.tool
      && Math.abs(dx) < 1.6 && Math.abs(dy) < 1.6 && Math.abs(fx) > .66;
    if (working) this.cleanTime += dt;
    // Rock towards the working edge, then settle without snapping on release.
    const k = follow(3.3, dt);
    const rock = working && p.dirt?.length!==2;
    const roll = rock ? .29 * Math.sin(this.cleanTime * 1.55) + .15 * Math.tanh(dx) : 0;
    const pitch = rock ? .16 * Math.sin(this.cleanTime * 1.12 + .8) - .10 * Math.tanh(dy) : 0;
    this.roll += (roll - this.roll) * k;
    this.pitch += (pitch - this.pitch) * k;
    m.group.rotation.set(.17 * Math.min(1, p.lift / .4) + this.pitch + b.cleanPitch, -p.rot, b.cleanAngle + this.roll);
  }

  partFree(p: RT, lift: number): PartModel {
    const m = this.models.get(p)!;
    const st = this.stack(p);
    const fromDevice = p.state === 'in';
    const fx = Math.max(-1, Math.min(1, p.flipX));
    // a two-faced base turned over rests on its front body: lift it by that body's height
    const over = Math.max(0, -m.trayBox.min.y) * p.sc * (1 - p.seated);
    const y = this.smoothY(p, lift * 48 * view.U + (this.b.focus === p ? 0 : over));
    m.group.scale.setScalar(p.sc * (1 + p.pop * 0.025));
    // carried parts swing with the drag: the leading side dips
    const t = this.tilt.get(p) ?? { x: p.x, y: p.y, rx: 0, rz: 0 };
    const units = Math.max(0.001, this.dt * view.U);
    const vx = (p.x - t.x) / units, vy = (p.y - t.y) / units;
    t.x = p.x; t.y = p.y;
    const k = follow(17, this.dt);
    t.rz += (-0.28 * Math.tanh(vx / 900) - t.rz) * k;
    t.rx += (0.28 * Math.tanh(vy / 900) - t.rx) * k;
    this.tilt.set(p, t);
    const sway = Math.min(1, lift);
    // Tip the near edge up on pickup so the rim, contacts and sidewalls
    // are readable even during a slow, straight drag.
    const tilt = Math.min(.32, 38 / Math.max(p.def.h, p.def.w));
    m.group.rotation.set((t.rx - tilt) * sway, -p.rot + Math.sin(this.b.time * 50) * p.wig * 0.06,
      Math.acos(fx) + (t.rz + .10) * sway);
    if (this.b.focus === p) this.poseCleaning(p, m, fx);
    // Blend toward the real socket in 3D. Keep the face centre under the
    // pointer while the normal turns, including on the back of a gadget.
    if (p.seated > 0) {
      qa.copy(this.orient);
      if(p.def.joint)qa.multiply(qb.setFromAxisAngle(Z,mountAngle(p.def,this.swivel)));
      if (this.mirrored(p)) qa.multiply(qb.setFromAxisAngle(Z, Math.PI));
      m.group.quaternion.slerp(qa, p.seated);
    }
    const faceY = y + st.thick * p.sc;
    const height = p.seated ? faceY + (this.topWorldY(p) - faceY) * p.seated : faceY;
    const sign = m.dual && this.b.viewSide === 'B' ? 1 - 2 * p.seated : 1;
    toWorld(p.x, p.y, height, m.group.position);
    v.set(0, sign * st.thick * p.sc, 0);
    if (p.seated) v.applyQuaternion(m.group.quaternion);
    m.group.position.sub(v);
    if (this.b.focus === p) {
      // The repair canvas starts below the HUD. Anchor the actual pivot, including
      // deep parts like the dome, and keep it fixed as the model turns.
      const pivot = m.dual ? 0 : st.thick / 2;
      const {x0,x1,y0,y1} = m.bb;
      const midX = (x0+x1)/2, midZ = (y0+y1)/2;
      toWorld(p.x, p.y, y, m.group.position);
      m.group.position.sub(v.set(midX,pivot,midZ).multiplyScalar(m.group.scale.x).applyQuaternion(m.group.quaternion));
    }
    this.paint(p, m, p.seated > 0.5 || (fromDevice && this.b.drag.rt !== p));
    return m;
  }

  private trayPivot=new THREE.Vector3();
  partTray(p: RT): PartModel {
    const b = this.b;
    const m = this.models.get(p)!;
    const s = b.trayPos(p);
    const sc = s.sc;
    const y = this.smoothY(p, 0);
    this.tilt.delete(p);
    // Rubber compresses. Rigid objects settle with a slight rocking motion.
    const phase = (1 - p.pop) * Math.PI * 3.2;
    const bounce = Math.sin(phase) * p.pop * p.pop;
    const sq = p.def.mat === 'rubber' ? bounce * 0.055 : 0;
    m.group.scale.set(sc * (1 + sq), sc * (1 - sq * 1.4), sc * (1 + sq));
    m.group.rotation.set(bounce * 0.045, -s.rot + Math.sin(b.time * 50) * p.wig * 0.06, bounce * 0.025);
    // Fit the transformed bounds, including bumps and the rear of a deep part.
    // Anchoring the top face alone would leave its underside below the toolbar.
    const {min,max}=m.trayBox;
    const pivot=this.trayPivot.addVectors(min,max).multiplyScalar(.5);
    const centre=m.group.position;
    toWorld(s.x,s.y,y+(pivot.y-min.y)*sc,centre);
    let fit=1;
    for(let i=0;i<8;i++){
      v.set(i&1?min.x:max.x,i&2?min.y:max.y,i&4?min.z:max.z)
        .sub(pivot).multiply(m.group.scale).applyQuaternion(m.group.quaternion).add(centre);
      const at=toScreen(v);
      fit=Math.max(fit,2*Math.abs(at.x-s.x)/s.w,2*Math.abs(at.y-s.y)/s.h);
    }
    m.group.scale.divideScalar(fit);
    centre.sub(pivot.multiply(m.group.scale).applyQuaternion(m.group.quaternion));
    this.paint(p, m, false);
    return m;
  }

  paint(p: RT, m: PartModel, inDevice: boolean): void {
    const b = this.b;
    const ds = b.ds(p, inDevice);
    // a base turned over for cleaning shows its real back face
    m.showBack = !inDevice && m.dual;
    // the base key leaves out the dirt version: the clean face stays cached while it is scrubbed
    if (m.showBack) {
      const base = `B|out|${ds.broken}|${p.fixed}|${p.side}`;
      m.paint({ ...ds, view: 'B', inDevice: true }, `${base}|${p.dirtVer}`, (c) => b.overlays(c, p, 1), base);
    }
    if (inDevice && b.L.device.hasBack) {
      // every face is real geometry: paint each part as its own side, both faces of the base
      if (m.dual) {
        const dsB = { ...ds, view: 'B' as const };
        const base = `B|${ds.broken}|${p.fixed}|${p.side}|${p.seen}|${p.state}`;
        m.paint(dsB, `${base}|${p.dirtVer}`, (c) => b.overlays(c, p, 1), base);
      }
      ds.view = p.def.side === 'B' ? 'B' : 'F';
    }
    const base = `${ds.view}|${inDevice}|${ds.broken}|${p.fixed}|${p.side}|${p.seen}|${p.state}`;
    m.paint(ds, `${base}|${p.dirtVer}`, (c) => b.overlays(c, p, 0), base);
    if(b.focus===p)this.paintRim(m,b.step()?.act);
    if(!m.dual) m.paintUnderside(p.dirt?.length===2?p.dirtVer:-1,c=>b.overlays(c,p,1));
  }

  // ---------------- the desk ----------------

  /** The soft shade the wall's ledge throws on the desk. */
  private wallShade(edge: number, S: number, U: number): THREE.Mesh {
    const depth = 11 * U;
    const geo = new THREE.PlaneGeometry(S * 4, depth);
    const alpha = [0.42, 0.42, 0, 0]; // far corners, near corners
    geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(alpha.flatMap((a) => [1, 1, 1, a])), 4));
    const shade = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({
      color: 0x60341d, vertexColors: true, transparent: true, depthWrite: false, toneMapped: false,
    }));
    shade.position.y = edge - depth / 2; // lies on the wood, in its own axes
    shade.renderOrder = -1.5;
    return shade;
  }

  /** Wood desk, cutting mat and the props around it, laid out from screen anchors. */
  layoutDesk(): void {
    const { W, H, U, top } = view;
    const tier = tierOf('workbench');
    // the painted wood / mat are used once decoded: rebuild then
    const art = skin('tex_bench_wood') && skin('tex_cutting_mat') ? 1 : 0;
    const key = `${W}x${H}:${top}:${tier}:${art}`;
    if (key === this.deskKey) return;
    this.deskKey = key;
    for (const ch of [...this.desk.children]) disposeObject(ch);
    const g = this.desk;
    const S = Math.max(W, H);
    const tex = artTex('tex_bench_wood', 512, 512, 512) ?? woodTexture(512, 512, 6, WOOD_COLORS[tier]);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set((S * 4) / (140 * U), (S * 4) / (140 * U));
    // The desk ends at the foot of the shop wall (screen row 0); the grain keeps its place.
    const edge = -toWorld(W / 2, 0, -3, v).z;
    const plank = new THREE.PlaneGeometry(S * 4, S * 4);
    for (const i of [0, 1]) {
      plank.attributes.position.setY(i, edge);
      plank.attributes.uv.setY(i, (edge + S * 2) / (S * 4));
    }
    const wood = new THREE.Mesh(plank, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55 }));
    wood.rotation.x = -Math.PI / 2;
    wood.position.y = -3;
    wood.receiveShadow = true;
    g.add(wood);
    wood.add(this.wallShade(edge, S, U));
    // the mat: its far edge under screen row `my`, running past the bottom of the screen
    const my = H*.148;
    const far = toWorld(18 * U, my, 0, new THREE.Vector3());
    const near = toWorld(W / 2, H*.845, 0, new THREE.Vector3());
    const mw = Math.abs(far.x) * 2, md = near.z - far.z;
    const mat = makeMat(mw, md, 32 * U, MAT_COLORS[tier]);
    mat.position.set(0, mat.position.y, far.z + md / 2);
    // The desk is scenery. A fixed pivot must let the back of a turning
    // part pass through the desk plane without cutting the model in half.
    wood.renderOrder=-2;
    wood.material.depthWrite=false;
    mat.renderOrder=-1;
    // BoxGeometry uses separate materials for the top and the rim.
    for (const surface of Array.isArray(mat.material) ? mat.material : [mat.material]) {
      surface.depthWrite = false;
    }
    g.add(mat);
  }

  // ---------------- passes ----------------

  // While a part is being cleaned the bench behind it stands still under the dimmer: its picture is
  // kept and only looked at again now and then, so the tool gets the time instead.
  private still = document.createElement('canvas');
  private stillKey = '';
  private stillAge = 0;

  /** Everything resting on the mat: dish, driver, box, device, tray. */
  renderBack(c: CanvasRenderingContext2D): void {
    if (!this.ok) return;
    const b = this.b;
    this.dt = Math.max(0, b.time - this.motionTime);
    if(b.L.device.id==='headphones'&&!b.driver.busy){
      const open=b.parts.some(p=>p.state!=='in')||b.drag.kind==='spin';
      this.opening+=(Number(open)-this.opening)*follow(6,this.dt);
    }
    this.lightLevel+=(Number(b.lightOn)-this.lightLevel)*follow(11,this.dt);
    this.motionTime = b.time;
    const { W, H, U, dpr, over } = view;
    resizeStage(W, H, dpr, over);
    this.layoutDesk();
    const calm = !!b.focus?.dirt && !b.zooming && b.shake <= 0 && !b.flying.length && !b.driver.busy
      && Math.abs(Number(b.lightOn) - this.lightLevel) < 0.01
      && b.parts.every((p) => p === b.focus || !(p.anim || p.wig > 0 || p.pop > 0));
    const stillKey = calm ? `${b.focus!.def.id}:${W}x${H}:${over}:${this.deskKey}` : '';
    if (calm && stillKey === this.stillKey && ++this.stillAge < 40) {
      c.drawImage(this.still, 0, -over, W, H + over);
      return;
    }
    this.stillKey = stillKey;
    this.stillAge = 0;
    const objs: THREE.Object3D[] = [this.desk];

    // dish + its screws
    const dp = b.dishPos();
    this.dish.scale.setScalar(U*1.25);
    this.place(this.dish, dp.x, dp.y, 0, 8 * U);
    objs.push(this.dish);
    const r = rng(77);
    for (let i = 0; i < Math.min(this.dishScrews.length, b.dishScrews); i++) {
      const s = this.dishScrews[i];
      const a = r() * Math.PI * 2, d = r() * 15;
      s.scale.setScalar(U * 0.75);
      s.rotation.set(r() * 0.5 - 0.25, r() * 6, r() * 0.5 - 0.25);
      this.place(s, dp.x + Math.cos(a) * d * U, dp.y + Math.sin(a) * d * U, 4 * U, 3 * U);
      objs.push(s);
    }

    // the gadget
    {
      this.syncDevice();
      for (const ch of this.devInner.children) ch.visible = false;
      for (const p of b.parts) {
        // both faces are real: whatever is turned away is simply behind the body
        if (p.state !== 'in' || p.anim) continue;
        this.partInDevice(p);
      }
      this.fx.update(b.phase === 'done', b.power, b.workTime, this.fTop);
      objs.push(this.devRoot);
    }
    // tray
    for (const p of b.parts) {
      if (p.state === 'out' && !p.anim && p.def.kind !== 'screw' && p !== b.focus) objs.push(this.partTray(p).group);
    }
    // screwdriver
    if (!b.focus && ['apart', 'rebuild', 'repair', 'clean'].includes(b.phase)) objs.push(this.placeDriver());
    // The shadow map is a whole extra render of the scene: redo it every frame only while
    // something moves; at rest a refresh now and then catches the small idle animations.
    const moving = calm || b.zooming || b.drag.kind !== 'none' || Math.abs(b.spinVx) + Math.abs(b.spinVy) > 0.02 || b.driver.busy || !b.driver.rest
      || b.flying.length > 0 || b.parts.some((p) => p.anim || p.wig > 0 || p.pop > 0)
      || b.phase === 'done' || b.shake > 0;
    this.shadowTick = (this.shadowTick + 1) % 10;
    const cv = renderOnly(objs, { workLight:this.lightLevel, ground: false, shadows: moving || this.shadowTick === 0 });
    if (!cv) return;
    c.drawImage(cv, 0, -over, W, H + over);
    if (!calm) return;
    if (this.still.width !== cv.width || this.still.height !== cv.height) { this.still.width = cv.width; this.still.height = cv.height; }
    const keep = this.still.getContext('2d')!;
    keep.clearRect(0, 0, cv.width, cv.height);
    keep.drawImage(cv, 0, 0);
  }
  shadowTick = 0;

  /** Things in the hand / in focus, drawn above the dimmer and overlays. */
  renderFront(c: CanvasRenderingContext2D): void {
    if (!this.ok) return;
    const b = this.b;
    const { W, H, U } = view;
    const objs: THREE.Object3D[] = [];
    for (const p of b.parts) if (p.anim && p !== b.focus && p.def.kind !== 'screw') objs.push(this.partFree(p, p.lift).group);
    for (const p of b.parts) if (p.anim && p.def.kind === 'screw') objs.push(this.partFree(p, p.lift).group);
    b.flying.forEach((f, i) => {
      const s = this.flyScrews[i % this.flyScrews.length];
      s.scale.setScalar(b.k * f.sc);
      s.rotation.set(f.tilt, -f.turn, 0);
      this.place(s, f.x, f.y, 24 * U, 3 * U);
      objs.push(s);
    });
    if (b.focus) {
      const p = b.focus;
      const m = this.partFree(p, p.lift);
      objs.push(m.group);
      m.group.updateMatrixWorld(true);
      if (p.dirt) this.cleanTools(p, m, objs);
    }
    renderPass(c, objs, W, H, { workLight:this.lightLevel, shadows: false });
  }

  private suds?: THREE.InstancedMesh;
  private foamedRim: Bench['rim'] = [];
  // Link each column of the real sidewall to the nearest spray sample once.
  // Colour the whole bevel profile, including cut-outs and the mirrored shell.
  private coatings=new WeakMap<THREE.Mesh,{
    original:Float32Array; nearest:number[]; material:THREE.MeshStandardMaterial;
    last:string;
  }>();
  private paintRim(m:PartModel,act?:string){
    const b=this.b;
    if(act==='foam')this.foamedRim=b.rim;
    const patches=act==='scrub'?this.foamedRim:b.rim;
    const active=patches.length>0;
    const faces = act==='air' || act==='brush' ? b.focus?.dirt : null;
    const stamp=active || faces ? act+'|'+b.focus!.dirtVer:'clear';
    for(const mesh of [m.frontMesh,m.back?.mesh,m.bellyMesh]){
      if(!mesh||!Array.isArray(mesh.material))continue;
      const geo=mesh.geometry;
      const {wallStart:first,wallStride:stride}=geo.userData;
      if(!stride)continue;
      let layer=this.coatings.get(mesh);
      const {position,color}=geo.attributes;
      if(!layer){
        if(!active && !faces)continue;
        const nearest:number[]=[];
        const material=m.side.clone();
        // Model-local film grain: the pattern stays attached as the model spins.
        material.onBeforeCompile=(shader)=>{
          shader.vertexShader='varying vec2 sudsUV; varying float wetness;\n'+shader.vertexShader
            .replace('#include <begin_vertex>','#include <begin_vertex>\nsudsUV=uv;wetness=film;');
          shader.vertexShader='attribute float film;\n'+shader.vertexShader;
          shader.fragmentShader='varying vec2 sudsUV; varying float wetness;\n'+shader.fragmentShader
            .replace('#include <color_fragment>',`#include <color_fragment>
            if(wetness>0.001){
              vec2 q=sudsUV*51.0;
              float froth=0.;
              for(int i=0;i<3;i++){
                vec2 id=floor(q);
                float seed=fract(sin(dot(id,vec2(41.2,73.7)))*1456.3);
                vec2 d=fract(q)-.5+.18*vec2(sin(seed*30.),cos(seed*70.));
                float radius=.09+.24*seed;
                float l=length(d);
                froth+=.09*(smoothstep(radius-.08,radius,l)-smoothstep(radius,radius+.08,l))
                  -.11*(1.-smoothstep(0.,radius,l))+.045*sin(dot(id,vec2(1.,2.4)));
                q=q*1.97+6.2;
              }
              diffuseColor.rgb+=wetness*vec3(froth*.9,froth,froth*1.1);
            }`);
        };
        geo.setAttribute('film',new THREE.BufferAttribute(new Float32Array(position.count),1));
        mesh.material[1]=material;
        layer={material,nearest,original:new Float32Array(color.array),last:''};
        this.coatings.set(mesh,layer);
      }
      // A dry pass can precede a wet one. Build the wet lookup only
      // when there are real rim samples, never against an empty list.
      if (active && !layer.nearest.length) {
        for(let i=first;i<position.count;i+=stride){
          const x=position.getX(i)*(mesh===m.back?.mesh?-1:1), z=position.getZ(i);
          let best=Infinity, pick=0;
          for (const [j,pt] of patches.entries()) {
            const d=(x-pt.x)**2+(z-pt.y)**2;
            if (d<best) {best=d;pick=j;}
          }
          layer.nearest.push(pick);
        }
      }
      if(layer.last===stamp)continue;
      layer.last=stamp;
      const base=m.side.color;
      layer.material.color.copy(base);
      if (faces && !active) {
        // Carry the two face masks over the bevel and around openings.
        // Removing the dirt there also clears the adjacent edge.
        layer.material.color.setHex(0xffffff);
        for (let i=first;i<position.count;i+=stride) {
          const x = position.getX(i)*(mesh===m.back?.mesh?-1:1), z = position.getZ(i);
          const a=cellAt(faces[0],x,z), b=cellAt(faces[1]??faces[0],x,z);
          for(let j=0;j<stride;j++){
            const f=mesh===m.back?.mesh || mesh===m.bellyMesh ? 1 : m.dual || m.bellyMesh ? 0 : 1-j/(stride-1);
            const loose=Math.min(.86,((a?.loose??0)*(1-f)+(b?.loose??0)*f)*1.7);
            const dust=Math.min(.84,((a?.dust??0)*(1-f)+(b?.dust??0)*f)*1.45)*(1-loose);
            const clean=1-dust-loose;
            const raw=layer.original, n=(i+j)*3;
            color.setXYZ(i+j,raw[n]*base.r*clean+.29*dust+.87*loose,
              raw[n+1]*base.g*clean+.15*dust+.82*loose,raw[n+2]*base.b*clean+.066*dust+.71*loose);
          }
        }
      }else if(!active){
        color.array.set(layer.original);geo.attributes.film.array.fill(0);
      }else{
        layer.material.color.setHex(0xffffff);
        for(let n=0;n<layer.nearest.length;n++){
          const pt=patches[layer.nearest[n]];
          // Rinse only the remaining film. Do not refill a scrubbed patch when changing tools.
          const foam = act === 'rinse' ? this.foamedRim[layer.nearest[n]] : pt;
          const residue = (foam?.amount ?? 0) * (1 - (foam?.scrub ?? 0) * .78);
          const tint = act === 'rinse' ? (1 - pt.amount) * residue : residue;
          for(let j=0;j<stride;j++){
            const i=first+n*stride+j, raw=layer.original;
            geo.attributes.film.setX(i,act==='mist'?0:tint);
            const k=1-tint;
            color.setXYZ(i,raw[i*3]*base.r*k+tint*(act==='mist'?.29:.91),
              raw[i*3+1]*base.g*k+tint*(act==='mist'?.70:.96),raw[i*3+2]*base.b*k+tint);
          }
        }
      }
      geo.attributes.film.needsUpdate=true; color.needsUpdate=true;
    }
  }
  private bead = new THREE.Object3D();
  private beadColor = new THREE.Color();
  private contact = new THREE.Vector3();
  private nozzle = new THREE.Vector3();
  private toolImages=new Map<string,HTMLCanvasElement>();
  private lifted?:THREE.Group;

  // Rasterise the actual tools once, using the bench camera and studio lights.
  toolImage(tool:import('../scenes/clean').ToolArt){
    const cached=this.toolImages.get(tool);
    if(cached)return cached;
    const {W,H,over}=view;
    const model=tool==='brush'?this.brush:tool==='cloth'?this.cloth:tool==='sponge'?this.sponge:
      this.wand(tool,0,0,0,0,1,false);
    const size=Math.min(W,H)*.43;
    model.rotation.set(-.23,tool==='brush'?.77:tool==='cloth'||tool==='sponge'?-.19:.25,.14);
    model.scale.setScalar(1);model.position.set(0,0,0);
    const bounds=new THREE.Box3().setFromObject(model,true);
    model.scale.setScalar(size*.79/bounds.getSize(v).length());
    model.position.copy(bounds.getCenter(v)).multiplyScalar(-model.scale.x);
    const source=renderOnly([model],{ground:false,shadows:false});
    if(!source)return;
    const out=document.createElement('canvas');out.width=out.height=184;
    const width=source.width*size/W,height=source.height*size/(H+over);
    out.getContext('2d')!.drawImage(source,(source.width-width)/2,source.height*(over+H/2)/(H+over)-height/2,width,height,0,0,184,184);
    this.toolImages.set(tool,out);return out;
  }
  drawLifted(c:CanvasRenderingContext2D){
    if(this.lifted)renderPass(c,[this.lifted],view.W,view.H,{workLight:this.lightLevel,ground:false,shadows:false});
    this.lifted=undefined;
  }
  private wands=new Map<Wand,THREE.Group>();
  private wand(tool:Wand,x:number,y:number,angle:number,h:number,scale:number,active:boolean){
    let g=this.wands.get(tool);
    if(!g){g=handTool(tool);this.measureTool(g);this.wands.set(tool,g);}
    toWorld(x,y,h,g.position);
    g.rotation.set(TILT,-angle,0,'XYZ');
    g.rotateX(.21*Math.cos(angle));
    g.scale.setScalar(scale);
    const trigger=g.getObjectByName('trigger');
    if(trigger)trigger.position.x=(tool==='mister'||tool==='foamer'?17:40)+(active?3:0);
    if(tool==='blower'&&active)g.scale.y*=.86-.1*Math.sin(this.b.time*19);
    return g;
  }
  drawIron(c:CanvasRenderingContext2D,x:number,y:number,angle:number,hot:boolean){
    const {W,H,U}=view;
    const iron=this.wand('iron',x,y,angle,18*U,U*.98,hot);
    renderPass(c,[iron],W,H,{workLight:this.lightLevel,ground:false,shadows:false});
  }

  private collision = new ToolContact();
  private bounds = new WeakMap<THREE.Group, THREE.Box3>();
  private measureTool(tool:THREE.Group) {
    // Measure once at identity, before the rack or the hand changes its pose.
    this.bounds.set(tool,new THREE.Box3().setFromObject(tool,true));
  }
  private eye = new THREE.Vector3();
  private normal = new THREE.Vector3();
  private normalMatrix = new THREE.Matrix3();
  private tangent = new THREE.Vector3();
  private bitangent = new THREE.Vector3();
  private toolReach = 0;
  private toolTilt = new THREE.Quaternion();
  private toolTime = -1;
  private toolHeld = '';
  private pressure = 0;
  private lastStroke = new THREE.Vector2();
  private brushFlex = new THREE.Vector2();

  private cleanTools(p: RT, m: PartModel, objs: THREE.Object3D[]) {
    const b = this.b, tp = b.toolPos, U = view.U;
    const face = p.dirt![p.side];
    const tool = b.chosen;
    const wet = b.spraying && ['mist', 'foam', 'rinse'].includes(b.step()?.act ?? '');
    const rub = tool === 'brush' || tool === 'sponge' || tool === 'cloth';
    let touching = false, dustLoad = 0;
    if (!tp.rest && tool) {
      const x = tp.x, y = tp.y + (rub ? 14 * U : 0);
      // Input was sampled before auto-rotation. Use the current pose for display.
      m.group.visible = true;
      const prior = this.sample;
      const hit = prior && prior.p === p && prior.side === p.side && prior.x === x && prior.y === y
        && prior.at === b.time && this.samplePose.equals(m.group.matrixWorld)
        ? prior.hit : this.cleanPoint(p,x,y);
      touching = hit.height !== undefined;
      if (touching && (tool === 'blower' || tool === 'brush')) {
        const sample = cellAt(face, hit.x, hit.y);
        dustLoad = Math.min(1, 4 * ((tool === 'blower' ? sample?.loose : sample?.dust) ?? 0));
      }
      if (hit.height !== undefined) {
        this.contact.set(hit.x,hit.height,hit.y).applyMatrix4(m.group.matrixWorld);
      } else {
        toWorld(x,y,m.group.position.y + m.thick*p.sc,this.contact);
      }
      const fresh = this.toolHeld !== tool || b.time < this.toolTime;
      const dt = fresh ? 0 : Math.min(.06,b.time - this.toolTime);
      this.toolHeld = tool;
      this.toolTime = b.time;
      const eye = this.eye.copy(rayAt(x,y).ray.direction).negate();
      this.normal.copy(hit.normal ?? eye);
      const working = touching && tool === b.step()?.tool;
      const target = working ? (rub ? .26+.74*tp.scrub : b.spraying) : 0;
      this.pressure = fresh ? 0 : THREE.MathUtils.lerp(this.pressure,target,follow(target ? 22 : 12,dt));
      const press = this.pressure;
      let model: THREE.Group;
      if (rub) {
        model = tool === 'brush' ? this.brush : tool === 'sponge' ? this.sponge : this.cloth;
        // Follow the surface without rolling the handle through a vertical edge.
        const slope = v.copy(this.normal);
        if (slope.dot(eye)<.72) slope.lerp(eye,.52).normalize();
        qa.setFromUnitVectors(UP,slope);
        if (fresh) this.toolTilt.copy(qa);
        else this.toolTilt.slerp(qa,follow(18,dt));
        model.quaternion.copy(this.toolTilt);
        const stroke = Math.sin(b.scrubPhase)*press;
        model.rotateY(.15 + stroke*(tool==='brush'?.13:.085));
        model.rotateX(stroke*.035);
        if (tool === 'brush') {
          // Keep the tuft roots attached to the wood. Only the tips trail the
          // stroke, reversing direction as the player scrubs back and forth.
          const tufts = model.getObjectByName('bristles')!;
          const speed = 360 * U * Math.max(.008,dt);
          const lag = follow(26,dt);
          if (fresh) this.brushFlex.set(0,0);
          v.set(x-this.lastStroke.x,0,0).addScaledVector(SCREEN_UP,this.lastStroke.y-y)
            .applyQuaternion(qb.copy(model.quaternion).invert());
          this.brushFlex.x += (Math.tanh(v.x/speed)*press-this.brushFlex.x)*lag;
          this.brushFlex.y += (Math.tanh(v.z/speed)*press-this.brushFlex.y)*lag;
          this.lastStroke.set(x,y);
          const dx=this.brushFlex.x*2, dz=this.brushFlex.y*2;
          tufts.matrixAutoUpdate=false;
          tufts.matrix.makeShear(0,0,dx/10,dz/10,0,0).setPosition(-dx,0,-dz);
          tufts.matrixWorldNeedsUpdate=true;
        }
        const squash = tool === 'sponge' ? .29 : tool === 'cloth' ? .16 : .09;
        model.scale.set(U*(1+press*.06),U*(1-press*squash),U*(1+press*.04));
        model.position.copy(this.contact);
        if (!touching) model.position.addScaledVector(eye,6*U);
      } else {
        const reach=30-56*THREE.MathUtils.smoothstep(tp.y,view.H*.56,view.H*.81);
        const pulse=press*(.5+.5*Math.sin(b.time*(tool==='dryer'?32:15)));
        model=this.wand(tool,x+Math.cos(b.toolAim)*reach*U,y+Math.sin(b.toolAim)*reach*U,b.toolAim,
          this.contact.y+(39+2*pulse)*U,U*1.12,!!b.spraying);
        model.rotateZ(.19+.035*pulse);
        const trigger=model.getObjectByName('trigger');
        if (trigger) trigger.position.x-=1.8*pulse;
      }
      // Keep the entire footprint clear, including the far edge of a sponge.
      // Raise immediately over obstacles, ease only when returning to the face.
      const sight = rayAt(x,y).ray;
      eye.subVectors(sight.origin,model.position).normalize();
      const gap = this.collision.clearance(model,this.bounds.get(model)!,m.group,eye);
      const base = sight.origin.distanceTo(model.position);
      const limit = base-gap-.45*U;
      this.toolReach = fresh ? limit : Math.min(limit,THREE.MathUtils.lerp(this.toolReach,limit,follow(24,dt)));
      model.position.addScaledVector(eye,base-this.toolReach);
      if(!rub)this.nozzle.copy(model.position);
      if(tp.y>view.H*.59)this.lifted=model;
      else objs.push(model);
    } else {
      this.toolHeld = '';
      this.pressure = 0;
    }
    // One draw call for the jet and the bubbles attached to the rotating face.
    const beads = this.suds ??= new THREE.InstancedMesh(
      new THREE.SphereGeometry(1, 8, 6),
      new THREE.MeshStandardMaterial({color:0xe2faff, roughness:.18, transparent:true, opacity:.76, depthWrite:false}),
      440);
    beads.frustumCulled = false;
    beads.count = 0;
    const stamp = (r: number, tint = 0xe2faff) => {
      if(beads.count>=beads.instanceMatrix.count)return;
      beads.setColorAt(beads.count, this.beadColor.setHex(tint));
      this.bead.scale.setScalar(r);
      this.bead.updateMatrix();
      beads.setMatrixAt(beads.count++, this.bead.matrix);
    };
    // Scatter in the tangent plane of the actual surface, including sidewalls.
    if (tool && !tp.rest) {
      const n = this.normal;
      const u = this.tangent.crossVectors(Math.abs(n.z) < .9 ? Z : X,n).normalize();
      const w = this.bitangent.crossVectors(n,u);
      if (wet) {
        const mist = tool === 'mister', foam = tool === 'foamer';
        const count = mist ? 36 : 28;
        for (let i=0; i<count; i++) {
          const t = (b.time * (foam ? 4.3 : 6) + i/count) % 1;
          const radius = (mist ? 17 : foam ? 11 : 6)*t*U*Math.sqrt((i%7+1)/7);
          const a = i*2.4 + b.time*3;
          this.bead.position.lerpVectors(this.nozzle,this.contact,t)
            .addScaledVector(u,Math.cos(a)*radius).addScaledVector(w,Math.sin(a)*radius)
            .addScaledVector(n,9*U*t*(1-t));
          stamp((foam ? 1.6 : mist ? .5 : .95)*(1+i%4*.28)*U,foam ? 0xfff6fe : 0x9bdfff);
        }
      }
      if (tool === 'blower' && b.spraying && touching) {
        // Short, widening streaks of air from the bulb to the surface.
        for (let i=0;i<12;i++) {
          const t=(b.time*4.6+i/12)%1, angle=i*2.4;
          this.bead.position.lerpVectors(this.nozzle,this.contact,t)
            .addScaledVector(u,Math.cos(angle)*t*t*8*U)
            .addScaledVector(w,Math.sin(angle)*t*t*8*U);
          stamp((.45+.6*t)*U,0xe5f8ff);
        }
      }
      if (touching && this.pressure>.05) {
        const rubPower = rub ? tp.scrub*this.pressure : 0;
        const air = tool==='blower' || tool==='dryer';
        const suds = tool==='sponge' || tool==='foamer';
        // Splashes rebound away from the surface. A rubbing stroke pushes
        // suds and loose dust out from the edges of the compressed pad.
        if ((b.spraying && !rub) || (rubPower>.1 && tool!=='cloth')) {
          const dusty = tool==='blower' || (tool==='brush' && b.step()?.act==='brush');
          const strength = (rub ? rubPower : this.pressure) * (dusty ? dustLoad : 1);
          for (let i=0;strength>.01 && i<16;i++) {
            const t=(i/16+b.time*(air?1.8:rub?2.6:3.9))%1;
            const a=i*2.4 + b.time*(air?2.3:.6);
            const radius=(rub?19+18*t:air?39*t:6+17*t)*U;
            this.bead.position.copy(this.contact)
              .addScaledVector(u,Math.cos(a)*radius)
              .addScaledVector(w,Math.sin(a)*radius*(rub?.74:1))
              .addScaledVector(n,(1+Math.sin(Math.PI*t)*(air?14:suds?6:10))*U);
            stamp((1-t)*(suds?2.9:1.7)*strength*U,
              suds?0xfffaff:tool==='blower'?0xfff5df:tool==='brush'?0x916342:0xb2edff);
          }
        }
      }
    }
    // Small tufts catch the light on the actual curved face, not in screen
    // space. Their size follows the residual loose layer at each sample.
    if (face.left.loose > 0) {
      for (let i=0;i<116;i++) {
        const x=face.x0+(.05+.9*((i*.618034)%1))*face.w;
        const y=face.y0+(.05+.9*((i*.414214)%1))*face.h;
        const density=cellAt(face,x,y)?.loose ?? 0;
        if (density < .23 || !m.surface?.heightAt(x,y)) continue;
        this.bead.position.set(x,m.cleanHeight(x,y,!!p.side),y).applyMatrix4(m.group.matrixWorld);
        stamp((1.25+i%4*.6)*density*U, i%2 ? 0xeee2cc : 0xbfc9d0);
      }
    }
    if (face.grid.foam.some(n => n > .1)) {
      for (let i=0; i<196; i++) {
        const x = face.x0 + (i%14 + .5 + Math.sin(i*31)*.35)/14*face.w;
        const y = face.y0 + (Math.floor(i/14)+.5 + Math.cos(i*17)*.35)/14*face.h;
        const foam = cellAt(face,x,y)?.foam ?? 0;
        if (foam < .1) continue;
        const h = m.surface?.heightAt(x,y);
        if (!h) continue;
        this.bead.position.set(x,m.cleanHeight(x,y,!!p.side),y).applyMatrix4(m.group.matrixWorld);
        stamp((.7+i%5*.37)*Math.sqrt(foam)*U);
      }
    }
    // The edge film is shaded over the full side wall. No line of sphere
    // sprites down its centre, which previously looked like a zip seam.
    if (beads.count) {
      if (beads.instanceColor) beads.instanceColor.needsUpdate = true;
      beads.instanceMatrix.needsUpdate = true;
      objs.push(beads);
    }
  }

  scrubEdge(p:RT,x:number,y:number,moved:number){
    for(const pt of this.foamedRim){
      const q=this.rimPoint(p,pt),d=Math.hypot(q.x-x,q.y-y)/(34*view.U);
      if(q.facing>-.05&&d<1)pt.scrub=Math.min(1,(pt.scrub??0)+(1-d)*moved/(22*view.U));
    }
    p.dirtVer++;
  }
  rimPoint(p: RT, pt: { x: number; y: number; nx:number; nz:number }) {
    const m=this.models.get(p)!;
    const group=m.group;
    const facing=v.set(pt.nx,0,pt.nz).applyQuaternion(group.quaternion).dot(TO_CAMERA);
    const screen = toScreen(v.set(pt.x,m.rimHeight,pt.y).applyMatrix4(group.matrixWorld));
    return { ...screen, facing };
  }

  // Transform the camera ray into the same coordinates as the grime mask.
  // Both masks use the original outline, including the mirrored back cap.
  private cleanRay = new THREE.Ray();
  private inversePose = new THREE.Matrix4();
  private samplePose = new THREE.Matrix4();
  private sample?: {p:RT; side:number; x:number; y:number; at:number; hit:ReturnType<Bench3D['findPoint']>};
  cleanPoint(p: RT, x: number, y: number) {
    const hit = this.findPoint(p,x,y);
    this.samplePose.copy(this.models.get(p)!.group.matrixWorld);
    this.sample = {p,side:p.side,x,y,at:this.b.time,hit};
    return hit;
  }

  private findPoint(p: RT, x: number, y: number): { x: number; y: number; height?: number; normal?: THREE.Vector3 } {
    const m = this.models.get(p)!;
    const back = p.side === 1 && m.back;
    const ray = rayAt(x,y);
    // Include protruding keys, inserts, lips and the underside. Ignore hidden
    // variants (for example the extended cable when the coil is displayed).
    const hit = ray.intersectObject(m.group,true).find(h => {
      for(let node:THREE.Object3D|null=h.object;node && node!==m.group;node=node.parent)
        if(!node.visible)return false;
      return true;
    });
    const inv = this.inversePose.copy(m.group.matrixWorld).invert();
    if (hit) {
      const normal = (hit.normal ?? hit.face?.normal)?.clone()
        .applyNormalMatrix(this.normalMatrix.getNormalMatrix(hit.object.matrixWorld));
      if (normal && normal.dot(ray.ray.direction)>0) normal.negate();
      v.copy(hit.point).applyMatrix4(inv);
      return { x: v.x, y: v.z, height: v.y, normal };
    }
    // A cloth can overlap an edge even if its centre is off the mesh.
    const local = this.cleanRay.copy(ray.ray).applyMatrix4(inv);
    if (Math.abs(local.direction.y) < .01) return { x: 1e5, y: 1e5 };
    local.at(((back ? -m.thick : p.side ? 0 : m.thick) - local.origin.y) / local.direction.y, v);
    return { x: v.x, y: v.z };
  }

  cleanCorner(p:RT){
    const m=this.models.get(p)!;
    const {min,max}=m.trayBox;
    let x=p.x,y=p.y;
    for(let i=0;i<8;i++){
      const pt=toScreen(v.set(i&1?min.x:max.x,i&2?min.y:max.y,i&4?min.z:max.z).applyMatrix4(m.group.matrixWorld));
      x=Math.max(x,pt.x);y=Math.min(y,pt.y);
    }
    return {x:Math.min(x,view.W*.86),y:Math.max(y,view.H*.14)};
  }

  cleanScreen(p: RT, x: number, y: number) {
    const m = this.models.get(p)!;
    const h = m.cleanHeight(x,y,!!p.side);
    return toScreen(v.set(x, h, y).applyMatrix4(m.group.matrixWorld));
  }

  /** Height of the carried screwdriver's tip, eased frame to frame. */
  heldTip = 0;
  private seatedDriver = new THREE.Quaternion();
  private driverAxis = new THREE.Vector3(0, 1, 0);

  placeDriver(): THREE.Group {
    const b = this.b;
    const d = b.driver;
    const g = this.driver;
    const s = view.U * 1.05;
    g.scale.set(s*driverFor(b.L.device.id).length,s,s);
    // where is the tip resting? on the screw it works on, else on the mat / above the gadget
    let tipY = 3 * s;
    if (b.screw) {
      // Follow the actual bit axis, even when the player tipped the housing.
      const axis = this.driverAxis.copy(UP).applyAxisAngle(Z,mountAngle(b.screw.def,this.swivel)).applyQuaternion(this.orient);
      if (this.mirrored(b.screw)) axis.negate();
      if (axis.dot(TO_CAMERA) < 0) axis.copy(UP);
      this.heldTip = this.topWorldY(b.screw) + (1 - d.stand) * 8 * s;
      tipY = this.heldTip;
    } else if (d.busy) {
      tipY = this.heldTip + (1 - d.stand) * 8 * s;
    } else if (d.held) {
      this.heldTip = Math.max(tipY,THREE.MathUtils.lerp(this.heldTip,tipY,follow(22,this.dt)));
      tipY = this.heldTip;
    } else {
      this.heldTip += (tipY - this.heldTip) * follow(20, this.dt);
      tipY = this.heldTip;
    }
    const dir = v.set(Math.cos(d.ang), 0.08, Math.sin(d.ang)).normalize();
    dir.lerp(this.driverAxis, d.stand).normalize();
    const q = qa.setFromUnitVectors(X, dir);
    if(b.screw && d.stand>0){
      // Match the local slot, including the half-turn of the rear housing.
      this.seatedDriver.setFromAxisAngle(Z,mountAngle(b.screw.def,this.swivel)+(this.mirrored(b.screw)?Math.PI:0))
        .premultiply(this.orient).multiply(new THREE.Quaternion().setFromAxisAngle(Z,Math.PI/2))
        .multiply(new THREE.Quaternion().setFromAxisAngle(X,Math.PI/2));
    }
    if(d.stand>0)q.slerp(this.seatedDriver,d.stand);
    g.quaternion.copy(q).multiply(qb.setFromAxisAngle(X, d.twist));
    toWorld(d.x, d.y, tipY, v);
    g.position.set(v.x, tipY, v.z);
    if (d.held && !d.busy && !b.screw && !d.stand) {
      // A clear tip does not mean a clear handle. Check the whole carried
      // driver, but leave the threaded travel of a seated bit untouched.
      const eye = this.eye.copy(rayAt(d.x,d.y).ray.direction).negate();
      const bounds = this.bounds.get(g)!;
      this.devRoot.updateMatrixWorld(true);
      let rise = this.collision.clearance(g,bounds,this.devInner,eye);
      for (const p of b.parts) {
        if (p.state !== 'out' || p.anim || p.def.kind === 'screw') continue;
        const part = this.models.get(p)!.group;
        part.visible = true;
        part.updateMatrixWorld(true);
        rise = Math.max(rise,this.collision.clearance(g,bounds,part,eye));
      }
      if (rise > 0) g.position.addScaledVector(eye,rise + .6*s);
      this.heldTip = g.position.y;
    }
    return g;
  }

  dispose(): void {
    if (!this.ok) return;
    for (const m of this.models.values()) { disposeObject(m.group); m.dispose(); }
    if (this.suds) disposeObject(this.suds);
    for(const g of this.wands.values())disposeObject(g);this.wands.clear();
    this.fx.dispose();
    this.toolImages.clear();
    this.devRoot.removeFromParent();
    for (const o of [this.desk, this.driver, this.dish, this.brush, this.sponge, this.cloth, ...this.dishScrews, ...this.flyScrews]) disposeObject(o);
    this.models.clear();
  }
}
