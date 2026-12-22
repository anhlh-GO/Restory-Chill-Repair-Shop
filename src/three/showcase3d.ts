// The collection's showcase: a small separate renderer that builds a repaired
// gadget fully assembled (both faces, rounded underside, screen lit) and
// renders it on a turntable — for shelf thumbnails and the 360° viewer.

import { THREE, lightStudio, disposeObject } from './stage';
import { mountPart } from './mount';
import { PartModel, computeStacks } from './models';
import type { DeviceDef, DrawState } from '../content/device';

let renderer: THREE.WebGLRenderer | null = null;
let failed = false;
let scene: THREE.Scene;
let camera: THREE.PerspectiveCamera;
const models = new Map<string, THREE.Group>();

function init(): boolean {
  if (renderer) return true;
  if (failed) return false;
  try {
    renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
  } catch {
    failed = true;
    return false;
  }
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  scene = new THREE.Scene();
  lightStudio(scene, renderer);
  const key = new THREE.DirectionalLight(0xfff1e1, 2);
  key.position.set(3.5, 5, -2);
  scene.add(key);
  camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
  // a little above the front, so the top face and the near side both show
  camera.position.set(0, 2.05, 3.35);
  camera.lookAt(0, 0, 0);
  return true;
}

/** The repaired gadget assembled, centred on the origin and scaled to fit a unit sphere. */
function build(dev: DeviceDef): THREE.Group {
  const work = assemble(dev);
  for (;;) {
    const step = work.next();
    if (step.done) return step.value;
  }
}

/** Lets the page draw and answer touches between two pieces of work. */
const breathe = () => new Promise<void>((done) => {
  if ('requestIdleCallback' in window) requestIdleCallback(() => done(), { timeout: 120 });
  else setTimeout(done, 16);
});

/** build(), one part at a time. */
function* assemble(dev: DeviceDef): Generator<void, THREE.Group> {
  const hit = models.get(dev.id);
  if (hit) {
    models.delete(dev.id);
    models.set(dev.id, hit);
    return hit;
  }
  const stacks = computeStacks(dev);
  const inner = new THREE.Group();
  const two = dev.hasBack;
  for (const def of dev.parts) {
    const st = stacks.get(def.id)!;
    const base = def.z === 0;
    const belly = !two && base ? Math.max(st.thick * 0.3, Math.min(st.thick, def.round ?? st.thick * 0.5)) : 0;
    const m = new PartModel(def, st.thick, two && base, belly);
    const state = (view: 'F' | 'B'): DrawState => ({ view, inDevice: true, time: 0, broken: false, power: 1 });
    if (two && base) m.paint(state('B'), 'B', () => { /* clean */ });
    m.paint(state(two && def.side === 'B' ? 'B' : 'F'), 'F', () => { /* clean */ });
    if (two && def.side === 'B') {
      m.group.position.set(-def.x, -st.elev, def.y);
      m.group.rotation.z = Math.PI;
    } else m.group.position.set(def.x, st.elev, def.y);
    if(def.pitch)m.group.rotation.x=def.pitch;
    mountPart(m.group,def);
    inner.add(m.group);
    yield;
  }
  const box = new THREE.Box3().setFromObject(inner);
  const c = box.getCenter(new THREE.Vector3());
  const r = box.getBoundingSphere(new THREE.Sphere()).radius || 1;
  inner.position.sub(c);
  const g = new THREE.Group();
  g.add(inner);
  g.scale.setScalar(1 / r);
  const span=box.getSize(new THREE.Vector3());
  // Y is the face normal. A full horizontal turn sweeps the X/Y diagonal.
  g.userData.diameter=Math.max(Math.hypot(span.x,span.y),span.z)/r;
  // Shelf pictures already have a 2D cache. Retain only recent 3D viewers.
  if (models.size >= 3) {
    const [id, oldest] = models.entries().next().value!;
    models.delete(id);
    disposeObject(oldest);
  }
  models.set(dev.id, g);
  return g;
}

/**
 * Render `dev` turned by `orient` into a size×size canvas (device pixels).
 * Returns the renderer's canvas — copy it if you need to keep the picture.
 */
export function renderShowcase(dev: DeviceDef, orient: THREE.Quaternion, size: number): HTMLCanvasElement | null {
  if (!init()) return null;
  const r = renderer!;
  const g = build(dev);
  if (r.domElement.width !== size || r.domElement.height !== size) r.setSize(size, size, false);
  for (const ch of [...scene.children]) if (ch.userData.showcase) scene.remove(ch);
  g.userData.showcase = true;
  g.quaternion.copy(orient);
  scene.add(g);
  r.render(scene, camera);
  return r.domElement;
}

/** A still picture of the gadget, three-quarter turned, for the shelf. */
export function showcaseThumb(dev: DeviceDef, size: number): HTMLCanvasElement | null {
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.1, -0.55, 0));
  const src = renderShowcase(dev, q, size);
  if (!src) return null;
  const out = document.createElement('canvas');
  out.width = out.height = size;
  out.getContext('2d')!.drawImage(src, 0, 0);
  return out;
}

/** Turn a showcase orientation by a finger drag (screen px): sideways spins, up/down rolls it over. */
export function spinShowcase(q: THREE.Quaternion, dx: number, dy: number): void {
  const k = 0.012;
  const a = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), dx * k);
  const b = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), dy * k);
  q.premultiply(b).premultiply(a).normalize();
}

/** Front view of the restored object, spinning about its screen-vertical axis. */
export async function turntable(frame:HTMLElement,dev:DeviceDef) {
  // The sticker stays in the frame until the model is ready, and the buttons work meanwhile.
  await new Promise((done)=>setTimeout(done,700));
  if(!frame.isConnected||!init())return;
  const r=renderer!;
  const work=assemble(dev);
  for(;;){
    await breathe();
    if(!frame.isConnected)return;
    const step=work.next();
    if(!step.done)continue;
    await r.compileAsync(step.value,camera,scene);
    if(!frame.isConnected)return;
    break;
  }
  const canvas=document.createElement('canvas');
  const size=384;
  canvas.width=canvas.height=size;
  const ctx=canvas.getContext('2d')!;
  const front=new THREE.OrthographicCamera(-1,1,1,-1,.1,10);
  front.position.set(0,4,0);
  front.up.set(0,0,-1);
  front.lookAt(0,0,0);
  const pose=new THREE.Quaternion();
  const axis=new THREE.Vector3(0,0,1);
  const still=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let last=-1,elapsed=0;
  const draw=(now:number)=>{
    if(!frame.isConnected)return;
    if(!still)requestAnimationFrame(draw);
    if(frame.closest('[inert]')||document.hidden){last=-1;return;}
    if(last>=0 && now-last<32)return;
    if(last>=0)elapsed+=Math.min(80,now-last);
    last=now;
    const model=build(dev);
    front.zoom=1.86/model.userData.diameter;
    front.updateProjectionMatrix();
    pose.setFromAxisAngle(axis,-elapsed*Math.PI/6000);
    if(r.domElement.width!==size)r.setSize(size,size,false);
    for(const ch of [...scene.children])if(ch.userData.showcase&&ch!==model)scene.remove(ch);
    if(model.parent!==scene)scene.add(model);
    model.userData.showcase=true;
    model.quaternion.copy(pose);
    r.render(scene,front);
    ctx.clearRect(0,0,size,size);
    ctx.drawImage(r.domElement,0,0);
    if(!canvas.parentNode)frame.replaceChildren(canvas);
  };
  draw(performance.now());
}

export { THREE };
