import { guideFinger } from '../core/draw';
import type {Game,Board} from './minigames';
import {lang} from '../core/i18n';
import {sfx} from '../core/audio';

export type Calibration='gears'|'phase'|'focus';
const names={
 gears:['Căn dấu bánh răng','Time the gears'],
 phase:['Đồng pha hai loa','Match speaker phase'],
 focus:['Căn tâm chùm sáng','Center the beam']
};
const tau=Math.PI*2;
const mod=(n:number)=>(n%4+4)%4;

// A quarter-turn changes both adjacent offsets. Generate from a solved
// state and retain the inverse move counts for an always-valid hint.
export function calibration(mode:Calibration,seed:number):Game{
 const steps=[1+seed%3,2+(seed>>2)%2,1+(seed>>4)%3];
 const direction=mode==='gears'?-1:1;
 const value=(i:number)=>steps[i]+direction*((steps[i-1]??0)+(steps[i+1]??0));
 const angles=steps.map((_,i)=>value(i));
 const ok=(i:number)=>mod(value(i))===0;
 const width=(b:Board)=>Math.min(b.w,b.h);
 const xAt=(b:Board,i:number)=>b.x+b.w/2+(i-1)*width(b)*.29;
 const yAt=(b:Board)=>b.y+b.h/2+width(b)*.12;
 const vi=lang==='vi';
 return {
  skin:'mat',title:names[mode][vi?0:1],
  sub:vi?'Chạm để xoay. Đưa cả ba dấu về phía trên.':'Tap to turn. Point all three marks up.',
  progress:()=>steps.filter((_,i)=>ok(i)).length/3,
  solved:()=>steps.every((_,i)=>ok(i)) && angles.every((a,i)=>Math.abs(a-value(i))<.025),
  down(x,y,b){
   for(let i=0;i<3;i++)if(Math.hypot(x-xAt(b,i),y-yAt(b))<=width(b)*.144){
    steps[i]++;sfx.rotate();break;
   }
  },
  move(){},up(){},
  update(dt){
   for(let i=0;i<3;i++) angles[i]+=(value(i)-angles[i])*(1-Math.exp(-16*dt));
  },
  hint(c,b,t){
   const i=steps.findIndex(n=>mod(n)!==0);
   if(i<0)return;
   c.save();c.strokeStyle='#fff6ad';c.lineWidth=3;
   c.beginPath();c.arc(xAt(b,i),yAt(b),width(b)*(.143+.009*Math.sin(6*t)),0,tau);c.stroke();c.restore();
   guideFinger(c,xAt(b,i),yAt(b),b.w/320,t%1<.3?1:0);
  },
  draw(c,b){
   const w=width(b),r=w*.124;
   c.save();c.translate(xAt(b,1),yAt(b)-w*.31);
   c.lineWidth=2;
   if(mode==='phase'){
    for(let line=0;line<2;line++){
     c.strokeStyle=line?'#6efbd3':'#ffb654';c.beginPath();
     for(let x=-.39;x<.4;x+=.004){
      const a=angles.map(n=>n*Math.PI/2);
      const y=line?a.reduce((sum,v,i)=>sum+Math.sin(x*tau*(i+1)*2+v),0):[2,4,6].reduce((sum,v)=>sum+Math.sin(x*tau*v),0);
      c.lineTo(x*w,y*w*.032);
     }c.stroke();
    }
   }else if(mode==='focus'){
    c.strokeStyle='#ffe7ba';c.beginPath();c.arc(0,0,r*.66,0,tau);c.stroke();
    c.globalCompositeOperation='lighter';
    angles.forEach((a,i)=>{
     const x=(Math.cos(a*Math.PI/2)-1)*r*.96,y=Math.sin(a*Math.PI/2)*r*.66;
     const g=c.createRadialGradient(x,y,0,x,y,r*.78);
     g.addColorStop(0,['#ff542b','#27ec71','#377eff'][i]);g.addColorStop(1,'transparent');
     c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);
    });
   }else{
    c.strokeStyle='#c19760';c.beginPath();c.arc(0,0,r,0,tau);c.stroke();
    for(let i=0;i<3;i++){
     c.save();c.rotate(angles[i]*Math.PI/2);c.strokeStyle=['#a98560','#fbdb9e','#ef6358'][i];
     c.lineWidth=5-i;c.beginPath();c.moveTo(0,0);c.lineTo(0,-r*(.48+i*.2));c.stroke();c.restore();
    }
   }
   c.restore();
   for(let i=0;i<3;i++){
    c.save();c.translate(xAt(b,i),yAt(b));
    const accent=ok(i)?'#7dffc0':'#ffc655';
    c.fillStyle=accent;c.beginPath();c.moveTo(-r*.14,-r*1.58);c.lineTo(r*.14,-r*1.58);c.lineTo(0,-1.29*r);c.fill();
    c.rotate(angles[i]*Math.PI/2);
    const g=c.createLinearGradient(-r,-r,r,r);
    g.addColorStop(0,'#ffebbd');g.addColorStop(.55,mode==='gears'?'#b67738':'#8a9cae');g.addColorStop(1,'#4e3d34');
    c.fillStyle=g;
    if(mode==='gears')for(let j=0;j<12;j++){
      c.save();c.rotate(j*tau/12+(i%2)*tau/24);c.fillRect(-r*.13,-r*1.21,r*.26,r*.29);c.restore();
    }
    c.beginPath();c.arc(0,0,r,0,tau);c.fill();
    c.fillStyle='#233342';c.beginPath();c.arc(0,0,r*.78,0,tau);c.fill();
    c.fillStyle=accent;c.fillRect(-r*.08,-r*.94,r*.16,r*.56);
    c.fillStyle=g;c.beginPath();c.arc(0,0,r*.24,0,tau);c.fill();c.restore();
   }
  }
 };
}
