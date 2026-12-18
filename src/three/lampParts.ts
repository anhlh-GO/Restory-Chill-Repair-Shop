import * as THREE from 'three';
import type { Surface } from './volume';
import type { PartDef } from '../content/device';

type Lamp = NonNullable<PartDef['lampMesh']>;
type Finish = (color: number, kind: string) => THREE.MeshStandardMaterial;
type Bounds = { x0: number; x1: number; y0: number; y1: number };

export function buildLampPart(
  root: THREE.Group,
  part: Lamp,
  finish: Finish,
  enamel: THREE.MeshStandardMaterial,
  bb: Bounds,
): { face: THREE.Mesh; surface: Surface; light?: THREE.MeshStandardMaterial } {
  const { kind, radius, profile } = part;
  const brass = finish(0xe3a353, 'metal');
  brass.metalness = 0.72;
  brass.roughness = 0.28;
  function add(geometry: THREE.BufferGeometry, mat: THREE.MeshStandardMaterial, z = 0) {
    const obj = new THREE.Mesh(geometry, mat);
    obj.position.set(0, radius, z);
    obj.castShadow = obj.receiveShadow = true;
    root.add(obj);
    return obj;
  }
  function bead(z: number, r: number, width: number, mat = brass) {
    add(new THREE.TorusGeometry(r, width, 10, r > 40 ? 120 : 56), mat, z);
  }
  function cap(z: number, r: number, mat: THREE.MeshStandardMaterial, back = false) {
    const disk = add(new THREE.CircleGeometry(r, 64), mat, z);
    if (back) disk.rotation.y = Math.PI;
  }
  const shade = kind === 'shade';
  const glass = shade || kind === 'bulb';
  const material = kind === 'socket' ? brass : enamel;
  const geo = new THREE.LatheGeometry(
    profile.map(([z, r]) => new THREE.Vector2(r, z)),
    shade ? 144 : 64,
  );
  const { position, uv } = geo.attributes;
  if (shade) {
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i),
        z = position.getZ(i);
      const k = 1 - (0.017 * (1 - Math.cos(24 * Math.atan2(x, z))) * Math.hypot(x, z)) / radius;
      position.setXYZ(i, x * k, position.getY(i), z * k);
    }
    geo.computeVertexNormals();
  }
  geo.rotateX(Math.PI / 2);
  // Face paint and cleaning strokes use the same planar coordinates as the ray hit.
  for (let i = 0; i < position.count; i++)
    uv.setXY(i, (position.getX(i) - bb.x0) / (bb.x1 - bb.x0), (bb.y1 - position.getZ(i)) / (bb.y1 - bb.y0));
  const face = add(geo, material);
  if (glass) {
    material.color.setHex(0xffffff);
    material.metalness = 0.03;
    material.roughness = 0.31;
    material.emissive.setHex(0xffb657);
    material.emissiveIntensity = 0;
  }
  if (shade) {
    const inside = finish(0xffe3b0, 'plastic');
    inside.side = THREE.DoubleSide;
    const liner = new THREE.LatheGeometry(
      profile.map(([z, r]) => new THREE.Vector2(r * 0.94, z * 0.96)),
      96,
    );
    liner.rotateX(Math.PI / 2);
    add(liner, inside);
    add(new THREE.RingGeometry(20, 77, 96), inside, 43);
    bead(43, 76, 2.3);
    bead(43, 20, 1.3);
    bead(39, 80, 1);
  } else if (kind === 'bulb') {
    for (let z = 15; z < 30; z += 3) bead(z, 10, 1.55);
    cap(32, 7, brass);
  } else if (kind === 'socket') {
    const dark = finish(0x402520, 'plastic');
    cap(-17, 16, dark, true);
    cap(17, 16, brass);
    bead(-16, 16, 1.7);
    bead(12, 19, 1);
    for (let z = -8; z <= 7; z += 3) bead(z, 16, 0.85, dark);
  } else {
    material.roughness = 0.48;
    material.metalness = 0.03;
    cap(-32, 20, brass, true);
    cap(32, 36, brass);
    bead(-29, 20, 1.7);
    bead(-23, 17, 1);
    bead(26, 34, 1.8);
  }
  // Project tool guides and foam onto the curved front, not the bounding box.
  const surface: Surface = {
    thick: radius * 2,
    heightAt(x, z) {
      const i = profile.findIndex(([y]) => y >= z);
      if (i < 0 || z < profile[0][0]) return 0;
      const [y0, r0] = profile[Math.max(0, i - 1)];
      const [y1, r1] = profile[i];
      const outer = i ? r0 + ((r1 - r0) * (z - y0)) / (y1 - y0) : r0;
      if (Math.abs(x) > outer) return 0;
      let r = outer;
      if (shade && outer > 0) {
        const angle = Math.acos(x / outer);
        r *= 1 - (0.017 * (1 - Math.cos(24 * angle)) * outer) / radius;
      }
      return radius + Math.sqrt(Math.max(0, r * r - x * x));
    },
  };
  return { face, surface, light: glass ? material : undefined };
}
