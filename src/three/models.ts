// 3D models. Parts are extruded from their real outlines with bevelled edges;
// the face is a live canvas texture painted by the part's own draw function
// (so PCB traces, labels and dirt stay), plus raised details as real geometry.

import { driverFor } from '../content/drivers';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { THREE } from './stage';
import { shapeBounds as bbox, outlineOf, shapeFrom, paintMode, rng, type Pts } from '../core/draw';
import type { PartDef, DrawState, DeviceDef, Bump } from '../content/device';
import { SCREW_R } from '../content/device';
import { buildVolume, buildFitting, surfaceOf, type Surface } from './volume';
import { hardware } from './hardware';
import { buildLampPart } from './lampParts';
import { skin } from '../content/skins';

const MATS: Record<string, { rough: number; metal: number }> = {
  plastic: { rough: 0.38, metal: 0.0 },
  metal: { rough: 0.3, metal: 0.8 },
  rubber: { rough: 0.88, metal: 0.0 },
  glass: { rough: 0.16, metal: 0 },
  pcb: { rough: 0.5, metal: 0.05 },
};

// ---- surface feel: tiny procedural textures that make each material read as real ----

const texCache = new Map<string, THREE.Texture>();
function noiseTex(key: string, paint: (c: CanvasRenderingContext2D, n: number) => void, repeat: number): THREE.Texture {
  const hit = texCache.get(key);
  if (hit) return hit;
  const n = 256;
  const cv = document.createElement('canvas');
  cv.width = cv.height = n;
  const c = cv.getContext('2d')!;
  paint(c, n);
  const t = new THREE.CanvasTexture(cv);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat, repeat);
  t.anisotropy = 4;
  texCache.set(key, t);
  return t;
}
/** Fine moulded-plastic grain (bump). */
const grain = () => noiseTex('grain', (c, n) => {
  const r = rng(11);
  c.fillStyle = '#808080'; c.fillRect(0, 0, n, n);
  for (let i = 0; i < 9000; i++) { const v = 110 + Math.floor(r() * 40); c.fillStyle = `rgb(${v},${v},${v})`; c.fillRect(r() * n, r() * n, 1.4, 1.4); }
}, 6);
/** Brushed-metal streaks (roughness): fine lines along one direction. */
const brushed = () => noiseTex('brushed', (c, n) => {
  const r = rng(23);
  c.fillStyle = '#5a5a5a'; c.fillRect(0, 0, n, n);
  for (let i = 0; i < 1400; i++) {
    const v = 160 + Math.floor(r() * 90);
    c.strokeStyle = `rgba(${v},${v},${v},0.55)`;
    c.lineWidth = 0.6 + r() * 0.8;
    const y = r() * n;
    c.beginPath(); c.moveTo(-10, y); c.lineTo(n + 10, y + (r() - 0.5) * 3); c.stroke();
  }
}, 3);
/** Pebbled rubber (bump). */
const pebble = () => noiseTex('pebble', (c, n) => {
  const r = rng(37);
  c.fillStyle = '#7a7a7a'; c.fillRect(0, 0, n, n);
  for (let i = 0; i < 2600; i++) {
    const x = r() * n, y = r() * n, rad = 1 + r() * 2.2;
    const g = c.createRadialGradient(x, y, 0, x, y, rad);
    g.addColorStop(0, 'rgba(200,200,200,0.9)'); g.addColorStop(1, 'rgba(120,120,120,0)');
    c.fillStyle = g; c.beginPath(); c.arc(x, y, rad, 0, Math.PI * 2); c.fill();
  }
}, 5);

/**
 * A physically based material for one kind of surface: moulded plastic with a
 * light clear coat and grain, brushed metal, pebbled rubber, glass, and a
 * circuit board's glossy solder mask.
 */
export function std(color: THREE.ColorRepresentation, kind = 'plastic', extra: THREE.MeshStandardMaterialParameters = {}): THREE.MeshStandardMaterial {
  const m = MATS[kind] ?? MATS.plastic;
  const p: THREE.MeshPhysicalMaterialParameters = { color, roughness: m.rough, metalness: m.metal };
  switch (kind) {
    case 'metal':
      Object.assign(p, { roughnessMap: brushed(), envMapIntensity: 1.05 });
      break;
    case 'rubber':
      Object.assign(p, { bumpMap: pebble(), bumpScale: 0.6 });
      break;
    case 'glass':
      Object.assign(p, { clearcoat: 0.35, clearcoatRoughness: 0.12, ior: 1.46, specularIntensity: 0.75, envMapIntensity: 0.72 });
      break;
    case 'pcb':
      Object.assign(p, { clearcoat: 0.7, clearcoatRoughness: 0.18, bumpMap: grain(), bumpScale: 0.25 });
      break;
    default:
      Object.assign(p, { clearcoat: 0.25, clearcoatRoughness: 0.21, bumpMap: grain(), bumpScale: 0.18, envMapIntensity: 1.1 });
  }
  return new THREE.MeshPhysicalMaterial({ ...p, ...(extra as THREE.MeshPhysicalMaterialParameters) });
}

export function shadowed<T extends THREE.Object3D>(o: T): T {
  o.traverse((n) => { if ((n as THREE.Mesh).isMesh) { n.castShadow = true; n.receiveShadow = true; } });
  return o;
}

// ---------------- layout: thickness + stacking height ----------------

export interface Stack { elev: number; thick: number; top: number }

/** Thickness + the height each part rests at when the gadget is assembled. */
export function computeStacks(dev: DeviceDef): Map<string, Stack> {
  const out = new Map<string, Stack>();
  const base = dev.parts.find((p) => p.z === 0)!;
  const baseB = bbox(base);
  const baseArea = (baseB.x1 - baseB.x0) * (baseB.y1 - baseB.y0);
  const area = (d: PartDef) => { const b = bbox(d); return (b.x1 - b.x0) * (b.y1 - b.y0); };
  const sorted = [...dev.parts].sort((a, b) => a.z - b.z);
  for (const p of sorted) {
    const big = area(p) >= baseArea * 0.5;
    const thick = p.thick ?? (p.z === 0 ? 18 : p.kind === 'screw' ? 3 : big ? 10 : 8);
    let elev = p.elev ?? 0;
    if (p.carrier) elev = out.get(p.carrier)!.top;
    else if (p.mount && p.elev === undefined && out.has(p.mount)) elev = out.get(p.mount)!.top;
    else if (p.elev === undefined && p.z > 0) {
      for (const q of sorted) {
        if (q.z >= p.z || q === p) continue;
        if (!(q.side === 'A' || p.side === 'A' || q.side === p.side)) continue;
        const b = bbox(q);
        if (p.x < q.x + b.x0 || p.x > q.x + b.x1 || p.y < q.y + b.y0 || p.y > q.y + b.y1) continue;
        const s = out.get(q.id)!;
        let top: number;
        if(p.mount===q.id) top=s.top;
        else if (q.z === 0 && !big && p.kind !== 'screw') top = s.top - (q.cavity ?? 10); // inside the tub, on its floor
        else if (big && p.kind !== 'screw') top = s.top;
        else {
          // small things rest on the curved surface right under them
          const h = q.kind === 'screw' ? s.thick : surfaceOf(q, s.thick, b).heightAt(p.x - q.x, p.y - q.y);
          if (h <= 0) continue;
          top = s.elev + h;
        }
        elev = Math.max(elev, top);
      }
    }
    out.set(p.id, { elev, thick, top: elev + thick });
  }
  return out;
}

// ---------------- parts ----------------

export class PartModel {
  group = new THREE.Group();
  def: PartDef;
  thick: number;
  canvas = document.createElement('canvas');
  tex: THREE.CanvasTexture;
  cap: THREE.MeshStandardMaterial;
  side: THREE.MeshStandardMaterial;
  key = '';
  res = 3;
  bb: { x0: number; x1: number; y0: number; y1: number };
  bumps: { mesh: THREE.Object3D; view?: 'F' | 'B' }[] = [];
  cordIn?: THREE.Mesh;
  cordOut?: THREE.Mesh;
  sampled = false;
  surface?: Surface;
  frontMesh?: THREE.Mesh;
  private lampLight?: THREE.MeshStandardMaterial;
  /** Two-faced base shell: a second body hangs mirrored underneath, painted with the back view. */
  dual = false;
  readonly trayBox = new THREE.Box3();
  bellyMesh?: THREE.Mesh;
  private bellySurface?: Surface;
  back?: { canvas: HTMLCanvasElement; tex: THREE.CanvasTexture; cap: THREE.MeshStandardMaterial; mesh: THREE.Mesh; key: string; bb: { x0: number; x1: number; y0: number; y1: number } };

  /** Rounded underside of a one-faced gadget's base (its height), so it is round all over. */
  belly = 0;
  /** Show the back body off the gadget too (a base turned over for cleaning). */
  showBack = false;

  constructor(def: PartDef, thick: number, dual = false, belly = 0) {
    this.dual = dual;
    this.belly = belly;
    this.def = def;
    this.thick = thick;
    this.bb = bbox(def);
    const w = this.bb.x1 - this.bb.x0, h = this.bb.y1 - this.bb.y0;
    this.res = Math.min(3.6, 768 / Math.max(w, h));
    this.canvas.width = Math.max(8, Math.ceil(w * this.res));
    this.canvas.height = Math.max(8, Math.ceil(h * this.res));
    this.tex = new THREE.CanvasTexture(this.canvas);
    this.tex.colorSpace = THREE.SRGBColorSpace;
    this.tex.anisotropy = 4;
    const kind = def.mat ?? 'plastic';
    this.cap = std(0xffffff, kind, { map: this.tex, metalness: kind === 'metal' ? 0.48 : MATS[kind]?.metal ?? 0 });
    this.side = std(def.body ?? 0x888888, kind, {
      side: THREE.DoubleSide, vertexColors: !def.fitting && def.kind !== 'screw',
    });
    if (def.detail==='window') {
      for (const mat of [this.cap,this.side]) {
        mat.transparent=true;mat.opacity=mat===this.cap?.19:.42;mat.depthWrite=false;
        mat.roughness=.14;
      }
    }
    if (def.kind === 'screw') this.buildScrew();
    else if (def.lampMesh) {
      const lamp = buildLampPart(this.group, def.lampMesh, std, this.cap, this.bb);
      this.frontMesh = lamp.face;
      this.surface = lamp.surface;
      this.lampLight = lamp.light;
    } else {
      // a real volume: rounded / domed top over the outline, hollow tub for base shells
      const { geo, surface } = def.fitting
        ? { geo: buildFitting(def.fitting, thick, this.bb), surface: surfaceOf(def, thick, this.bb) }
        : buildVolume(def, thick, this.bb);
      this.surface = surface;
      this.frontMesh = new THREE.Mesh(geo, [this.cap, this.side]);
      this.group.add(this.frontMesh);
      if (dual) {
        const canvas = document.createElement('canvas');
        canvas.width = this.canvas.width; canvas.height = this.canvas.height;
        const tex = new THREE.CanvasTexture(canvas);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = 4;
        const cap = std(0xffffff, kind, { map: tex });
        // the back body: the outline mirrored (as the back view sees it), then turned over about the
        // device's long axis, so it lies exactly under the front one even for lopsided outlines
        const o = outlineOf(def.shape);
        const flip = (pts: Pts): Pts => pts.map(([x, y]) => [-x, y] as [number, number]).reverse();
        const mirDef: PartDef = o ? { ...def, shape: shapeFrom(flip(o.pts), (o.holes ?? []).map(flip)), bumps: undefined } : def;
        const mbb = { x0: -this.bb.x1, x1: -this.bb.x0, y0: this.bb.y0, y1: this.bb.y1 };
        const mesh = new THREE.Mesh(o ? buildVolume(mirDef, thick, mbb).geo : geo, [cap, this.side]);
        mesh.rotation.z = Math.PI;
        this.group.add(mesh);
        this.back = { canvas, tex, cap, mesh, key: '', bb: mbb };
      }
      if (belly > 0) {
        // the outside of the shell, mirrored under it: a solid rounded body in the shell's colour
        const { geo: bg, surface } = buildVolume({ ...def, cavity: undefined, bumps: undefined }, belly, this.bb);
        this.bellySurface = surface;
        const mesh = new THREE.Mesh(bg, [this.side, this.side]);
        mesh.scale.y = -1;
        this.group.add(mesh);
        this.bellyMesh = mesh;
      }
    }
    for (const b of def.bumps ?? []) {
      const m = bumpMesh(b);
      if (b.printed && m instanceof THREE.Mesh) {
        // Project onto the same UVs as the parent so grime follows the keys.
        const geo = m.geometry;
        const { position, uv } = geo.attributes;
        for (let i = 0; i < position.count; i++) {
          const a=b.angle??0, x=position.getX(i), z=position.getZ(i);
          uv.setXY(i, (b.x + x*Math.cos(a)-z*Math.sin(a) - this.bb.x0) / w, (this.bb.y1 - b.y - x*Math.sin(a)-z*Math.cos(a)) / h);
        }
        m.material.dispose();
        m.material = this.cap;
      }
      if (b.angle) m.rotation.y = -b.angle;
      const top = this.surface ? this.surface.heightAt(b.x, b.y) : thick;
      const y = (top || thick) + b.height / 2 - 0.6;
      if (dual && b.view === 'B') { m.position.set(-b.x, -y, b.y); m.rotation.z = Math.PI; }
      else m.position.set(b.x, y, b.y);
      this.group.add(m);
      this.bumps.push({ mesh: m, view: b.view });
    }
    hardware(this.group,def,thick,std);
    if (def.id === 'cord') this.buildCord();
    // The detached cable is coiled. Its extended plug must not affect the slot.
    for (const child of this.group.children) {
      if (child !== this.cordIn) this.trayBox.expandByObject(child);
    }
    shadowed(this.group);
  }

  private underside?: {tex:THREE.CanvasTexture; mat:THREE.MeshStandardMaterial; version:number; at:number};

  /** Paint a removable part's actual underside without duplicating its volume.
   * The recessed underside uses the same local X/Z coordinates as its front. */
  paintUnderside(version:number, draw:(c:CanvasRenderingContext2D)=>void) {
    const mesh=this.frontMesh;
    if(this.dual || !mesh || (version<0 && !this.underside))return;
    const lathe=!!this.def.lampMesh;
    if(!this.underside){
      const canvas=document.createElement('canvas');
      canvas.width=this.canvas.width;canvas.height=this.canvas.height;
      const tex=new THREE.CanvasTexture(canvas);
      tex.colorSpace=THREE.SRGBColorSpace;
      const mat=(lathe?this.cap:this.side).clone();
      mat.map=tex;
      mat.color.setHex(0xffffff);
      const geo=mesh.geometry;
      if(lathe){
        // The first and last quadrants face the rear after the lathe is tilted.
        const q=geo.index!.count/4;
        geo.clearGroups();
        geo.addGroup(0,q,1);geo.addGroup(q,2*q,0);geo.addGroup(3*q,q,1);
        mesh.material=[this.cap,mat];
      }else{
        const side=geo.groups[1], n=geo.userData.undersideCount;
        geo.addGroup(side.start,n,2);
        side.start+=n;side.count-=n;
        // The rounded belly remains visible on the mat and while cleaning.
        if (this.bellyMesh && Array.isArray(this.bellyMesh.material))
          this.bellyMesh.material[0] = mat;
        // Preserve a side coating already installed on first focus.
        mesh.material=[this.cap,Array.isArray(mesh.material) ? mesh.material[1] : this.side,mat];
      }
      this.underside={tex,mat,version:-2,at:-Infinity};
    }
    const layer=this.underside;
    if(lathe)layer.mat.emissiveIntensity=this.cap.emissiveIntensity;
    const now=performance.now();
    if(layer.version===version || (version>=0 && now-layer.at<33))return;
    const canvas=layer.tex.image as HTMLCanvasElement;
    const c=canvas.getContext('2d')!;
    c.save();
    c.fillStyle=lathe?'#fff1d6':'#'+this.side.color.getHexString();
    c.fillRect(0,0,canvas.width,canvas.height);
    c.setTransform(this.res,0,0,this.res,-this.bb.x0*this.res,-this.bb.y0*this.res);
    if(version>=0)draw(c);
    c.restore();
    layer.tex.needsUpdate=true;
    layer.version=version;
    layer.at=now;
  }

  get rimHeight() {
    return this.dual ? 0 : (this.frontMesh?.geometry.userData.lipHeight ?? this.thick) / 2;
  }

  cleanHeight(x:number,z:number,rear:boolean) {
    const h=this.surface?.heightAt(x,z) || this.thick;
    if (!rear) return h;
    if (this.dual) return -h;
    if (this.def.lampMesh) return this.thick - h;
    if (this.bellySurface) return -this.bellySurface.heightAt(x,z);
    return this.surface?.undersideAt?.(x,z) ?? 0;
  }

  buildScrew(): void {
    this.group.add(makeScrewMesh(this.def.appliance));
  }

  buildCord(): void {
    const mat = std(0x423639, 'rubber');
    const inPts = [[0, 14], [0, 40], [20, 64], [60, 74], [100, 64], [130, 46], [140, 24]].map(([x, z]) => new THREE.Vector3(x, 4, z));
    this.cordIn = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(inPts), 48, 4, 10), mat);
    // The moulded plug belongs to the extended cable, hidden when coiled.
    const plug = new THREE.Group();
    plug.position.copy(inPts[inPts.length - 1]);
    plug.rotation.y = -0.38;
    const body = new THREE.Mesh(new RoundedBoxGeometry(19, 12, 23, 3, 4), mat);
    body.position.z = -10;
    plug.add(body);
    for (const x of [-5, 5]) {
      const pin = new THREE.Mesh(new THREE.CylinderGeometry(1.65, 1.65, 13, 12), std(0xd0b991, 'metal'));
      pin.rotation.x = Math.PI / 2;
      pin.position.set(x, 0, -27);
      plug.add(pin);
    }
    this.cordIn.add(plug);
    const coil: THREE.Vector3[] = [];
    for (let i = 0; i <= 60; i++) {
      const a = (i / 60) * Math.PI * 4;
      coil.push(new THREE.Vector3(4 + Math.cos(a) * (24 - i * 0.12), 4 + i * 0.05, 14 + Math.sin(a) * (16 - i * 0.08)));
    }
    this.cordOut = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(coil), 120, 3.6, 10), mat);
    this.group.add(this.cordIn, this.cordOut);
  }

  /** Repaint the face when anything that shows on it changed. */
  /** `key` = everything the picture depends on; `baseKey` = the same without the dirt (see faces). */
  paint(state: DrawState, key: string, overlays: (c: CanvasRenderingContext2D) => void, baseKey = key): void {
    if (this.dual) {
      // Detached shells retain their reverse skin and raised fittings.
      const backOn = state.inDevice || this.showBack;
      if (this.back) this.back.mesh.visible = backOn;
      for (const b of this.bumps) b.mesh.visible = b.view !== 'B' || backOn;
    } else for (const b of this.bumps) b.mesh.visible = !b.view || b.view === state.view || !state.inDevice && b.view === 'F';
    if (this.cordIn && this.cordOut) { this.cordIn.visible = state.inDevice; this.cordOut.visible = !state.inDevice; }
    if (this.lampLight) this.lampLight.emissiveIntensity = state.power * (this.def.lampMesh?.kind === 'bulb' ? 2 : .55);
    if (this.def.kind === 'screw' || this.def.lampMesh?.kind === 'socket') return;
    const onBack = !!(this.dual && this.back && (state.inDevice || this.showBack) && state.view === 'B');
    const face = this.faces[onBack ? 1 : 0];
    // Only animated artwork (e.g. a clock face) needs a fresh texture at
    // running speed. Power transitions get a final paint at full brightness.
    const power = state.power;
    const frame = power > 0 && face.timed ? Math.floor(state.time * 30) : 0;
    const stamp = '|' + frame + '|' + (face.powered ? Math.ceil(power * 24) : 0);
    key += stamp;
    baseKey += stamp;
    if (key === (onBack ? this.back!.key : this.key)) return;
    // Only the dirt changed (scrubbing, spraying, the shine): the face itself is cached, and
    // the texture goes to the GPU at most ~30 times a second, not on every touch event.
    const now = performance.now();
    if (baseKey === face.key && now - face.at < 33) return; // retried next frame
    face.at = now;
    if (onBack) this.back!.key = key; else this.key = key;
    const canvas = onBack ? this.back!.canvas : this.canvas;
    const bb = onBack ? this.back!.bb : this.bb;
    if (baseKey !== face.key || !face.canvas) {
      // the clean face: its own drawing plus a real-material finish, drawn once per state
      face.key = baseKey;
      face.canvas ??= document.createElement('canvas');
      face.canvas.width = canvas.width; face.canvas.height = canvas.height;
      const b = face.canvas.getContext('2d')!;
      b.fillStyle = typeof this.side.color === 'object' ? `#${this.side.color.getHexString()}` : '#888';
      if (this.def.lampMesh?.kind === 'shade' || this.def.lampMesh?.kind === 'bulb') b.fillStyle = '#fff1d6';
      b.fillRect(0, 0, canvas.width, canvas.height);
      b.setTransform(this.res, 0, 0, this.res, -bb.x0 * this.res, -bb.y0 * this.res);
      paintMode.flat = true;
      face.timed = face.powered = false;
      try {
        if (!this.def.lampMesh || this.def.lampMesh.kind === 'stem') this.def.draw(b, {
          ...state,
          get time() { face.timed = true; return state.time; },
          get power() { face.powered = true; return power; },
        });
      } finally { paintMode.flat = false; }
      finishFace(b, this.def, this.res);
    }
    const c = canvas.getContext('2d')!;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, canvas.width, canvas.height);
    c.drawImage(face.canvas, 0, 0);
    c.setTransform(this.res, 0, 0, this.res, -bb.x0 * this.res, -bb.y0 * this.res);
    paintMode.flat = true;
    try { overlays(c); } finally { paintMode.flat = false; }
    if (onBack) { this.back!.tex.needsUpdate = true; return; }
    if (!this.sampled && !this.def.body) {
      // side walls take the face's own colour, a touch darker
      this.sampled = true;
      const d = c.getImageData(Math.floor(this.canvas.width / 2), Math.floor(this.canvas.height * 0.2), 1, 1).data;
      this.side.color.setRGB(d[0] / 255 * 0.78, d[1] / 255 * 0.78, d[2] / 255 * 0.78, THREE.SRGBColorSpace);
      this.key = '';
      face.key = '';
      face.at = 0;
      this.paint(state, key.slice(0, -stamp.length), overlays, baseKey.slice(0, -stamp.length));
      return;
    }
    this.tex.needsUpdate = true;
  }
  /** The clean face of each side (front, back), cached by its state, and when it was last sent. */
  faces = [0, 1].map(() => ({ canvas: null as HTMLCanvasElement | null, key: '', at: 0, timed: false, powered: false }));

  dispose(): void {
    this.tex.dispose();
    this.back?.tex.dispose();
    this.underside?.tex.dispose();
  }
}

// ---- the finish of a real part, baked into its face once ----

let grainPat: CanvasPattern | null = null;
function grainPattern(c: CanvasRenderingContext2D): CanvasPattern | null {
  if (grainPat) return grainPat;
  const n = 128;
  const cv = document.createElement('canvas');
  cv.width = cv.height = n;
  const g = cv.getContext('2d')!;
  const img = g.createImageData(n, n);
  const r = rng(97);
  for (let i = 0; i < n * n; i++) {
    const v = 128 + Math.round((r() - 0.5) * 70);
    img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = v;
    img.data[i * 4 + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  grainPat = c.createPattern(cv, 'repeat');
  return grainPat;
}

/**
 * What makes a flat drawing read as a moulded / machined part: soft occlusion
 * along the inside of its outline, a broad sheen from the lamp's side, a fine
 * material grain, and for metal and plastic a few hairline scratches.
 */
function finishFace(c: CanvasRenderingContext2D, def: PartDef, res: number): void {
  const mat = def.mat ?? 'plastic';
  const r = rng(def.id.split('').reduce((s, ch) => s * 31 + ch.charCodeAt(0), 7) >>> 0);
  const size = Math.max(def.w, def.h);
  c.save();
  c.clip(def.shape);
  // occlusion where the face meets its rim
  c.save();
  c.filter = `blur(${(Math.max(2, size * 0.03) * res).toFixed(1)}px)`;
  c.strokeStyle = mat === 'glass' ? 'rgba(0,0,0,0.12)' : 'rgba(20,14,10,0.26)';
  c.lineWidth = Math.max(3, size * 0.07);
  c.stroke(def.shape);
  c.restore();
  // a broad sheen from the top-left, where the lamp is
  const g = c.createLinearGradient(-def.w / 2, -def.h / 2, def.w * 0.2, def.h * 0.4);
  g.addColorStop(0, mat === 'rubber' ? 'rgba(255,255,255,0.05)' : 'rgba(255,255,255,0.14)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = g;
  c.fillRect(-def.w, -def.h, def.w * 2, def.h * 2);
  // material grain
  const pat = grainPattern(c);
  if (pat) {
    c.save();
    c.globalCompositeOperation = 'overlay';
    c.globalAlpha = mat === 'rubber' ? 0.22 : mat === 'glass' ? 0.04 : mat === 'pcb' ? 0.08 : 0.1;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.fillStyle = pat;
    c.fillRect(0, 0, c.canvas.width, c.canvas.height);
    c.restore();
  }
  // Polished glass and machined metal reflect the lamp in narrow bands.
  if (mat === 'glass' || mat === 'metal') {
    const highlight = c.createLinearGradient(-def.w * .5, -def.h * .25, def.w * .5, def.h * .25);
    const alpha = mat === 'glass' ? .22 : .105;
    for (const [offset, strength] of [[0,0],[.2,0],[.24,1],[.31,1],[.33,0],[.37,0],[.385,.65],[.4,0],[1,0]]) {
      highlight.addColorStop(offset, `rgba(232,248,255,${strength * alpha})`);
    }
    c.fillStyle = highlight;
    c.fillRect(-def.w, -def.h, def.w * 2, def.h * 2);
  }
  // Soft moulded lip and a fine reflected edge around openings.
  if(mat==='plastic'||mat==='metal'||mat==='rubber'){
    c.save();c.lineWidth=Math.min(2.4,size*.018);c.translate(.55,.85);
    c.strokeStyle='rgba(248,253,255,.37)';c.stroke(def.shape);
    c.translate(-1.1,-1.7);c.strokeStyle='rgba(25,15,19,.38)';c.stroke(def.shape);c.restore();
  }
  if(mat==='metal'){
    for(let i=0;i<90;i++){
      const y=(r()-.5)*def.h;
      c.fillStyle=i%2?'#fcfff90b':'#171a2709';
      c.fillRect(-def.w*.5,y,def.w,Math.max(.2,.5/res));
    }
  }
  // hairline scratches from years of use
  if (mat === 'metal' || mat === 'plastic') {
    const n = mat === 'metal' ? 14 : 6;
    for (let i = 0; i < n; i++) {
      const x = (r() - 0.5) * def.w * 0.9, y = (r() - 0.5) * def.h * 0.9;
      const L = size * (0.05 + r() * 0.15), a = r() * Math.PI;
      c.strokeStyle = r() < 0.5 ? 'rgba(255,255,255,0.22)' : 'rgba(0,0,0,0.14)';
      c.lineWidth = Math.max(0.25, 0.6 / res * 2);
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * L, y + Math.sin(a) * L); c.stroke();
    }
  }
  c.restore();
}

function bumpMesh(b: Bump): THREE.Object3D {
  const mat = std(b.color, b.metal ? 'metal' : 'plastic', b.metal ? { metalness: 0.6, roughness: 0.28 } : {});
  if (b.kind === 'cyl') {
    const r = b.w / 2, h = b.height / 2, f = Math.min(r * 0.26, h * 0.68);
    const g = new THREE.LatheGeometry([
      new THREE.Vector2(0, -h), new THREE.Vector2(r, -h), new THREE.Vector2(r, h - f),
      new THREE.Vector2(r - f * 0.3, h - f * 0.3), new THREE.Vector2(r - f, h),
      new THREE.Vector2(0, h),
    ], r > 8 ? 40 : 20);
    return new THREE.Mesh(g, mat);
  }
  if (b.kind === 'box') {
    const h = b.h ?? b.w;
    return new THREE.Mesh(new RoundedBoxGeometry(b.w, b.height, h, 3, Math.min(b.height, h, b.w) * 0.3), mat);
  }
  const g = new THREE.Group();
  const arm = b.w * 0.34;
  g.add(new THREE.Mesh(new RoundedBoxGeometry(b.w, b.height, arm, 3, arm * 0.25), mat));
  g.add(new THREE.Mesh(new RoundedBoxGeometry(arm, b.height, b.w, 3, arm * 0.25), mat));
  return g;
}

// ---------------- tools & props ----------------

/** Screwdriver along +X from the tip at the origin. */
export function makeScrewdriver(device=''): THREE.Group {
  const spec=driverFor(device);
  const g = new THREE.Group();
  const steel = std(0xd9dde3, 'metal', { roughness: 0.22, metalness: 0.85 });
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.4, 54, 16), steel);
  shaft.rotation.z = -Math.PI / 2;
  shaft.position.x = 29;
  const tip=new THREE.Group();
  const bit = spec.bit==='hex' ? new THREE.CylinderGeometry(2.6,2.6,6,6).rotateZ(Math.PI/2)
    : new THREE.BoxGeometry(6,1.35,spec.bit==='small'?5:7);
  tip.add(new THREE.Mesh(bit.translate(3,0,0),steel));
  if(spec.bit==='cross'||spec.bit==='small')tip.add(new THREE.Mesh(new THREE.BoxGeometry(6,spec.bit==='small'?5:7,1.35).translate(3,0,0),steel));
  const ferrule = new THREE.Mesh(new THREE.CylinderGeometry(5.5, 5.5, 10, 20), std(0x22242a, 'rubber'));
  ferrule.rotation.z = -Math.PI / 2;
  ferrule.position.x = 60;
  const prof: THREE.Vector2[] = [];
  const L = 66;
  for (let i = 0; i <= 16; i++) {
    const t = i / 16;
    prof.push(new THREE.Vector2(7 + Math.sin(t * Math.PI) * 3.5 + (t > 0.9 ? -(t - 0.9) * 30 : 0), t * L));
  }
  const handle = new THREE.Mesh(new THREE.LatheGeometry(prof, 24), std(spec.color, 'plastic', { roughness: 0.35 }));
  handle.rotation.z = -Math.PI / 2;
  handle.position.x = 64;
  g.add(shaft, tip, ferrule, handle);
  // Asymmetric longitudinal inlays and a radial end-cap index make the
  // axial motion visible even when looking straight down the spindle.
  const grip=std(0x222433,'rubber'), index=std(0xfff0b9,'plastic');
  for(let i=0;i<5;i++){
    const a=i*Math.PI*2/5;
    const rib=new THREE.Mesh(new RoundedBoxGeometry(22,2.1,i?3:4,2,.85),i?grip:index);
    rib.position.set(96,10*Math.cos(a),10*Math.sin(a));
    rib.rotation.x=a;g.add(rib);
  }
  g.add(new THREE.Mesh(new THREE.CylinderGeometry(6,6,2,28).rotateZ(Math.PI/2).translate(130,0,0),grip));
  g.add(new THREE.Mesh(new RoundedBoxGeometry(1.1,5.4,2.2,1,.5).translate(131,2.3,0),index));
  for (const [x, w] of [[74, 11], [108, 9]]) {
    const band = new THREE.Mesh(new THREE.CylinderGeometry(10.4, 10.4, w, 24), std(0x1e1f24, 'rubber'));
    band.rotation.z = -Math.PI / 2;
    band.position.x = x + w / 2;
    g.add(band);
  }
  return shadowed(g);
}

export function makeDish(): THREE.Group {
  const g = new THREE.Group();
  const prof = [
    new THREE.Vector2(0, 0.5), new THREE.Vector2(20, 0.5), new THREE.Vector2(27, 2), new THREE.Vector2(30, 7),
    new THREE.Vector2(29, 8), new THREE.Vector2(26, 3.5), new THREE.Vector2(20, 2.2), new THREE.Vector2(0, 2.2),
  ];
  const bowl = new THREE.Mesh(new THREE.LatheGeometry(prof, 40), std(0x7d838c, 'metal', { side: THREE.DoubleSide, roughness: 0.35 }));
  g.add(bowl);
  return shadowed(g);
}

export function makeScrewMesh(device=''): THREE.Group {
  const {bit}=driverFor(device);
  const g = new THREE.Group();
  const steel = std(0xbcc2ca, 'metal', { roughness: 0.42 });
  const r = SCREW_R;
  const head = new THREE.LatheGeometry([[0, 0], [r - 0.4, 0], [r, 0.6], [r, 1.6],
    [r - 0.5, 2.4], [r - 1.5, 2.95], [r - 2, 3], [0, 3]].map(([x, y]) => new THREE.Vector2(x, y)), 32);
  g.add(new THREE.Mesh(head, steel));
  // A dark cross with a bevel stays readable as the driver turns.
  const cross = new THREE.Shape();
  const pts = [[-1,-4.6],[1,-4.6],[1,-1],[4.6,-1],[4.6,1],[1,1],[1,4.6],[-1,4.6],[-1,1],[-4.6,1],[-4.6,-1],[-1,-1]];
  const outline=bit==='slot'?[[-5,-1.2],[5,-1.2],[5,1.2],[-5,1.2]]:bit==='hex'?
    Array.from({length:6},(_,i)=>[3.55*Math.cos(i*Math.PI/3),3.55*Math.sin(i*Math.PI/3)]):pts;
  const scale=bit==='small'?.8:1;
  outline.forEach(([x,y], i) => i ? cross.lineTo(x*scale,y*scale) : cross.moveTo(x*scale,y*scale));
  const recess = new THREE.Mesh(new THREE.ExtrudeGeometry(cross, { depth: 0.1, bevelThickness: 0.12, bevelSize: 0.22, bevelSegments: 1 }), std(0x24252b, 'metal', { metalness: 0.3 }));
  recess.rotation.x = -Math.PI / 2;
  recess.position.y = 2.99;
  g.add(recess);
  const thread = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 1.45, 8, 14), steel);
  thread.position.y = -4;
  const helix = Array.from({ length: 65 }, (_, i) => {
    const t = i / 64, a = t * Math.PI * 9, radius = 1.55 + 0.65 * t;
    return new THREE.Vector3(radius * Math.cos(a), -7.6 + t * 7.3, radius * Math.sin(a));
  });
  g.add(thread, new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(helix), 64, 0.36, 5), steel));
  return shadowed(g);
}

/** Cardboard box with four hinged flaps; call setOpen(0..1). */
export class BoxModel {
  group = new THREE.Group();
  flaps: { pivot: THREE.Group; axis: 'x' | 'z'; sign: number }[] = [];
  peanuts = new THREE.Group();
  W = 190; D = 160; Hh = 64;

  card!: THREE.MeshStandardMaterial;
  flapTex!: THREE.CanvasTexture;
  artDone = false;

  /** Swap in the painted cardboard, shipping label and paw tape as soon as they are decoded. */
  artCheck(): void {
    if (this.artDone) return;
    const card = skin('tex_box_cardboard'), label = skin('decal_box_label'), tape = skin('decal_box_tape');
    if (!card || !label || !tape) return;
    this.artDone = true;
    const cv = this.flapTex.image as HTMLCanvasElement;
    const c = cv.getContext('2d')!;
    for (let y = 0; y < cv.height; y += 160) for (let x = 0; x < cv.width; x += 160) c.drawImage(card, x, y, 160.5, 160.5);
    c.drawImage(tape, 0, 134, cv.width, 52);
    c.save();
    c.translate(84, 70); c.rotate(-0.06);
    c.drawImage(label, -64, -42, 128, 128 * (label.naturalHeight / label.naturalWidth));
    c.restore();
    this.flapTex.needsUpdate = true;
    const side = document.createElement('canvas');
    side.width = side.height = 256;
    side.getContext('2d')!.drawImage(card, 0, 0, 256, 256);
    const t = new THREE.CanvasTexture(side);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    this.card.map = t;
    this.card.color.set(0xffffff);
    this.card.needsUpdate = true;
  }

  constructor() {
    const card = std(0xd2a06a, 'rubber', { roughness: 0.9 });
    this.card = card;
    const inner = std(0xa8743f, 'rubber', { roughness: 0.95 });
    const { W, D, Hh } = this;
    const t = 3;
    const floor = new THREE.Mesh(new THREE.BoxGeometry(W, t, D), inner);
    floor.position.y = t / 2;
    const wall = (w: number, d: number, x: number, z: number) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, Hh, d), [card, card, inner, card, card, card]);
      m.position.set(x, Hh / 2, z);
      return m;
    };
    this.group.add(floor, wall(W, t, 0, -D / 2), wall(W, t, 0, D / 2), wall(t, D, -W / 2, 0), wall(t, D, W / 2, 0));
    // flaps (closed = lying flat over the opening)
    const flapTex = boxTopTexture();
    this.flapTex = flapTex;
    const flapMat = std(0xffffff, 'rubber', { map: flapTex, roughness: 0.9 });
    const mk = (w: number, d: number, px: number, pz: number, ox: number, oz: number, axis: 'x' | 'z', sign: number, uv: [number, number, number, number]) => {
      const pivot = new THREE.Group();
      pivot.position.set(px, axis === 'z' ? Hh - 2.2 : Hh, pz);
      const geo = new THREE.BoxGeometry(w, 2, d);
      // map the closed-top texture onto the flap's own quarter
      const a = geo.attributes.uv as THREE.BufferAttribute;
      for (let i = 0; i < a.count; i++) a.setXY(i, uv[0] + a.getX(i) * (uv[2] - uv[0]), uv[1] + a.getY(i) * (uv[3] - uv[1]));
      const m = new THREE.Mesh(geo, [card, card, flapMat, inner, card, card]);
      m.position.set(ox, 1, oz);
      pivot.add(m);
      this.group.add(pivot);
      this.flaps.push({ pivot, axis, sign });
    };
    mk(W, D / 2, 0, -D / 2, 0, D / 4, 'x', 1, [0, 0.5, 1, 1]);
    mk(W, D / 2, 0, D / 2, 0, -D / 4, 'x', -1, [0, 0, 1, 0.5]);
    mk(W / 2 - 4, D - 6, -W / 2, 0, W / 4, 0, 'z', 1, [0, 0, 0.5, 1]);
    mk(W / 2 - 4, D - 6, W / 2, 0, -W / 4, 0, 'z', -1, [0.5, 0, 1, 1]);
    // packing peanuts
    const r = rng(5);
    const pm = std(0xf4f6f8, 'plastic', { roughness: 0.7 });
    const sg = new THREE.SphereGeometry(1, 12, 8);
    for (let i = 0; i < 30; i++) {
      const s = new THREE.Mesh(sg, pm);
      s.scale.set(12 + r() * 6, 7 + r() * 4, 9 + r() * 5);
      s.rotation.y = r() * 3;
      s.position.set((r() - 0.5) * (W - 34), Hh - 14 + r() * 8, (r() - 0.5) * (D - 34));
      this.peanuts.add(s);
    }
    this.group.add(this.peanuts);
    shadowed(this.group);
  }

  setOpen(k: number): void {
    this.artCheck();
    // Lift the outer pair clear of the inner flaps before they unfold.
    for (const f of this.flaps) {
      const delay = (f.axis === 'z' ? 0.15 : 0) + (f.sign < 0 ? 0.045 : 0);
      const u = THREE.MathUtils.clamp((k - delay) / 0.8, 0, 1);
      const a = Math.PI * (1.15 * u + 0.045 * Math.sin(u * Math.PI * 3) * u);
      if (f.axis === 'x') { f.pivot.rotation.x = -f.sign * a; f.pivot.rotation.z = 0; }
      else { f.pivot.rotation.z = f.sign * a; f.pivot.rotation.x = 0; }
    }
    this.peanuts.visible = k > 0.05;
  }
}

function boxTopTexture(): THREE.CanvasTexture {
  const cv = document.createElement('canvas');
  cv.width = 380; cv.height = 320;
  const c = cv.getContext('2d')!;
  const g = c.createLinearGradient(0, 0, 0, 320);
  g.addColorStop(0, '#ddb07a'); g.addColorStop(1, '#c69458');
  c.fillStyle = g; c.fillRect(0, 0, 380, 320);
  c.fillStyle = 'rgba(245,232,200,0.85)'; c.fillRect(0, 136, 380, 48);
  c.fillStyle = 'rgba(255,255,255,0.3)'; c.fillRect(0, 136, 380, 8);
  c.fillStyle = '#e8665a'; c.fillRect(260, 30, 32, 32);
  c.fillStyle = '#6fa0d8'; c.fillRect(90, 230, 32, 32);
  c.fillStyle = '#f4efe2'; c.fillRect(30, 30, 90, 52);
  c.fillStyle = 'rgba(0,0,0,0.3)';
  for (let i = 0; i < 3; i++) c.fillRect(40, 42 + i * 12, 64, 4);
  for (let i = 0; i < 6; i++) c.fillRect(220 + i * 10, 260, 5, 18);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function makeBrush(): THREE.Group {
  // wooden block with tufts underneath and a handle sticking out to the right
  const g = new THREE.Group();
  const woodMat = std(0xd9a565, 'plastic', { roughness: 0.6 });
  const block = new THREE.Mesh(new RoundedBoxGeometry(60, 9, 26, 3, 4), woodMat);
  block.position.y = 14;
  const handle = new THREE.Mesh(new RoundedBoxGeometry(46, 8, 13, 3, 4), woodMat);
  handle.position.set(50, 17, 0);
  handle.rotation.z = 0.12;
  const grip = new THREE.Mesh(new RoundedBoxGeometry(24, 8.6, 13.6, 3, 4), std(0x2e8b7a, 'rubber'));
  grip.position.set(60, 18.2, 0);
  grip.rotation.z = 0.12;
  g.add(block, handle, grip);
  const tuft = new THREE.CylinderGeometry(2.6, 2.2, 10, 8);
  const hair = std(0xf2ece0, 'rubber');
  const bristles=new THREE.InstancedMesh(tuft,hair,27);
  bristles.name='bristles';
  const t=new THREE.Object3D();
  for (let i = 0; i < 9; i++) for (let j = 0; j < 3; j++) {
    t.position.set(-24 + i * 6, 5, -7 + j * 7);
    t.rotation.set((1-j)*.09,0,(i-4)*.022);
    t.updateMatrix();bristles.setMatrixAt(i*3+j,t.matrix);
  }
  g.add(bristles);
  return shadowed(g);
}

/** A folded microfibre cloth: a soft slab with a rolled fold and a little stitched label. */
export function makeCloth(): THREE.Group {
  const g = new THREE.Group();
  const fabric = std(0xb9a6e8, 'rubber', { roughness: 0.95 });
  const under = new THREE.Mesh(new RoundedBoxGeometry(62, 5, 42, 3, 2.4), std(0xa18bd3, 'rubber', { roughness: 0.95 }));
  under.position.y = 2.5;
  const top = new THREE.Mesh(new RoundedBoxGeometry(58, 5, 36, 3, 2.4), fabric);
  top.position.set(-1, 7, -2);
  top.rotation.y = 0.06;
  const fold = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.2, 58, 14), fabric);
  fold.rotation.z = Math.PI / 2;
  fold.position.set(-1, 5.5, 16);
  const label = new THREE.Mesh(new RoundedBoxGeometry(11, 1.2, 8, 2, 0.5), std(0xfff6e8, 'rubber'));
  label.position.set(18, 10, -10);
  g.add(under, top, fold, label);
  return shadowed(g);
}

export function makeSponge(): THREE.Group {
  const g = new THREE.Group();
  const soft = new THREE.Mesh(new RoundedBoxGeometry(58, 14, 40, 3, 5), std(0xf0c94e, 'rubber'));
  soft.position.y = 7;
  const scour = new THREE.Mesh(new RoundedBoxGeometry(58, 6, 40, 3, 2.5), std(0x3e9c4a, 'rubber'));
  scour.position.y = 17;
  // Shallow cavities in the abrasive top layer.
  const pores=new THREE.InstancedMesh(new THREE.SphereGeometry(1,7,5),std(0x287239,'rubber'),90);
  const p=new THREE.Object3D(),r=rng(724);
  for(let i=0;i<pores.count;i++){
    p.position.set((r()-.5)*52,20,(r()-.5)*34);
    p.scale.set(.3+r(),.24,.22+r());p.updateMatrix();pores.setMatrixAt(i,p.matrix);
  }
  g.add(soft, scour,pores);
  return shadowed(g);
}
