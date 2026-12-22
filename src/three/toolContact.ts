import * as THREE from 'three';

// Sweep the tool toward the camera. In this sheared tool space its working
// face stays horizontal and every point travels straight up, even on a bevel.
export class ToolContact {
  private inverse = new THREE.Matrix4();
  private transform = new THREE.Matrix4();
  private direction = new THREE.Vector3();
  private footprint = new THREE.Box3();
  private projected = new THREE.Box3();
  private vertices = new Float32Array(0);
  private surface = 0;

  // World distance along the sight line. A positive result moves the tool
  // out of solid material without changing the screen location of its tip.
  clearance(tool: THREE.Group, bounds: THREE.Box3, part: THREE.Group, eye: THREE.Vector3) {
    tool.updateMatrix();
    const inv = this.inverse.copy(tool.matrix).invert();
    const dir = this.direction.copy(eye).applyMatrix3(this.linear.setFromMatrix4(inv));
    if (dir.y < 1e-5) return 0;
    const sx = -dir.x / dir.y, sz = -dir.z / dir.y;
    const foot = this.footprint.copy(bounds);
    foot.min.x += Math.min(bounds.min.y*sx, bounds.max.y*sx);
    foot.max.x += Math.max(bounds.min.y*sx, bounds.max.y*sx);
    foot.min.z += Math.min(bounds.min.y*sz, bounds.max.y*sz);
    foot.max.z += Math.max(bounds.min.y*sz, bounds.max.y*sz);
    this.surface = foot.min.y;
    inv.premultiply(this.transform.makeShear(0, 0, sx, sz, 0, 0));
    part.traverseVisible(this.checkMesh);
    return (this.surface - foot.min.y) / dir.y;
  }

  private linear = new THREE.Matrix3();
  private checkMesh = (child: THREE.Object3D) => {
    if (!(child instanceof THREE.Mesh)) return;
    const mat = this.transform.multiplyMatrices(this.inverse, child.matrixWorld);
    const geo = child.geometry;
    const instanced = child instanceof THREE.InstancedMesh;
    const shape = instanced ? child : geo;
    if (!shape.boundingBox) shape.computeBoundingBox();
    const box = this.projected.copy(shape.boundingBox!).applyMatrix4(mat);
    const {min, max} = this.footprint;
    if (box.max.y <= this.surface || box.max.x < min.x || box.min.x > max.x ||
        box.max.z < min.z || box.min.z > max.z) return;
    if (instanced) { this.surface = box.max.y; return; }

    const pos = geo.getAttribute('position'), index = geo.index;
    if (this.vertices.length < pos.count*3) this.vertices = new Float32Array(pos.count*3);
    const v = this.vertices, e = mat.elements;
    for (let i=0, j=0; i<pos.count; i++, j+=3) {
      const x=pos.getX(i), y=pos.getY(i), z=pos.getZ(i);
      v[j]   = e[0]*x + e[4]*y + e[8]*z + e[12];
      v[j+1] = e[1]*x + e[5]*y + e[9]*z + e[13];
      v[j+2] = e[2]*x + e[6]*y + e[10]*z + e[14];
    }
    const count = index?.count ?? pos.count;
    for (let i=0; i+2<count; i+=3) {
      const a=index ? index.getX(i)*3 : i*3;
      const b=index ? index.getX(i+1)*3 : a+3;
      const c=index ? index.getX(i+2)*3 : a+6;
      const top=Math.max(v[a+1],v[b+1],v[c+1]);
      if (top <= this.surface || Math.max(v[a],v[b],v[c]) < min.x ||
          Math.min(v[a],v[b],v[c]) > max.x || Math.max(v[a+2],v[b+2],v[c+2]) < min.z ||
          Math.min(v[a+2],v[b+2],v[c+2]) > max.z) continue;
      // A long triangle on a ramp may extend far beyond the pad. Cap its
      // support by the highest point of its plane over the footprint.
      const dx=v[b]-v[a], dz=v[b+2]-v[a+2], dy=v[b+1]-v[a+1];
      const ex=v[c]-v[a], ez=v[c+2]-v[a+2], ey=v[c+1]-v[a+1];
      const det=dx*ez-ex*dz;
      let h=top;
      if (Math.abs(det)>1e-6) {
        const u=(dy*ez-ey*dz)/det, w=(dx*ey-ex*dy)/det;
        h=Math.min(top,v[a+1]+u*((u>0?max.x:min.x)-v[a])+w*((w>0?max.z:min.z)-v[a+2]));
      }
      this.surface=Math.max(this.surface,h);
    }
  };
}
