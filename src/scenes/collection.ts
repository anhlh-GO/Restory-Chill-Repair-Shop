// Persistent repair scores are shared by the diary and the renovation screen.
import { type C, rrc } from '../core/draw';
import { drawIcon } from '../content/skins';

export interface Repaired { earned: number; stars?: number }
const KEY = 'chillfix_collection';

export function loadCollection(): Record<number, Repaired> {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? '{}');
    return v && typeof v === 'object' ? v : {};
  } catch { return {}; }
}

export function markRepaired(level: number, earned: number, stars: number): void {
  const all = loadCollection();
  all[level] = { earned: Math.max(earned, all[level]?.earned ?? 0), stars: Math.max(stars, all[level]?.stars ?? 0) };
  try { localStorage.setItem(KEY, JSON.stringify(all)); } catch { /* storage blocked */ }
}

export function closeBtn(c: C, x: number, y: number, U: number): void {
  if (drawIcon(c, 'icon_close', x, y, 36 * U)) return;
  c.fillStyle = '#e0443a';
  c.beginPath(); rrc(c, x, y, 30 * U, 30 * U, 8 * U); c.fill();
  c.strokeStyle = '#fff'; c.lineWidth = 3 * U; c.lineCap = 'round';
  c.beginPath();
  c.moveTo(x - 7 * U, y - 7 * U); c.lineTo(x + 7 * U, y + 7 * U);
  c.moveTo(x + 7 * U, y - 7 * U); c.lineTo(x - 7 * U, y + 7 * U);
  c.stroke();
}
