import { baseSlot, boosterCost, freeCoins, offer, packs, previewPrice, savings, type Quote } from './shopCatalog';
import { installHourglass } from './hourglass';
import { fitJournalText } from './textFit';
import { lang, setLang, tr, t } from '../core/i18n';
import { ui, wording, updateLocale } from '../core/restoryText';
import {driverByName,driverFor,drivers} from '../content/drivers';
import {presentSheet,dismissSheet,turnLeaf,swipeBook} from './journalMotion';
import './journal.css';
import {installLight,tapHand} from './workLight';
import { StockScene } from '../three/stockScene';
import { supplySprites } from './supplyArt';
import { placePortrait } from './stickers';
import { LEVELS, CHAPTER1 } from '../content/story';
import { loadCollection } from './collection';
import { schedule } from '../content/pacing';
import { supplyOrder, type Supply } from '../content/supplies';
import { audioSettings, haptic, sfx, unlockAudio } from '../core/audio';
import type { Bench } from './bench';

import {asset,paint,layer,press,cancelButtons,actionSkin,eraseAds} from './controls';
type Rect = [number, number, number, number];
type Action = () => void;
type Host = {
  cash: () => number;
  credit: (amount: number) => void;
  start: (index: number) => void;
  home: Action;
  lost: Action;
};
const key = 'restory_journal_v1';
const reviveCost = 250;
const freeCoinDelay = 30 * 60 * 1000;
const fresh = () => ({ starterClaimed: false, unlockAll: false, lives: 5, next: 0, unlimited: 0, hints: 0, time: 0, ads: false, freeCoinsAt: 0 });
const timers=schedule(LEVELS);
const clock = (s: number) => [Math.floor(s / 60), s % 60].map((n) => String(n).padStart(2, '0')).join(':');
const coins = [freeCoins, ...packs.slice(baseSlot).map(p=>p.coins)];
// Five bundles, then five coin packs. Unconfigured slots cannot initiate purchases.
const ids: string[] = (import.meta.env?.VITE_RESTORY_SKUS ?? '').split(',').map((id: string) => id.trim());
export const storePacks = packs.map(p=>p.coins)
  .map((coins, slot) => ({ coins, slot, productId: ids[slot] }))
  .filter(
    (p) => p.productId && p.productId !== 'remove_ads' && ids.indexOf(p.productId) === ids.lastIndexOf(p.productId),
  );
function box(parent: HTMLElement, r: Rect, style = '', label = '', action?: Action) {
  const el = document.createElement(action ? 'button' : 'div');
  el.className = 'box ' + style;
  el.style.cssText = 'left:' + r[0] + '%;top:' + r[1] + '%;width:' + r[2] + '%;height:' + r[3] + '%';
  if (action) {
    el.setAttribute('aria-label', ui(label));
    if(label==='Đóng')el.setAttribute('data-close','');
    actionSkin(el,label,style);
    el.onclick = () => {
      unlockAudio();
      sfx.tap();
      haptic(7);
      action();
    };
  }
  if (!action && style === 'dialog') {
    const copy = document.createElement('span');
    copy.className = 'dialog-copy';
    copy.textContent = label;
    el.append(copy);
  } else if (!action) el.textContent = ui(label);
  parent.append(el);
  return el;
}
function shopkeeper(parent:HTMLElement,rect:Rect){
  const holder=box(parent,rect,'cashier-holder');
  const person=document.createElement('div');
  person.className='cashier-person';
  holder.append(person);
  paint(person,'art/cashier');
  // The two eyelids use coordinates relative to the original portrait.
  for(const left of [40.3,54.5])box(person,[left,24.35,7.45,4.65],'cashier-eye');
}
function meter(parent: HTMLElement, r: Rect) {
  const bar = box(parent, r, 'meter progress-meter');
  const well = box(bar, [2.6, 13, 94.8, 71], 'progress-well');
  const fill = box(well, [0, 0, 100, 100], 'fill');
  const text = box(bar, [0, 0, 100, 97], 'progress-label');
  return (value: number) => {
    const fraction = Math.max(0, Math.min(1, value));
    fill.style.clipPath = 'inset(0 ' + (1 - fraction) * 100 + '% 0 0 round 1.45cqw)';
    text.textContent = Math.round(fraction * 100) + '%';
  };
}

export class Journal {
  root = document.createElement('div');
  private data = fresh();
  private index = 0;
  private page = 0;
  private turning = false;
  private staging?: HTMLElement;
  private curtain?: HTMLElement;
  get revealing() { return !!this.curtain; }
  private order: Supply[] = [];
  supplyCost = 0;
  private seconds = timers[0].seconds;
  private sandCapacity = this.seconds;
  private elapsed = 0;
  private revives = 0;
  get stars() {
    const b = this.bench ?? this.suspendedBench;
    const precise = !!b && (b.host.tutorial || b.mistakes <= 2);
    return 1 + Number(this.elapsed <= timers[this.index].seconds && !this.revives) + Number(precise);
  }
  private bench: Bench | null = null;
  private quest = false;
  private suspendedBench: Bench | null = null;
  private counts = [0, 0, 0, 0];
  private cancelStockDrag?:Action;
  private stock?: StockScene;
  private picked: number[] = [];
  private placed = new Set<number>();
  private screen = -1;
  private refresh: Action = () => {};
  private lastSecond = -1;
  private layers: HTMLElement[] = [];
  private earned = 0;
  private claimed = false;
  private notice?: HTMLElement;
  private sdk?: Window['FalconSDK'];
  private waiting = false;
  connect(sdk: Window['FalconSDK']) {
    this.sdk = sdk;
    // In the app the real banner fills this slot; the sample promo is only for browser previews.
    document.querySelector('#banner-slot .promo-preview')?.remove();
    sdk.iap.onGrant((pack) => {
      const item = storePacks.find((p) => p.productId === pack.productId);
      if (!item) return;
      this.grantPack(item.slot);
      this.save();
      this.stats();
      sfx.cash();
    });
  }
  constructor(private host: Host) {
    this.root.id = 'journal';
    const release=()=>{this.cancelStockDrag?.();cancelButtons(this.root)};
    window.addEventListener('blur', release);
    document.addEventListener('visibilitychange',release);
    updateLocale(this.root);
    document.body.append(this.root);
    fitJournalText(this.root);
    try {
      const {free, ...saved} = JSON.parse(localStorage.getItem(key) || '{}');
      Object.assign(this.data, saved);
      // Older saves stored a 24-hour deadline. Preserve the actual claim time.
      if (saved.freeCoinsAt === undefined && Number.isFinite(free) && free > 0) {
        this.data.freeCoinsAt = Math.max(0, free - 86_400_000 + freeCoinDelay);
        this.save();
      }
    } catch {}
    // The SDK's shop module opens the game's own store through these hooks
    // (rule_SHOP §1). The store sheets are screens 3 and 6.
    const storeOpen = () => this.layers.some((l) => l.dataset.screen === '3' || l.dataset.screen === '6');
    Object.defineProperty(window, '__shopOpen', { configurable: true, get: storeOpen });
    Object.assign(window, {
      openShop: () => this.shop(),
      closeShop: () => {
        while (storeOpen()) this.pop();
      },
    });
    this.regen();
    window.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape' || this.waiting || this.hintIntro || this.revealing) return;
      if (this.layers.at(-1)?.classList.contains('revive')) this.lose();
      else if (this.layers.length) this.pop();
      else if (this.screen === 8 || this.quest) this.pause();
      else if (this.screen === 13) this.diary();
    });
  }
  private save() {
    try {
      localStorage.setItem(key, JSON.stringify(this.data));
    } catch {}
  }
  reset() {
    this.data = fresh();
    this.sdk?.lives.setFull();
    this.save();
  }
  private regen() {
    const d = this.data;
    if (this.sdk) {
      const lives = this.sdk.lives;
      d.lives = lives.enabled ? lives.refresh() : 5;
      d.next = Date.now() + lives.msToNext();
      return;
    }
    if (d.lives < 5 && Date.now() >= d.next) {
      const count = 1 + Math.floor((Date.now() - d.next) / 1800000);
      d.lives = Math.min(5, d.lives + count);
      d.next = d.lives === 5 ? 0 : d.next + count * 1800000;
      this.save();
    }
  }
  private get infinite() {
    return this.data.unlimited > Date.now();
  }
  private hintIntro?: HTMLElement;
  get blocking() {
    return !!this.hintIntro || (this.screen !== -1 && this.screen !== 8) || this.layers.length > 0;
  }
  get active() {
    return this.screen !== -1 || this.layers.length > 0;
  }
  private sheet(id: number, modal = false) {
    cancelButtons(this.root);
    if(!modal)this.resetSupplyGuide();
    else this.root.querySelector('.supply-guide')?.remove();
    if(modal && !this.layers.length)this.bench?.interruptInput?.();
    if (!modal) {
      this.cancelStockDrag?.();
      this.cancelStockDrag=undefined;
      this.stock?.dispose();
      this.stock=undefined;
      this.hintIntro = undefined;
      // Keep the animated loading artwork mounted while the new scene is built.
      if (this.staging) {
        for (const child of Array.from(this.root.children)) {
          if (child !== this.staging) child.remove();
        }
      } else {
        this.root.replaceChildren();
      }
      this.curtain = undefined;
      this.layers = [];
      this.screen = id;
      this.refresh = () => {};
      this.root.hidden = false;
    }
    const el = document.createElement('div');
    el.className = 'sheet' + (id < 0 ? ' dark' : '');
    if ([2,7,9,10,11,12,13,14].includes(id))el.classList.add('dark');
    if(id===0||id===1||id===16||id===17)paint(el,'bg/'+(id===0?'journal':id===1?'loading':'counter'));
    if(id>=15&&id<=17)el.classList.add('supplies');
    if(id===16||id===17){
      shopkeeper(el,[22,19,56,31]);
      layer(el,'shop/register',[2,39,21,14],'contain');
      layer(el,'shop/lamp',[83,37,15,16],'contain');
      if(id===17){
        this.stock=StockScene.open(el,[],[],[],new Set(),true,0);
        if(!this.stock)layer(el,'shop/basket',[15,62,70,23]);
      }
      if(id===17)box(el,[0,0,100,100],'dark');
    }
    if(!modal && [12,13,14].includes(id)){
      paint(el,id===13?'bg/journal':'bg/counter');
      box(el,[0,0,100,100],'dark');
    }
    el.dataset.screen = String(id);
    if (modal) {
      this.cancelStockDrag?.();
      el.classList.add('modal');
      const prev = this.layers.at(-1) ?? this.root.firstElementChild;
      if (prev instanceof HTMLElement) prev.inert = true;
      this.layers.push(el);
      if(id!==13)sfx.pop();
    }
    this.root.append(el);
    if(modal||[12,13,14].includes(id))queueMicrotask(()=>presentSheet(el,id));
    return el;
  }
  private pop() {
    const closing=this.layers.pop();
    if(closing){
      closing.inert=true;
      cancelButtons(closing);
      dismissSheet(closing);
    }
    const prev = this.layers.at(-1) ?? this.root.firstElementChild;
    if (prev instanceof HTMLElement) {
      prev.inert = false;
      if (closing?.classList.contains('language-sheet'))
        prev.querySelector<HTMLElement>('.language-choice')?.focus({preventScroll:true});
    }
    this.refresh();
    this.stats();
    this.closeStockedOffer();
  }
  private toast(text: string) {
    text = ui(text);
    this.notice?.remove();
    const el = (this.notice = box(this.root, [9, 76, 82, 7], 'notice', text));
    el.setAttribute('role', 'status');
    setTimeout(() => el.remove(), 2100);
  }
  private stats() {
    this.root.querySelectorAll<HTMLElement>('[data-stat]').forEach((el) => {
      const d = this.data;
      const life = this.infinite ? '∞' : String(d.lives);
      const n = this.host.cash();
      const values: Record<string, string> = {
        cash: n > 99999 ? (n / 1000).toFixed(1) + 'k' : String(n),
        life,
        state: this.infinite
          ? clock(Math.ceil((d.unlimited - Date.now()) / 1000))
          : d.lives === 5
            ? 'Đầy'
            : clock(Math.max(0, Math.ceil((d.next - Date.now()) / 1000))),
        detail: this.infinite
          ? 'Tim vô hạn'
          : d.lives === 5
            ? 'Đã đầy 5/5 trái tim'
            : wording('Bạn còn '+life+'/5 trái tim',life+' of 5 lives'),
      };
      const value = ui(values[el.dataset.stat!]);
      if (el.textContent !== value) el.textContent = value;
    });
  }
  private stat(el: HTMLElement, r: Rect, name: string, color = '#ffedcf') {
    const item = box(el, r, 'cream');
    item.dataset.stat = name;
    item.style.background = color;
    item.style.fontSize = (name === 'state' ? 3.45 : name === 'detail' ? 4.7 : 4.1) + 'cqw';
    this.stats();
  }
  private wallet(el: HTMLElement, shop = false) {
    const x=shop?2:1.8,y=shop?3:2.5;
    this.balance(el,x,y,false);
    this.balance(el,x,y+5.5,true);
  }
  private balance(el:HTMLElement,x:number,y:number,cash:boolean){
    const btn=box(el,[x,y,28,5.4],'wallet',cash?'Kho xu':'Thêm trái tim',()=>{
      if(!cash)this.life();
      else this.shop(el.dataset.screen!=='0');
    });
    layer(btn,'hud/wallet',[9,7,91,84]);
    layer(btn,cash?'icons/coin':'icons/heart',[0,0,39,94],'contain');
    if(!cash)this.stat(btn,[3,13,33,62],'life','transparent');
    layer(btn,'icons/add',[21,54,18,46],'contain');
    this.stat(btn,[39,10,56,72],cash?'cash':'state','transparent');
  }
  boot(index: number) {
    const ready = ['bg/journal','bg/loading','art/logo','journal/cover','journal/card','journal/ring','journal/number',...LEVELS.slice(0,6).map(l=>'portraits/'+l.device.id),'icons/lock'].map((id) => {
      const img = new Image();
      img.src = asset(id);
      return img.decode().catch(() => {});
    });
    void this.loadScene(() => {
      this.index = index;
      const done = loadCollection();
      while (done[this.index] && this.index < LEVELS.length - 1) this.index++;
      this.openDiary(Math.floor(this.index / 6));
    }, ready);
  }

  private async loadScene(enter: Action, pending: Promise<unknown>[] = []) {
    if (!this.root.animate || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      if (!pending.length) return enter();
      const splash = this.loadingSheet();
      await Promise.all(pending);
      if (splash.isConnected) enter();
      return;
    }
    const splash = this.loadingSheet();
    const painted = () => new Promise<void>(resolve =>
      requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
    // Run the short logo beat in parallel with asset decoding and first render.
    const logoBeat = new Promise(resolve => setTimeout(resolve, 800));
    await Promise.all([...pending, painted()]);
    if (!splash.isConnected) return;

    const white = document.createElement('div');
    white.className = 'scene-white';
    white.setAttribute('aria-hidden','true');
    this.staging = splash;
    try {
      enter();
    } finally {
      this.staging = undefined;
    }
    this.curtain = white;
    this.root.append(white);
    try {
      // Allow WebGL to compile and paint under the splash, never on solid white.
      await Promise.all([painted(), logoBeat]);
      if (!white.isConnected) return;
      await white.animate([{opacity:0},{opacity:1}], {
        duration:350, easing:'ease-in', fill:'forwards'
      }).finished;
      if (!white.isConnected) return;
      splash.remove();
      // The center opens immediately. Opacity also fades on older WebViews
      // without support for interpolating registered CSS properties.
      await white.animate([
        { '--restory-iris':'0%', opacity:1 },
        { '--restory-iris':'54%', opacity:.78, offset:.42 },
        { '--restory-iris':'125%', opacity:0 }
      ], { duration:850, easing:'cubic-bezier(.28,.46,.46,1)', fill:'forwards' }).finished;
    } finally {
      splash.remove();
      white.remove();
      if (this.curtain === white) this.curtain = undefined;
    }
  }

  private loadingSheet() {
    const loading = this.sheet(1);
    loading.classList.add('scene-loading');
    const logo = layer(loading,'art/logo',[13,17,74,25],'contain');
    logo.classList.add('brand');
    logo.removeAttribute('aria-hidden');
    logo.setAttribute('role','img');
    logo.setAttribute('aria-label','Little Fix Diary');
    layer(loading,'hud/loading-track',[17,89.6,66,3.4]);
    box(loading,[12,93.3,76,5],'white headline','Đang tải…');
    box(box(loading, [18.8, 90, 62.2, 2.25], 'meter'), [0, 0, 100, 100], 'fill loading');
    return loading;
  }
  clear(index: number) {
    this.sheet(-1).remove();
    this.index = index;
    this.quest = false;
    this.bench = null;
    this.seconds = this.sandCapacity = timers[index].seconds;
    this.elapsed = 0;
    this.revives = 0;
    this.turning = false;
    this.suspendedBench = null;
    this.order = [];
    this.supplyCost = 0;
  }
  private diary(page = Math.floor(this.index / 6)) {
    if (this.screen === 0) this.openDiary(page);
    else void this.loadScene(() => this.openDiary(page));
  }
  private openDiary(page: number) {
    this.host.home();
    this.clear(this.index);
    this.page = page;
    const el = this.sheet(0);
    const spread=box(el,[0,0,100,100],'book-spread');
    layer(spread,'journal/cover',[0,18,90,68]);
    for(let i=0;i<9;i++)layer(spread,'journal/ring',[6,30+i*5.65,11,3]).classList.add('binder-ring');
    this.wallet(el);
    el.classList.add('diary');
    layer(box(el,[84,3,14,8],'home-gear','Cài đặt',()=>this.pause()),'icons/settings',[12,12,76,76],'contain');
    const store = box(el,[0,13.8,18,7.5],'home-store','Cửa hàng',()=>this.shop());
    const basket = layer(store,'icons/store',[9,4,82,92],'contain');
    layer(basket,'icons/store-coin',undefined,'contain').classList.add('basket-coin');
    layer(basket,'icons/store-front',undefined,'contain');
    eraseAds(layer(box(el,[.5,21.8,14,7.2],'home-ads','Gỡ quảng cáo',()=>this.removeAds()),'icons/ads',[4,4,92,92],'contain'));
    this.showPage(el,page);
    swipeBook(el,back=>{
      if(this.layers.length||this.turning||el.inert)return;
      const target=this.page+(back?-1:1);
      if(target<0||target>=Math.ceil(LEVELS.length/6))return;
      unlockAudio();
      return this.showPage(el,target,true);
    });
  }
  private showPage(book: HTMLElement, page: number, manual=false): ReturnType<typeof turnLeaf>|undefined {
    if (this.turning) return;
    const pages = Math.ceil(LEVELS.length / 6);
    const previous = book.querySelector<HTMLElement>('.paper');
    const backwards = page < this.page;
    const paper = box(book.querySelector<HTMLElement>('.book-spread') ?? book,[11.55,18.9,73.2,63.5],'paper');
    const el=paper;
    box(el,[9,0,86,8],'headline paper-heading','Nhật ký sửa đồ');
    layer(el,'journal/underline',[25,6.7,55,1.6]);
    const done = loadCollection();
    for (let k = 0; k < 6; k++) {
      const i = page * 6 + k,
        level = LEVELS[i],
        x = k % 2 ? 54 : 9.2,
        y = [10,38.6,67.2][Math.floor(k / 2)];
      const locked = !this.data.unlockAll && i > 0 && !done[i - 1] && !done[i];
      if (!level) {
        box(el, [x,y,41.3,26], 'end-mark', '✦');
        continue;
      }
      const card = box(
        el,
        [x,y,41.3,26],
        locked ? 'card sealed' : 'card',
        i + 1 + ' · ' + tr(level.device.name),
        () => {
          if (locked) {
            sfx.error();
            this.toast(wording('Hãy sửa xong món đồ ở màn ','Finish level ') + i + wording(' trước nhé!',' first!'));
            return;
          }
          this.intro(i);
        },
      );
      this.thumbnail(card, i, locked);
      box(card, [30,-3,40,16], 'num', String(i + 1));
      const name = tr(level.device.name);
      box(card, [1,77.5,98,21.5], 'caption' + (name.length > 15 ? ' long' : ''), name);
      if (!i && !done[0]) {
        // A new player: show where the first repair starts.
        card.classList.add('first-job');
        card.insertAdjacentHTML('beforeend', tapHand('job-hand'));
        box(card, [-7,101,114,17], 'job-guide', 'Chạm vào đây!');
      }
      if (i >= CHAPTER1) box(card, [3,2,16,13], 'return-icon', i >= 45 ? 'Ⅴ' : i >= 35 ? 'Ⅳ' : 'Ⅲ');
      if(done[i]){
        const stars=Math.min(3,Math.max(0,done[i].stars??0));
        card.classList.add('completed');
        box(card,[80,0,19,19],'journal-check','✓');
        if(stars){
          const row=box(card,[18,60,64,18],'journal-stars');
          row.setAttribute('aria-label',stars+wording(' trên 3 sao',' out of 3 stars'));
          for(let n=0;n<stars;n++)layer(row,'icons/star',[50+(n-stars/2)*29,0,29,100],'contain');
        }
      }
    }
    box(el,[39,93.8,27,5.8],'page-index',page+1+'/'+pages);
    const updateTabs=()=>{
      this.page=page;
      book.querySelectorAll('.nav-tab').forEach((node) => node.remove());
      const tab = (prev: boolean) => {
        const btn = box(
          book,
          [85, prev ? 58.5 : 66, 14, 7],
          'nav-tab',
          prev ? 'Trang trước' : page === pages - 1 ? 'Trang đầu' : 'Trang sau',
          () => {
            this.showPage(book, prev ? page - 1 : (page + 1) % pages);
          },
        );
        layer(btn,'journal/tab');
        layer(btn,prev?'icons/arrow-left':'icons/arrow-right',[8,18,68,64],'contain');
      };
      if (page) tab(true);
      tab(false);
    };
    if (!previous){updateTabs();return;}
    if(!manual)sfx.pageTurn(backwards);
    this.turning=true;
    previous.inert=paper.inert=true;
    return turnLeaf(backwards?paper:previous,backwards,manual,commit=>{
      if(!book.isConnected||!paper.isConnected)return;
      if(commit){
        if(manual)sfx.pageTurn(backwards);
        previous.remove();
        paper.inert=false;
        updateTabs();
      }else{
        paper.remove();
        previous.inert=false;
      }
      this.turning=false;
    });
  }
  private thumbnail(card: HTMLElement, i: number, locked: boolean) {
    const frame = box(card, [9,9,82,64], 'photo' + (locked ? ' locked' : ''));
    placePortrait(frame,LEVELS[i].device.id,i);
    if(locked) layer(frame,'icons/lock',[35,36,30,32],'contain');
  }
  private intro(i: number) {
    this.index = i;
    const fromBook=this.screen===0;
    const overlay=this.sheet(13,fromBook);
    const el=box(overlay,[0,0,100,100],'intro-flight');
    layer(el,'panels/result',[13,23,74,48]);
    sfx.photoCard();
    const level=LEVELS[i];
    const card=box(el,[24.5,27.4,51,23.6],'intro-card');
    const photo=box(card,[5,6,90,77],'intro-picture');
    placePortrait(photo,level.device.id,i);
    const info=box(el,[17,51.5,65,15],'intro-info');
    box(info,[9,3,82,21],'intro-number',wording('Màn ','Level ')+(i+1)+'  ·  '+clock(timers[i].seconds));
    box(info,[1,26,98,28],'intro-name',tr(level.device.name));
    box(info,[3,56,94,44],'intro-story',tr(level.symptom));
    if (i >= CHAPTER1) box(el, [26, 22, 48, 5], 'pill', i >= 45 ? 'Bậc 5 · Chuyên gia' : i >= 35 ? 'Bậc 4 · Nâng cao' : 'Bậc 3 · Thành thạo');
    const best = loadCollection()[i]?.stars;
    this.drawStars(el, best ?? 0, 45.9);
    box(overlay, [25, 70, 50, 8], '', 'Bắt đầu', () => this.play());
    box(overlay, [32, 80, 36, 5], 'pill', 'Nhật ký', () => fromBook ? this.pop() : this.diary());
  }
  private play() {
    this.regen();
    if (!this.infinite && !this.data.lives) {
      this.life();
      return;
    }
    sfx.whoosh();
    const level = this.index;
    void this.loadScene(() => this.host.start(level));
  }

  private async storeAction(run: () => Promise<boolean>, success: Action) {
    if (this.waiting) return;
    this.waiting = true;
    const wait = this.sheet(-1, true);
    box(wait, [12, 43, 76, 12], 'pill', 'Đang xử lý…');
    let ok = false;
    try {
      ok = await run();
    } catch {
      /* disconnected or cancelled */
    } finally {
      this.waiting = false;
      if (wait.isConnected) this.pop();
    }
    if (ok) success();
    else this.toast('Giao dịch chưa hoàn tất');
  }
  private confirm(title: string, accept: Action, slot?: number) {
    const sdk = this.sdk;
    const paid = slot !== undefined;
    if (sdk && paid) {
      const item = storePacks.find((p) => p.slot === slot);
      const remove = slot === -1;
      if (remove ? !sdk.removeAds.enabled : !item || !sdk.shop.isEnabled()) {
        this.toast('Gói này chưa có trên cửa hàng');
        return;
      }
      let price = '';
      void this.storeAction(
        async () => {
          const id = remove ? sdk.removeAds.productId() : item!.productId;
          const products = await sdk.iap.getProducts([id]);
          price = products.find((p) => p.productId === id)?.price ?? '';
          return !!price;
        },
        () => {
          const modal = this.sheet(-1, true);
          const label = remove
            ? 'Gỡ quảng cáo'
            : this.packLabel(slot);
          const el = box(
            modal,
            [9, 32, 82, 32],
            'dialog',
            ui(label) + wording('\nGiá cửa hàng · ','\nStore price · ') + price + wording('\nThanh toán bằng tiền thật','\nReal money purchase'),
          );
          box(el, [6, 70, 39, 21], 'pill', 'Hủy', () => this.pop());
          box(el, [48, 70, 46, 21], 'pill green', 'Mua', () => {
            this.pop();
            if (remove)
              void this.storeAction(async () => (await sdk.removeAds.buy({ where: 'journal' })).adsRemoved, accept);
            else
              void this.storeAction(
                async () => (await sdk.iap.buy(item!.productId, { where: 'journal' })).granted,
                () => {},
              );
          });
        },
      );
      return;
    }
    if (sdk) {
      if (!sdk.ads.enabled) {
        this.toast('Chưa có video thưởng');
        return;
      }
      void this.storeAction(
        () => sdk.ads.showRewarded(),
        () => {
          accept();
          this.save();
          this.stats();
        },
      );
      return;
    }
    const modal = this.sheet(-1, true);
    const el = box(
      modal,
      [9, 32, 82, 32],
      'dialog',
      ui(title) + '\n' + ui(paid ? 'Mua thử · Không trừ tiền thật' : 'Quà thử nghiệm · Không phát quảng cáo'),
    );
    box(el, [6, 70, 39, 21], 'pill', 'Hủy', () => this.pop());
    box(el, [48, 70, 46, 21], 'pill green', 'Xác nhận', () => {
      this.pop();
      accept();
      this.save();
      this.stats();
      sfx.cash();
    });
  }
  private removeAds() {
    if (this.sdk ? this.sdk.removeAds.isRemoved : this.data.ads) {
      this.toast('Đã gỡ quảng cáo bắt buộc');
      return;
    }
    const el = this.sheet(2, true);
    layer(el,'panels/ads-workbench',[8,28,84,40]);
    box(el,[18,29.5,64,5],'headline','Gỡ quảng cáo');
    eraseAds(layer(el,'icons/ads-tv',[26,35.5,48,15],'contain'), true);
    box(el,[13,51.5,74,4],'fine','Tắt quảng cáo bắt buộc');
    box(el,[13,55.9,74,4],'fine','Vẫn có thể xem để nhận quà');
    box(el, [79, 26.5, 14, 7.5], '', 'Đóng', () => this.pop());
    box(el, [27, 62, 46, 9], 'price', 'Gỡ quảng cáo', () =>
      this.confirm(
        wording('Gỡ quảng cáo · 129.000 ₫','Remove ads · 129,000 ₫'),
        () => {
          this.data.ads = true;
          this.pop();
          this.toast('Đã gỡ quảng cáo bắt buộc');
        },
        -1,
      ),
    );
  }
  private life() {
    const el = this.sheet(7, true);
    layer(el,'panels/life',[7,32,86,39]);
    box(el,[15,33,65,5],'white headline','Thêm trái tim');
    layer(el,'icons/heart',[33,39,34,14],'contain');
    box(el,[33,40,34,10],'white headline','+1');
    layer(el,'icons/add',[56,47,9,5],'contain');
    box(el, [77, 33, 13, 8], '', 'Đóng', () => this.pop());
    this.stat(el, [15, 53, 70, 5], 'detail', 'transparent');
    const buy = (free: boolean) => {
      if (this.infinite || this.data.lives === 5) {
        this.toast('Tim đã đầy');
        return;
      }
      this.boost(800, free, 'Thêm 1 trái tim', () => {
        if (this.sdk) {
          this.sdk.lives.add();
          this.regen();
        } else this.data.lives++;
      });
    };
    box(el, [14, 59, 34, 8], 'cost', '800 xu', () => buy(false));
    box(el, [50, 58, 36, 9], '', 'Miễn phí', () => buy(true));
  }
  private quotes = new Map<number,Quote>();
  private fetching?: Promise<void>;
  private quote(slot:number) {
    return this.sdk ? this.quotes.get(slot) : previewPrice(slot);
  }
  private refreshPrices() {
    if (!this.sdk || !storePacks.length || this.fetching) return;
    this.fetching = this.sdk.iap.getProducts(storePacks.map(p=>p.productId)).then(products=>{
      this.quotes.clear();
      for (const item of storePacks) {
        const quote=products.find(p=>p.productId===item.productId);
        if (quote?.price) this.quotes.set(item.slot,quote);
      }
    }).catch(()=>{ this.quotes.clear(); })
      .finally(()=>{
        this.fetching=undefined;
        this.root.querySelectorAll<HTMLElement>('[data-pack-slot]').forEach(card=>this.paintOffer(card));
      });
  }
  private paintOffer(card:HTMLElement) {
    const slot=Number(card.dataset.packSlot);
    const p=offer(slot,this.data.starterClaimed);
    const quote=this.quote(slot);
    const pct=savings(p,quote,this.quote(baseSlot));
    const button=card.querySelector<HTMLElement>('.buy,.coin-buy')!;
    const price=quote ? (this.sdk ? quote.price : ui(quote.price)) : wording('Xem giá','Price');
    button.querySelector<HTMLElement>('.rs-content > span')!.textContent=price;
    button.setAttribute('aria-label',this.packLabel(slot)+' · '+price);
    const badge=card.querySelector<HTMLElement>('.sale-badge,.coin-saving')!;
    badge.style.display=pct?'':'none';
    const label=badge.querySelector<HTMLElement>('.discount')??badge;
    label.textContent=(slot<baseSlot?wording('Giảm giá\n','Save\n'):'−')+pct+'%';
    if(slot>=baseSlot)return;
    const first=slot===0 && !this.data.starterClaimed;
    card.querySelector<HTMLElement>('.bundle-title')!.textContent=first
      ? wording('ƯU ĐÃI LẦN ĐẦU','FIRST PURCHASE') : ui(card.dataset.title!);
    const rewards={time:p.time,hint:p.hints,coin:p.coins,'heart-infinite':p.minutes};
    card.querySelectorAll<HTMLElement>('[data-reward]').forEach(field=>{
      const id=field.dataset.reward as keyof typeof rewards;
      field.textContent='×'+rewards[id];
    });
  }
  private packLabel(slot:number) {
    const p=offer(slot,this.data.starterClaimed);
    const amount=p.coins+wording(' xu',' coins');
    if(slot>=baseSlot)return amount;
    const first=slot===0 && !this.data.starterClaimed;
    return (first?wording('Lần đầu · ','First purchase · '):'')+amount+' · '+p.hints+wording(' gợi ý',p.hints===1?' hint':' hints')
      +' · '+p.time+wording(' thêm giờ',' time boosts')+'\n'+p.minutes+wording(' phút tim vô hạn',' min of unlimited lives');
  }
  private bundle(parent:HTMLElement,i:number,r:Rect){
    const card=box(parent,r,'bundle');
    card.dataset.packSlot=String(i);
    layer(card,'shop/pack-'+['mint','blue','purple','green','gold'][i],[0,11,100,79]);
    layer(card,'shop/'+['driver','multimeter','solder-station','oscilloscope','toolbox'][i],[3,15,27,67],'contain');
    const tag=box(card,[29,3,54,21],'bundle-title',['THỢ HỌC VIỆC','THỢ LÀNH NGHỀ','CHUYÊN GIA','GÓI ĐỘC QUYỀN','BẬC THẦY'][i]);
    card.dataset.title=tag.textContent!;
    paint(tag,'shop/tag');
    layer(card,'panels/clip',[29,3,7,17]);
    layer(card,'shop/rewards',[31,26,63,42]);
    ['time','hint','coin','heart-infinite'].forEach((id,k)=>{
      layer(card,'icons/'+id,[34+k*15,31,11,19],'contain');
      box(card,[32+k*15,51,15,14],'fine').dataset.reward=id;
    });
    card.style.setProperty('--sale-delay', (i * .45) + 's');
    const sale = box(card,[81,0,20,40],'sale-badge');
    layer(sale,'shop/sale');
    box(sale,[5,15,90,65],'discount');
    const btn=box(card,[35,69,49,29],'buy',card.dataset.title,()=>this.pack(i));
    press(btn,'lime-wide','…');
    this.paintOffer(card);
    if(!parent.classList.contains('pack-row'))this.refreshPrices();
  }
  private updateFreeCoins() {
    const remaining = Math.max(0, Math.ceil((this.data.freeCoinsAt - Date.now()) / 1000));
    this.root.querySelectorAll<HTMLElement>('.free-coins').forEach(button => {
      const caption = button.querySelector<HTMLElement>('.rs-content > span')!;
      const text = remaining ? clock(remaining) : ui('Miễn phí');
      if (caption.textContent !== text) caption.textContent = text;
      button.toggleAttribute('disabled', remaining > 0);
      button.setAttribute('aria-label', freeCoins+wording(' xu',' coins') + ' · ' + text);
      const dot = button.parentElement!.querySelector<HTMLElement>('.free-dot')!;
      dot.style.display = remaining ? 'none' : '';
    });
  }

  private shop(vault = false) {
    // One shop at a time: from inside it (or a sheet over it) go to the right shelf instead.
    const open=this.layers.findIndex((l)=>l.dataset.screen==='3'||l.dataset.screen==='6');
    if(open>=0){
      if(this.waiting)return;
      while(this.layers.length>open+1)this.pop();
      const shelf=this.layers[open].querySelector<HTMLElement>('.shop');
      const grid=shelf?.querySelector<HTMLElement>('.coin-grid');
      shelf?.scrollTo({top:vault&&grid?grid.offsetTop:0,behavior:'smooth'});
      return;
    }
    const el=this.sheet(vault?6:3,true);
    window.onShopOpen?.();
    const header=box(el,[0,0,100,28],'shop-header');
    paint(header,'bg/counter','100% 278%').style.backgroundPosition='center 30%';
    shopkeeper(header,[17,5,66,116]);
    paint(box(el,[24,23,52,6],'shop-sign', 'Cửa hàng'),'shop/sign');
    this.wallet(el,true);
    box(el,[86,3,12,7],'','Đóng cửa hàng',()=>this.pop());
    const list=box(el,[0,27.8,100,72.2],'shop');
    list.style.display='block';
    paint(list,'shop/pattern','27% auto').style.backgroundRepeat='repeat';
    if(!vault)for(let i=0;i<baseSlot;i++){
      const row=document.createElement('div');row.className='pack-row';list.append(row);
      this.bundle(row,i,[3,3,94,94]);
    }
    const grid=document.createElement('div');grid.className='coin-grid';list.append(grid);
    paint(box(grid,[18,2,64,14],'white headline','Kho xu'),'shop/tag');
    coins.forEach((amount,i)=>{
      const card=box(grid,[2+(i%3)*32,18+Math.floor(i/3)*40,31,38],'coin-card');
      layer(card,'shop/price-card');
      const pack = layer(card,'shop/coins-'+(i+1),[16,19,68,32],'contain');
      if (amount >= 6000) {
        pack.classList.add('premium-coins');
        pack.style.setProperty('--glint-delay', (i - 3) * .68 + .28 + 's');
        const glints = document.createElement('span');
        glints.className = 'coin-glints';
        pack.append(glints);
      }
      box(card,[3,51,94,17],'coin-label',amount.toLocaleString(wording('vi-VN','en-US')));
      const btn=box(card,[2,70,96,27],'coin-buy',amount+wording(' xu',' coins'),()=>{
          if (!i && this.data.freeCoinsAt > Date.now()) return;
          this.confirm(
            amount + wording(' xu',' coins') + (i ? ' · ' + previewPrice(i+baseSlot-1).price : ''),
            () => {
              if (!i) {
                const now = Date.now();
                if (this.data.freeCoinsAt > now) return;
                this.data.freeCoinsAt = now + freeCoinDelay;
                this.updateFreeCoins();
              }
              this.host.credit(amount);
              this.toast('+' + amount + wording(' xu',' coins'));
            },
            i ? i + baseSlot - 1 : undefined,
          );
      });
      press(btn,'lime-pill',i?'…':'Miễn phí');
      if (i) {
        card.dataset.packSlot=String(i+baseSlot-1);
        box(card,[53,1,43,15],'coin-saving');
        this.paintOffer(card);
      } else {
        btn.classList.add('free-coins');
        layer(card,'icons/notice',[76,65,22,14],'contain').classList.add('free-dot');
        this.updateFreeCoins();
      }
    });
    this.refreshPrices();
  }
  private pack(i: number) {
    this.confirm(previewPrice(i).price+' · '+this.packLabel(i),()=>this.grantPack(i),i);
  }
  private grantPack(slot: number) {
    const p=offer(slot,this.data.starterClaimed);
    this.host.credit(p.coins);
    if (slot >= baseSlot) {
      this.toast('+'+p.coins+wording(' xu',' coins'));
      return;
    }
    this.data.hints += p.hints;
    this.data.time += p.time;
    this.data.unlimited = Math.max(Date.now(),this.data.unlimited)+p.minutes*60000;
    if(slot===0){
      this.data.starterClaimed=true;
      this.root.querySelectorAll<HTMLElement>('[data-pack-slot="0"]').forEach(card=>this.paintOffer(card));
    }
    this.toast('Đã nhận gói dụng cụ');
    this.refresh();
    this.closeStockedOffer();
  }
  private closeStockedOffer() {
    const screen = this.layers.at(-1)?.dataset.screen;
    if ((screen === '9' && this.data.hints > 0) || (screen === '10' && this.data.time > 0))
      this.pop();
  }
  private boost(cost: number, free: boolean, title: string, apply: Action) {
    const grant = () => {
      apply();
      this.pop();
      this.save();
      this.stats();
      sfx.sparkle();
      if (!this.bench && !this.quest) this.toast(title);
    };
    if (free) this.confirm(title, grant);
    else if (this.host.cash() < cost) {
      this.shop(true);
      this.toast('Bạn chưa đủ xu');
    } else {
      this.host.credit(-cost);
      grant();
    }
  }
  private addSeconds(amount: number) {
    // Credit immediately even if the HUD is replaced during the flight.
    this.sandCapacity = this.seconds <= 0 ? amount : Math.max(this.sandCapacity, this.seconds + amount);
    this.seconds += amount;
    const timer = this.root.querySelector<HTMLElement>('.clock');
    if (!timer || !timer.animate) return;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const bounds = this.root.getBoundingClientRect();
    const target = timer.getBoundingClientRect();
    const source = this.layers.length ? null : this.root.querySelector('.booster')?.getBoundingClientRect();
    const x = target.left + target.width / 2 - bounds.left;
    const y = target.top + target.height / 2 - bounds.top;
    const dx = (source ? source.left + source.width / 2 : bounds.left + bounds.width / 2) - bounds.left - x;
    const dy = (source ? source.top : bounds.top + bounds.height * .46) - bounds.top - y;
    const tag = document.createElement('span');
    tag.className = 'bonus-time';
    tag.textContent = '+' + amount + 's';
    tag.style.left = x + 'px';
    tag.style.top = y + 'px';
    this.root.append(tag);
    const flight = tag.animate(reduced ? [
      {opacity:1, translate:'0 5cqh'}, {opacity:0, translate:'0 5cqh'}
    ] : [
      {opacity:0, translate:dx+'px '+dy+'px', scale:.55},
      {opacity:1, translate:dx+'px '+dy*.93+'px', scale:1.16, offset:.18},
      {opacity:1, translate:(dx*.65+bounds.width*.12)+'px '+dy*.62+'px', scale:1, offset:.55},
      {opacity:1, translate:dx*.15+'px '+dy*.15+'px', scale:.86, offset:.88},
      {opacity:0, translate:'0 0', scale:.45}
    ], {duration:820, easing:'ease-in-out'});
    flight.oncancel = () => tag.remove();
    flight.onfinish = () => {
      tag.remove();
      if (!timer.isConnected) return;
      timer.animate([{filter:'brightness(1.85)',scale:reduced?1:1.12},{filter:'brightness(1)',scale:1}],{duration:320,easing:'ease-out'});
    };
  }
  private revealHint(bench: Bench) {
    if (!this.root.animate) {
      bench.useHint();
      return;
    }
    const veil = document.createElement('div');
    veil.className = 'hint-intro';
    this.hintIntro = veil;
    this.root.append(veil);
    const bulb = layer(veil,'icons/hint',[36,41,28,18],'contain');
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const intro = bulb.animate(reduced ? [{opacity:1},{opacity:0}] : [
      {opacity:0,scale:.22,rotate:'-16deg'},
      {opacity:1,scale:1.16,rotate:'7deg',offset:.32},
      {opacity:1,scale:1,rotate:'0deg',offset:.51},
      {opacity:1,scale:1.04,rotate:'0deg',offset:.74},
      {opacity:0,scale:.68,translate:'0 -2cqh'}
    ], {duration:reduced?260:740,easing:'ease-in-out'});
    intro.onfinish = intro.oncancel = () => {
      veil.remove();
      if (this.hintIntro !== veil) return;
      this.hintIntro = undefined;
      if (this.bench === bench && bench.phase !== 'done') bench.useHint();
    };
  }
  private help(hint: boolean) {
    if (!this.bench || this.blocking || this.bench.phase === 'done') return;
    if (hint && !this.bench.bulbOn()) {
      this.toast('Chưa có gợi ý cho bước này');
      return;
    }
    const bench = this.bench;
    if (hint && (bench.mini?.hintT ?? bench.hintT) > 0) return;
    if (!hint && this.root.querySelector('.bonus-time')) return;
    const field = hint ? 'hints' : 'time';
    const apply = () => hint ? this.revealHint(bench) : this.addSeconds(60);
    if (this.data[field] > 0) {
      this.data[field]--;
      apply();
      this.save();
      this.refresh();
      sfx.sparkle();
      return;
    }
    const el = this.sheet(hint ? 9 : 10, true);
    this.balance(el,36,9,true);
    layer(el,'panels/letter',[8,15,84,49]);
    layer(el,'panels/polaroid',[34,19,32,16]).style.rotate='-6deg';
    layer(el,'panels/clip',[35,17,8,6]);
    layer(el,hint?'icons/hint':'icons/time',[40,20,20,12],'contain');
    box(el,[16,36,68,6],'headline',hint?'Bạn cần gợi ý?':'Thêm 60 giây?');
    box(el,[17,42,66,6],'fine',hint?'Xem thao tác tiếp theo để sửa món đồ này.':'Thêm thời gian để hoàn thành bước đang làm.');
    box(el, [75, 17, 14, 8], '', 'Đóng', () => this.pop());
    const title = hint ? 'Gợi ý bước tiếp theo' : '+60 giây';
    const y=49;
    box(el, [15, y, 32, 8], 'cost', boosterCost+' xu', () => this.boost(boosterCost, false, title, apply));
    box(el, [48, y, 36, 8], '', 'Miễn phí', () => this.boost(boosterCost, true, title, apply));
    this.bundle(el,0,[5,65,90,22]);
  }
  private languageMenu() {
    const sheet=this.sheet(11,true);
    sheet.classList.add('language-sheet');
    const title=wording('Ngôn ngữ','Language');
    const panel=box(sheet,[8,20,84,50],'settings-card language-card');
    panel.setAttribute('role','dialog');
    panel.setAttribute('aria-modal','true');
    panel.setAttribute('aria-label',title);
    box(panel,[3,21,94,75],'settings-liner');
    box(panel,[14,0,72,21],'settings-title',title);
    box(panel,[92,10.5,15,15],'settings-x','Đóng',()=>this.pop());
    const choices = [['en','English (US)'],['vi','Tiếng Việt']] as const;
    choices.forEach(([code,name],i)=>{
      const selected=code===lang;
      const row=box(panel,[9,29+i*31,82,27],'language-row',name,()=>{
        if(selected){this.pop();return;}
        setLang(code);
        updateLocale(this.root);
        this.diary(this.page);
        this.pause();
        this.layers.at(-1)?.querySelector<HTMLElement>('.language-choice')?.focus({preventScroll:true});
      });
      row.setAttribute('aria-pressed',String(selected));
      row.lang=code==='en'?'en-US':'vi';
      press(row,selected?'lime-wide':'aqua-wide',name);
      if(selected){
        const tick=document.createElement('span');
        tick.className='language-check';
        tick.setAttribute('aria-hidden','true');
        row.querySelector('.rs-face')!.append(tick);
        row.focus({preventScroll:true});
      }
    });
  }

  private pause() {
    const el = this.sheet(11, true);
    const home=this.screen===0;
    const panel=box(el,[7,20,86,60],'settings-card'+(home?' home-settings':''));
    panel.setAttribute('role','dialog');
    panel.setAttribute('aria-label',ui(home?'Cài đặt':'Tạm dừng'));
    box(panel,home?[3,16,94,80]:[3,10,94,87],'settings-liner');
    box(panel,[14,0,72,home?16:11],'settings-title',ui(home?'Cài đặt':'Tạm dừng'));
    box(panel,[93,home?8:6,14,14],'settings-x','Đóng',()=>this.pop());
    (['music','sound','haptic'] as const).forEach((key,i)=>{
      const label=['Âm nhạc','Âm thanh','Rung'][i];
      const btn=box(panel,[7+i*29,home?20:15,28,home?27:24],'settings-option',label,()=>{
        audioSettings.set(key,!audioSettings.get(key));
        update();
        if(key==='haptic')haptic();
      });
      layer(btn,'panels/option',[10,0,80,70]);
      layer(btn,'icons/'+key,[19,9,62,51],'contain');
      box(btn,[0,71,100,27],'option-name',i===2?'Rung động':label);
      const update=()=>{
        const on=audioSettings.get(key);
        btn.classList.toggle('off',!on);
        btn.setAttribute('aria-pressed',String(on));
      };
      update();
    });
    box(panel,[12,home?48:40,76,.6],'settings-rule');
    if(home){
      const language = box(panel,[9,51,82,16],'language-choice',
        wording('Ngôn ngữ · Tiếng Việt','Language · English (US)'),()=>this.languageMenu());
      language.setAttribute('aria-haspopup','dialog');
      press(language,'lime-wide',wording('Tiếng Việt','English (US)'));
      const bars=document.createElement('span');
      bars.className='language-bars';
      bars.setAttribute('aria-hidden','true');
      language.querySelector('.rs-face')!.append(bars);
    }else{
      box(panel,[9,44,82,17],'wide','Trang chủ',()=>this.diary());
      box(panel,[9,62,82,17],'wide','Chơi lại',()=>this.play());
    }
    const toggle=box(panel,[10,home?71:81,80,home?15:11],'test-levels','Mở khóa tất cả màn',()=>{
      this.data.unlockAll = !this.data.unlockAll;
      this.save();
      updateToggle();
      const book = this.root.querySelector<HTMLElement>('.diary');
      if (book) {
        book.querySelectorAll('.paper').forEach((paper) => paper.remove());
        this.turning = false;
        this.showPage(book, this.page);
      }
    });
    const updateToggle = () => {
      toggle.setAttribute('aria-pressed', String(this.data.unlockAll));
      toggle.textContent = wording('Test · Mở khóa ' + LEVELS.length + ' màn  ' + (this.data.unlockAll ? '✓ BẬT' : 'TẮT'),
        'Test · Unlock all levels ' + (this.data.unlockAll ? '✓ ON' : 'OFF'));
    };
    updateToggle();
  }
  repair(bench: Bench) {
    this.bench = bench;
    const el = this.sheet(8);
    el.classList.add('hud');
    const updateLightGuide = installLight(el, bench, this.index + 1);
    const zoom = box(el, [90, 78, 9, 18], 'zoom');
    const plus = box(zoom, [0, 0, 100, 23], 'zoom-step', 'Phóng to', () => bench.setZoom(bench.zoomTarget + 0.1));
    const slider = document.createElement('input');
    slider.type = 'range';
    slider.min = '80';
    slider.max = '150';
    slider.step = '1';
    slider.setAttribute('aria-label', ui('Độ phóng đại'));
    slider.setAttribute('aria-orientation', 'vertical');
    slider.oninput = () => bench.setZoom(Number(slider.value) / 100);
    zoom.append(slider);
    const reset = box(zoom, [-20, -19, 122, 17], 'zoom-reset', 'Đặt lại kích thước', () => bench.setZoom(1));
    const minus = box(zoom, [0, 77, 100, 23], 'zoom-step', 'Thu nhỏ', () => bench.setZoom(bench.zoomTarget - 0.1));
    minus.textContent = '−';
    plus.textContent = '+';
    el.style.backgroundImage = 'none';
    this.controls(el);
    const refreshHud = this.refresh!;
    let hideValue = 0;
    const revealValue = () => {
      zoom.classList.add('adjusting');
      window.clearTimeout(hideValue);
      hideValue = window.setTimeout(() => zoom.classList.remove('adjusting'), 1500);
    };
    zoom.addEventListener('pointerdown', revealValue);
    this.refresh = () => {
      refreshHud();
      updateLightGuide(this.elapsed);
      zoom.hidden = !!(bench.mini || bench.phase === 'done');
      const pct = Math.round(bench.zoomTarget * 100);
      if (slider.value !== String(pct)) slider.value = String(pct);
      if (reset.textContent !== pct + '%') {
        if (reset.textContent) revealValue();
        reset.textContent = pct + '%';
        slider.setAttribute('aria-valuetext', pct + '%');
      }
      slider.toggleAttribute('disabled', !bench.canZoom);
      minus.toggleAttribute('disabled', pct <= 80 || !bench.canZoom);
      plus.toggleAttribute('disabled', pct >= 150 || !bench.canZoom);
    };
    this.refresh();
  }
  private checklist(bench:Bench) {
    // A modal takes a snapshot and pauses both the clock and bench input.
    const sheet = this.sheet(-1,true);
    sheet.classList.add('parts-checklist');
    const close = () => {
      if (this.layers.at(-1) !== sheet) return;
      this.pop();
      this.root.querySelector<HTMLElement>('.checklist-key')?.focus({preventScroll:true});
    };
    sheet.onclick = e => { if(e.target === sheet) close(); };
    sheet.onkeydown = e => { if(e.key === 'Escape') close(); };
    const panel = box(sheet,[7,12,86,76],'check-paper');
    const title = wording('Phiếu sửa đồ','Repair checklist');
    panel.setAttribute('role','dialog');
    panel.setAttribute('aria-modal','true');
    panel.setAttribute('aria-label',title);
    const label = (parent:HTMLElement,style:string,value:string) => {
      const node=document.createElement('span');
      node.className=style;
      node.textContent=value;
      parent.append(node);
      return node;
    };
    label(panel,'check-heading',title);
    const phases = label(panel,'check-phases','');
    const fitting = bench.phase === 'rebuild' || bench.phase === 'done';
    const active = bench.phase === 'apart' ? 0 : fitting ? 2 : 1;
    [t('takeApart'),t('repairClean'),t('rebuild')].forEach((name,i)=>{
      const item=label(phases,i<active?'complete':i===active?'current':'',name);
      if(i===active)item.setAttribute('aria-current','step');
    });
    const rows=document.createElement('div');
    rows.className='check-rows';
    rows.tabIndex=0;
    panel.append(rows);
    const screws=bench.parts.filter(p=>p.def.kind==='screw');
    for(const p of bench.parts){
      if(p.def.kind==='screw')continue;
      const out=p.state==='out';
      const known=out || p.seen;
      const row=label(rows,'check-row','');
      const icon=document.createElement('canvas');
      icon.width=icon.height=112;
      row.append(icon);
      const c=icon.getContext('2d');
      if(c){
        const scale=94/Math.max(p.def.w,p.def.h);
        c.translate(56,56);c.scale(scale,scale);
        p.def.draw(c,bench.ds(p));
      }
      if(!known)row.classList.add('unseen');
      label(row,'check-name',known?tr(p.def.name):t('strangePart'));
      const [state,status] = !known ? ['pending','?']
        : fitting ? out ? ['pending',wording('Chờ lắp','To fit')] : ['complete',t('fitted')]
        : p.dirt ? ['dirty',t('dirty')]
        : p.broken && !p.fixed ? ['fault',t('fixIt')]
        : out ? ['complete',p.fixed || p.polished ? wording('Đã xong','Done') : t('out')]
        : ['pending',wording('Chưa tháo','In place')];
      label(row,'check-state '+state,status);
    }
    const count=screws.filter(p=>p.state===(fitting?'in':'out')).length;
    label(panel,'check-footer',t('screws')+' · '+(fitting?t('fitted'):t('out'))+'  '+count+'/'+screws.length);
    const exit=box(panel,[85,1,13,8],'check-close','Đóng',close);
    exit.focus({preventScroll:true});
  }
  private controls(el: HTMLElement) {
    const repair = !!this.bench,
      receipt = this.screen === 17,
      cashier = this.screen === 16;
    const timer=box(el,[7,3,21,4.6],'meter clock');
    const sand = installHourglass(box(el, [1.5, 1.85, 9, 6.9], 'time-icon'));
    if(!repair){
      const title=box(el,[6,9,88,6],'task-title white',receipt?'Kiểm tra hóa đơn':cashier?'Đặt từng món lên bàn':'Kéo đồ trên phiếu vào giỏ');
      title.dataset.step=receipt?'3/3':cashier?'2/3':'1/3';
    }
    const progress = meter(el, [31,3,48,4.6]);
    const showList = () => {
      const b = this.bench;
      if (b && !b.mini && b.phase !== 'done' && !this.blocking) this.checklist(b);
    };
    const task = repair ? box(el,[3,9,81,5.8],'task-title','Danh sách',showList) : null;
    const listKey = repair ? box(el,[85,9,12,5.8],'checklist-key','Danh sách',showList) : null;
    if (listKey) {
      press(listKey,'sky-square','','checklist');
      listKey.setAttribute('aria-haspopup','dialog');
    }
    box(el, [85, 2, 12, 6.7], 'pause-key', 'Tạm dừng', () => this.pause());
    const syncBoosters: Action[] = [];
    if (repair) {
      for (let i = 0; i < 2; i++) {
        const button = box(el, [3 + i * 18.7, 89, 18, 9], 'boost', i ? 'Gợi ý' : 'Thêm giờ',
          () => this.help(!!i));
        button.classList.add('booster');
        const count = layer(button.querySelector<HTMLElement>('.rs-face')!, '', [69,-9,39,43]);
        count.classList.add('boost-count');
        let previous = -1;
        syncBoosters.push(() => {
          const n = i ? this.data.hints : this.data.time;
          if (previous === n) return;
          previous = n;
          button.classList.toggle('has-stock', n > 0);
          count.textContent = n > 0 ? String(n) : '';
          button.setAttribute('aria-description', n > 0
            ? wording('Còn ' + n + ' lượt', n + ' remaining')
            : wording('Dùng xu hoặc xem quảng cáo', 'Use coins or watch an ad'));
        });
      }
    }
    let old = -1;
    this.refresh = () => {
      for (const sync of syncBoosters) sync();
      sand(this.seconds, this.sandCapacity, this.elapsed);
      const time = clock(Math.ceil(this.seconds));
      if (timer.textContent !== time) {
        timer.textContent = time;
        timer.classList.toggle('urgent', this.seconds <= 15);
      }
      if (task && this.bench) {
        const b = this.bench;
        const hideList = !!b.mini || b.phase === 'done';
        if (listKey && listKey.hidden !== hideList) {
          listKey.hidden = hideList;
          task.toggleAttribute('disabled',hideList);
          task.style.left = hideList ? '9%' : '3%';
        }
        el.classList.toggle('focused', !!(b.focus || b.mini));
        const name = tr(LEVELS[this.index].device.name);
        const line = b.focus
          ? wording('Làm sạch ','Clean the ') + tr(b.focus.def.name).toLowerCase()
          : b.mini
            ? b.mini.host?.title || ui('Sửa linh kiện')
            : b.phase === 'apart' && b.parts.some((p) => p.def.kind === 'screw' && p.state === 'in' && b.visibleOnSide(p) && b.canRemove(p))
              ? wording('Tháo vít ','Remove screws from the ') + name.toLowerCase()
              : b.phaseLabel().line;
        if (task.textContent !== line) task.textContent = line;
      }
      const pct = this.bench
        ? Math.round(this.bench.progress() * 100)
        : receipt
          ? 90
          : cashier
            ? 65 +
              Math.round(
                (25 * this.placed.size) /
                  Math.max(
                    1,
                    this.counts.reduce((a, b) => a + b, 0),
                  ),
              )
            : Math.round(
                (65 * this.counts.reduce((a, b) => a + b, 0)) /
                  (this.order.length ? this.order.reduce((n, item) => n + item.count, 0) : 6),
              );
      if (old !== pct) {
        progress(pct / 100);
        old = pct;
      }
    };
    this.refresh();
  }
  private supplyWait=0;
  private resetSupplyGuide(){
    this.supplyWait=0;
    this.root.querySelector('.supply-guide')?.remove();
  }
  private guideSupply(dt:number){
    const delay=this.suspendedBench?.host.guideDelay;
    if(!delay)return;
    this.supplyWait+=dt;
    if(this.supplyWait<delay || this.cancelStockDrag)return;
    const target=this.root.querySelector<HTMLElement>('[data-next="1"]');
    if(!target)return;
    this.resetSupplyGuide();
    const dest=target.classList.contains('stock-unit')?'.shopping-basket':
      target.classList.contains('stock-piece')?'.counter-mat':null;
    const r=this.root.getBoundingClientRect(),start=target.getBoundingClientRect();
    const end=(dest && this.root.querySelector(dest)?.getBoundingClientRect()) || start;
    this.root.insertAdjacentHTML('beforeend',tapHand('supply-guide'));
    const finger=this.root.querySelector<SVGElement>('.supply-guide')!;
    const pose=(b:DOMRect,k:number)=>'translate('+(b.left+b.width/2-r.left-r.width*.03)+'px,'+
      (b.top+b.height/2-r.top-r.width*.01)+'px) scale('+k+')';
    const motion=finger.animate([
      {transform:pose(start,1),opacity:0},
      {transform:pose(start,.85),opacity:1,offset:.16},
      {transform:pose(end,1),opacity:1,offset:.8},
      {transform:pose(end,.9),opacity:0}
    ],{duration:1450,iterations:2,easing:'ease-in-out'});
    motion.onfinish=()=>finger.remove();
  }
  tick(dt: number) {
    if (!this.active || document.hidden) return;
    const sec = Math.floor(Date.now() / 1000);
    if (sec !== this.lastSecond) {
      this.lastSecond = sec;
      if (this.layers.length) this.updateFreeCoins();
      this.regen();
      this.stats();
    }
    if (this.revealing || this.screen === 1 || this.hintIntro || (this.screen !== 8 && !this.quest) || this.layers.length) return;
    if(this.screen === 15 && this.root.querySelector('.ticket-veil'))return;
    if(this.quest)this.guideSupply(dt);
    const before = Math.ceil(this.seconds);
    if (this.bench?.phase === 'done') {
      this.refresh();
      return;
    }
    this.elapsed += dt;
    this.seconds = Math.max(0, this.seconds - dt);
    if (!this.seconds) {
      this.refresh();
      this.offerRevive();
      return;
    }
    if (before !== Math.ceil(this.seconds) && this.seconds < 10) sfx.tick();
    this.refresh();
  }
  private offerRevive() {
    const el = this.sheet(-1, true);
    el.classList.add('revive');
    this.balance(el,20,6,false);
    this.balance(el,52,6,true);
    box(el, [15, 14, 70, 6], 'revive-title', 'Hồi sinh');
    const bench=this.bench;
    const remaining=bench?.phase==='rebuild'?bench.parts.length-bench.countIn():0;
    const close=bench && remaining>0 && bench.progress()>=.80;
    box(el,[8,20,84,6],'white revive-note',close
      ? wording('Còn '+remaining+' chi tiết cần lắp. Tiếp tục nhé?',remaining+(remaining===1?' part left.':' parts left.')+' Keep going?')
      : 'Hết giờ! Bạn muốn tiếp tục sửa đồ không?');
    box(el, [83, 14, 11, 5.5], 'pill close-revive', '×', () => this.lose()).setAttribute('aria-label', ui('Đóng'));
    box(el, [29, 26.5, 42, 16.5], 'hourglass');
    box(el, [30, 43, 40, 5], 'revive-title', '+30s');
    const resume = () => {
      this.addSeconds(30);
      this.revives++;
    };
    box(el, [13, 50, 33, 7], 'cost', reviveCost + wording(' xu',' coins'), () => this.boost(reviveCost, false, '+30 giây', resume));
    const reward=box(el,[49,50,39,7],'revive-video','Tiếp tục',()=>
      this.boost(reviveCost,true,'+30 giây',resume));
    reward.setAttribute('aria-description',ui('Xem video thưởng để nhận thêm 30 giây'));
    this.bundle(el,0,[5,64,90,22]);
  }
  private lose() {
    this.host.lost();
    if (!this.infinite && this.sdk) {
      this.sdk.lives.consume();
      this.regen();
    } else if (!this.infinite) {
      if (this.data.lives === 5) this.data.next = Date.now() + 1800000;
      this.data.lives = Math.max(0, this.data.lives - 1);
      this.save();
    }

    this.quest = false;
    const el = this.sheet(14);
    sfx.error();
    this.resultFrame(el, false, 0);
    box(el,[23,65,34,6],'headline','Hết giờ!');
    layer(el,'icons/heart',[57,65,10,6],'contain');
    box(el,[67,65,10,6],'headline',this.infinite?'∞':'−1');
    box(el,[31,78,38,9],'result-retry','Chơi lại',()=>this.play());
  }

  private resultFrame(el: HTMLElement, won: boolean, stars: number) {
    el.classList.add('result-sheet',won?'won':'lost');
    this.balance(el,20,won?13:12,false);
    this.balance(el,52,won?13:12,true);
    // Put tabs behind the paper, leaving their icons and tap targets outside.
    const tab = (y:number, retry:boolean) => {
      const btn = box(el,[2,y,18,8],'result-tab',retry?'Chơi lại':'Nhật ký',
        ()=>retry?this.play():this.diary());
      layer(btn,retry?'icons/retry':'icons/home',[10,20,62,60],'contain');
    };
    tab(won?40:44,false);
    if(won)tab(50,true);
    const ads=box(el,[80,won?40:44,18,8],'result-tab ad-tab','Gỡ quảng cáo',()=>this.removeAds());
    eraseAds(layer(ads,'icons/ads',[17,-10,90,107],'contain'));
    layer(el,'panels/result',[16,won?26:21,68,won?51:54]);
    const dev=LEVELS[this.index].device;
    const y=won?30:22;
    const card=box(el,[26,y,48,won?30:33],'win-card');
    const frame=box(card,[5,5,90,77],'win-stage');
    placePortrait(frame,dev.id,this.index);
    this.drawStars(el,stars,won?54:49);
    box(el,[23,won?61.5:57,54,5.8],'win-name',tr(dev.name));
  }
  private drawStars(el: HTMLElement, stars: number, y: number) {
    const row = box(el, [29, y, 42, 6.6], 'rating');
    row.setAttribute('aria-label', stars + wording(' trên 3 sao',' out of 3 stars'));
    for (let i = 0; i < 3; i++) {
      const star = box(row, [4 + i * 31, 0, 30, 100], i < stars ? 'star lit' : 'star', '★');
      star.style.animationDelay = (265+i*74)+'ms';
    }
  }
  win(earned: number, stars = 1) {
    this.earned = earned;
    this.claimed = false;
    const el = this.sheet(12);
    this.resultFrame(el,true,stars);
    layer(el,'panels/ribbon-win',[17,19,66,10]);
    box(el,[23,19.5,54,6],'headline white','Sửa xong!');
    sfx.fanfare();
    for (let i = 0; i < 18; i++) {
      const piece = box(el, [5 + ((i * 37) % 90), 22, 1.6, 1.6], 'confetti');
      piece.style.background = ['#ffbc27', '#ff675e', '#4de4ca'][i % 3];
      piece.style.animationDelay = (i % 7) * 0.08 + 's';
    }
    box(el,[21,68,58,5],'win-pay',wording('Đã nhận ','Earned ') + this.earned + wording(' xu',' coins'));
    if (stars < 3)
      box(
        el,
        [13, 3, 74, 8],
        'cream star-requirement',
        wording('Đạt 3 sao khi sửa trong ','For 3 stars, finish in ')+clock(timers[this.index].seconds)+wording(', không hồi sinh và sai tối đa 2 lần.',', with no revives and at most 2 mistakes.'),
      );
    const rewardRect: Rect = [8,81,40,9];
    const reward = box(el, rewardRect, '', 'Nhận 200 xu', () => {
      if (!this.claimed)
        this.confirm('Nhận thêm 200 xu', () => {
          this.claimed = true;
          this.host.credit(200);
          reward.remove();
          box(el, rewardRect, 'pill', 'Đã nhận ✓');
        });
    });
    const last = this.index === LEVELS.length - 1;
    box(el, [51,81,41,9], last ? 'pill' : '', last ? 'Nhật ký' : 'Màn tiếp theo', () =>
      last ? this.diary() : this.intro(this.index + 1),
    );
  }

  requestSupplies(bench = this.bench) {
    if (!bench || this.supplyCost || this.quest) return;
    const order = supplyOrder(this.index, LEVELS[this.index]);
    if (!order.length) return;
    const tool=driverFor(LEVELS[this.index].device.id);
    order.push({label:tool.label,partId:'@driver',count:1,unit:0,icon:'',target:tool.code});
    this.order = order;
    this.suspendedBench = bench;
    this.bench = null;
    this.quest = true;
    this.placed.clear();
    this.picked=[];
    this.counts = order.map(() => 0);
    this.pickSupplies();
  }
  // Each unit has a stable place, including duplicate wires and solder spools.
  private get goods() {
    return this.order.flatMap((item) => Array.from({ length: item.count }, () => item));
  }
  private stockSlots(parent: HTMLElement, className: string) {
    const goods = this.goods;
    const rows = goods.length > 4 ? 2 : 1,
      cols = Math.ceil(goods.length / rows);
    return goods.map((item, i) => {
      const row = Math.floor(i / cols);
      const count = Math.min(cols, goods.length - row * cols);
      const width = 100 / cols;
      const node = box(
        parent,
        [50 + ((i % cols) - count / 2) * width, (row * 100) / rows, width, 100 / rows],
        className,
      );
      node.style.backgroundImage = supplySprites[item.label];
      node.setAttribute('role', 'img');
      node.setAttribute('aria-label', ui(item.label));
      return node;
    });
  }

  private shopHeart(el:HTMLElement,x:number,y:number) {
    const heart=box(el,[x,y,10,6],'shop-heart','♥');
    heart.setAttribute('aria-hidden','true');
    heart.onanimationend=()=>heart.remove();
    sfx.ting();
  }

  private pickSupplies() {
    const el = this.sheet(15);
    this.controls(el);
    const shelf = box(el,[7,20,86,21.4],'stock-cabinet');
    const bins = box(el,[1,58.5,98,11],'stock-table');
    const list=box(el,[63,70.5,36,17.8],'supply-list');
    const tally=box(list,[8,2,84,20],'ticket-heading');
    tally.setAttribute('aria-live','polite');
    layer(list,'panels/clip',[1,-6,10,24],'contain');
    const totalUnits=this.goods.length;
    const missing = () => this.counts.findIndex((n, i) => n < this.order[i].count);
    const go = () => {
      if (missing() < 0) this.checkout(false);
      else this.toast('Chọn đủ vật tư trên phiếu nhé!');
    };
    const basket = box(el, [20,70,42,19],'shopping-basket','Đến quầy', go);
    const next = box(el, [22, 90, 56, 8], 'pill green', 'Đến quầy', go);
    let slots:HTMLElement[]=[];
    const bill=box(el,[22,90.5,56,7],'basket-total');
    layer(bill,'icons/coin',[4,12,20,76],'contain');
    const amount=box(bill,[22,0,76,100],'');
    const rows = this.order.map((item, i) => {
      const height=Math.min(29,73/this.order.length);
      const mark=box(list,[5,59-(this.order.length/2-i)*height,90,height],'ticket-line');
      box(mark,[0,5,15,90],'stock-art').style.backgroundImage=supplySprites[item.label];
      const tick=box(mark,[80,3,20,94],'stock-tick');
      box(mark,[15,0,65,100],'stock-name',item.partId==='@driver'?'Tua vít '+item.target:item.label);
      return { mark, tick };
    });
    // Shelf ids refer to physical pieces. Checkout uses stable order ids regardless
    // of which of the three copies the player grabbed, or the order of the drops.
    const labels:string[]=[], shelfPicked:number[]=[], buttons:HTMLElement[]=[];
    const trays:string[]=[];
    const quantities=new Map<string,number>();
    for(const {label,partId,count} of this.order){
      if(partId!=='@driver')quantities.set(label,(quantities.get(label)??0)+count);
    }
    for(const [label,quantity] of quantities)
      for(let n=0;n<quantity;n+=3)trays.push(label);
    const alternatives=['Cáp dẹt','Gioăng cao su','Thiếc hàn','Đệm phím','Dây điện','Khăn lau',
      'Gel vệ sinh','Tăm vệ sinh','Bóng thổi bụi','Dầu lò xo','Phim bảo vệ','Lá màn trập'].filter(l=>!trays.includes(l));
    for(let j=0;trays.length<6;j++)trays.push(alternatives[(this.index+j)%alternatives.length]);
    for(let j=trays.length-1;j>0;j--){
      const k=(this.index*13+j*7)%(j+1);
      [trays[j],trays[k]]=[trays[k],trays[j]];
    }
    const take=(id:number)=>{
      const label=labels[id];
      const i=this.order.findIndex((l,j)=>l.label===label && this.counts[j]<l.count);
      if(i<0){
        sfx.error();
        this.toast(this.order.some(l=>l.label===label)?wording('Đã đủ '+label,'You have enough of this item'):driverByName(label)?'Chọn đúng đầu vít trên phiếu nhé!':ui(label)+wording(' không có trong phiếu',' is not on the list'));
        return;
      }
      const unit=this.order.slice(0,i).reduce((n,l)=>n+l.count,0)+this.counts[i]++;
      this.resetSupplyGuide();
      this.picked.push(unit);
      shelfPicked.push(id);
      const button=buttons[id];
      button.setAttribute('disabled','');
      button.setAttribute('aria-label',wording('Đã lấy '+label,'Collected '+ui(label)));
      button.style.backgroundImage='none';
      sfx.clink();
      haptic(8);
      refresh();
    };
    const addUnit=(parent:HTMLElement,rect:Rect,label:string)=>{
      const id=labels.push(label)-1;
      const node=box(parent,rect,'stock-unit',label,()=>{});
      buttons.push(node);
      node.setAttribute('aria-description',ui('Kéo vào giỏ hoặc nhấn Enter để lấy một món'));
      node.onclick=null;
      node.onkeydown=e=>{
        if((e.key==='Enter'||e.key===' ')&&!e.repeat&&!this.cancelStockDrag&&!node.hasAttribute('disabled')){
          e.preventDefault();
          take(id);
          this.stock?.settle(id,true);
        }
      };
      node.onpointerdown=e=>{
        if(e.button!==0||this.cancelStockDrag||node.hasAttribute('disabled'))return;
        e.preventDefault();
        unlockAudio();
        const pid=e.pointerId;
        node.setPointerCapture(pid);
        node.classList.add('lifted');
        node.classList.remove('pulse');
        const r=el.getBoundingClientRect();
        let ghost:HTMLElement|undefined;
        const finish=(ev?:PointerEvent)=>{
          node.onpointerup=node.onpointercancel=node.onlostpointercapture=node.onpointermove=null;
          this.cancelStockDrag=undefined;
          if(node.hasPointerCapture?.(pid))node.releasePointerCapture(pid);
          ghost?.remove();
          node.classList.remove('lifted');
          node.style.opacity='';
          basket.classList.remove('target');
          if(ev&&!el.inert&&el.isConnected&&inside(ev)&&Math.hypot(ev.clientX-e.clientX,ev.clientY-e.clientY)>6)take(id);
          this.stock?.settle(id);
        };
        const inside=(ev:PointerEvent)=>{
          const b=basket.getBoundingClientRect();
          return ev.clientX>=b.left-6&&ev.clientX<=b.left+b.width+6&&ev.clientY>=b.top-5&&ev.clientY<=b.top+b.height+5;
        };
        this.cancelStockDrag=()=>finish();
        node.onpointermove=ev=>{
          if(ev.pointerId!==pid)return;
          const x=(ev.clientX-r.left)*100/r.width,y=(ev.clientY-r.top)*100/r.height;
          if(this.stock)this.stock.drag(id,x,y);
          else {
            if(!ghost){
              ghost=box(el,[0,0,16,10],'stock-art stock-ghost');
              ghost.style.backgroundImage=supplySprites[label];
              node.style.opacity='0';
            }
            ghost.style.left=(x-8)+'%';ghost.style.top=(y-5)+'%';
          }
          basket.classList.toggle('target',inside(ev));
        };
        node.onpointerup=ev=>{if(ev.pointerId===pid)finish(ev)};
        node.onpointercancel=node.onlostpointercapture=ev=>{if(ev.pointerId===pid)finish()};
      };
    };
    trays.forEach((label,j)=>{
      const upper=j<4;
      const tray=box(upper?shelf:bins,upper?[1.4+49*(j%2),2+49*Math.floor(j/2),48,46]:[2+48*(j-4),0,47,91],'parts-tray');
      for(let k=0;k<3;k++)addUnit(tray,[1+k*32.6,10,32.6,84],label);
      box(tray,upper?[8,-17,84,31]:[10,90,80,30],'tray-label',label);
    });
    const rail=box(el,[0,44.5,100,12.5],'driver-rail');
    drivers.forEach((tool,j)=>{
      const slot=box(rail,[7+j*22,0,20,100],'driver-hook');
      box(slot,[59,34,44,30],'driver-code',tool.code);
      addUnit(slot,[0,0,75,100],tool.label);
    });
    this.stock=StockScene.open(el,labels,buttons,shelfPicked,this.placed,false,totalUnits);
    if(!this.stock){
      layer(basket,'shop/basket');
      slots=this.stockSlots(box(basket,[11,-9,79,57]),'stock-bin');
      layer(basket,'shop/basket-front',[7,34,86,66]);
      buttons.forEach((art,i)=>art.style.backgroundImage=supplySprites[labels[i]]);
    }
    const available = (label: string) => buttons.find((button) => button.getAttribute('aria-label') === ui(label));
    const refresh = () => {
      const pending = missing();
      for (const button of buttons) {
        button.classList.remove('pulse');
        button.removeAttribute('data-next');
      }
      slots.forEach((slot,i)=>slot.style.display=this.picked.includes(i)?'flex':'none');
      rows.forEach(({ mark, tick }, i) => {
        const n = this.counts[i],
          total = this.order[i].count;
        mark.classList.toggle('supplied', n === total);
        tick.textContent = n === total ? '✓' : n + '/' + total;

      });
      const count=this.counts.reduce((a,b)=>a+b,0);
      tally.textContent=wording('Phiếu vật tư · ','Parts · ')+count+'/'+totalUnits;
      amount.textContent=wording('Giỏ hàng · ','Basket · ')+this.order.reduce((n,item,i)=>n+this.counts[i]*item.unit,0)+wording(' xu',' coins');
      bill.style.display=pending<0?'none':'flex';
      next.style.display = pending < 0 ? 'flex' : 'none';
      if (pending < 0) {
        next.dataset.next = '1';
        this.shopHeart(el,51,66);
      } else available(this.order[pending].label)!.dataset.next = '1';
      this.refresh();
    };
    refresh();
    this.showTicket(el,list);
  }

  private showTicket(el:HTMLElement,list:HTMLElement){
    if(!list.animate||window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return;
    const veil=box(el,[0,9,100,91],'ticket-veil');
    const center='translate(-86.11%, -194.38%)';
    sfx.pop();
    list.classList.add('reading');
    const motion=list.animate([
      {transform:center+' scale(.92) rotate(-8deg)',opacity:0},
      {transform:center+' scale(2.46) rotate(2deg)',offset:.15,opacity:1},
      {transform:center+' scale(2.35)',offset:.23},
      {transform:center+' scale(2.35)',offset:.72,easing:'cubic-bezier(.44,0,.72,.64)'},
      {transform:'translate(-29%,-22%) rotate(5deg) scale(1.13)',offset:.91},
      {transform:'none'}
    ],{duration:2050,easing:'linear'});
    const dismiss=()=>{
      veil.remove();
      list.classList.remove('reading');
      list.onpointerdown=null;
      motion.cancel();
    };
    veil.onpointerdown=list.onpointerdown=dismiss;
    motion.onfinish=dismiss;
  }

  private unload(el: HTMLElement) {
    const goods = this.goods;
    const table = box(el, [23,45.5,60,11],'counter-mat');

    const message = box(el, [11,57,78,4.5],'counter-note');
    const pay = box(el, [23.5, 88, 53, 7], 'pill green', 'Xem hóa đơn', () => {
      if (this.placed.size === goods.length) this.checkout(true);
    });
    let held: number | null = null;
    const slots = this.stockSlots(table, 'stock-art');
    const scene=this.stock=StockScene.open(el,goods.map(g=>g.label),slots,this.picked,this.placed,true,goods.length);
    if(scene) table.classList.add('model-slots');
    else layer(el,'shop/basket',[15,62,70,23]);
    const nodes = goods.map((item, i) => {
      const rows = goods.length > 4 ? 2 : 1,
        cols = Math.ceil(goods.length / rows);
      const count = Math.min(cols, goods.length - Math.floor(i / cols) * cols);
      const x = 50 + ((i % cols) - (count - 1) / 2) * 13;
      const y = rows === 1 ? 68 : 65 + Math.floor(i / cols) * 6.8;
      const node = box(el, [x - 6.5, y - 3.5, 13, 7], 'stock-piece', item.label, () => {});
      if(!scene)node.style.backgroundImage = supplySprites[item.label];
      node.onclick = null;
      node.setAttribute('aria-description', ui('Kéo lên bàn hoặc nhấn Enter để đặt món này lên bàn'));
      let pointer = -1;
      const finish = (drop: boolean) => {
        if (held !== i) return;
        held = null;
        this.cancelStockDrag=undefined;
        const before=node.getBoundingClientRect();
        pointer = -1;
        node.classList.remove('held');
        node.style.transform = '';
        table.classList.remove('accept');
        if (!drop || el.inert || !el.isConnected) {
          if(scene){scene.settle(i);return}
          if(!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches && el.isConnected){
            const origin=node.getBoundingClientRect();
            node.animate?.([{transform:`translate(${before.left-origin.left}px,${before.top-origin.top}px)`},{transform:'none'}],
              {duration:220,easing:'cubic-bezier(.22,.86,.28,1.22)'});
          }
          return;
        }
        this.resetSupplyGuide();
        this.placed.add(i);
        refresh();
        scene?.settle(i);
        if(!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches){
          const slot=slots[i],dest=slot.getBoundingClientRect();
          if(!scene)slot.animate?.([
            {transform:`translate(${before.left-dest.left+(before.width-dest.width)/2}px,${before.top-dest.top+(before.height-dest.height)/2}px) scale(1.2)`},
            {transform:'scale(.92)',offset:.72},{transform:'none'}
          ],{duration:240,easing:'ease-out'});
          el.querySelector<HTMLElement>('.cashier-holder')?.animate?.([
            {rotate:'0deg'},{rotate:'2deg',translate:'0 .48cqh',offset:.42},{rotate:'0deg'}
          ],{duration:360,easing:'ease-out'});
        }
        sfx.clink();
        if (this.placed.size === goods.length) this.shopHeart(el,75,43);
      };
      node.onpointerdown = (e) => {
        if (held !== null || e.button !== 0 || this.placed.has(i)) return;
        e.preventDefault();
        unlockAudio();
        pointer = e.pointerId;
        node.setPointerCapture(pointer);
        if(scene){const r=el.getBoundingClientRect();scene.drag(i,(e.clientX-r.left)*100/r.width,(e.clientY-r.top)*100/r.height)}
        held = i;
        this.cancelStockDrag=()=>finish(false);
        node.classList.add('held');
        node.classList.remove('pulse');
        table.classList.add('accept');
        sfx.lift();
      };
      node.onpointermove = (e) => {
        if (held !== i || e.pointerId !== pointer) return;
        const r = el.getBoundingClientRect();
        if(scene){scene.drag(i,(e.clientX-r.left)*100/r.width,(e.clientY-r.top)*100/r.height);return}
        node.style.transform =
          'translate(' +
          (e.clientX - r.left - (r.width * x) / 100) +
          'px,' +
          (e.clientY - r.top - (r.height * y) / 100) +
          'px) scale(1.15)';
      };
      node.onpointerup = (e) => {
        if (e.pointerId !== pointer) return;
        const r = el.getBoundingClientRect();
        const dx = (e.clientX - r.left) / r.width,
          dy = (e.clientY - r.top) / r.height;
        finish(dx > 0.12 && dx < 0.94 && dy > 0.425 && dy < 0.58);
      };
      node.onlostpointercapture = node.onpointercancel = () => finish(false);
      node.onkeydown = (e) => {
        if ((e.key === 'Enter' || e.key === ' ') && !e.repeat && held === null) {
          e.preventDefault();
          held = i;
          finish(true);
        }
      };
      return node;
    });
    if(scene){
      scene.bind(nodes);
      // Resolve overlapping handles against the depth-tested meshes before
      // the normal DOM target can capture a pointer meant for another unit.
      el.addEventListener('pointerdown',e=>{
        const r=el.getBoundingClientRect();
        const x=(e.clientX-r.left)*100/r.width,y=(e.clientY-r.top)*100/r.height;
        if(y<61.5||y>86||x<11||x>89||el.inert)return;
        const id=scene.pick(x,y);
        e.stopPropagation();
        if(id>=0)nodes[id].onpointerdown?.(e);
      },true);
    }else layer(el,'shop/basket-front',[20,72,60,13]);
    const refresh = () => {
      if(!scene)slots.forEach((slot, i) => (slot.style.display = this.placed.has(i) ? 'flex' : 'none'));
      const pending = nodes.findIndex((_, i) => !this.placed.has(i));
      nodes.forEach((node, i) => {
        node.style.display = this.placed.has(i) ? 'none' : 'flex';
        node.removeAttribute('data-next');
      });
      message.textContent =
        pending < 0
          ? ui('Đã đặt đủ vật tư lên bàn')
          : wording('Kéo từng món lên bàn · ','Place items on the counter · ') + this.placed.size + '/' + goods.length;
      pay.style.display = pending < 0 ? 'flex' : 'none';
      (pending < 0 ? pay : nodes[pending]).dataset.next = '1';
      this.refresh();
    };
    refresh();
  }
  private checkout(receipt: boolean) {
    const el = this.sheet(receipt ? 17 : 16);
    this.controls(el);
    sfx.bell();
    if (!receipt) return this.unload(el);
    const price = this.order.reduce((sum, line) => sum + line.unit * line.count, 0);
    if (this.suspendedBench) {
      const summary=box(el,[7,19,86,52],'invoice');
      layer(summary,'panels/clip',[5,-4,10,13],'contain');
      box(summary,[13,2,74,10],'invoice-head','Phiếu thanh toán');
      box(summary,[5,12,90,7],'invoice-device',tr(LEVELS[this.index].device.name));
      const goods=this.goods;
      const h=Math.min(11,54/goods.length);
      goods.forEach((item,i)=>{
        const row=box(summary,[5,47+(i-goods.length/2)*h,90,h],'receipt-unit');
        box(row,[0,5,14,90],'stock-art').style.backgroundImage=supplySprites[item.label];
        box(row,[15,0,58,100],'stock-name',item.label);
        box(row,[74,0,26,100],'unit-price',item.unit?item.unit+wording(' xu',' coins'):'Mượn');
      });
      box(summary,[6,76,88,10],'invoice-total',wording('Chi phí vật tư · ','Parts cost · ')+price+wording(' xu',' coins'));
      box(summary,[6,86,88,10],'invoice-net',wording('Tiền công còn ','Net pay · ')+(LEVELS[this.index].pay-price)+wording(' xu',' coins'));
    }
    const confirm=box(el,[19,72,62,9],'','Xác nhận',()=>{
      if (this.suspendedBench) {
        const bench = this.suspendedBench;
        this.suspendedBench = null;
        this.quest = false;
        this.supplyCost = price;
        for (const line of this.order) if(line.partId!=='@driver') bench.materials.set(line.partId, line.label + ' × ' + line.count);
        this.repair(bench);
        sfx.cash();
        this.toast('Đã nhận vật tư · Tiếp tục sửa máy');
        return;
      }
    });
    confirm.dataset.next = '1';
    box(el, [23,86,54,7],'pill','Về quầy', () => this.checkout(false));
  }
}
