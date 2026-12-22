// Canvas + layout units. Everything is laid out for a portrait phone: `U` is
// one design pixel of a 390-wide screen, clamped so tall/short phones still fit.

export const canvas = document.getElementById('game') as HTMLCanvasElement;
export const ctx = canvas.getContext('2d')!;

/** `over`: how far the canvas reaches above y = 0. At the bench y = 0 is the back edge of the desk;
 *  the strip above it is transparent over the shop wall, for whatever stands up that high. */
export const view = { W: 390, H: 800, U: 1, dpr: 1, top: 0, over: 0 };
/** Share of the screen the shop wall takes (see #workshop in journal.css). */
const WALL = 0.26;

export function resize(): void {
  // 2x is as sharp as the eye can tell on a phone; 3x screens would paint 2.25x the pixels for nothing
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const W = canvas.clientWidth || window.innerWidth;
  const full = canvas.clientHeight || window.innerHeight;
  const repair = canvas.classList.contains('repair');
  const over = repair ? full * WALL : 0;
  const H = full - over;
  canvas.width = Math.round(W * dpr);
  canvas.height = Math.round(full * dpr);
  view.W = W;
  view.H = H;
  view.dpr = dpr;
  view.over = over;
  view.U = Math.min(W / 390, H / (repair ? 590 : 760));
  // Safe-area top (notch): a probe element padded with env(safe-area-inset-top).
  view.top = repair ? 0 : parseFloat(getComputedStyle(probe()).paddingTop) || 0;
}

let probeEl: HTMLDivElement | null = null;
function probe(): HTMLDivElement {
  if (!probeEl) {
    probeEl = document.createElement('div');
    probeEl.style.cssText = 'position:fixed;top:0;left:0;width:0;height:0;visibility:hidden;padding-top:env(safe-area-inset-top);pointer-events:none';
    document.body.appendChild(probeEl);
  }
  return probeEl;
}

export function beginFrame(): void {
  ctx.setTransform(view.dpr, 0, 0, view.dpr, 0, view.over * view.dpr);
}
