import assert from 'node:assert/strict';
import fs from 'node:fs';
import ts from 'typescript';

const js=ts.transpile(fs.readFileSync('src/scenes/journalMotion.ts','utf8'), {
 target:ts.ScriptTarget.ES2023, module:ts.ModuleKind.CommonJS
});
const api={};
const animations=[];
const node=()=>({
 append(){},remove(){},classList:{add(){},remove(){}},
 animate(frames,options){
   const anim={frames,options,currentTime:0,pause(){},cancel(){},play(){}};
   animations.push(anim);
   return anim;
 }
});
Function('exports','window','document',js)(api,{}, {createElement:node});
for(const back of [true,false]){
 for(const commit of [true,false]){
  animations.length=0;
  const done=[];
  const turn=api.turnLeaf(node(),back,true,result=>done.push(result));
  turn.seek(.4);
  const [flip,sheen]=animations;
  assert.equal(flip.currentTime,sheen.currentTime);
  assert.equal(flip.currentTime,.4*flip.options.duration);
  assert.equal(flip.frames[0].opacity,back?0:1);
  turn.release(commit);
  assert.equal(flip.playbackRate>0,commit);
  flip.onfinish();
  assert.deepEqual(done,[commit]);
 }
}
const book=new EventTarget();
book.getBoundingClientRect=()=>({width:390});
const turns=[];
api.swipeBook(book,back=>({seek(){},release:ok=>turns.push([back,ok])}));
function send(type,x,y,timeStamp){
 const event=new Event(type,{cancelable:true});
 Object.assign(event,{isPrimary:true,button:0,pointerId:1,clientX:x,clientY:y,detail:1});
 Object.defineProperty(event,'timeStamp',{value:timeStamp});
 return book.dispatchEvent(event);
}
for(const [x,y,t,end] of [[-130,8,400],[90,6,300],[34,3,50],[-25,0,500],[100,0,250,'pointercancel'],[20,110,300]]){
 send('pointerdown',0,0,0);
 send('pointermove',x,y,t-10);
 send(end??'pointerup',x,y,t);
 assert.equal(send('click',x,y,t+1),false);
}
assert.deepEqual(turns,[[false,true],[true,true],[true,true],[false,false],[true,false]]);
send('pointerdown',0,0,0);
send('pointerup',0,0,80);
assert(send('click',0,0,81));
console.log('PASS page timeline, forward/back, flick, rollback, cancel, vertical movement and taps');

// No wall-clock animation when the level is paused, including between two
// frames of the last second. A 30-second revival starts with a fresh bulb.
const sand = {};
const glass = ts.transpile(fs.readFileSync('src/scenes/hourglass.ts', 'utf8'), {
  target: ts.ScriptTarget.ES2023, module: ts.ModuleKind.CommonJS
});
for (const reduced of [false, true]) {
  const state = {};
  const host = {
    setAttribute(){}, classList:{toggle(){}},
    querySelector(key) { return { setAttribute(_, v) { state[key] = v; } }; }
  };
  Function('exports','window',glass)(sand, {matchMedia: () => ({matches: reduced})});
  const draw = sand.installHourglass(host);
  draw(400, 400, 0);
  const full = state['[data-top]'];
  draw(200, 400, 200.08);
  const half = {...state};
  draw(200, 400, 200.08);
  assert.deepEqual(state,half);
  assert.equal('[data-grains]' in state,!reduced);
  assert.notEqual(state['[data-top]'],full);
  draw(260,400,200.08);
  assert.notEqual(state['[data-top]'],half['[data-top]']);
  draw(.001,400,459.999);
  draw(0,400,460);
  assert.equal(state['[data-flow]'],'hidden');
  assert.equal(state['[data-top]'],'');
  draw(30,30,460);
  assert.equal(state['[data-top]'],full);
  assert.equal(state['[data-flow]'],'visible');
}
console.log('PASS sand level, pause, bonus, zero, revive and reduced motion');
