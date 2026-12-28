import { guideFinger, rrc, type C } from '../core/draw';
import { lang } from '../core/i18n';
import { haptic, sfx } from '../core/audio';
import type { Board, Game } from './minigames';

type Cell = [number, number];
// Each letter describes one piece in a known exact cover.
const masks = [
  ['AAB','A.B','..B'],
  ['AABB','A.CB','..CC'],
  ['AABB','AD.B','DDCC','D.C.'],
  ['AABBC','A.BCC','DD.EC','.DEEE'],
];
const colors = ['#f28c40','#59bce7','#ffd15b','#eb697a','#9b90f4'];
function spin(cells: Cell[]): Cell[] {
  const bottom = Math.max(...cells.map(p => p[1]));
  return cells.map(([x,y]) => [bottom-y,x]);
}
export function patchLayout(tier: number, seed: number) {
  const rows = masks[tier];
  const pieces = Array.from({length:tier+2}, (_,i) => {
    const cells: Cell[] = [];
    rows.forEach((row,y) => [...row].forEach((id,x) => {
      if (id.charCodeAt(0) === i+65) cells.push([x,y]);
    }));
    const x = Math.min(...cells.map(p => p[0])), y = Math.min(...cells.map(p => p[1]));
    let shape: Cell[] = cells.map(([u,v]) => [u-x,v-y]);
    const turns = tier ? (i+seed)%4 : 0;
    for(let j=0;j<turns;j++) shape = spin(shape);
    return {shape, turns, x, y, homeX:x, homeY:y, placed: false, color: colors[i]};
  });
  return { rows, pieces };
}
export function patchGame(tier: number, seed: number): Game {
  const {rows,pieces} = patchLayout(tier,seed);
  type Piece = typeof pieces[number];
  const target = rows.join('').replaceAll('.','').length;
  const covered = () => pieces.reduce((n,p)=>n+(p.placed?p.shape.length:0),0);
  const grid = (b:Board) => {
    const s = Math.min(b.w*.79/rows[0].length,b.h*.53/rows.length);
    return {s,x:b.x+b.w/2-(rows[0].length-1)*s/2,y:b.y+b.h*.35-(rows.length-1)*s/2};
  };
  function pose(p:Piece,b:Board) {
    const g=grid(b);
    if(p.placed) return {x:g.x+p.x*g.s,y:g.y+p.y*g.s,s:g.s};
    const stride=b.w*.94/pieces.length;
    const s=Math.min(stride*.28,b.h*.068);
    return {s,x:b.x+b.w*.03+stride*(pieces.indexOf(p)+.5)-s*Math.max(...p.shape.map(q=>q[0]))/2,
      y:b.y+b.h*.83-s*Math.max(...p.shape.map(q=>q[1]))/2};
  }
  let drag:{p:Piece,cell:Cell,x:number,y:number,px:number,py:number,moved:boolean}|undefined;
  function landing(b:Board) {
    const d=drag!,g=grid(b);
    const x=Math.round((d.x-g.x)/g.s)-d.cell[0], y=Math.round((d.y-g.y)/g.s)-d.cell[1];
    const ok=d.p.shape.every(([u,v])=>{
      const mark=rows[y+v]?.[x+u];
      return mark && mark!=='.' && !pieces.some(q=>q!==d.p && q.placed &&
        q.shape.some(([a,b])=>q.x+a===x+u && q.y+b===y+v));
    });
    return {x,y,ok};
  }
  function tile(c:C,x:number,y:number,s:number,color:string) {
    c.beginPath();rrc(c,x,y,s*.97,s*.97,s*.15);
    c.fillStyle=color;c.fill();
    c.strokeStyle='#271a154a';c.lineWidth=s*.04;c.stroke();
    c.fillStyle='#ffffff48';c.fillRect(x-s*.35,y-s*.38,s*.7,s*.07);
  }
  function move(x:number,y:number,b:Board){
    if(!drag)return;
    drag.x=x;drag.y=y;
    if(Math.hypot(x-drag.px,y-drag.py)>b.w*.025)drag.moved=true;
  }
  return {
    title:lang==='vi'?'Dán băng cách điện':'Insulation tape',
    sub:lang==='vi'?'Chạm để xoay, kéo để phủ kín chỗ cháy':'Tap to turn. Drag to cover the burn.',
    progress:()=>covered()/target,solved:()=>covered()===target,
    down(x,y,b){
      let best=Infinity;
      drag=undefined;
      for(const p of pieces){
        const q=pose(p,b);
        for(const cell of p.shape){
          const dist=Math.hypot(x-q.x-cell[0]*q.s,y-q.y-cell[1]*q.s);
          if(dist<best && dist<Math.max(q.s*.74,b.w*.065)){
            best=dist;drag={p,cell,x,y,px:x,py:y,moved:false};
          }
        }
      }
      if(drag)sfx.lift();
    },
    move,
    up(x,y,b){
      if(!drag)return;
      move(x,y,b);
      const {p,moved}=drag, spot=landing(b);
      if(!moved){
        if(p.placed)p.placed=false;
        else {p.shape=spin(p.shape);p.turns=(p.turns+1)%4;}
        sfx.rotate();
      }else if(spot.ok){
        p.x=spot.x;p.y=spot.y;p.placed=true;sfx.snap();haptic(15);
      }else if(y>b.y+b.h*.7) p.placed=false;
      else sfx.error();
      drag=undefined;
    },
    cancel(){drag=undefined;},
    draw(c,b){
      const g=grid(b);
      rows.forEach((row,j)=>[...row].forEach((ch,i)=>{
        if(ch==='.')return;
        const x=g.x+i*g.s,y=g.y+j*g.s;
        tile(c,x,y,g.s,'#392622');
        c.strokeStyle='#ffb459';c.lineWidth=g.s*.045;c.stroke();
        c.fillStyle='#8d4528';
        for(let a=0;a<8;a++)c.fillRect(x+Math.sin(a*17+i)*g.s*.31,y+Math.cos(a*4+j)*g.s*.32,g.s*.05,g.s*.05);
      }));
      c.fillStyle='#152832b0';c.beginPath();rrc(c,b.x+b.w*.5,b.y+b.h*.83,b.w*.96,b.h*.27,b.w*.04);c.fill();
      for(const p of pieces){
        if(drag?.p===p && drag.moved)continue;
        const q=pose(p,b);
        for(const [x,y] of p.shape)tile(c,q.x+x*q.s,q.y+y*q.s,q.s,p.color);
      }
      if(drag?.moved){
        const {p,cell}=drag, spot=landing(b);
        c.save();c.globalAlpha*=spot.ok?.98:.77;
        for(const [x,y] of p.shape)tile(c,spot.ok?g.x+(spot.x+x)*g.s:drag.x+(x-cell[0])*g.s,
          spot.ok?g.y+(spot.y+y)*g.s:drag.y+(y-cell[1])*g.s,g.s,p.color);
        c.restore();
      }
    },
    hint(c,b,t){
      if(drag)return;
      const misplaced=pieces.find((p,i)=>p.placed && p.shape.some(([x,y])=>rows[p.y+y][p.x+x]!==String.fromCharCode(i+65)));
      const p=misplaced??pieces.find(p=>!p.placed);
      if(!p)return;
      const q=pose(p,b),g=grid(b),[u,v]=p.shape[0],x=q.x+u*q.s,y=q.y+v*q.s;
      const k=misplaced||p.turns?0:Math.min(1,(t%1.6)/1.25);
      guideFinger(c,x+(g.x+(p.homeX+u)*g.s-x)*k,y+(g.y+(p.homeY+v)*g.s-y)*k,b.w/320,k===0&&t%1<.35?1:0);
    }
  };
}
