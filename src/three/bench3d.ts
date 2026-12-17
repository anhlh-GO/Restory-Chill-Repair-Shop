// Keeps the 3D models of one workbench in sync with the game state and
// renders them in two passes (behind / in front of the 2D overlays).

import { THREE, TILT, initStage, resizeStage, toWorld, toScreen, rayAt, renderPass, disposeObject } from './stage';
import { animate, ease, follow } from '../core/tween';
import { PartModel, computeStacks, makeScrewdriver, makeDish, makeScrewMesh, BoxModel, makeBrush, makeSponge, makeCloth, type Stack } from './models';
import { makeMat, makeLamp, makePenCup, makeFrame, makeMug, makeCleanPad, woodTexture, artTex } from './props';
import { skin } from '../content/skins';
import { view } from '../core/view';
import { rng } from '../core/draw';
import type { Bench, RT } from '../scenes/bench';
import { SCREW_R } from '../content/device';
import { tierOf } from '../content/meta';
import { DoneFx } from './donefx';

/** Workbench upgrades: cutting mat, lamp, desk wood (index = tier). */
const MAT_COLORS = ['#2f5189', '#2f7a5e', '#2f7a5e', '#2a6a5a'];
const LAMP_COLORS = [0x2c3a5c, 0x2c3a5c, 0xb8893a, 0xb8893a];
const WOOD_COLORS = ['#6e4630', '#6e4630', '#6e4630', '#4a2c1e'];

const v = new THREE.Vector3();
const X = new THREE.Vector3(1, 0, 0);
const UP = new THREE.Vector3(0, 1, 0);
const Z = new THREE.Vector3(0, 0, 1);
// the bench camera looks down TILT from vertical: its screen-up and toward-viewer directions in the world
const SCREEN_UP = new THREE.Vector3(0, Math.sin(TILT), -Math.cos(TILT));
const TO_CAMERA = new THREE.Vector3(0, Math.cos(TILT), Math.sin(TILT));
const qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), qc = new THREE.Quaternion();
const m4 = new THREE.Matrix4();
const box3 = new THREE.Box3();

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
  box!: BoxModel;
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
    this.driver = makeScrewdriver();
    this.dish = makeDish();
    this.box = new BoxModel();
    this.brush = makeBrush();
    this.sponge = makeSponge();
    this.cloth = makeCloth();
    const screw = makeScrewMesh();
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
  /** Height of the front stack above the base bottom, and of the back stack below it. */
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
  }

  /** Turn by a finger drag (screen pixels): sideways spins about the screen's vertical, up/down rolls it over. */
  turn(dx: number, dy: number): void {
    const k = 0.011;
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
   * The pivot is the middle of the whole body, kept high enough that no
   * corner sinks into the mat.
   */
  syncDevice(): void {
    if (!this.ok) return;
    const b = this.b;
    const { W, H, dpr } = view;
    resizeStage(W, H, dpr);
    const appear = Math.max(0.001, b.phase === 'box' ? b.devAppear : 1);
    const d = b.L.device;
    let s = b.k * appear;
    if (b.phase === 'box' || b.phase === 'pack') {
      // inside: footprint within the walls, top below the peanuts; out over the rim: full size
      const B = this.box;
      const fit = Math.min(1, ((B.W - 16) * 1.05) / d.w, ((B.D - 16) * 1.05) / d.h, (B.Hh * 1.05 * 0.8) / (this.fTop + this.bTop));
      const u = Math.min(1, b.devLift * 1.6);
      s *= fit + (1 - fit) * u * u * (3 - 2 * u);
    }
    // which face points at the camera?
    if (d.hasBack) {
      v.set(0, 1, 0).applyQuaternion(this.orient);
      const side = v.dot(TO_CAMERA) >= 0 ? 'F' : 'B';
      if (side !== b.viewSide) b.viewSide = side;
    }
    const half = (this.fTop + this.bTop) / 2;
    this.devInner.position.set(0, -(this.fTop - this.bTop) / 2, 0);
    qa.setFromAxisAngle(X, Math.sin(b.devLift * Math.PI) * 0.06);
    this.devRoot.quaternion.copy(qa).multiply(this.orient);
    this.devRoot.scale.setScalar(s);
    // lowest corner of the turned body → keep it on the mat
    m4.makeRotationFromQuaternion(this.devRoot.quaternion);
    const e = m4.elements;
    const ext = Math.abs(e[1]) * d.w / 2 + Math.abs(e[5]) * half + Math.abs(e[9]) * d.h / 2;
    const lift = b.devLift * (this.box.Hh * b.k * 1.05 + 14 * view.U);
    const cc = b.center;
    toWorld(cc.x, cc.y, (ext + half) * s, v);
    this.devRoot.position.set(v.x, ext * s + lift, v.z);
    this.devRoot.updateMatrixWorld(true);
  }

  /** The middle of a part's outer face, in device-inner coordinates. */
  localTop(p: RT, out: THREE.Vector3): THREE.Vector3 {
    const st = this.stack(p);
    const top = st.top + (p === this.b.screw ? this.b.screwFeed : 0);
    const backOfBase = this.b.L.device.hasBack && p.def.z === 0 && this.b.viewSide === 'B';
    if (this.mirrored(p) || backOfBase) return out.set(-p.def.x, -top, p.def.y);
    return out.set(p.def.x, top, p.def.y);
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
  pick(x: number, y: number, cands: RT[]): RT | null {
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
    const R = (SCREW_R + 6) * this.b.k;
    for (const p of cands) {
      if (p.def.kind !== 'screw' || (part && part.def.z > p.def.z)) continue;
      const h = this.homeScreen(p);
      if (Math.hypot(h.x - x, h.y - y) < R && (!screw || p.def.z > screw.def.z)) screw = p;
    }
    return screw ?? part;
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
    if (this.mirrored(p)) {
      // turned over under the base: its own top faces the back
      m.group.position.set(-p.def.x, -height, p.def.y);
      m.group.rotation.set(0, -wig, Math.PI);
    } else {
      m.group.position.set(p.def.x, height, p.def.y);
      m.group.rotation.set(0, wig, 0);
    }
    if (b.L.device.id === 'fan' && p.def.id === 'rotor' && b.power > 0) {
      // Integrate the motor speed as it spins up under the fixed cage.
      const t = b.powerTime;
      m.group.rotation.y -= 14 * (t - (1 - Math.exp(-4 * t)) / 4);
    }
    this.paint(p, m, true);
    // the cord would poke through the box walls
    if (m.cordIn && (b.phase === 'box' || b.phase === 'pack')) m.cordIn.visible = false;
    return m;
  }

  partFree(p: RT, lift: number): PartModel {
    const m = this.models.get(p)!;
    const st = this.stack(p);
    const fromDevice = p.state === 'in';
    const fx = Math.max(-1, Math.min(1, p.flipX));
    // a two-faced base turned over rests on its front body: lift it by that body's height
    const over = m.dual && !fromDevice ? st.thick * p.sc * (1 - fx) / 2 : 0;
    const y = this.smoothY(p, lift * 48 * view.U + over);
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
    m.group.rotation.set(t.rx * sway, -p.rot + Math.sin(this.b.time * 50) * p.wig * 0.06, Math.acos(fx) + t.rz * sway);
    // Blend toward the real socket in 3D. Keep the face centre under the
    // pointer while the normal turns, including on the back of a gadget.
    if (p.seated > 0) {
      qa.copy(this.orient);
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
    this.paint(p, m, p.seated > 0.5 || (fromDevice && this.b.drag.rt !== p));
    return m;
  }

  partTray(p: RT): PartModel {
    const b = this.b;
    const m = this.models.get(p)!;
    const st = this.stack(p);
    const s = b.trayPos(p);
    const sc = b.traySc(p);
    // what was put down later lies on top where the pile overlaps
    const rank = b.parts.filter((q) => q.state === 'out' && q !== p && q.tz < p.tz).length;
    const y = this.smoothY(p, rank * 1.6 * view.U);
    this.tilt.delete(p);
    // Rubber compresses. Rigid objects settle with a slight rocking motion.
    const phase = (1 - p.pop) * Math.PI * 3.2;
    const bounce = Math.sin(phase) * p.pop * p.pop;
    const sq = p.def.mat === 'rubber' ? bounce * 0.055 : 0;
    m.group.scale.set(sc * (1 + sq), sc * (1 - sq * 1.4), sc * (1 + sq));
    this.place(m.group, s.x, s.y, y, st.thick * sc);
    m.group.rotation.set(bounce * 0.045, -s.rot + Math.sin(b.time * 50) * p.wig * 0.06, bounce * 0.025);
    this.paint(p, m, false);
    return m;
  }

  paint(p: RT, m: PartModel, inDevice: boolean): void {
    const b = this.b;
    const ds = b.ds(p, inDevice);
    // a base turned over for cleaning shows its real back face
    m.showBack = !inDevice && m.dual && p.flipX < 0.99;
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
  }

  // ---------------- the desk ----------------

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
    const wood = new THREE.Mesh(new THREE.PlaneGeometry(S * 4, S * 4), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55 }));
    wood.rotation.x = -Math.PI / 2;
    wood.position.y = -3;
    wood.receiveShadow = true;
    g.add(wood);
    // the mat: its far edge under screen row `my`, running past the bottom of the screen
    const my = top + 58 * U;
    const far = toWorld(18 * U, my, 0, new THREE.Vector3());
    const near = toWorld(W / 2, H + 40 * U, 0, new THREE.Vector3());
    const mw = Math.abs(far.x) * 2, md = near.z - far.z;
    const mat = makeMat(mw, md, 32 * U, MAT_COLORS[tier]);
    mat.position.set(0, mat.position.y, far.z + md / 2);
    g.add(mat);
    const put = (o: THREE.Object3D, sx: number, sy: number, sc: number, ry = 0) => {
      toWorld(sx, sy, 0, v);
      o.position.set(v.x, 0, v.z);
      o.scale.setScalar(sc);
      o.rotation.y = ry;
      g.add(o);
    };
    put(makePenCup(), 30 * U, my + 100 * U, U * 1.25, 0.6);
    put(makeFrame(), W / 2 - 40 * U, top + 40 * U, U * 1.1, -0.15);
    put(makeLamp(LAMP_COLORS[tier]), W - 26 * U, my + 78 * U, U * 1.3, -0.55);
    put(makeMug(), W - 36 * U, H - 58 * U, U * 1.2, 2.2);
  }

  // ---------------- passes ----------------

  /** Everything resting on the mat: dish, driver, box, device, tray. */
  renderBack(c: CanvasRenderingContext2D): void {
    if (!this.ok) return;
    const b = this.b;
    this.dt = Math.max(0, b.time - this.motionTime);
    this.motionTime = b.time;
    const { W, H, U, dpr } = view;
    resizeStage(W, H, dpr);
    this.layoutDesk();
    const objs: THREE.Object3D[] = [this.desk];

    // dish + its screws
    const dp = b.dishPos();
    this.dish.scale.setScalar(U);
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

    // the box
    if (b.phase === 'box' || b.phase === 'pack') {
      const cc = b.center;
      const sc = b.k * 1.05 * (b.phase === 'box' ? b.boxScale : 1);
      this.box.group.scale.setScalar(sc);
      this.box.setOpen(b.boxOpen);
      this.place(this.box.group, cc.x, cc.y + b.boxY, 0, this.box.Hh * sc);
      objs.push(this.box.group);
    }

    // the gadget
    const showDev = (b.phase !== 'box' || b.devAppear > 0) && !(b.phase === 'pack' && b.devAppear === 0);
    if (showDev) {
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
    const moving = b.drag.kind !== 'none' || Math.abs(b.spinVx) + Math.abs(b.spinVy) > 0.02 || b.driver.busy || !b.driver.rest
      || b.flying.length > 0 || b.parts.some((p) => p.anim || p.wig > 0 || p.pop > 0)
      || b.phase === 'box' || b.phase === 'pack' || b.phase === 'done' || b.devLift > 0 || b.shake > 0;
    this.shadowTick = (this.shadowTick + 1) % 10;
    renderPass(c, objs, W, H, { ground: false, shadows: moving || this.shadowTick === 0 });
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
      if (p.dirt) objs.push(this.placePad(p));
      const m = this.partFree(p, p.lift);
      objs.push(m.group);
      // rubbing tools are 3D; the spray tools are drawn in 2D over the part (Bench.focusUI)
      if (p.dirt && (b.tool === 'brush' || b.tool === 'sponge' || b.tool === 'cloth') && !skin(`tool_${b.tool}`)) {
        const tool = b.tool === 'brush' ? this.brush : b.tool === 'sponge' ? this.sponge : this.cloth;
        const tp = b.toolPos;
        const s = U * 1.15;
        const top = tp.rest ? 0 : (this.y3.get(p) ?? 0) + this.stack(p).thick * p.sc + 2;
        tool.scale.setScalar(s);
        tool.rotation.set(0, tp.rest ? 0 : 0.15 + Math.sin(b.scrubPhase) * 0.055 * tp.scrub, 0);
        this.place(tool, tp.x, tp.y, top, 22 * s);
        objs.push(tool);
      }
    }
    renderPass(c, objs, W, H, { shadows: false });
  }

  /** The cleaning pad under the part being scrubbed, sized to it once it has arrived. */
  placePad(p: RT): THREE.Group {
    const b = this.b;
    const { U } = view;
    const sc = b.focusSc(p);
    const key = `${p.def.id}:${sc}`;
    if (!this.pad || this.padKey !== key) {
      if (this.pad) disposeObject(this.pad);
      this.pad = makeCleanPad(p.def.w * sc + 44 * U, p.def.h * sc + 44 * U, U);
      this.padKey = key;
    }
    const f = b.focusPos();
    toWorld(f.x, f.y, 0, v);
    this.pad.position.set(v.x, 0, v.z);
    return this.pad;
  }
  pad: THREE.Group | null = null;
  padKey = '';
  /** Height of the carried screwdriver's tip, eased frame to frame. */
  heldTip = 0;
  private driverAxis = new THREE.Vector3(0, 1, 0);

  placeDriver(): THREE.Group {
    const b = this.b;
    const d = b.driver;
    const g = this.driver;
    const s = view.U * 1.05;
    g.scale.setScalar(s);
    // where is the tip resting? on the screw it works on, else on the mat / above the gadget
    let tipY = 3 * s;
    if (b.screw) {
      // Follow the actual bit axis, even when the player tipped the housing.
      const axis = this.driverAxis.copy(UP).applyQuaternion(this.orient);
      if (this.mirrored(b.screw)) axis.negate();
      if (axis.dot(TO_CAMERA) < 0) axis.copy(UP);
      this.heldTip = this.topWorldY(b.screw) + (1 - d.stand) * 8 * s;
      tipY = this.heldTip;
    } else if (d.busy) {
      tipY = this.heldTip + (1 - d.stand) * 8 * s;
    } else if (d.held) {
      // carried over the gadget it hovers just above its highest point, so it never
      // dips into the body; over the mat it comes down. Eased, so it glides between.
      const over = rayAt(d.x, d.y).intersectObject(this.devRoot, true).length > 0;
      const want = over ? box3.setFromObject(this.devRoot).max.y + 6 * s : 3 * s;
      this.heldTip += (want - this.heldTip) * follow(22, this.dt);
      tipY = this.heldTip;
    } else {
      this.heldTip += (tipY - this.heldTip) * follow(20, this.dt);
      tipY = this.heldTip;
    }
    const dir = v.set(Math.cos(d.ang), 0.08, Math.sin(d.ang)).normalize();
    dir.lerp(this.driverAxis, d.stand).normalize();
    const q = qa.setFromUnitVectors(X, dir);
    const tw = qb.setFromAxisAngle(dir, d.twist);
    g.quaternion.copy(tw.multiply(q));
    toWorld(d.x, d.y, tipY, v);
    g.position.set(v.x, tipY, v.z);
    return g;
  }

  dispose(): void {
    if (!this.ok) return;
    for (const m of this.models.values()) { disposeObject(m.group); m.dispose(); }
    if (this.pad) disposeObject(this.pad);
    this.fx.dispose();
    this.devRoot.removeFromParent();
    for (const o of [this.desk, this.driver, this.dish, this.box.group, this.brush, this.sponge, this.cloth, ...this.dishScrews, ...this.flyScrews]) disposeObject(o);
    this.models.clear();
  }
}
