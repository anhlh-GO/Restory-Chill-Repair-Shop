import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { THREE } from './stage';
import { std } from './models';

export type Wand = 'foamer' | 'mister' | 'dryer' | 'blower' | 'hose' | 'iron';
// The working point of each model is the origin. Local X runs down the barrel.
export function handTool(kind: Wand) {
  const group = new THREE.Group();
  const steel = std(0xd6e0e6, 'metal', { roughness: 0.27 }),
    rubber = std(0x25303b, 'rubber'),
    white = std(0xfff5db);
  const accent = std(
    { foamer: 0xf3438b, mister: 0x08a4ea, blower: 0x496d97, dryer: 0xe96e58, hose: 0x309fca, iron: 0x42a88e }[kind],
    'plastic',
    { roughness: 0.24 },
  );
  const brass = std(0xe0a35a, 'metal');
  function put(geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number) {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    group.add(mesh);
    return mesh;
  }
  function tube(x: number, length: number, r: number, r2: number, mat: THREE.Material) {
    return put(new THREE.CylinderGeometry(r2, r, length, 24).rotateZ(-Math.PI / 2), mat, x + length / 2, 0, 0);
  }
  function block(x: number, y: number, z: number, w: number, h: number, d: number, mat: THREE.Material, angle = 0) {
    const mesh = put(new RoundedBoxGeometry(w, h, d, 3, Math.min(4, w / 2, h / 2, d / 2)), mat, x, y, z);
    mesh.rotation.y = angle;
    return mesh;
  }
  if (kind === 'iron') {
    tube(0, 17, 0.4, 3.7, brass);
    tube(17, 32, 3.7, 5, steel);
    for (let i = 0; i < 5; i++) tube(29 + i * 3, 1, 5, 5, rubber);
    tube(48, 7, 8, 10, brass);
    tube(55, 45, 11, 10, rubber);
    for (let i = 0; i < 7; i++) tube(59 + i * 5, 2, 11.3, 11.3, accent);
    tube(100, 40, 10, 8, accent);
    tube(140, 12, 7, 4, rubber);
    block(116, 9, 0, 19, 3, 7, rubber);
    block(115, 10.6, 0, 12, 1, 3, white);
  } else if (kind === 'blower') {
    tube(0, 30, 2.5, 6, steel);
    tube(27, 10, 7, 9, brass);
    put(new THREE.SphereGeometry(21, 32, 20), accent, 58, 0, 0).scale.x = 1.28;
    for (let i = -2; i <= 2; i++) tube(57 + i * 5, 2, 21.5 - i * i * 0.86, 21.5 - i * i * 0.86, rubber);
    tube(83, 5, 5, 4, steel);
  } else if (kind === 'foamer' || kind === 'mister') {
    tube(0, 10, 5, 6, rubber);
    tube(5, 4, 6, 6, steel);
    block(26, 0, 0, 36, 15, 15, accent);
    block(17, -1, 15, 6, 7, 22, white, 0.39).name = 'trigger';
    block(36, 0, 12, 15, 14, 19, accent, -0.14);
    const foam=kind==='foamer';
    const profile=foam
      ? [[0,0],[10,0],[10,14],[19,19],[24,26],[25,37],[23,47],[18,53],[14,55],[0,55]]
      : [[0,0],[9,0],[9,14],[13,20],[15,26],[15,54],[14,57],[11,59],[0,59]];
    const bottle=new THREE.LatheGeometry(profile.map(([r,h])=>new THREE.Vector2(r,h)),32);
    put(bottle.rotateX(Math.PI/2),foam?std(0xffcddd):std(0x9ae5ff),38,0,18);
    put(new THREE.CylinderGeometry(11,11,6,24).rotateX(Math.PI/2),steel,38,0,23);
    if(foam){
      tube(0,7,9,8,accent);
      put(new THREE.CylinderGeometry(25.2,24.2,16,32).rotateX(Math.PI/2),accent,38,0,53);
      for(const [x,z,r] of [[-5,56,5],[5,51,4],[-4,47,2.4]])
        put(new THREE.SphereGeometry(r,16,10),white,38+x,24.5,z).scale.y=.42;
    }else{
      block(38,15,56,17,2,21,white);
      put(new THREE.SphereGeometry(5,18,12),accent,38,16,58).scale.y=.35;
      put(new THREE.ConeGeometry(4.8,8,20).rotateX(-Math.PI/2),accent,38,16,52).scale.y=.35;
      put(new THREE.CylinderGeometry(15.4,15.4,5,24).rotateX(Math.PI/2),accent,38,0,71);
    }
  } else {
    const heat = kind === 'dryer';
    tube(0, 21, heat ? 11 : 4, heat ? 16 : 9, heat ? rubber : steel);
    tube(17, 5, heat ? 16 : 10, heat ? 16 : 11, brass);
    tube(22, 38, heat ? 16 : 11, heat ? 21 : 15, accent);
    tube(60, 6, heat ? 20 : 14, heat ? 18 : 12, steel);
    tube(66, 3, heat ? 17 : 11, heat ? 16 : 10, rubber);
    for (let i = 0; i < 5; i++) block(40 + i * 3, heat ? 19 : 13, 0, 1.4, 2, 10, rubber);
    block(48, 0, 29, 17, 18, 40, accent, -0.23);
    block(40, 9, 29, 8, 3, 12, rubber, -0.23).name = 'trigger';
    block(52, 0, 49, 17, 18, 8, rubber, -0.23);
    if (!heat) {
      const bend = new THREE.CatmullRomCurve3(
        [
          [53, 0, 49],
          [60, 0, 67],
          [80, 0, 73],
          [94, 0, 65],
        ].map(([x, y, z]) => new THREE.Vector3(x, y, z)),
      );
      put(new THREE.TubeGeometry(bend, 14, 4, 10, false), rubber, 0, 0, 0);
    }
  }
  return group;
}
