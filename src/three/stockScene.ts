import { driverByName } from '../content/drivers';
import { THREE, disposeObject, initStage, resizeStage, renderStockView } from './stage';
import { shopFurniture, stockModel, wickerBasket } from './stockModels';

type Pose = { x: number; y: number; z: number; size: number; pitch: number; yaw: number; roll: number };
type Movement = { from: Pose; start: number; ms: number; arc: number };
type Item = { mesh: THREE.Group; pose: Pose; target: Pose; move?: Movement };
const pitch = 0.79;
const zero: Pose = { x: 0, y: 0, z: 0, size: 1, pitch: 0, yaw: 0, roll: 0 };
const mix = THREE.MathUtils.lerp;

// World units are percent of the sheet width. An orthographic, tilted basket
// keeps touch coordinates exact even while the viewport changes aspect.
export function packing(index: number, total: number, checkout: boolean, aspect: number) {
  const width = Math.min(checkout ? 66 : 40, aspect * (checkout ? 39 : 26));
  const centerX = checkout ? 50 : 41,
    centerY = checkout ? 72.6 : 79.5;
  const back = total > 3 ? Math.ceil(total / 2) : total;
  const near = index >= back,
    count = near ? total - back : back;
  const col = near ? index - back : index;
  const spacing = Math.min(28, 72 / count);
  const x = (col - (count - 1) * 0.5) * spacing + (total > 3 ? (near ? 1 : -1) : 0);
  const z = total <= 3 ? -3 : near ? 6 : -8;
  const y = total <= 3 ? -6 : near ? -2 : 1.2;
  const scale = width / 100;
  return {
    width,
    centerX,
    centerY,
    pose: {
      x: centerX + x * scale,
      y: centerY * aspect + (Math.sin(pitch) * z - Math.cos(pitch) * y) * scale,
      z: (Math.cos(pitch) * z + Math.sin(pitch) * y) * scale,
      size: Math.min(spacing * 1.09, 26) * scale,
      pitch: pitch + 0.07 * ((index % 3) - 1),
      yaw: (((index * 7) % 5) - 2) * 0.15,
      roll: (((index * 11) % 7) - 3) * 0.039,
    },
  };
}
export class StockScene {
  private scene = new THREE.Scene();
  private key = new THREE.DirectionalLight(0xffebc8, 2.3);
  private lens = new THREE.OrthographicCamera(0, 100, 0, -180, 0.1, 400);
  private basket = wickerBasket();
  private furniture?: THREE.Group;
  private items: Item[] = [];
  private canvas = document.createElement('canvas');
  private ctx = this.canvas.getContext('2d')!;
  private aspect = 1.8;
  private frame = 0;
  private observer?: ResizeObserver;
  private reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  private ray = new THREE.Raycaster();
  private handles: HTMLElement[] = [];
  static open(
    el: HTMLElement,
    labels: string[],
    anchors: HTMLElement[],
    order: number[],
    placed: Set<number>,
    checkout: boolean,
    units: number,
  ) {
    if (!initStage()) return;
    return new StockScene(el, labels, anchors, order, placed, checkout, units);
  }
  private constructor(
    private el: HTMLElement,
    private labels: string[],
    private anchors: HTMLElement[],
    private order: number[],
    private placed: Set<number>,
    private checkout: boolean,
    private units: number,
  ) {
    this.canvas.className = 'stock-scene';
    this.canvas.setAttribute('aria-hidden', 'true');
    el.append(this.canvas);
    this.lens.position.z = 180;
    this.lens.updateMatrixWorld();
    const key = this.key;
    key.castShadow = true;
    key.shadow.mapSize.set(512, 512);
    key.shadow.normalBias = 0.12;
    key.shadow.bias = -0.0005;
    this.scene.add(this.basket, key, key.target, new THREE.HemisphereLight(0xfff8ed, 0x865545, 1.1));
    this.basket.rotation.x = pitch;
    const prototypes = new Map<string, THREE.Group>();
    for (const label of labels) {
      let model = prototypes.get(label);
      if (!model) {
        model = stockModel(label);
        const bounds = new THREE.Box3().setFromObject(model).getSize(new THREE.Vector3());
        model.scale.setScalar(1 / Math.max(bounds.x, bounds.z, bounds.y));
        prototypes.set(label, model);
      }
      const mesh = new THREE.Group();
      mesh.add(model.clone());
      this.scene.add(mesh);
      this.items.push({ mesh, pose: { ...zero }, target: { ...zero } });
    }
    this.scene.traverse((o) => {
      if (o instanceof THREE.Mesh) o.castShadow = o.receiveShadow = true;
    });
    if (!checkout) {
      this.furniture = shopFurniture();
      this.scene.add(this.furniture);
    }
    this.layout();
    if (typeof ResizeObserver !== 'undefined') {
      this.observer = new ResizeObserver(() => this.layout());
      this.observer.observe(el);
    }
    el.addEventListener('animationend', this.realign);
  }
  private realign = (ev: AnimationEvent) => {
    if (ev.animationName === 'stock-enter' && !this.order.length) this.layout();
  };
  bind(handles: HTMLElement[]) {
    this.handles = handles;
    this.layout();
  }
  private destination(i: number): Pose {
    const seat = this.order.indexOf(i);
    const label = this.labels[i],
      tool = driverByName(label);
    const upright = ['Dầu lò xo', 'Gel vệ sinh', 'Thiếc hàn', 'Ruy băng trái', 'Núm chỉnh'].includes(label);
    const flat = ['Gioăng cao su', 'Dây điện', 'Lá màn trập', 'Phim bảo vệ', 'Đệm phím', 'Cáp dẹt'].includes(
      label,
    );
    if (seat !== -1 && !this.placed.has(i)) {
      const p = packing(seat, this.units, this.checkout, this.aspect).pose;
      // Pack by insertion order. Cylinders tip onto their sides, flatter
      // parts overlap at alternating angles. Keep these poses at checkout.
      const lean = seat % 2 ? 1 : -1;
      p.yaw += lean * 0.27;
      p.roll += lean * (upright ? 0.94 : 0.34);
      p.pitch += upright ? -0.34 : flat ? 0.35 : 0.17;
      if (tool) {
        p.pitch = 0.42;
        p.roll = 1.14;
        p.size *= 1.16;
      }
      return p;
    }
    const r = this.el.getBoundingClientRect(),
      a = this.anchors[i].getBoundingClientRect();
    const u = 100 / r.width;
    return {
      x: (a.left + a.width / 2 - r.left) * u,
      y: (a.top + a.height / 2 - r.top) * u,
      z: 0,
      size:
        tool && !this.checkout
          ? Math.min(a.width * 1.55, a.height * 0.91) * u * tool.length
          : Math.min(a.width * 0.93, a.height * 0.94) * u * (this.checkout ? 1 : 0.91),
      pitch: tool ? 0.05 : this.checkout ? 1.03 : upright ? 0.29 : flat ? 0.88 : 0.57,
      yaw: this.checkout ? -0.34 : -0.17 + ((i % 3) - 1) * 0.09,
      roll: tool ? (this.checkout ? 1.17 : 0) : this.checkout ? -0.16 : 0,
    };
  }

  private layout() {
    const r = this.el.getBoundingClientRect();
    if (!r.width || !r.height) return;
    this.aspect = r.height / r.width;
    if (this.furniture) this.furniture.scale.y = this.aspect / 1.8;
    this.lens.bottom = -this.aspect * 100;
    this.lens.updateProjectionMatrix();
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    resizeStage(r.width, r.height, ratio);
    this.canvas.width = Math.round(r.width * ratio);
    this.canvas.height = Math.round(r.height * ratio);
    const { width, centerX, centerY } = packing(0, 1, this.checkout, this.aspect);
    this.basket.position.set(centerX, -centerY * this.aspect, 0);
    this.basket.scale.setScalar(width / 100);
    // Only the basket needs contact shadows. Keep the light volume tight
    // so the weave stays crisp without allocating a full-screen shadow map.
    this.key.target.position.copy(this.basket.position);
    this.key.position.copy(this.basket.position).add(new THREE.Vector3(-45, 95, 95));
    const half = width * 0.64;
    Object.assign(this.key.shadow.camera, {
      left: -half,
      right: half,
      top: half,
      bottom: -half,
      near: 60,
      far: 220,
    });
    this.key.shadow.camera.updateProjectionMatrix();
    this.items.forEach((item, i) => {
      item.target = this.destination(i);
      item.pose = { ...item.target };
      item.move = undefined;
      const handle = this.handles[i];
      if (handle && !this.placed.has(i)) {
        const { x, y, z, size } = item.pose;
        handle.style.left = x - size / 2 + '%';
        handle.style.top = (y - size / 2) / this.aspect + '%';
        handle.style.width = size + '%';
        handle.style.height = size / this.aspect + '%';
        handle.style.zIndex = String(Math.round(z + 25));
      }
    });
    this.schedule();
  }
  private schedule() {
    if (!this.frame) this.frame = requestAnimationFrame(this.draw);
  }
  private draw = (now: number) => {
    this.frame = 0;
    if (!this.el.isConnected) return;
    for (const item of this.items) {
      const m = item.move;
      if (m) {
        const f = THREE.MathUtils.clamp((now - m.start) / m.ms, 0, 1);
        const fly = Math.min(1, f / 0.8),
          k = fly * fly * (3 - 2 * fly);
        const lift = Math.sin(fly * Math.PI),
          bounce = Math.sin(Math.max(0, f - 0.8) * 5 * Math.PI);

        for (const key of Object.keys(zero) as (keyof Pose)[])
          item.pose[key] = mix(m.from[key], item.target[key], k);
        item.pose.y -= lift * m.arc + bounce * 0.75;
        item.pose.z += lift * 32;
        item.pose.yaw += lift * 0.5;
        item.pose.roll += lift * 0.17 + bounce * 0.055;
        item.pose.size *= 1 + lift * 0.16;
        if (f < 1) this.schedule();
        else item.move = undefined;
      }
      const p = item.pose;
      item.mesh.position.set(p.x, -p.y, p.z);
      item.mesh.rotation.set(p.pitch, p.yaw, p.roll);
      item.mesh.scale.setScalar(p.size);
    }
    const src = renderStockView(this.scene, this.lens);
    if (!src) return;
    const w = this.canvas.width,
      h = this.canvas.height;
    this.ctx.clearRect(0, 0, w, h);
    this.ctx.drawImage(src, 0, 0, w, h);
  };
  settle(i: number, collect = false) {
    const item = this.items[i];
    item.target = this.destination(i);
    if (this.reduced) {
      item.pose = { ...item.target };
      item.move = undefined;
    } else
      item.move = {
        from: { ...item.pose },
        ms: collect ? 455 : 260,
        start: performance.now(),
        arc: collect ? 9 : 4,
      };
    this.schedule();
  }
  drag(i: number, x: number, y: number) {
    const item = this.items[i];
    item.move = undefined;
    item.pose = {
      ...item.target,
      x,
      y: y * this.aspect,
      z: 58,
      size: Math.max(16, item.target.size * 1.2),
      pitch: driverByName(this.labels[i]) ? 0.24 : 0.83,
      yaw: 0.43,
      roll: -0.38,
    };
    this.schedule();
  }
  // First visible mesh wins. A padded target also allows fingers to grab
  // thin objects (a gasket, a cotton swab) through their empty centre.
  pick(x: number, y: number) {
    this.ray.setFromCamera(new THREE.Vector2(x / 50 - 1, 1 - y / 50), this.lens);
    const pool = this.items.filter((_, i) => !this.placed.has(i));
    const hit = this.ray.intersectObjects([...pool.map((it) => it.mesh), this.basket], true)[0];
    if (hit) {
      let root = hit.object;
      while (root.parent && root.parent !== this.scene) root = root.parent;
      if (root !== this.basket) return this.items.findIndex((it) => it.mesh === root);
    }
    let best = -1,
      distance = Infinity;
    this.items.forEach(({ pose }, i) => {
      if (this.placed.has(i)) return;
      const dist = Math.hypot(x - pose.x, y * this.aspect - pose.y);
      if (dist < Math.max(5.5, pose.size * 0.56) && dist < distance) {
        best = i;
        distance = dist;
      }
    });
    return best;
  }
  dispose() {
    cancelAnimationFrame(this.frame);
    this.observer?.disconnect();
    this.el.removeEventListener('animationend', this.realign);
    this.key.shadow.dispose();
    disposeObject(this.scene);
    this.scene.environment = null;
    this.canvas.remove();
  }
}
