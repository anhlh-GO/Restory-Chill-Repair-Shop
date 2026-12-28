import type { Board, Game } from './minigames';
import { guideFinger, rng, rrc } from '../core/draw';
import { lang } from '../core/i18n';
import { haptic, sfx } from '../core/audio';

// A fixed bank on the left. Swap plugs on the right until there are no crossings.
export function harness(seed:number,tier:number){
  const random=rng(seed),order=Array.from({length:3+tier},(_,i)=>i);
  for(let i=order.length-1;i>0;i--){
    const j=Math.floor(random()*i);
    [order[i],order[j]]=[order[j],order[i]];
  }
  return order;
}
export function untangle(seed:number,tier:number):Game{
  const order=harness(seed,tier),n=order.length;
  const colors=['#ff725b','#ffca50','#63cafa','#a4ee70','#be8aff','#ff91ba'];
  const row=(b:Board,i:number)=>b.y+b.h*(.1+.8*(i+.5)/n);
  const right=(b:Board)=>b.x+.83*b.w;
  const pick=(x:number,y:number,b:Board)=>Math.abs(x-right(b))<b.w*.135?
    order.findIndex((_,i)=>Math.abs(y-row(b,i))<b.h*.4/n):-1;
  let active=-1, px=0,py=0;
  const fixed=()=>order.filter((wire,i)=>wire===i).length;
  return {
    title:lang==='vi'?'Gỡ dây rối':'Untangle wires',
    sub:lang==='vi'?'Kéo đổi chỗ giắc bên phải để dây không chéo':'Swap right plugs until no wires cross',
    progress:()=>fixed()/n,solved:()=>fixed()===n,
    down(x,y,b){active=pick(x,y,b);px=x;py=y;if(active>=0)sfx.lift();},
    move(x,y){px=x;py=y;},
    up(x,y,b){
      const i=pick(x,y,b);
      if(i>=0 && active>=0 && i!==active){
        [order[i],order[active]]=[order[active],order[i]];
        sfx.connect(fixed()+1);haptic(12);
      }
      active=-1;
    },
    cancel(){active=-1;},
    draw(c,b){
      const l=b.x+.17*b.w,r=right(b),s=Math.min(b.w*.056,b.h*.29/n);
      for(const x of [l,r]){
        c.fillStyle='#162e30';c.beginPath();rrc(c,x,b.y+b.h*.5,s*2.7,b.h*.86,s*.5);c.fill();
        for(let i=0;i<n;i++){
          c.fillStyle='#070f17';c.beginPath();c.arc(x,row(b,i),s,0,Math.PI*2);c.fill();
        }
      }
      function wire(i:number){
        const id=order[i],col=colors[id], y=row(b,id), x=i===active?px:r,z=i===active?py:row(b,i);
        c.lineCap='round';c.beginPath();c.moveTo(l,y);
        c.bezierCurveTo(l+b.w*.26,y,x-b.w*.26,z,x,z);
        for(const [color,width] of [['#111d28',.8],[col,.58],['#fff8',.14]] as const){
          c.lineWidth=s*width;c.strokeStyle=color;c.stroke();
        }
        for(const [u,v] of [[l,y],[x,z]]){
          c.fillStyle=col;c.beginPath();c.arc(u,v,s*.84,0,Math.PI*2);c.fill();
          c.lineWidth=s*.1;c.strokeStyle='#ffe5aa';c.stroke();
          c.fillStyle='#243142';c.beginPath();c.arc(u,v,s*.45,0,Math.PI*2);c.fill();
          c.fillStyle='#cad7dc';c.fillRect(u-s*.3,v-s*.07,s*.6,s*.14);
        }
      }
      order.forEach((_,i)=>{if(i!==active)wire(i);});
      if(active>=0)wire(active);
    },
    hint(c,b,t){
      const i=order.findIndex((id,k)=>id!==k);
      if(i<0||active>=0)return;
      guideFinger(c,right(b),row(b,i+(order[i]-i)*Math.min(1,(t%1.4)/1.1)),b.w/320);
    }
  };
}
