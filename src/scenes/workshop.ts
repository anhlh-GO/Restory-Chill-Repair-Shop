import type { WorkshopSpec } from '../content/repairPlan';
import { guideFinger, rng, clamp, rrc, text, type C } from '../core/draw';
import { sfx, haptic } from '../core/audio';
import { lang } from '../core/i18n';
import { untangle } from './untangle';
import { patchGame } from './patch';
import type { Board, Game } from './minigames';

const copy=(vi:string,en:string)=>lang==='vi'?vi:en;
function face(c:C,x:number,y:number,s:number,color:string){
  c.beginPath();rrc(c,x,y+s*.05,s,s,s*.18);c.fillStyle='#13242a';c.fill();
  c.beginPath();rrc(c,x,y,s,s,s*.18);c.fillStyle=color;c.fill();
  c.strokeStyle='#ffffff70';c.lineWidth=s*.025;c.stroke();
}
function good(step:number){sfx.connect(step+2);haptic(12);}

function keypad({seed,tier,kind}:WorkshopSpec):Game {
  const memory=kind==='sequence', random=rng(seed);
  const n=tier>=2?4:3, keys=Array.from({length:n*n},(_,i)=>i);
  for(let i=keys.length-1;i>0;i--){
    const j=Math.floor(random()*(i+1));
    [keys[i],keys[j]]=[keys[j],keys[i]];
  }
  const count=memory?3+tier:keys.length;
  const at=(b:Board,i:number)=>{
    const s=Math.min(b.w,b.h)*.86/n;
    return {x:b.x+b.w/2+(i%n-(n-1)/2)*s,y:b.y+b.h/2+(Math.floor(i/n)-(n-1)/2)*s,s};
  };
  let step=0, preview=memory?0:count, error=-1, flash=0;
  return {
    get title(){return memory?copy('Kiểm tra tín hiệu','Signal test'):copy('Mở khóa bàn phím','Unlock keypad');},
    get sub(){return memory?copy('Nhớ và nhấn lại theo thứ tự sáng','Repeat the flashes in order'):copy('Nhấn số từ nhỏ đến lớn','Tap the numbers in ascending order');},
    solved:()=>step===count,progress:()=>step/count,
    update(dt){
      flash=Math.max(0,flash-dt);
      if(preview<count){
        const old=Math.floor(preview);
        preview+=dt/.69;
        if(Math.floor(preview)>old && preview<count)sfx.connect(keys[Math.floor(preview)]%8);
      }
    },
    down(x,y,b){
      if(preview<count||step===count)return;
      const i=keys.findIndex(id=>{const q=at(b,id);return Math.max(Math.abs(q.x-x),Math.abs(q.y-y))<q.s*.49;});
      if(i<0||(!memory&&i<step))return;
      if(i===step){good(++step);flash=0;}
      else{
        error=i;flash=.35;sfx.error();
        if(memory){preview=-.7;step=0;}else step=Math.max(0,step-1);
      }
    },
    move(){},up(){},
    draw(c,b){
      keys.forEach((id,i)=>{
        const {x,y,s}=at(b,id);
        const lit=preview<count && Math.floor(preview)===i && preview%1<.75;
        face(c,x,y,s*.85,flash>0&&error===i?'#d95044':lit?'#ffe970':i<step?'#3aae87':'#224455');
        text(c,memory?(i<step?'✓':'•'):String(i+1),x,y,s*.42,lit?'#fff':'#ffedbd',{font:'bold'});
      });
      const msg=preview<count?copy('Ghi nhớ','Watch'):copy('Lượt bạn','Your turn');
      text(c,(memory?msg+'   ':'')+step+' / '+count,b.x+b.w/2,b.y+b.h*.05,b.w*.042,'#fff6c7');
    },
    hint(c,b,t){
      if(preview<count||step===count)return;
      const p=at(b,keys[step]);guideFinger(c,p.x,p.y,b.w/320,t%1<.35?1:0);
    }
  };
}

function regulate({kind,seed,tier}:WorkshopSpec):Game{
  const paste=kind==='paste', random=rng(seed);
  const goals=Array.from({length:2+tier},(_,i)=>.32+.19*(i%3)+random()*.1);
  const done=()=>step===goals.length;
  let step=0, value=0, held=false, stable=0, wait=0;
  const goal=()=>goals[Math.min(step,goals.length-1)], margin=.1-tier*.012;
  const inside=()=>Math.abs(value-goal())<=margin;
  function finish(){
    good(++step);held=false;wait=.36;
    if(!done()){value=0;stable=0;}
  }
  function move(x:number,_y:number,b:Board){
    if(held&&!paste)value=clamp(((x-b.x)/b.w-.1)/.8,0,1);
  }
  return {
    get title(){return paste?copy('Tra keo tản nhiệt','Thermal paste'):copy('Cân chỉnh tín hiệu','Tune the signal');},
    get sub(){return paste?copy('Giữ trên chip, thả khi vạch vào vùng xanh','Hold the chip. Release in the green zone.'):copy('Kéo núm và giữ trong vùng xanh','Slide and hold in the green zone');},
    progress:()=>done()?1:(step+stable)/goals.length,solved:done,
    down(x,y,b){
      if(done()||wait>0)return;
      const u=(x-b.x)/b.w,v=(y-b.y)/b.h;
      if(paste?(Math.abs(u-.5)>.25||Math.abs(v-.42)>.23):v<.55||v>.92)return;
      held=true;move(x,y,b);
    },
    move,
    up(x,y,b){
      if(!held)return;
      move(x,y,b);held=false;
      if(paste){
        if(inside())finish();
        else {value=0;sfx.error();}
      }else if(!done())stable=0;
    },
    cancel(){held=false;stable=0;if(paste)value=0;},
    update(dt){
      wait=Math.max(0,wait-dt);
      if(!held)return;
      if(paste)value=Math.min(1,value+dt*.49);
      else{
        stable=inside()?Math.min(1,stable+dt/.57):0;
        if(stable===1)finish();
      }
    },
    draw(c,b,t){
      const s=Math.min(b.w,b.h), x=b.x+b.w*.5,y=b.y+b.h*.4,gy=b.y+b.h*.75;
      text(c,step+' / '+goals.length,x,b.y+b.h*.09,s*.055,'#fff7cd',{font:'bold'});
      if(paste){
        c.fillStyle='#dbb978';
        for(let i=-4;i<=4;i++){
          c.fillRect(x-s*.245,y+i*s*.043,s*.49,s*.018);
          c.fillRect(x+i*s*.043,y-s*.245,s*.018,s*.49);
        }
        face(c,x,y,s*.43,'#212936');face(c,x,y,s*.33,'#8996a3');
        const r=s*(.012+.16*value);
        const g=c.createRadialGradient(x-r*.3,y-r*.4,0,x,y,r);
        g.addColorStop(0,'#ffffff');g.addColorStop(1,'#697788');
        c.fillStyle=g;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
      }else{
        c.fillStyle='#0d2d34';c.fillRect(x-s*.4,y-s*.19,s*.8,s*.38);
        for(const target of [true,false]){
          c.beginPath();c.strokeStyle=target?'#80ffc6':'#ffcc5f';c.lineWidth=s*.009;
          for(let i=0;i<=120;i++)c.lineTo(x+s*.8*(i/120-.5),y+s*.12*Math.sin(t*3+i*.18+(target?0:(goal()-value)*i*.2)));
          c.stroke();
        }
      }
      c.fillStyle='#132533';c.fillRect(b.x+b.w*.1,gy-s*.035,b.w*.8,s*.07);
      c.fillStyle='#6be498';c.fillRect(b.x+b.w*(.1+.8*(goal()-margin)),gy-s*.035,b.w*1.6*margin,s*.07);
      face(c,b.x+b.w*(.1+.8*value),gy,s*.076,inside()?'#fffcda':'#ee934a');
      c.fillStyle='#a6ffcc';c.fillRect(b.x+b.w*.1,gy+s*.08,b.w*.8*stable,s*.025);
    },
    hint(c,b,t){
      const k=Math.min(1,t%2);
      guideFinger(c,b.x+b.w*(paste?.5:.1+.8*goal()*k),b.y+b.h*(paste?.4:.75),b.w/320,1);
    }
  };
}
export function workshopGame(spec: WorkshopSpec):Game {
  if(spec.kind==='untangle')return untangle(spec.seed,spec.tier);
  if(spec.kind==='patch')return patchGame(spec.tier,spec.seed);
  if(spec.kind==='keypad'||spec.kind==='sequence')return keypad(spec);
  return regulate(spec);
}
