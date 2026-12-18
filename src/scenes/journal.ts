import './journal.css';
import { supplySprites } from './supplyArt';
import { sticker } from './stickers';
import { LEVELS, CHAPTER1 } from '../content/story';
import { loadCollection } from './collection';
import { showcaseThumb, turntable } from '../three/showcase3d';
import { supplyOrder, type Supply } from '../content/supplies';
import { audioSettings, haptic, sfx, unlockAudio } from '../core/audio';
import type { Bench } from './bench';

const art = import.meta.glob('../assets/ui/*.webp', { eager: true, import: 'default' }) as Record<string, string>;
const url = (id: number) => art['../assets/ui/' + String(id).padStart(2, '0') + '.webp'];
type Rect = [number, number, number, number];
type Action = () => void;
type Host = {
  cash: () => number;
  credit: (amount: number) => void;
  start: (index: number) => void;
  home: Action;
  lost: Action;
  legacy: (kind: 'album' | 'settings' | 'reno' | 'results') => void;
};
const key = 'restory_journal_v1';
const fresh = () => ({ unlockAll: false, lives: 5, next: 0, unlimited: 0, hints: 0, time: 0, ads: false, free: 0 });
const clock = (s: number) => [Math.floor(s / 60), s % 60].map((n) => String(n).padStart(2, '0')).join(':');
const prices = ['25.000', '51.000', '129.000', '257.000', '515.000'];
const coins = [50, 600, 3000, 6000, 12000, 24000];
const hintCounts = [2, 3, 4, 6, 8];
// Five bundles, then five coin packs. Unconfigured slots cannot initiate purchases.
const ids: string[] = (import.meta.env?.VITE_RESTORY_SKUS ?? '').split(',').map((id: string) => id.trim());
export const storePacks = [...hintCounts.map((n) => 600 * n), ...coins.slice(1)]
  .map((coins, slot) => ({ coins, slot, productId: ids[slot] }))
  .filter(
    (p) => p.productId && p.productId !== 'remove_ads' && ids.indexOf(p.productId) === ids.lastIndexOf(p.productId),
  );
// Mask off the example gameplay around each panel so the live scene stays underneath.
const masks: Record<number, string> = {
  2: 'polygon(5% 48%,10% 40%,10% 36%,18% 34%,24% 32%,40% 32%,40% 26%,61% 26%,61% 31%,84% 30%,89% 35%,92% 36%,91% 41%,95% 48%,92% 59%,76% 68%,72% 71%,28% 71%,24% 68%,9% 59%)',
  7: 'inset(33% 7% 29% round 7cqw)',
  9: 'polygon(8% 20%,25% 17%,36% 17%,36% 12%,64% 12%,64% 17%,89% 16%,91% 64%,98% 65%,95% 90%,5% 90%,5% 67%,9% 65%)',
  10: 'polygon(8% 17%,35% 16%,35% 11%,64% 11%,64% 16%,91% 15%,92% 63%,98% 65%,95% 90%,4% 90%,4% 65%,9% 63%)',
  11: 'inset(22% 8% 27% round 8cqw)',
};

function box(parent: HTMLElement, r: Rect, style = '', label = '', action?: Action) {
  const el = document.createElement(action ? 'button' : 'div');
  el.className = 'box ' + style;
  el.style.cssText = 'left:' + r[0] + '%;top:' + r[1] + '%;width:' + r[2] + '%;height:' + r[3] + '%';
  if (action) {
    el.setAttribute('aria-label', label);
    // Give painted buttons a moving face while keeping the touch area fixed.
    const id = Number(parent.dataset.screen);
    if (
      !style &&
      ((id === 11 && r[1] >= 49) ||
        (id === 13 && r[1] === 70) ||
        (id === 14 && r[1] === 77) ||
        (id === 12 && r[1] === 74) ||
        (id === 2 && r[1] === 62) ||
        (id === 7 && r[1] >= 58) ||
        ((id === 9 || id === 10) && r[1] >= 50) ||
        (id === 17 && r[1] === 57))
    ) {
      const face = box(el, [0, 0, 100, 100], 'face');
      sprite(face, id, r);
    }
    el.onclick = () => {
      unlockAudio();
      sfx.tap();
      haptic(7);
      action();
    };
  }
  if (!action || style.includes('pill')) el.textContent = label;
  parent.append(el);
  return el;
}
// Use the exact painted button as its own movable sprite.
function sprite(el: HTMLElement, id: number, [x, y, w, h]: Rect) {
  el.classList.add('sprite');
  el.style.backgroundImage = 'url(' + url(id) + ')';
  el.style.backgroundSize = 10000 / w + '% ' + 10000 / h + '%';
  el.style.backgroundPosition = (100 * x) / (100 - w) + '% ' + (100 * y) / (100 - h) + '%';
}
function meter(parent: HTMLElement, r: Rect) {
  const bar = box(parent, r, 'meter');
  const fill = document.createElement('div');
  fill.className = 'fill';
  bar.append(fill);
  const text = box(bar, [0, 0, 100, 100]);
  return (value: number) => {
    fill.style.transform = 'scaleX(' + value + ')';
    text.textContent = Math.round(value * 100) + '%';
  };
}

export class Journal {
  root = document.createElement('div');
  private data = fresh();
  private index = 0;
  private page = 0;
  private turning = false;
  private order: Supply[] = [];
  supplyCost = 0;
  private seconds = 360;
  private elapsed = 0;
  private revives = 0;
  get stars() {
    const b = this.bench ?? this.suspendedBench;
    const precise = !!b && (b.host.tutorial || b.mistakes <= 2);
    return 1 + Number(this.elapsed <= 360 && !this.revives) + Number(precise);
  }
  private bench: Bench | null = null;
  private quest = false;
  private suspendedBench: Bench | null = null;
  private counts = [0, 0, 0, 0];
  private placed = new Set<number>();
  private screen = -1;
  private refresh: Action = () => {};
  private lastSecond = -1;
  private layers: HTMLElement[] = [];
  private legacy = false;
  private earned = 0;
  private claimed = false;
  private notice?: HTMLElement;
  private sdk?: Window['FalconSDK'];
  private waiting = false;
  connect(sdk: Window['FalconSDK']) {
    this.sdk = sdk;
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
    this.root.lang = 'vi';
    document.body.append(this.root);
    try {
      Object.assign(this.data, JSON.parse(localStorage.getItem(key) || '{}'));
    } catch {}
    this.regen();
    window.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape' || this.legacy || this.waiting) return;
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
  get blocking() {
    return (this.screen !== -1 && this.screen !== 8) || this.layers.length > 0 || this.legacy;
  }
  get active() {
    return this.screen !== -1 || this.layers.length > 0;
  }
  private sheet(id: number, modal = false) {
    if(modal && !this.layers.length)this.bench?.interruptInput?.();
    if (!modal) {
      this.root.replaceChildren();
      this.layers = [];
      this.screen = id;
      this.refresh = () => {};
      this.legacy = false;
      this.root.hidden = false;
    }
    const el = document.createElement('div');
    el.className = 'sheet' + (id < 0 ? ' dark' : '');
    if (masks[id]) {
      el.classList.add('dark');
      const panel = document.createElement('div');
      panel.className = 'panel-art';
      panel.style.backgroundImage = 'url(' + url(id) + ')';
      panel.style.clipPath = masks[id];
      el.append(panel);
    } else if (id >= 0) el.style.backgroundImage = 'url(' + url(id) + ')';
    el.dataset.screen = String(id);
    if (modal) {
      const prev = this.layers.at(-1) ?? this.root.firstElementChild;
      if (prev instanceof HTMLElement) prev.inert = true;
      this.layers.push(el);
      sfx.pop();
    }
    this.root.append(el);
    return el;
  }
  private pop() {
    this.layers.pop()?.remove();
    const prev = this.layers.at(-1) ?? this.root.firstElementChild;
    if (prev instanceof HTMLElement) prev.inert = false;
    this.refresh();
    this.stats();
  }
  private toast(text: string) {
    this.notice?.remove();
    const el = (this.notice = box(this.root, [9, 76, 82, 7], 'notice', text));
    el.setAttribute('role', 'status');
    setTimeout(() => el.remove(), 2100);
  }
  private extra(kind: Parameters<Host['legacy']>[0]) {
    this.legacy = true;
    this.root.hidden = true;
    this.host.legacy(kind);
  }
  syncLegacy(open: boolean) {
    if (this.legacy && !open) {
      this.legacy = false;
      this.root.hidden = false;
      this.stats();
    }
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
            : 'Bạn còn ' + life + '/5 trái tim',
      };
      const value = values[el.dataset.stat!];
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
    const x = shop ? 2 : 0,
      y = shop ? -2.4 : 0;
    this.stat(el, [x + 4, y + 7.25, 5, 2.4], 'life', '#eb2947');
    this.stat(el, [x + 10.5, y + 7.35, 13, 2.35], 'state');
    this.stat(el, [x + 10, y + 11.55, 13.8, 2.75], 'cash');
    box(el, [x, y + 6, 25, 4.7], '', 'Thêm trái tim', () => this.life());
    box(el, [x, y + 10.8, 25, 4.6], '', 'Kho xu', () => {
      if (el.dataset.screen === '6') el.querySelector('.shop')?.scrollTo({ top: 0, behavior: 'smooth' });
      else this.shop(true);
    });
  }
  boot(index: number) {
    const loading = this.sheet(1);
    box(box(loading, [18.8, 90, 62.2, 2.25], 'meter'), [0, 0, 100, 100], 'fill loading');
    const ready = [0, 1, 3, 8, 13].map((id) => {
      const img = new Image();
      img.src = url(id);
      return img.decode().catch(() => {});
    });
    Promise.all([...ready, new Promise((r) => setTimeout(r, 1050))]).then(() => {
      if (!loading.isConnected) return;
      this.index = index;
      const done = loadCollection();
      while (done[this.index] && this.index < LEVELS.length - 1) this.index++;
      this.diary();
    });
  }
  clear(index: number) {
    this.sheet(-1).remove();
    this.index = index;
    this.quest = false;
    this.bench = null;
    this.seconds = 360;
    this.elapsed = 0;
    this.revives = 0;
    this.turning = false;
    this.suspendedBench = null;
    this.order = [];
    this.supplyCost = 0;
  }
  private diary(page = Math.floor(this.index / 6)) {
    this.host.home();
    this.clear(this.index);
    this.page = page;
    const el = this.sheet(0);
    this.wallet(el);
    el.classList.add('diary');
    box(el, [75, 5, 11, 7], '', 'Bộ sưu tập', () => this.extra('album'));
    box(el, [86, 5, 13, 7], '', 'Cài đặt', () => this.pause());
    box(el, [0, 15, 19, 8], '', 'Cửa hàng', () => this.shop());
    box(el, [1, 23, 15, 7], '', 'Gỡ quảng cáo', () => this.removeAds());

    this.showPage(el, page);
  }
  private showPage(book: HTMLElement, page: number) {
    if (this.turning) return;
    const pages = Math.ceil(LEVELS.length / 6);
    const previous = book.querySelector<HTMLElement>('.paper');
    const backwards = page < this.page;
    this.page = page;
    const paper = box(book, [17, 21.1, 67, 57.7], 'paper');
    const el = box(paper, [(-17 / 67) * 100, (-21.1 / 57.7) * 100, 10000 / 67, 10000 / 57.7]);
    const done = loadCollection();
    for (let k = 0; k < 6; k++) {
      const i = page * 6 + k,
        level = LEVELS[i],
        x = k % 2 ? 52 : 18.4,
        y = [23.2, 41.1, 59][Math.floor(k / 2)];
      const locked = !this.data.unlockAll && i > 0 && !done[i - 1] && !done[i];
      if (!level) {
        box(el, [x, y, 30, 16], 'end-mark', '✦');
        continue;
      }
      const card = box(
        el,
        [x, y, 30, 16.1],
        locked ? 'card sealed' : 'card',
        i + 1 + ' · ' + level.device.name.vi,
        () => {
          if (locked) {
            sfx.error();
            this.toast('Hãy sửa xong món đồ ở màn ' + i + ' trước nhé!');
            return;
          }
          this.intro(i);
        },
      );
      this.thumbnail(card, i, locked);
      box(card, [29, -4, 42, 17], 'num', String(i + 1));
      const name = level.device.name.vi;
      box(card, [2, 76, 96, 23], 'caption' + (name.length > 15 ? ' long' : ''), name);
      if (i >= CHAPTER1) box(card, [5, 11, 19, 16], 'return-icon', i >= 45 ? 'Ⅴ' : i >= 35 ? 'Ⅳ' : 'Ⅲ');
      if (done[i]) box(card, [53, 11, 45, 16], 'picked best', done[i].stars ? '★'.repeat(done[i].stars!) : '✓');
    }
    box(el, [41, 75.7, 17, 3], 'page-index', page + 1 + '/' + pages);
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
      if (prev) {
        btn.classList.add('back-tab');
        sprite(box(btn, [0, 0, 100, 100], 'tab-art'), 0, [85.6, 66.45, 12.1, 5.95]);
        sprite(box(btn, [10, 18, 65, 64], 'tab-arrow'), 0, [86.2, 67.5, 8, 3.8]);
      }
    };
    if (page) tab(true);
    tab(false);
    if (!previous) return;
    sfx.flip();
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches || !paper.animate) {
      previous.remove();
      return;
    }
    this.turning = true;
    previous.inert = true;
    paper.inert = true;
    const leaf = backwards ? paper : previous;
    leaf.style.zIndex = '2';
    const flip = leaf.animate(
      [
        { transform: 'perspective(140cqw) rotateY(0deg)', opacity: 1 },
        { transform: 'perspective(140cqw) rotateY(-68deg)', opacity: 0.96, offset: 0.78 },
        { transform: 'perspective(140cqw) rotateY(-91deg)', opacity: 0 },
      ],
      { duration: 360, direction: backwards ? 'reverse' : 'normal', easing: 'cubic-bezier(.26,.68,.32,1)' },
    );
    const finish = () => {
      previous.remove();
      paper.inert = false;
      paper.style.zIndex = '';
      if (book.isConnected) this.turning = false;
    };
    flip.onfinish = finish;
    flip.oncancel = finish;
  }
  private thumbnail(card: HTMLElement, i: number, locked: boolean) {
    const frame = box(card, [9, 8, 82, 68], 'photo' + (locked ? ' locked' : ''));
    frame.innerHTML = sticker(LEVELS[i].device.id);
    if (locked) box(frame, [36, 44, 28, 25], 'lock');
  }
  private photo(parent: HTMLElement, i: number, r: Rect, locked = false) {
    const frame = box(parent, r, 'photo' + (locked ? ' locked' : ''));
    requestAnimationFrame(() => {
      if (!frame.isConnected) return;
      const img = showcaseThumb(LEVELS[i].device, 256);
      if (img) frame.append(img);
      else frame.textContent = LEVELS[i].device.name.vi;
      if (locked) box(frame, [30, 35, 40, 40], '', '🔒');
    });
  }
  private intro(i: number) {
    this.index = i;
    const el = this.sheet(13);
    sfx.flip();
    const level=LEVELS[i];
    const card=box(el,[24.5,27.4,51,23.6],'intro-card');
    const photo=box(card,[5,6,90,77],'intro-picture');
    photo.innerHTML=sticker(level.device.id);
    const info=box(el,[17,51.5,65,15],'intro-info');
    box(info,[16,3,68,21],'intro-number','Màn '+(i+1));
    box(info,[1,26,98,28],'intro-name',level.device.name.vi);
    box(info,[3,56,94,44],'intro-story',level.symptom.vi);
    if (i >= CHAPTER1) box(el, [26, 22, 48, 5], 'pill', i >= 45 ? 'Bậc 5 · Chuyên gia' : i >= 35 ? 'Bậc 4 · Nâng cao' : 'Bậc 3 · Thành thạo');
    const best = loadCollection()[i]?.stars;
    this.drawStars(el, best ?? 0, 45.9);
    box(el, [25, 70, 50, 8], '', 'Bắt đầu', () => this.play());
    box(el, [32, 80, 36, 5], 'pill', 'Nhật ký', () => this.diary());
  }
  private play() {
    this.regen();
    if (!this.infinite && !this.data.lives) {
      this.life();
      return;
    }
    sfx.whoosh();
    this.host.start(this.index);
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
            : slot < 5
              ? 'Gói dụng cụ · ' + item!.coins + ' xu'
              : item!.coins + ' xu';
          const el = box(
            modal,
            [9, 32, 82, 32],
            'dialog',
            label + '\nGiá cửa hàng · ' + price + '\nThanh toán bằng tiền thật',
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
      title + '\n' + (paid ? 'Mua thử · Không trừ tiền thật' : 'Quà thử nghiệm · Không phát quảng cáo'),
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
    box(el, [74, 34, 15, 8], '', 'Đóng', () => this.pop());
    box(el, [27, 62, 46, 9], '', 'Gỡ quảng cáo', () =>
      this.confirm(
        'Gỡ quảng cáo · 129.000 ₫',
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
    box(el, [30, 22, 40, 6], 'pill', 'Kho xu', () => this.shop(true));
    box(el, [77, 33, 13, 8], '', 'Đóng', () => this.pop());
    this.stat(el, [15, 53, 70, 5], 'detail', '#fff2cf');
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
    box(el, [14, 59, 34, 8], '', '800 xu', () => buy(false));
    box(el, [50, 58, 36, 9], '', 'Miễn phí', () => buy(true));
  }
  private shop(vault = false) {
    const el = this.sheet(vault ? 6 : 3, true);
    this.wallet(el, true);
    box(el, [84, 3, 15, 8], '', 'Đóng cửa hàng', () => this.pop());
    const list = box(el, [0, vault ? 32.5 : 29.5, 100, vault ? 67.5 : 70.5], 'shop');
    list.style.display = 'block';
    // Scroll only the shelves. Each strip uses the original full-screen coordinates.
    const strip = (id: number, start: number, end: number) => {
      const row = document.createElement('div');
      row.className = 'strip';
      row.style.cssText =
        'height:' +
        (end - start) +
        'cqh;background-image:url(' +
        url(id) +
        ');background-size:100% 100cqh;background-position:0 -' +
        start +
        'cqh';
      list.append(row);
      return (r: Rect, label: string, action: Action) =>
        box(
          row,
          [r[0], ((r[1] - start) * 100) / (end - start), r[2], (r[3] * 100) / (end - start)],
          '',
          label,
          action,
        );
    };
    if (!vault) {
      const a = strip(3, 30, 76);
      const b = strip(4, 30, 100);
      for (let i = 0; i < 5; i++)
        (i < 2 ? a : b)([3, [31, 54, 31, 53, 75][i], 94, 21], 'Gói ' + prices[i] + ' ₫', () => this.pack(i));
    }
    const c = vault ? strip(6, 32.5, 100) : strip(5, 55, 100);
    coins.forEach((amount, i) => {
      c(
        [1.5 + (i % 3) * 32, vault ? (i < 3 ? 44 : 68) : i < 3 ? 56 : 76, 31, vault ? 23 : 19],
        amount + ' xu',
        () => {
          if (!i && this.data.free > Date.now()) {
            this.toast('Đã nhận quà hôm nay');
            return;
          }
          this.confirm(
            amount +
              ' xu' +
              (i ? ' · ' + ['', '25.000', '128.000', '257.000', '515.000', '1.300.000'][i] + ' ₫' : ''),
            () => {
              if (!i) this.data.free = Date.now() + 86400000;
              this.host.credit(amount);
              this.toast('+' + amount + ' xu');
            },
            i ? i + 4 : undefined,
          );
        },
      );
    });
  }
  private pack(i: number) {
    const n = hintCounts[i];
    this.confirm(
      prices[i] + ' ₫ · ' + 600 * n + ' xu\n' + n + ' gợi ý, ' + 2 * n + ' lần thêm giờ\n60 phút vô hạn tim',
      () => this.grantPack(i),
      i,
    );
  }
  private grantPack(slot: number) {
    if (slot >= 5) {
      this.host.credit(coins[slot - 4]);
      this.toast('+' + coins[slot - 4] + ' xu');
      return;
    }
    const n = hintCounts[slot];
    this.host.credit(n * 600);
    this.data.hints += n;
    this.data.time += 2 * n;
    this.data.unlimited = Math.max(Date.now(), this.data.unlimited) + 3600000;
    this.toast('Đã nhận gói dụng cụ');
  }
  private boost(cost: number, free: boolean, title: string, apply: Action) {
    const grant = () => {
      apply();
      this.pop();
      this.save();
      this.stats();
      sfx.sparkle();
      this.toast(title);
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
  private help(hint: boolean) {
    if (hint && this.bench && !this.bench.bulbOn()) {
      this.toast('Chưa có gợi ý cho bước này');
      return;
    }
    const el = this.sheet(hint ? 9 : 10, true);
    this.stat(el, [46, hint ? 13.7 : 12.8, 16, 3.5], 'cash');
    box(el, [36, 11, 29, 7], '', 'Kho xu', () => this.shop(true));
    box(el, [75, 17, 14, 8], '', 'Đóng', () => this.pop());
    const field = hint ? 'hints' : 'time';
    const apply = () => {
      if (!hint) this.seconds += 60;
      else if (this.bench) this.bench.useHint();
      else this.root.querySelector<HTMLElement>('[data-next]')?.classList.add('pulse');
    };
    const title = hint ? 'Gợi ý bước tiếp theo' : '+60 giây';
    const y = hint ? 52 : 50;
    box(el, [15, y, 32, 8], '', '500 xu', () => this.boost(500, false, title, apply));
    box(el, [48, y, 36, 8], '', 'Miễn phí', () => this.boost(500, true, title, apply));
    if (this.data[field])
      box(el, [24, 59.5, 52, 5], 'pill green', 'Dùng × ' + this.data[field], () => {
        this.data[field]--;
        apply();
        this.pop();
        this.save();
        sfx.sparkle();
      });
    box(el, [5, 65, 90, 24], '', 'Gói thợ học việc', () => this.pack(0));
  }
  private pause() {
    const el = this.sheet(11, true);
    if (this.screen === 0) box(el, [24, 24, 52, 5], 'pill', 'Cài đặt');
    box(el, [76, 23, 15, 9], '', 'Đóng', () => this.pop());
    (['music', 'sound', 'haptic'] as const).forEach((key, i) => {
      const btn = box(el, [15 + i * 24, 32, 22, 15], '', ['Âm nhạc', 'Âm thanh', 'Rung'][i], () => {
        audioSettings.set(key, !audioSettings.get(key));
        update();
        if (key === 'haptic') haptic();
      });
      const update = () => {
        const on = audioSettings.get(key);
        btn.classList.toggle('off', !on);
        btn.textContent = on ? '' : '×';
        btn.setAttribute('aria-pressed', String(on));
      };
      update();
    });
    box(el, [15, 49, 70, 9], '', 'Trang chủ', () => this.diary());
    box(el, [15, 59, 70, 9], '', 'Chơi lại', () => this.play());
    box(el, [9, 75, 39, 6], 'pill', 'Nâng cấp tiệm', () => this.extra('reno'));
    box(el, [51, 75, 40, 6], 'pill', 'Tùy chọn khác', () => this.extra('settings'));
    const toggle = box(el, [12, 83, 76, 7.5], 'test-levels', 'Mở khóa tất cả màn', () => {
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
      toggle.textContent = 'Test · Mở khóa ' + LEVELS.length + ' màn  ' + (this.data.unlockAll ? '✓ BẬT' : 'TẮT');
    };
    updateToggle();
  }
  repair(bench: Bench) {
    this.bench = bench;
    const el = this.sheet(8);
    el.classList.add('hud');
    box(el, [0, 0, 100, 26], 'workshop');
    box(el, [70, 14, 30, 22], 'bench-lamp');
    const zoom = box(el, [90, 78, 9, 18], 'zoom');
    const plus = box(zoom, [0, 0, 100, 23], 'zoom-step', 'Phóng to', () => bench.setZoom(bench.zoomTarget + 0.1));
    const slider = document.createElement('input');
    slider.type = 'range';
    slider.min = '80';
    slider.max = '150';
    slider.step = '1';
    slider.setAttribute('aria-label', 'Độ phóng đại');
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
      zoom.hidden = !!(bench.mini || bench.listShown || bench.phase === 'done');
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
  private controls(el: HTMLElement) {
    const repair = !!this.bench,
      receipt = this.screen === 17,
      cashier = this.screen === 16;
    const timer = box(el, repair ? [7, 3, 21, 4.6] : [10, receipt ? 2 : cashier ? 3.8 : 5.7, 18, 3.5], 'meter');
    if (repair) box(el, [2, 2, 10, 6.5], 'time-icon');
    const progress = meter(el, repair ? [31, 3, 48, 4.6] : [32, receipt ? 2 : cashier ? 3.8 : 5.7, 41, 3.5]);
    const task = repair
      ? box(el, [9, 9, 82, 5.8], 'task-title', 'Danh sách', () => {
          const b = this.bench!;
          if (!b.mini) b.listShown = !b.listShown;
          else this.toast(LEVELS[this.index].device.name.vi);
        })
      : null;
    box(el, repair ? [85, 2, 12, 6.7] : [84, 1, 16, 10], repair ? 'pause' : '', 'Tạm dừng', () => this.pause());
    for (let i = 0; i < 2; i++) {
      const button = box(
        el,
        repair ? [3 + i * 18.7, 89, 18, 9] : [2 + i * 17, 88, 17, 11],
        '',
        i ? 'Gợi ý' : 'Thêm giờ',
        () => this.help(!!i),
      );
      if (repair) {
        button.classList.add('booster');
        sprite(button, 8, [3 + i * 18.7, 83.2, 18, 8.8]);
      }
    }
    let old = -1;
    this.refresh = () => {
      const time = clock(Math.ceil(this.seconds));
      if (timer.textContent !== time) {
        timer.textContent = time;
        timer.classList.toggle('urgent', this.seconds <= 15);
      }
      if (task && this.bench) {
        const b = this.bench;
        el.classList.toggle('focused', !!(b.focus || b.mini));
        const name = LEVELS[this.index].device.name.vi;
        const line = b.focus
          ? 'Làm sạch ' + b.focus.def.name.vi.toLowerCase()
          : b.mini
            ? b.mini.host?.title || 'Sửa linh kiện'
            : b.phase === 'apart' && b.parts.some((p) => p.def.kind === 'screw' && p.state === 'in' && b.visibleOnSide(p) && b.canRemove(p))
              ? 'Tháo vít ' + name.toLowerCase()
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
  tick(dt: number) {
    if (!this.active || document.hidden) return;
    const sec = Math.floor(Date.now() / 1000);
    if (sec !== this.lastSecond) {
      this.lastSecond = sec;
      this.regen();
      this.stats();
    }
    if ((this.screen !== 8 && !this.quest) || this.layers.length || this.legacy) return;
    const before = Math.ceil(this.seconds);
    if (this.bench?.phase === 'done') {
      this.refresh();
      return;
    }
    this.elapsed += dt;
    this.seconds = Math.max(0, this.seconds - dt);
    if (!this.seconds) {
      this.offerRevive();
      return;
    }
    if (before !== Math.ceil(this.seconds) && this.seconds < 10) sfx.tick();
    this.refresh();
  }
  private offerRevive() {
    const el = this.sheet(-1, true);
    el.classList.add('revive');
    const wallet = box(el, [36, 6, 28, 5], 'pill', 'Kho xu', () => this.shop(true));
    wallet.textContent = '🪙';
    wallet.style.justifyContent = 'flex-start';
    wallet.style.paddingLeft = '2cqw';
    this.stat(wallet, [29, 10, 65, 80], 'cash');
    box(el, [15, 14, 70, 6], 'revive-title', 'Hồi sinh');
    box(el, [14, 20, 72, 6], 'white', 'Hết giờ! Bạn muốn tiếp tục sửa đồ không?');
    box(el, [83, 14, 11, 5.5], 'pill close-revive', '×', () => this.lose()).setAttribute('aria-label', 'Đóng');
    box(el, [29, 26.5, 42, 16.5], 'hourglass');
    box(el, [30, 43, 40, 5], 'revive-title', '+30s');
    const resume = () => {
      this.seconds = 30;
      this.revives++;
    };
    box(el, [13, 50, 33, 7], 'pill blue', '🪙 100', () => this.boost(100, false, '+30 giây', resume));
    const video = box(el, [50, 50, 36, 7], 'pill green', 'Tiếp tục', () =>
      this.boost(100, true, '+30 giây', resume),
    );
    box(video, [82, -17, 22, 45], 'video-tag', '▶');
    sprite(
      box(el, [5, 64, 90, 24], 'offer', 'Gói thợ học việc', () => this.pack(0)),
      10,
      [5, 65, 90, 24],
    );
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
    if (this.index) {
      this.photo(el, this.index, [22, 30, 56, 22]);
      box(el, [20, 60, 60, 5], 'cream', LEVELS[this.index].device.name.vi);
    }
    if (this.infinite) box(el, [32, 66, 36, 5], 'cream', '∞');
    box(el, [8, 77, 42, 9], '', 'Trang chủ', () => this.diary());
    box(el, [51, 77, 40, 9], '', 'Chơi lại', () => this.play());
  }
  private drawStars(el: HTMLElement, stars: number, y: number) {
    const row = box(el, [29, y, 42, 6.6], 'rating');
    row.setAttribute('aria-label', stars + ' trên 3 sao');
    for (let i = 0; i < 3; i++) {
      const star = box(row, [4 + i * 31, 0, 30, 100], i < stars ? 'star lit' : 'star', '★');
      star.style.animationDelay = i * 0.11 + 's';
    }
  }
  win(earned: number, stars = 1) {
    this.earned = earned;
    this.claimed = false;
    const el = this.sheet(12);
    sfx.fanfare();
    for (let i = 0; i < 18; i++) {
      const piece = box(el, [5 + ((i * 37) % 90), 22, 1.6, 1.6], 'confetti');
      piece.style.background = ['#ffbc27', '#ff675e', '#4de4ca'][i % 3];
      piece.style.animationDelay = (i % 7) * 0.08 + 's';
    }
    const card = box(el, [20, 34, 60, 40], 'win-card');
    const frame = box(card, [3, 2, 94, 60], 'win-stage');
    const dev = LEVELS[this.index].device;
    frame.innerHTML = sticker(dev.id);
    requestAnimationFrame(() => {
      if (frame.isConnected) turntable(frame, dev);
    });
    this.drawStars(el, stars, 58);
    box(card, [2, 77, 96, 11], 'win-name', dev.name.vi);
    box(card, [2, 88, 96, 11], 'win-pay', 'Đã nhận ' + this.earned + ' xu');
    if (stars < 3)
      box(
        el,
        [13, 5, 74, 8],
        'cream',
        'Thêm sao khi sửa trong 6 phút, không hồi sinh và sai tối đa 2 lần.',
      ).style.fontSize = '3.4cqw';
    this.stat(el, [25, 16.4, 7, 3], 'life', '#fd4655');
    this.stat(el, [34, 16.4, 13, 3], 'state');
    this.stat(el, [62, 16.4, 15, 3], 'cash');
    box(el, [2, 45, 15, 10], '', 'Nhật ký', () => this.diary());
    box(el, [2, 55, 15, 10], '', 'Chơi lại', () => this.play());
    box(el, [79, 45, 21, 12], '', 'Gỡ quảng cáo', () => this.removeAds());
    box(el, [10, 15, 37, 6], '', 'Thêm tim', () => this.life());
    box(el, [48, 15, 31, 6], '', 'Cửa hàng', () => this.shop());
    const reward = box(el, [10, 74, 38, 10], '', 'Nhận 200 xu', () => {
      if (!this.claimed)
        this.confirm('Nhận thêm 200 xu', () => {
          this.claimed = true;
          this.host.credit(200);
          reward.remove();
          box(el, [10, 74, 38, 10], 'pill', 'Đã nhận ✓');
        });
    });
    const last = this.index === LEVELS.length - 1;
    box(el, [49, 74, 40, 10], last ? 'pill' : '', last ? 'Nhật ký' : 'Màn tiếp theo', () =>
      last ? this.diary() : this.intro(this.index + 1),
    );
  }

  requestSupplies(bench = this.bench) {
    if (!bench || this.supplyCost || this.quest) return;
    const order = supplyOrder(this.index, LEVELS[this.index]);
    if (!order.length) return;
    this.order = order;
    this.suspendedBench = bench;
    this.bench = null;
    this.quest = true;
    this.placed.clear();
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
      node.setAttribute('aria-label', item.label);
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
    const shelf = box(el, [10.8, 15, 78.4, 20.4], 'supply-shelf');
    const bins = box(el, [1, 58.9, 98, 7.2], 'supply-shelf lower-stock');
    const list = box(el, [59, 67, 39, 16.5], 'supply-list');
    const missing = () => this.counts.findIndex((n, i) => n < this.order[i].count);
    const go = () => {
      if (missing() < 0) this.checkout(false);
      else this.toast('Chọn đủ vật tư trên phiếu nhé!');
    };
    const basket = box(el, [21, 70, 38, 16], '', 'Đến quầy', go);
    const next = box(el, [44, 88, 49, 7], 'pill green', 'Đến quầy', go);
    const slots = this.stockSlots(box(basket, [16, -3, 81, 57]), 'stock-bin');
    let start = 0;
    const rows = this.order.map((item, i) => {
      const mark = box(list, [1, 2 + i * 24, 98, 24]);
      const tick = box(mark, [2, 8, 15, 84], 'stock-tick');
      box(mark, [18, 0, 80, 100], 'stock-name', item.label);
      const units = slots.slice(start, start + item.count);
      start += item.count;
      return { mark, tick, units };
    });
    const labels = this.goods.map((item) => item.label);
    for (const label of Object.keys(supplySprites))
      if (labels.length < 8 && !labels.includes(label)) labels.push(label);
    const buttons: HTMLButtonElement[] = [];
    labels.forEach((label, index) => {
      const i = this.order.findIndex((item) => item.label === label);
      const pos = (index * 3 + this.index) % 8;
      const button = box(
        pos < 4 ? shelf : bins,
        pos < 4 ? [1 + 49 * (pos % 2), 2 + 49 * Math.floor(pos / 2), 48, 47] : [0.6 + 24.8 * (pos - 4), 2, 24, 96],
        'supply',
        label,
        () => {
          const item = this.order[i];
          if (!item) {
            this.toast(label + ' không có trong phiếu');
            return;
          }
          if (this.counts[i] >= item.count) {
            this.toast('Đã đủ ' + label);
            return;
          }
          if (button.hasAttribute('disabled')) return;
          button.setAttribute('disabled', '');
          button.setAttribute('aria-label', 'Đã lấy ' + label);
          button.classList.add('collected');
          this.counts[i]++;
          sfx.clink();
          refresh();
          const slot = rows[i].units[this.counts[i] - 1];
          const a = button.getBoundingClientRect(),
            b = slot.getBoundingClientRect();
          slot.animate?.(
            [
              {
                transform:
                  'translate(' +
                  (a.left + a.width / 2 - b.left - b.width / 2) +
                  'px,' +
                  (a.top + a.height / 2 - b.top - b.height / 2) +
                  'px) scale(1.6) rotate(-18deg)',
              },
              { transform: 'none' },
            ],
            { duration: 380, easing: 'cubic-bezier(.35,.05,.35,1)' },
          );
        },
      );
      const art = box(button, [12, 25, 76, 75], 'stock-art');
      art.style.backgroundImage = supplySprites[label];
      box(button, [4, -1, 92, 32], 'stock-tag', label);
      buttons.push(button as HTMLButtonElement);
    });
    const available = (label: string) => buttons.find((button) => button.getAttribute('aria-label') === label);
    box(el, [43, 49, 15, 7], '', 'Cuộn thiếc trên kệ', () => available('Thiếc hàn')?.click());
    const refresh = () => {
      const pending = missing();
      for (const button of buttons) {
        button.classList.remove('pulse');
        button.removeAttribute('data-next');
      }
      rows.forEach(({ mark, tick, units }, i) => {
        const n = this.counts[i],
          total = this.order[i].count;
        mark.classList.toggle('supplied', n === total);
        tick.textContent = n === total ? '✓' : n + '/' + total;
        units.forEach((unit, j) => (unit.style.display = j < n ? 'flex' : 'none'));
      });
      next.style.display = pending < 0 ? 'flex' : 'none';
      if (pending < 0) {
        next.dataset.next = '1';
        this.shopHeart(el,51,66);
      } else available(this.order[pending].label)!.dataset.next = '1';
      this.refresh();
    };
    refresh();
  }

  private unload(el: HTMLElement) {
    const goods = this.goods;
    const table = box(el, [35, 48.5, 46, 7.3], 'counter-mat');
    box(el, [23, 63, 54, 10.5], 'basket-lining');
    const message = box(el, [7, 56.7, 86, 5], 'counter-note');
    const pay = box(el, [42, 88, 53, 7], 'pill green', 'Xem hóa đơn', () => {
      if (this.placed.size === goods.length) this.checkout(true);
    });
    let held: number | null = null;
    const slots = this.stockSlots(table, 'stock-art');
    const nodes = goods.map((item, i) => {
      const rows = goods.length > 4 ? 2 : 1,
        cols = Math.ceil(goods.length / rows);
      const count = Math.min(cols, goods.length - Math.floor(i / cols) * cols);
      const x = 50 + ((i % cols) - (count - 1) / 2) * 13;
      const y = rows === 1 ? 68 : 65 + Math.floor(i / cols) * 6.8;
      const node = box(el, [x - 6.5, y - 3.5, 13, 7], 'stock-piece', item.label, () => {});
      node.style.backgroundImage = supplySprites[item.label];
      node.onclick = null;
      node.setAttribute('aria-description', 'Kéo lên bàn hoặc nhấn Enter để đặt món này lên bàn');
      let pointer = -1;
      const finish = (drop: boolean) => {
        if (held !== i) return;
        held = null;
        pointer = -1;
        node.classList.remove('held');
        node.style.transform = '';
        table.classList.remove('accept');
        if (!drop || el.inert || !el.isConnected) return;
        this.placed.add(i);
        sfx.clink();
        refresh();
        if (this.placed.size === goods.length) this.shopHeart(el,75,43);
      };
      node.onpointerdown = (e) => {
        if (held !== null || e.button !== 0 || this.placed.has(i)) return;
        e.preventDefault();
        unlockAudio();
        pointer = e.pointerId;
        node.setPointerCapture(pointer);
        held = i;
        node.classList.add('held');
        node.classList.remove('pulse');
        table.classList.add('accept');
        sfx.lift();
      };
      node.onpointermove = (e) => {
        if (held !== i || e.pointerId !== pointer) return;
        const r = el.getBoundingClientRect();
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
        finish(dx > 0.04 && dx < 0.96 && dy > 0.46 && dy < 0.57);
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
    const refresh = () => {
      slots.forEach((slot, i) => (slot.style.display = this.placed.has(i) ? 'flex' : 'none'));
      const pending = nodes.findIndex((_, i) => !this.placed.has(i));
      nodes.forEach((node, i) => {
        node.style.display = this.placed.has(i) ? 'none' : 'flex';
        node.removeAttribute('data-next');
      });
      message.textContent =
        pending < 0
          ? 'Đã đặt đủ vật tư lên bàn'
          : 'Kéo từng món lên bàn · ' + this.placed.size + '/' + goods.length;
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
      const summary = box(el, [11, 30, 78, 27.2], 'invoice');
      box(summary, [0, 1, 100, 16], 'invoice-head', 'Vật tư · ' + LEVELS[this.index].device.name.vi);
      const goods = this.goods;
      const h = 60 / goods.length;
      goods.forEach((item, i) => {
        const row = box(summary, [1, 18 + i * h, 98, h], 'receipt-unit');
        box(row, [0, 0, 12, 100], 'stock-art').style.backgroundImage = supplySprites[item.label];
        box(row, [13, 0, 56, 100], '', item.label);
        box(row, [70, 0, 29, 100], '', item.unit + ' xu');
      });
      box(summary, [0, 79, 100, 20], 'invoice-total', 'Trừ vào tiền công · ' + price + ' xu');
      box(el, [20, 70, 60, 10], 'pill', 'Tiền công còn ' + (LEVELS[this.index].pay - price) + ' xu');
    }
    const confirm = box(el, [24, 57, 52, 7], '', 'Xác nhận', () => {
      if (this.suspendedBench) {
        const bench = this.suspendedBench;
        this.suspendedBench = null;
        this.quest = false;
        this.supplyCost = price;
        for (const line of this.order) bench.materials.set(line.partId, line.label + ' × ' + line.count);
        if (bench.host.journal) this.repair(bench);
        else this.sheet(-1).remove();
        sfx.cash();
        this.toast('Đã nhận vật tư · Tiếp tục sửa máy');
        return;
      }
    });
    confirm.dataset.next = '1';
    box(el, [29, 84, 42, 5], 'pill', 'Về quầy', () => this.checkout(false));
  }
}
