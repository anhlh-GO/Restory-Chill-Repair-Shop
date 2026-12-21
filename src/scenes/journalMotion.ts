// Animate only the artwork. The backdrop and button hit areas belong to the sheet.
const reduced = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const settle = 'cubic-bezier(.2,.76,.3,1)';

function reveal(node: HTMLElement, delay: number, kind: 'panel' | 'pop' | 'text' | 'drop') {
  const opts: KeyframeAnimationOptions = { delay, duration: 220, fill: 'backwards', easing: settle };
  if (kind === 'panel')
    return node.animate(
      [{ opacity: 0, scale: '.87 .81' }, { opacity: 1, scale: '1.025 1.025', offset: 0.62 }, { scale: '1' }],
      { ...opts, duration: 260 },
    );
  if (kind === 'text')
    return node.animate(
      [
        { opacity: 0, translate: '0 .8cqh' },
        { opacity: 1, translate: '0 0' },
      ],
      opts,
    );
  if (kind === 'drop')
    return node.animate(
      [
        { translate: '0 -100%', opacity: 0 },
        { translate: '0 3%', opacity: 1, offset: 0.78 },
        { translate: '0 0' },
      ],
      { ...opts, duration: 390 },
    );
  return node.animate(
    [
      { scale: '.18', opacity: 0 },
      { scale: '1.1', opacity: 1, offset: 0.62 },
      { scale: '.975', offset: 0.84 },
      { scale: '1' },
    ],
    { ...opts, easing: 'cubic-bezier(.28,.5,.44,1)' },
  );
}

export function presentSheet(sheet: HTMLElement, id: number) {
  if (!sheet.isConnected || sheet.inert || !sheet.animate || reduced()) return;
  const shop = id === 3 || id === 6;
  let button = 0;
  for (const el of Array.from(sheet.children) as HTMLElement[]) {
    if (el.matches('.dark,.confetti,.wallet,.notice,.rating')) continue;
    if (shop) {
      if (el.matches('.shop-header')) reveal(el, 0, 'drop');
      else if (el.matches('.shop')) {
        el.animate(
          [
            { opacity: 0, translate: '0 3cqh' },
            { opacity: 1, translate: '0 0' },
          ],
          { duration: 310, delay: 185, fill: 'backwards', easing: settle },
        );
      } else reveal(el, 215, 'pop');
      continue;
    }
    if (el.matches('.intro-flight')) {
      el.animate(
        [
          { translate: '86% -19%', rotate: '84deg' },
          { translate: '48% -13%', rotate: '44deg', offset: 0.36 },
          { translate: '10% -4%', rotate: '11deg', offset: 0.68 },
          { translate: '-1% .3%', rotate: '-1.4deg', offset: 0.9 },
          { translate: '0 0', rotate: '0deg' },
        ],
        { duration: 355, delay: 103, fill: 'backwards', easing: 'ease-out' },
      );
      const card = el.querySelector<HTMLElement>('.intro-card');
      if (card) reveal(card, 224, 'panel');
      const text = el.querySelector<HTMLElement>('.intro-info');
      if (text) reveal(text, 325, 'text');
      continue;
    }
    if (el.matches('button')) {
      const close = el.getAttribute('aria-label') === 'Đóng';
      const delay = id === 13 ? 455 : close ? 300 : id === 7 ? 380 : id === 11 ? 205 : 265;
      reveal(el, delay + (close ? 0 : button++ * 48), 'pop');
    } else if (el.matches('.dialog,.settings-card,.win-card,.bundle,.photo')) reveal(el, 90, 'panel');
    else if (el.matches('.headline,.revive-title')) reveal(el, 145, 'pop');
    else if (el.matches('.rs-layer')) {
      const art = el.dataset.art ?? '';
      if (/panels\/(life|ads|result|pause|letter)$/.test(art)) reveal(el, 0, 'panel');
      else if (art.startsWith('icons/')) reveal(el, 210, 'pop');
      else reveal(el, 105, 'text');
    } else reveal(el, id === 7 ? 265 : 190, 'text');
  }
  sheet.querySelectorAll<HTMLElement>('.rating .star').forEach((star, i) => {
    reveal(star, (id === 13 ? 340 : 265) + i * 74, 'pop');
  });
}

export function dismissSheet(el: HTMLElement) {
  if (!el.animate || reduced()) {
    el.remove();
    return;
  }
  const shop = el.querySelector<HTMLElement>('.shop-header');
  if (shop)
    shop.animate([{ translate: '0 0' }, { translate: '0 -100%' }], {
      duration: 245,
      easing: 'ease-in',
      fill: 'forwards',
    });
  const exit = el.animate([{ opacity: 1 }, { opacity: 0 }], {
    duration: shop ? 305 : 165,
    easing: 'ease-in',
  });
  exit.onfinish = exit.oncancel = () => el.remove();
}

type PaperTurn = { seek(amount: number): void; release(commit: boolean): void };

// Use the same timeline for a finger drag and a tab press. A cancelled gesture
// runs back from the current angle, leaving the original page in place.
export function turnLeaf(
  leaf: HTMLElement,
  backwards: boolean,
  manual: boolean,
  finish: (commit: boolean) => void,
): PaperTurn {
  let settled = false;
  const complete = (commit: boolean) => {
    if (settled) return;
    settled = true;
    leaf.classList.remove('turn-leaf');
    finish(commit);
  };
  if (!leaf.animate || reduced()) {
    if (!manual) complete(true);
    return { seek() {}, release: complete };
  }
  leaf.classList.add('turn-leaf');
  const frames: Keyframe[] = [];
  for (let i = 0; i <= 16; i++) {
    const t = (backwards ? 16 - i : i) / 16;
    const bow = Math.sin(Math.PI * t);
    frames.push({
      transform: `perspective(210cqw) rotateY(${-90 * t}deg) skewY(${-2.2 * bow}deg) scaleY(${1 + 0.014 * bow})`,
      opacity: Math.min(1, (1 - t) * 12),
    });
  }
  const duration = 365;
  const options = {
    duration,
    fill: 'both' as const,
    easing: manual ? 'linear' : 'cubic-bezier(.29,.06,.19,1)',
  };
  const flip = leaf.animate(frames, options);
  const shade = document.createElement('span');
  shade.className = 'page-curl';
  leaf.append(shade);
  const sheen = shade.animate(
    [
      { opacity: 0, transform: 'translateX(22%)' },
      { opacity: 1, transform: 'translateX(0%)', offset: 0.63 },
      { opacity: 0.75, transform: 'translateX(-21%)' },
    ],
    { ...options, direction: backwards ? 'reverse' : 'normal' },
  );
  const stop = (commit: boolean) => {
    flip.onfinish = flip.oncancel = null;
    shade.remove();
    sheen.cancel();
    flip.cancel();
    complete(commit);
  };
  flip.onfinish = () => stop(true);
  flip.oncancel = () => stop(false);
  if (manual) {
    flip.pause();
    sheen.pause();
  }
  return {
    seek(amount) {
      flip.currentTime = sheen.currentTime = duration * Math.min(0.96, Math.max(0, amount));
    },
    release(commit) {
      const t = Number(flip.currentTime) / duration;
      if ((!commit && t < 0.01) || (commit && t > 0.99)) {
        stop(commit);
        return;
      }
      flip.onfinish = () => stop(commit);
      for (const anim of [flip, sheen]) {
        anim.playbackRate = commit ? 1.22 : -1.55;
        anim.play();
      }
    },
  };
}

export function swipeBook(book: HTMLElement, start: (back: boolean) => PaperTurn | undefined) {
  let active: number | undefined,
    x = 0,
    y = 0,
    width = 0,
    when = 0,
    sign = 0;
  let turn: PaperTurn | undefined;
  let suppress = false;
  book.addEventListener(
    'pointerdown',
    (e) => {
      if (!e.isPrimary || e.button !== 0 || book.inert || active !== undefined) return;
      suppress = false;
      active = e.pointerId;
      x = e.clientX;
      y = e.clientY;
      when = e.timeStamp;
      sign = 0;
      width = book.getBoundingClientRect().width;
    },
    true,
  );
  book.addEventListener(
    'pointermove',
    (e) => {
      if (active !== e.pointerId) return;
      const dx = e.clientX - x,
        dy = e.clientY - y;
      if (!sign) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) < 9) return;
        suppress = true;
        if (Math.abs(dx) < Math.abs(dy) * 1.3) {
          active = undefined;
          return;
        }
        sign = Math.sign(dx);
        if (e.isTrusted) book.setPointerCapture?.(e.pointerId);
        turn = start(sign > 0);
      }
      turn?.seek((sign * dx) / (width * 0.73));
    },
    true,
  );
  const end = (e: PointerEvent) => {
    if (active !== e.pointerId) return;
    active = undefined;
    const distance = sign * (e.clientX - x);
    const flick = distance > 22 && distance / Math.max(1, e.timeStamp - when) > 0.45;
    turn?.release(e.type === 'pointerup' && (distance > width * 0.17 || flick));
    turn = undefined;
  };
  book.addEventListener('pointerup', end, true);
  book.addEventListener('pointerleave', (e) => {
    if (!book.hasPointerCapture?.(e.pointerId)) end(e);
  });
  book.addEventListener('pointercancel', end, true);
  book.addEventListener(
    'lostpointercapture',
    (e) => {
      if (e.target === book) end(e);
    },
    true,
  );
  book.addEventListener(
    'click',
    (e) => {
      if (suppress && e.detail) {
        e.preventDefault();
        e.stopImmediatePropagation();
      }
    },
    true,
  );
}
