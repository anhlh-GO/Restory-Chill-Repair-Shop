// The "it works!" celebration, in 3D and attached to the gadget itself: the
// gadget's own working overlay painted on a sheet lying on its face, a halo
// behind it, a burst of sparks, sparkles circling it and the gadget's signature
// particles (steam, notes, sparks, flashes). Everything lives in the gadget's
// local space, so turning the gadget turns the celebration with it.

import { THREE } from './stage';
import type { DeviceDef } from '../content/device';

/** How far (device units) the working overlay may paint past the gadget's edge. */
const MARGIN = 170;

type Kind = 'spark' | 'star' | 'steam' | 'note';

interface Bit {
  s: THREE.Sprite;
  origin: THREE.Vector3;
  vel: THREE.Vector3;
  age: number;
  life: number;
  size: number;
  kind: Kind;
  g: number;
  spin: number;
}

function tex(size: number, paint: (c: CanvasRenderingContext2D, s: number) => void): THREE.CanvasTexture {
  const cv = document.createElement('canvas');
  cv.width = cv.height = size;
  paint(cv.getContext('2d')!, size);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function glow(c: CanvasRenderingContext2D, s: number, col: string): void {
  const g = c.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  g.addColorStop(0, col); g.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = g;
  c.fillRect(0, 0, s, s);
}

function starShape(c: CanvasRenderingContext2D, s: number): void {
  const r = s / 2;
  c.translate(r, r);
  c.fillStyle = '#ffffff';
  c.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2, rr = i % 2 ? r * 0.18 : r * 0.95;
    c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  c.closePath();
  c.fill();
}

export class DoneFx {
  root = new THREE.Group();
  private dev: DeviceDef;
  private sheet: THREE.Mesh;
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private sheetTex: THREE.CanvasTexture;
  private px: number;
  private halo: THREE.Sprite;
  private orbit: THREE.Sprite[] = [];
  private bits: Bit[] = [];
  private spare: THREE.Sprite[] = [];
  private tx: Record<Kind, THREE.Texture>;
  private last = -1;
  private spawn = 0;
  private burst = false;

  constructor(dev: DeviceDef) {
    this.dev = dev;
    const w = dev.w + MARGIN * 2, h = dev.h + MARGIN * 2;
    this.px = Math.min(1, 640 / Math.max(w, h));
    this.canvas = document.createElement('canvas');
    this.canvas.width = Math.round(w * this.px);
    this.canvas.height = Math.round(h * this.px);
    this.ctx = this.canvas.getContext('2d')!;
    this.sheetTex = new THREE.CanvasTexture(this.canvas);
    this.sheetTex.colorSpace = THREE.SRGBColorSpace;
    this.sheetTex.generateMipmaps = false;
    this.sheetTex.minFilter = THREE.LinearFilter;
    this.sheet = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ map: this.sheetTex, transparent: true, depthWrite: false, toneMapped: false }),
    );
    // lying on the face: canvas top = the gadget's top edge (device y up the screen)
    this.sheet.rotation.x = -Math.PI / 2;
    this.sheet.renderOrder = 3;
    this.root.add(this.sheet);

    this.tx = {
      spark: tex(32, (c, s) => glow(c, s, 'rgba(255,255,255,1)')),
      star: tex(64, (c, s) => starShape(c, s)),
      steam: tex(64, (c, s) => {
        // Soft, overlapping curls instead of a solid round puff.
        c.translate(s * 0.12, s * 0.3);
        glow(c, s * 0.62, 'rgba(255,255,255,0.48)');
        c.translate(s * 0.16, -s * 0.24);
        glow(c, s * 0.67, 'rgba(255,255,255,0.32)');
      }),
      note: tex(64, (c, s) => {
        c.fillStyle = '#ffffff';
        c.font = `bold ${s * 0.8}px sans-serif`;
        c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillText('♪', s / 2, s / 2);
      }),
    };
    const haloTex = tex(128, (c, s) => {
      const g = c.createRadialGradient(s / 2, s / 2, s * 0.12, s / 2, s / 2, s / 2);
      g.addColorStop(0, 'rgba(255,240,200,0.9)'); g.addColorStop(1, 'rgba(255,240,200,0)');
      c.fillStyle = g;
      c.fillRect(0, 0, s, s);
    });
    // behind the gadget: the body hides its middle, the glow spills round the edges
    this.halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
    this.root.add(this.halo);
    for (let i = 0; i < 5; i++) {
      const s = new THREE.Sprite(this.mat('star', '#ffffff'));
      this.orbit.push(s);
      this.root.add(s);
    }
    this.root.visible = false;
  }

  private mat(kind: Kind, color: string): THREE.SpriteMaterial {
    return new THREE.SpriteMaterial({
      map: this.tx[kind], color: new THREE.Color(color), transparent: true, depthWrite: false, toneMapped: false,
      blending: kind === 'note' ? THREE.NormalBlending : THREE.AdditiveBlending,
    });
  }

  private add(kind: Kind, color: string, pos: THREE.Vector3, vel: THREE.Vector3, life: number, size: number, g = 0): void {
    const s = this.spare.pop() ?? new THREE.Sprite(this.mat(kind, color));
    s.material.color.set(color);
    s.material.map = this.tx[kind];
    s.material.blending = kind === 'note' ? THREE.NormalBlending : THREE.AdditiveBlending;
    s.material.rotation = 0;
    s.position.copy(pos);
    s.scale.setScalar(size);
    this.root.add(s);
    this.bits.push({ s, origin: pos, vel, age: 0, life, size, kind, g, spin: (Math.random() - 0.5) * 4 });
  }

  /**
   * One frame. `on`: the gadget is switched on (the done step); `power` 0..1 eases
   * it in; `top`: height of the front face in the gadget's inner space.
   */
  update(on: boolean, power: number, time: number, top: number): void {
    const dt = this.last < 0 ? 0 : Math.min(0.05, Math.max(0, time - this.last));
    this.last = time;
    if (!on || power <= 0) {
      this.root.visible = false;
      if (this.burst) this.clear();
      return;
    }
    this.root.visible = true;
    const d = this.dev;
    const R = Math.max(d.w, d.h);

    // Quantise the update time to avoid the 20/30 Hz alternation on a
    // 60 Hz panel caused by rounding at the exact 1/30 s boundary.
    if (Math.floor(time * 30) !== Math.floor(this.painted * 30)) this.paint(time, power);
    const fx = d.workFx;
    const height = fx?.height ?? top + 0.8;
    this.sheet.position.set(0, height, 0);

    // Keep the centre clear so the repaired object is still easy to inspect.
    this.halo.position.set(0, 0, 0);
    this.halo.scale.setScalar(R * (1.28 + 0.025 * Math.sin(time * 2)));
    this.halo.material.opacity = 0.2 * power;
    this.orbit.forEach((s, i) => {
      const a = time * 0.28 + (i / this.orbit.length) * Math.PI * 2;
      const pulse = (0.5 + 0.5 * Math.sin(time * 3.5 + i * 2.4)) ** 2;
      s.position.set(Math.cos(a) * (d.w * 0.52 + 14), top * 0.65, Math.sin(a) * (d.h * 0.53 + 18));
      s.scale.setScalar(5 + 9 * pulse);
      s.material.rotation = a * 0.4;
      s.material.opacity = 0.8 * pulse * power;
    });

    if (!this.burst) {
      this.burst = true;
      // Tiny reflections along the edge, leaving room for the working detail.
      const colors = ['#fffaf3', '#ffeab6', '#d7f6ff'];
      for (let i = 0; i < 16; i++) {
        const a = (i + Math.random() * 0.6) * Math.PI / 8;
        const dx = Math.cos(a), dz = Math.sin(a);
        const origin = new THREE.Vector3(dx * d.w * 0.35, top, dz * d.h * 0.35);
        const speed = 100 + Math.random() * 70;
        const vel = new THREE.Vector3(dx * speed, 75 + Math.random() * 95, dz * speed);
        this.add(i % 3 ? 'spark' : 'star', colors[i % 3], origin, vel, 0.75 + Math.random() * 0.4, i % 3 ? 8 : 14, -215);
      }
    }

    // The camera and flashlight already paint a bloom at their optical axis.
    // Side outlets emit in their own plane, not from the top of the housing.
    if (fx && fx.kind !== 'flash') {
      const air = fx.height !== undefined;
      const steam = fx.kind === 'steam';
      const note = fx.kind === 'note';
      this.spawn += dt * (steam ? 10 : note ? 3.2 : 4) * power;
      while (this.spawn >= 1) {
        this.spawn--;
        const speed = air ? 126 : note ? 44 : 58;
        const dir = fx.dir + (Math.random() - 0.5) * (air ? 0.28 : 0.85);
        const vel = new THREE.Vector3(Math.cos(dir) * speed, air ? 8 : 30 + Math.random() * 30, Math.sin(dir) * speed);
        this.add(fx.kind, fx.color, new THREE.Vector3(fx.x, height, fx.y), vel, air ? 0.82 : 1.25,
          note ? 23 : steam ? 24 : 9, steam ? 26 : note ? 0 : -56);
      }
    }

    for (let i = this.bits.length - 1; i >= 0; i--) {
      const b = this.bits[i];
      b.age += dt;
      const k = b.age / b.life;
      if (k >= 1) {
        b.s.removeFromParent();
        this.spare.push(b.s);
        this.bits.splice(i, 1);
        continue;
      }
      const steam = b.kind === 'steam', note = b.kind === 'note';
      const envelope = Math.sin(k * Math.PI);
      const travel = -Math.expm1(-0.6 * b.age) / 0.6;
      b.s.position.copy(b.origin).addScaledVector(b.vel, travel);
      b.s.position.y += b.g * b.age * b.age / 2;
      if (steam || note) b.s.position.x += envelope * Math.sin(k * 5 + b.spin) * (note ? 10 : 4);
      const m = b.s.material;
      m.opacity = envelope * power * (steam ? 0.56 : 1);
      m.rotation = note ? Math.sin(k * 5 + b.spin) * 0.3 : b.spin * b.age;
      const grow = steam ? 0.72 + k * 2 : note ? 1 + envelope * 0.18 : 1 - k * 0.5;
      b.s.scale.setScalar(b.size * grow);
    }
  }

  private painted = -1;

  private paint(time: number, power: number): void {
    this.painted = time;
    const c = this.ctx;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, this.canvas.width, this.canvas.height);
    c.setTransform(this.px, 0, 0, this.px, this.canvas.width / 2, this.canvas.height / 2);
    this.dev.working(c, time, power);
    this.sheetTex.needsUpdate = true;
  }

  clear(): void {
    for (const b of this.bits) { b.s.removeFromParent(); (b.s.material as THREE.SpriteMaterial).dispose(); }
    for (const s of this.spare) s.material.dispose();
    this.spare.length = 0;
    this.bits = [];
    this.painted = -1;
    this.burst = false;
    this.spawn = 0;
  }

  dispose(): void {
    this.clear();
    for (const t of Object.values(this.tx)) t.dispose();
    this.sheetTex.dispose();
    for (const s of this.orbit) (s.material as THREE.SpriteMaterial).dispose();
    const hm = this.halo.material as THREE.SpriteMaterial;
    hm.map?.dispose();
    hm.dispose();
    (this.sheet.material as THREE.MeshBasicMaterial).dispose();
    this.sheet.geometry.dispose();
    this.root.removeFromParent();
  }
}
