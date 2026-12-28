import assert from 'node:assert/strict';

export function checkWorkshop(load, LEVELS, Minigame) {
  const { repairPlan } = load('src/content/repairPlan.ts');
  const { servicePlans } = load('src/content/servicePlans.ts');
  const { rng } = load('src/core/draw.ts');
  const { circuitLayout, wireGrid, solderLayout } = load('src/scenes/minigames.ts');
  const { patchLayout } = load('src/scenes/patch.ts');
  const counts = {};
  const noop=()=>{};
  const ctx=new Proxy({globalAlpha:1,createRadialGradient:()=>({addColorStop:noop}),createLinearGradient:()=>({addColorStop:noop})},{get:(o,k)=>o[k]??noop});
  let matched=0;
  for(const level of LEVELS){
    const jobs=[{part:level.broken,puzzle:level.puzzle},...level.tasks??[]];
    const plan=servicePlans[level.device.id];
    for(const [part,mode,tier] of plan?.repairs??[]){
      const job=jobs.find(t=>t.part===part);
      const p=repairPlan(level,part,job.puzzle).at(-1);
      if(['align','seal'].includes(mode))continue;
      assert.equal(p.kind,({solder:'trace',traces:'flow',rotate:'rotate',tape:'patch',phase:'rotate',gears:'patch',focus:'rotate'})[mode]);
      assert.equal(p.grid??p.layout??p.tier??p.size-2,tier);
      matched++;
    }
    for(const {part,puzzle} of jobs){
      const queue=repairPlan(level,part,puzzle);
      for(const spec of queue){
        const {kind,seed,tier}=spec;
        counts[kind]=(counts[kind]??0)+1;
        if(['blow','service','slime'].includes(kind)){
          assert.equal(spec,puzzle);
          if(kind==='service')assert.equal(spec.mode,'contacts');
          continue;
        }
        for(const w of [250,350]){
          const b={x:13,y:120,w,h:w*(w===250?1.26:.83)};
          const mini=new Minigame(spec,{tutorial:false,onWin:noop}),g=mini.game;
          const tap=(x,y)=>{g.down(x,y,b);g.up(x,y,b);};
          const tick=dt=>g.update?.(dt,b);
          assert(!g.solved(),level.device.id+'/'+part);
          tick(.016);g.draw(ctx,b,1);g.hint(ctx,b,1);
          if(kind==='trace'){
            const {n,e}=solderLayout(spec.layout,spec.variant);
            const walk=(v,left)=>{if(!left.length)return [v];for(const edge of left)if(edge.includes(v)){
              const rest=walk(edge.find(x=>x!==v),left.filter(q=>q!==edge));if(rest)return [v,...rest];
            }};
            const route=n.map((_,i)=>walk(i,e)).find(Boolean);
            const pos=i=>[b.x+w*(.1+n[i][0]*.8),b.y+b.h*(.06+n[i][1]*.88)];
            g.down(0,0,b);for(const i of route)g.move(...pos(i),b);g.up(...pos(route.at(-1)),b);
          }else if(kind==='flow'){
            const rows=wireGrid(spec.grid,spec.variant),n=rows.length,s=(Math.min(w,b.h)-30)/n;
            for(const k of new Set(rows.join('').replaceAll('.',''))){
              const cells=[];
              rows.forEach((r,y)=>[...r].forEach((ch,x)=>{if(ch===k)cells.push([x,y]);}));
              const near=([x,y])=>cells.filter(([u,v])=>Math.abs(u-x)+Math.abs(v-y)===1);
              let p=cells.find(q=>near(q).length===1);
              const seen=new Set();
              while(p){
                const [x,y]=p;
                g[seen.size?'move':'down'](b.x+w/2+(x-(n-1)/2)*s,b.y+b.h/2+(y-(n-1)/2)*s,b);
                seen.add(p);p=near(p).find(q=>!seen.has(q));
              }
              g.up(0,0,b);
            }
          }else if(kind==='rotate'){
            const n=spec.size,s=Math.min(w-70,b.h-30)/n;
            circuitLayout(n,seed).rot.forEach((row,y)=>row.forEach((v,x)=>{
              for(let i=v;i<4&&v;i++)tap(b.x+w/2+(x-(n-1)/2)*s,b.y+b.h/2+(y-(n-1)/2)*s);
            }));
          }else if(kind==='untangle'){
            const order=load('src/scenes/untangle.ts').harness(seed,tier);
            const row=i=>b.y+b.h*(.1+.8*(i+.5)/order.length);
            for(let i=0;i<order.length;i++){
              const j=order.indexOf(i);
              if(j===i)continue;
              g.down(b.x+.83*w,row(i),b);
              g.up(b.x+.83*w,row(j),b);
              [order[i],order[j]]=[order[j],order[i]];
            }
          }else if(kind==='patch'){
            const {pieces,rows}=patchLayout(tier,seed);
            const s=Math.min(w*.79/rows[0].length,b.h*.53/rows.length);
            for(const [i,p] of pieces.entries()){
              const stride=w*.94/pieces.length,a=Math.min(stride*.28,b.h*.068);
              const grab=()=>[b.x+w*.03+stride*(i+.5)+a*(p.shape[0][0]-Math.max(...p.shape.map(c=>c[0]))/2),
                b.y+b.h*.83+a*(p.shape[0][1]-Math.max(...p.shape.map(c=>c[1]))/2)];
              for(let j=p.turns;j<4&&p.turns;j++){
                tap(...grab());
                const bottom=Math.max(...p.shape.map(q=>q[1]));
                p.shape=p.shape.map(([x,y])=>[bottom-y,x]);
              }
              g.down(...grab(),b);
              g.up(b.x+w/2+(p.x+p.shape[0][0]-(rows[0].length-1)/2)*s,b.y+b.h*.35+(p.y+p.shape[0][1]-(rows.length-1)/2)*s,b);
            }
          }else if(kind==='sequence'||kind==='keypad'){
            const r=rng(seed),n=tier>=2?4:3,s=Math.min(w,b.h)*.86/n;
            const ids=Array.from({length:n*n},(_,i)=>i);
            for(let i=ids.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[ids[i],ids[j]]=[ids[j],ids[i]];}
            tick(6);
            for(const id of ids.slice(0,kind==='keypad'?ids.length:3+tier))tap(b.x+w/2+(id%n-(n-1)/2)*s,b.y+b.h/2+(Math.floor(id/n)-(n-1)/2)*s);
          }else if(kind==='paste'||kind==='tune'){
            const r=rng(seed);
            for(let i=0;i<2+tier;i++){
              const goal=.32+.19*(i%3)+r()*.1;
              const x=b.x+w*(kind==='paste'?.5:.1+.8*goal), y=b.y+b.h*(kind==='paste'?.4:.75);
              g.down(x,y,b);tick(kind==='paste'?goal/.49:.61);g.up(x,y,b);tick(.5);
            }
          }else assert.fail(kind);
          assert(g.solved(),level.device.id+'/'+part+'/'+kind);
          assert.equal(g.progress(),1);
        }
      }
    }
  }
  console.log('PASS workshop across', LEVELS.length, 'levels, matched',matched,counts);
}
