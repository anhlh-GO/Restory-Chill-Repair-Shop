// The same physical cues for power-up and the longer over-the-counter demo.
// All offsets are on the audio clock, so the rhythm survives dropped frames.
import type { Foley } from './foley';

export function playDevice(f: Foley, id: string, demo: boolean): void {
  const duration = demo ? 2.18 : .94;

  function repeat(count: number, at: number, interval: number, event: (t: number) => void): void {
    if (!demo) { event(0); return; }
    for (let i = 0; i < count; i++) event(at + i * interval);
  }

  function tune(notes: number[], gap: number, rate = 1): void {
    notes.slice(0, demo ? notes.length : 3).forEach((n, i) => {
      f.hit('tine', .19, 2 ** (n / 12) * rate, .086 + i * gap);
    });
  }

  switch (id) {
    case 'dryer':
    case 'fan': {
      const speed = id === 'fan' ? .58 : 1;
      f.hit('latch', .16, .9);
      f.hiss(490 * speed, duration, .26, 0, 960 * speed, .125, duration - .43);
      f.tone(151 * speed, duration, .047, 0, 186 * speed, .108, duration - .42);
      f.hiss(2320 * speed, duration, .071, 0, 1300 * speed, .15, duration - .5);
      break;
    }
    case 'camera':
      repeat(2, .6, 1, t => {
        f.hit('latch', .28, 1.16, t);
        f.hit('plastic', .21, .79, t + .014);
        f.hiss(3400, .086, .13, t + .025, 1700);
        f.hit('latch', .25, .87, t + .093);
        f.hit('wood', .16, 1.95, t + .105);
      });
      break;
    case 'handheld': tune([0, 4, 7, 12, 7, 12], .18, 1.5); break;
    case 'radio':
      f.hiss(1350, .29, .15, 0, 3800, .028);
      tune([0, 2, 4, 7, 4, 9, 7], .22);
      break;
    case 'walkman':
      f.hit('latch', .18, .7);
      f.hiss(1900, duration, .027, 0, 1620, .09, duration - .5);
      tune([0, 4, 2, 0, -3, 0, 4], .24);
      break;
    case 'musicbox': tune([12, 11, 9, 7, 9, 11, 12], .26, 1.5); break;
    case 'headphones': tune([0, 7, 0, 7, 5, 7], .21, .75); break;
    case 'phone':
      repeat(2, .1, 1.04, t => {
        f.tone(116, .44, .08, t, 121, .031, .21);
        f.hit('tine', .19, 2, t);
        f.hit('tine', .17, 2.5, t + .155);
      });
      break;
    case 'clock':
      repeat(4, .17, .37, t => {
        f.hit('bell', .15, 1.03, t);
        f.hit('bell', .098, 1.16, t + .114);
      });
      break;
    case 'remote': repeat(4, .3, .35, t => f.hit('rubber', .3, 2.12, t)); break;
    case 'keyboard':
    case 'calculator':
      repeat(id === 'keyboard' ? 8 : 4, .2, .215, t => {
        const rate = (id === 'keyboard' ? .82 : 1.16) + Math.random() * .13;
        f.hit('plastic', .26, rate, t);
        f.hit('latch', .105, rate, t + .059);
      });
      break;
    case 'lamp':
    case 'flashlight':
      f.hit('latch', .31, id === 'lamp' ? .68 : 1, demo ? .3 : 0);
      f.hit('plastic', .19, .88, demo ? .327 : .027);
      break;
    case 'kettle':
      f.hiss(660, duration, .19, 0, 2800, .22, duration - .58);
      repeat(8, .27, .198, t => f.tone(390 + Math.random() * 330, .095, .082, t, 1340));
      break;
    case 'watch': repeat(3, .25, .83, t => f.tone(1460, .111, .068, t, 1460, .006, .038)); break;
    case 'gamepad':
      repeat(4, .12, .42, t => {
        f.tone(76, .32, .147, t, 97, .025, .15);
        f.tone(153, .28, .082, t, 195, .025, .14);
        f.hiss(415, .3, .15, t, 770, .034, .09);
      });
      break;
    case 'toaster': {
      const t = demo ? .63 : 0;
      f.hit('latch', .26, .57, t);
      f.hiss(580, .235, .25, t, 1810, .032);
      f.hit('metal', .16, .65, t + .094);
      f.hit('wood', .24, 1.26, t + .098);
      break;
    }
    case 'toothbrush':
      f.tone(226, duration, .058, 0, 235, .051, duration - .33);
      f.tone(455, duration, .032, 0, 471, .051, duration - .33);
      f.hiss(1570, duration, .085, 0, 2020, .051, duration - .33);
      break;
    default: tune([3, 7, 10], .11);
  }
}
