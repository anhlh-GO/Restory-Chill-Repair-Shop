import {ui} from '../core/restoryText';
import './workLight.css';
import {unlockAudio,sfx,haptic} from '../core/audio';
import type {Bench} from './bench';

// The bench survives a trip to the parts shop. A new bench starts in the dark.
/** The pointing hand of the tutorials. */
export const tapHand=(className:string)=>`<svg class="${className}" viewBox="0 0 46 64" aria-hidden="true">
    <g transform="rotate(-12 20 30)" stroke="#132646" stroke-width="1.8" stroke-linejoin="round">
    <path fill="white" d="M13 49Q4 38 2 30Q1 22 7 25L12 31V7Q12 -1 20 4V21Q24 15 28 22Q33 18 36 25Q43 22 43 32Q43 43 37 49Z"/>
    <path fill="#3499ff" d="M11 46H39V60H11Z"/></g></svg>`;
export function installLight(el:HTMLElement,bench:Bench,level:number){
  const part=(className:string)=>{
    const node=document.createElement('div');
    node.className=className;
    el.append(node);
    return node;
  };
  part('light-shade');
  part('light-pool');
  const lamp=part('work-light');
  const key=document.createElement('button');
  key.type='button';
  key.setAttribute('aria-label',ui('Đèn bàn'));
  key.innerHTML=`<span class="switch-cap"><svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M12 2V12M6 6a9 9 0 1 0 12 0"/></svg></span>
    ${tapHand('lamp-hand')}`;
  lamp.append(key);
  const intro = level < 3;
  if (intro) {
    el.classList.add('lamp-intro');
    part('light-guide').textContent=ui('Chạm nút đỏ để bật đèn');
  }
  // Use active level time so pauses and shopping never restart the reminder.
  const updateGuide = (elapsed:number) => {
    const show = !bench.lightStarted && bench.phase !== 'done' && (intro || elapsed >= 5);
    el.classList.toggle('needs-light', show);
  };
  const sync=()=>{
    el.classList.toggle('lit',bench.lightOn);
    key.setAttribute('aria-pressed',String(bench.lightOn));
    key.title=ui(bench.lightOn?'Tắt đèn':'Bật đèn');
  };
  key.onclick=()=>{
    if(bench.phase==='done'||el.inert)return;
    unlockAudio();
    bench.lightStarted=true;
    updateGuide(0);
    bench.lightOn=!bench.lightOn;
    sfx.lightSwitch(bench.lightOn);
    haptic(12);
    sync();
  };
  sync();
  return updateGuide;
}
