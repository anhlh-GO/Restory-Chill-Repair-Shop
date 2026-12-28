import { asset } from './controls';

// The same cutout and paper color travel from the diary to the result card.
const tints = ['#b9cbfa','#8fe5c4','#ffc2c4','#acdff6','#ffd58c','#dbbdf5'];
export function sticker(id:string){
  const src=asset('portraits/'+id);
  if(!src)throw new Error('Missing journal portrait for '+id);
  return '<img class="item-portrait" alt="" draggable="false" src="'+src+'">';
}
export function placePortrait(frame:HTMLElement,id:string,index:number){
  frame.classList.add('portrait-paper');
  frame.style.setProperty('--paper-tint',tints[index%tints.length]);
  frame.innerHTML=sticker(id);
}
