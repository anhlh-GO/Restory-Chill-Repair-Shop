// Slots are permanent Falcon SKU positions. VND prices are for offline previews.
export const boosterCost = 500;
export const freeCoins = 50;
export const packs = [
  { vnd: 25000,  coins: 500,   hints: 1,  time: 2,  minutes: 15 },
  { vnd: 51000,  coins: 1050,  hints: 3,  time: 6,  minutes: 60 },
  { vnd: 129000, coins: 2700,  hints: 9,  time: 18, minutes: 150 },
  { vnd: 257000, coins: 6000,  hints: 20, time: 40, minutes: 300 },
  { vnd: 515000, coins: 12000, hints: 46, time: 92, minutes: 600 },
  ...[[25000,600],[128000,3600],[257000,8000],[515000,18000],[1300000,52000]]
    .map(([vnd,coins]) => ({vnd,coins,hints:0,time:0,minutes:0})),
];
export const baseSlot = 5;
export function offer(slot:number, starterClaimed:boolean) {
  const p = packs[slot];
  return slot === 0 && !starterClaimed ? {...p, hints:3, time:6, minutes:60} : p;
}

export type Quote = {price:string; priceMicros:number; currency:string};
export function previewPrice(slot:number):Quote {
  const {vnd}=packs[slot];
  return {price:vnd.toLocaleString('vi-VN')+' ₫', priceMicros:vnd*1e6, currency:'VND'};
}

// Compare against buying the same coin value at the smallest pack's rate.
// Unlimited lives have no standalone price, so count them only as a bonus.
export function savings(p:typeof packs[number], price?:Quote, base?:Quote) {
  if (!price || !base || !base.currency || price.currency!==base.currency ||
      ![price.priceMicros,base.priceMicros].every(n=>Number.isFinite(n)&&n>0)) return 0;
  const value = p.coins + (p.hints+p.time)*boosterCost;
  const ratio = (price.priceMicros/base.priceMicros)*(packs[baseSlot].coins/value);
  return Math.max(0,Math.min(99,Math.floor(100*(1-ratio)+1e-9)));
}
