import {ui} from '../core/restoryText';
import './controls.css';
const files = import.meta.glob(['../assets/restory/**/*.{png,webp,svg}', '!../assets/restory/icons/{clipboard.webp,coin.png}', '!../assets/restory/hud/title.webp', '!../assets/restory/panels/pause.webp', '!../assets/restory/shop/{invoice,list,row}.webp'], {eager:true,import:'default'}) as Record<string,string>;
const images = new Map(Object.entries(files).map(([p,v])=>[p.split('/restory/')[1].replace(/\.[^.]+$/,''),v]));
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
 if(style==='side')return press(el,'sky-square','',label==='Nhật ký'?'home':'retry');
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
