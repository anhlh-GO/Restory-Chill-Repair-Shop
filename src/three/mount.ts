import type {PartDef} from '../content/device';
import type {Object3D,Vector3} from 'three';

// Positions, tips and animated parts share the same physical hinge transform.
export function mountAngle(p:PartDef,open=0){
 if(p.joint==='tube')return .73;
 if(p.joint==='optics')return .73-Math.PI/2;
 return (p.joint==='left'?-1:p.joint==='right'?1:0)*(1.22-.93*open);
}
export function mountPoint(v:Vector3,p:PartDef,open=0){
 if(!p.joint)return v;
 const a=mountAngle(p,open),c=Math.cos(a),s=Math.sin(a);
 const optical=p.joint==='optics',cup=p.joint==='left'?-100:p.joint==='right'?100:0;
 const x=v.x-(optical?98:cup),y=v.y;
 v.x=c*x-s*y+(optical?57*Math.cos(.73)-20*Math.sin(.73):cup);
 v.y=s*x+c*y+(optical?57*Math.sin(.73)+20*Math.cos(.73):0);
 return v;
}
export function mountPart(o:Object3D,p:PartDef,open=0){
 if(!p.joint)return;
 mountPoint(o.position,p,open);
 o.rotation.z+=mountAngle(p,open);
}
