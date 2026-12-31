import assert from 'node:assert/strict';
import fs from 'node:fs';
import ts from 'typescript';

const transpile = source => ts.transpile(source, {
  target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS
});
const catalog = {};
Function('exports', transpile(fs.readFileSync('src/scenes/shopCatalog.ts','utf8')))(catalog);
const {packs,baseSlot,offer,previewPrice,savings,boosterCost} = catalog;
const base=previewPrice(baseSlot);
assert.equal(packs.length,10);
const rates=packs.map((p,i)=>{
  const value=p.coins+boosterCost*(p.hints+p.time);
  const pct=savings(p,previewPrice(i),base);
  assert.equal(pct,Math.floor(100*(1-p.vnd*packs[baseSlot].coins/(packs[baseSlot].vnd*value))+1e-9));
  console.log(i,p.vnd,p.coins,p.hints,p.time,p.minutes,pct+'%');
  return value/p.vnd;
});
for(let i=1;i<packs.length;i++)if(i!==baseSlot)assert(rates[i]>rates[i-1]);
// Even the cheapest pure coin tier beats any bundle for cash alone.
for(const p of packs.slice(0,baseSlot)){
  assert(p.coins/p.vnd < rates[baseSlot]);
}
const first=offer(0,false);
const firstPct=savings(first,previewPrice(0),base);
assert(firstPct>savings(packs[4],previewPrice(4),base));
assert.equal(savings(first,base),0);
assert.equal(savings(first,{...base,currency:'USD'},base),0);
assert.equal(savings(first,{...base,priceMicros:0},base),0);
assert(savings(first,{...base,priceMicros:base.priceMicros*2},base)<firstPct);
assert.equal(savings({...first,minutes:0},base,base),firstPct);

// Use the actual grant path, including persistence of the starter flag.
const code=fs.readFileSync('src/scenes/journal.ts','utf8');
const methods=code.slice(code.indexOf('  private grantPack('),code.indexOf('  private closeStockedOffer('));
const Shop=Function('offer','baseSlot','wording',transpile('class Shop{'+methods+'}')+';return Shop')(offer,baseSlot,x=>x);
const stub = data => Object.assign(new Shop(),{
  data, root:{querySelectorAll:()=>[]},host:{credit:n=>data.balance+=n},
  toast(){},refresh(){},closeStockedOffer(){}
});
let state={balance:0,hints:0,time:0,unlimited:Date.now()+100000};
for(const slot of [5,0,0,1,2,3,4,6,7,8,9]){
  const before={...state};
  stub(state).grantPack(slot);
  const expected=slot===0&&!before.starterClaimed?first:packs[slot];
  assert.equal(state.balance-before.balance,expected.coins);
  assert.equal(state.hints-before.hints,expected.hints);
  assert.equal(state.time-before.time,expected.time);
  assert.equal(state.unlimited-before.unlimited,expected.minutes*60000);
  if(slot===0)assert.equal(state.starterClaimed,true);
  state=JSON.parse(JSON.stringify(state));
}
console.log('PASS first purchase '+firstPct+'%, repeat grants, all SKU rewards and unit values');
