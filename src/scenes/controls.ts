import {registerCoinArt} from './coinArt';
import {ui} from '../core/restoryText';
import './controls.css';
const files = import.meta.glob(['../assets/restory/**/*.{png,webp,svg}', '!../assets/restory/icons/{clipboard.webp,coin.png,store.png}', '!../assets/restory/hud/title.webp', '!../assets/restory/panels/{pause,ads,ads-note}.webp', '!../assets/restory/shop/{invoice,list,row}.webp', '!../assets/restory/shop/coins-*.png'], {eager:true,import:'default'}) as Record<string,string>;
const images = new Map(Object.entries(files).map(([p,v])=>[p.split('/restory/')[1].replace(/\.[^.]+$/,''),v]));
registerCoinArt(images);
export const asset=(id:string)=>images.get(id)!;
export function paint(el:HTMLElement,id:string,fit='100% 100%'){
 el.style.backgroundImage='url("'+asset(id)+'")';
 el.style.backgroundSize=fit;
 el.style.backgroundPosition='center';
 el.style.backgroundRepeat='no-repeat';
 return el;
}
export function layer(parent:HTMLElement,id:string,rect=[0,0,100,100],fit='100% 100%'){
 const node=document.createElement('span');
 node.className='rs-layer';
 if(parent.classList.contains('sheet'))node.dataset.art=id;
 node.setAttribute('aria-hidden','true');
 const [x,y,w,h]=rect;
 node.style.cssText='left:'+x+'%;top:'+y+'%;width:'+w+'%;height:'+h+'%';
 parent.append(node);
 return id?paint(node,id,fit):node;
}
export function press(el:HTMLElement,skin:string,label='',icon='',video=false){
 const key='buttons/'+skin+'/';
 el.classList.add('rs-btn');
 el.style.setProperty('--stroke',skin.startsWith('lime')?'#38610a':/^(sky|aqua)/.test(skin)?'#114476':'#893d17');
 el.style.setProperty('--travel',skin.endsWith('compact')?'10.53%':'9%');
 layer(el,key+'shadow').classList.add('rs-shadow');
 layer(el,key+'base');
 const face=layer(el,key+'face');face.classList.add('rs-face');
 layer(face,key+'shine').classList.add('rs-shine');
 const content=layer(face,'',[4,9,92,69]);content.classList.add('rs-content');
 if(icon){
   const glyph=document.createElement('span');
   glyph.className='rs-icon';
   paint(glyph,'icons/'+icon,'contain');
   content.append(glyph);
 }
 if(label){const caption=document.createElement('span');caption.textContent=ui(label);content.append(caption)}
 if(video)layer(face,'icons/play',[70,-9,39,43],'contain').classList.add('rs-video');
 let pointer:number|null=null,deny=false;
 const show=(on:boolean)=>el.toggleAttribute('data-held',on);
 const inside=(e:PointerEvent)=>{const r=el.getBoundingClientRect();return e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom};
 const reset=()=>{pointer=null;show(false)};
 const cancel=()=>{if(pointer!==null)deny=true;reset()};
 el.onpointerdown=e=>{
   if(!e.isPrimary||e.button!==0||pointer!==null)return;
   pointer=e.pointerId;deny=false;show(true);
   if(el.setPointerCapture&&e.isTrusted)el.setPointerCapture(pointer);
 };
 el.onpointermove=e=>{if(e.pointerId===pointer)show(inside(e))};
 el.onpointerup=e=>{if(e.pointerId===pointer){deny=!inside(e);reset()}};
 el.onpointercancel=el.onlostpointercapture=e=>{if(e.pointerId===pointer)cancel()};
 el.onkeydown=e=>{if(e.key===' '||e.key==='Enter'){if(e.repeat)e.preventDefault();else show(true)}};
 el.onkeyup=el.onblur=cancel;
 el.addEventListener('rs-cancel',cancel);
 el.addEventListener('click',e=>{
   if(deny&&e.detail){e.preventDefault();e.stopImmediatePropagation()}
   deny=false;reset();
 },true);
 return el;
}
export function cancelButtons(root:HTMLElement){
 root.querySelectorAll('.rs-btn').forEach(b=>b.dispatchEvent(new Event('rs-cancel')));
}
export function actionSkin(el:HTMLElement,label:string,style:string){
 const wide=style.includes('wide');
 if(label==='Đóng'||label==='Đóng cửa hàng'||label==='×')return press(el,'cherry-round','','close');
 if(label==='Tạm dừng')return press(el,'sky-square','','pause');
 if(style==='boost')return press(el,'sky-square','',label==='Gợi ý'?'hint':'time',true);
 if(style==='result-tab')return;
 if(style==='result-retry')return press(el,'aqua-pill',label);
 if(label==='Trang chủ'||label==='Chơi lại')return press(el,(label==='Trang chủ'?'aqua':'lime')+(wide?'-wide':'-pill'),label,label==='Trang chủ'?'home':'retry');

 if(label==='Bắt đầu')return press(el,'gold-pill',label);
 if(label==='Màn tiếp theo')return press(el,'aqua-pill',label);
 if(label==='Nhận 200 xu')return press(el,'lime-compact','+200','coin',true);
 if(style==='price')return press(el,'lime-pill','129.000 ₫');
 if(style==='cost')return press(el,'aqua-compact',label.replace(/\D/g,''),'coin');
 if(label==='Miễn phí'||label==='Tiếp tục')return press(el,'lime-compact',label,'',true);
 if(label==='Xác nhận'||label==='Mua')return press(el,'lime-pill',label);
 if(style.includes('pill'))return press(el,style.includes('green')?'lime-pill':'cream-pill',label);
}

// Keep the TV casing. Its round screen and the standalone badge share a 100-unit dial.
let adSerial = 0;
export function eraseAds(node: HTMLElement, tv = false) {
  const id = 'ad-dial-' + ++adSerial;
  node.innerHTML = `<svg class="ad-dial" viewBox="${tv ? '0 0 392 280' : '0 0 100 100'}" aria-hidden="true">
    <defs>
      <radialGradient id="${id}" cx=".36" cy=".2" r=".79">
        <stop stop-color="#ff6470"/><stop offset=".53" stop-color="#e61b34"/><stop offset="1" stop-color="#980b28"/>
      </radialGradient>
      <clipPath id="${id}-wipe"><rect class="ad-wipe" width="100" height="100"/></clipPath>
    </defs>
    <g transform="${tv ? 'translate(72 41) scale(1.91)' : 'rotate(8 50 50)'}">
      <circle cx="50" cy="50" r="47" stroke="${tv ? '#761023' : '#fff7e3'}" stroke-width="4" fill="#820d25"/>
      <circle cx="50" cy="49" r="44" fill="url(#${id})" stroke="#ff6172" stroke-width="2"/>
      <path d="M18 30 Q29 8 55 12 Q32 17 24 31Z" fill="#ffdbd1"/>
      <path d="M23 79 Q49 95 73 77" stroke="#ff5b6b" stroke-width="2.5" fill="none"/>
      <path d="M21 81 L80 21" stroke="#ff4557" stroke-width="10"/>
      <path d="M21 77 L77 21" stroke="#ff9894" stroke-width="2"/>
      <g clip-path="url(#${id}-wipe)" transform="translate(5 0) skewX(-6)">
        <path fill="#fffdf6" stroke="#820b20" stroke-width="3.2" stroke-linejoin="round" paint-order="stroke" fill-rule="evenodd"
          d="M12 64L21 36H31L40 64H31L30 59H21L20 64ZM23 52H28L25.5 43Z
             M42 36H52Q65 36 65 50T52 64H42ZM50 43V57H52Q57 57 57 50T52 43Z
             M87 39L83 45Q75 40 75 44C75 47 88 46 88 55Q88 70 66 62L69 55Q80 61 80 56C80 53 67 54 67 45Q67 31 87 39Z"/>
      </g>
      <g class="ad-rubber">
        <g transform="rotate(32 0 55)" stroke="#702531" stroke-width="1.8" stroke-linejoin="round">
          <rect x="-12" y="17" width="24" height="44" rx="5" fill="#ff8d9f"/>
          <path d="M-12 44H12V56Q12 61 7 61H-7Q-12 61-12 56Z" fill="#fff1cd"/>
          <path d="M-12 28H12V46H-12Z" fill="#56bfff"/>
          <path d="M-8 22V42" stroke="#fff" opacity=".7" stroke-width="3"/>
          <path d="M8 22V56" stroke="#8f2e4a" opacity=".28" stroke-width="4"/>
        </g>
        <path d="M-14 59l2 5 5 2-5 2-2 5-2-5-5-2 5-2Z" fill="#fff5a7"/>
      </g>
    </g>
  </svg>`;
}
