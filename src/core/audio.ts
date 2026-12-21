// All instruments and workshop sounds are generated locally with Web Audio.
import { Foley } from './foley';
import { playDevice } from './deviceAudio';
import type { PartDef } from '../content/device';
import type { Act } from '../scenes/grime';

type Key = 'sound' | 'music' | 'haptic';

const settings: Record<Key, boolean> = { sound: true, music: true, haptic: true };
try {
  const raw = localStorage.getItem('chillfix_audio');
  if (raw) Object.assign(settings, JSON.parse(raw));
} catch { /* ignore */ }

const SFX_LEVEL = .81, MUSIC_LEVEL = .31;
let foley: Foley | undefined;
let sfxBus: GainNode;
let musicBus: GainNode;
let band: Foley;
let demoBus: GainNode | undefined;
let musicTimer = 0;
let nextBeat = 0;
let beatIndex = 0;
let suspended = false;
let unlocking = false;

function setup(a: AudioContext): Foley {
  // Leave headroom for a reward cue over a tool and the backing track.
  const master = a.createDynamicsCompressor();
  master.threshold.value = -10;
  master.knee.value = 10;
  master.ratio.value = 5;
  master.attack.value = .003;
  master.release.value = .19;
  master.connect(a.destination);

  musicBus = a.createGain();
  musicBus.gain.value = settings.music ? MUSIC_LEVEL : 0;
  const warm = a.createBiquadFilter();
  warm.type = 'lowpass';
  warm.frequency.value = 3900;
  warm.Q.value = -.5;
  musicBus.connect(warm).connect(master);

  sfxBus = a.createGain();
  sfxBus.gain.value = settings.sound ? SFX_LEVEL : 0;
  sfxBus.connect(master);
  const bench = a.createGain();
  bench.connect(sfxBus);
  // Two very quiet early reflections give close sounds some room. No
  // feedback loop, convolution asset or per-event reverb on mobile.
  const wall = a.createBiquadFilter();
  wall.type = 'lowpass';
  wall.frequency.value = 3200;
  bench.connect(wall);
  for (const [time, level, position] of [[.018, .085, -.68], [.033, .054, .68]]) {
    const delay = a.createDelay(.05);
    delay.delayTime.value = time;
    const gain = a.createGain();
    gain.gain.value = level;
    wall.connect(delay).connect(gain);
    const pan = a.createStereoPanner?.();
    if (pan) {
      pan.pan.value = position;
      gain.connect(pan).connect(sfxBus);
    } else gain.connect(sfxBus);
  }
  const workshop = new Foley(a, bench);
  band = new Foley(a, musicBus, workshop);
  return workshop;
}

function updateTimer(): void {
  const a = foley?.a;
  if (!a || a.state !== 'running' || suspended || document.hidden || !settings.music) {
    if (musicTimer) window.clearInterval(musicTimer);
    musicTimer = 0;
  } else if (!musicTimer) {
    nextBeat = Math.max(nextBeat, a.currentTime + .05);
    scheduleMusic();
    musicTimer = window.setInterval(scheduleMusic, 110);
  }
}

function syncAudio(): void {
  const a = foley?.a;
  if (!a) return;
  if (suspended || document.hidden) {
    // A quick tab switch can make the page visible before suspend resolves.
    void a.suspend().then(() => {
      if (!suspended && !document.hidden) return a.resume();
    }).catch(() => {});
  } else if (a.state !== 'running') void a.resume().catch(() => {});
  updateTimer();
}

/** Create the context on a gesture. Don't queue pre-gesture dialogue and
 * intro sounds in a locked context where they would all play on first tap. */
export function unlockAudio(): void {
  if (!foley) {
    const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;
    let a: AudioContext | undefined;
    try {
      a = new Ctor();
      foley = setup(a);
      a.onstatechange = updateTimer;
      document.addEventListener('visibilitychange', syncAudio);
    } catch {
      void a?.close().catch(() => {});
      return; // Some embedded browsers expose Web Audio but disable output.
    }
  }
  // WebViews may resume asynchronously. Admit the triggering pointer event,
  // but never accumulate later cues while the context is still blocked.
  if (foley.a.state === 'suspended') {
    unlocking = true;
    queueMicrotask(() => { unlocking = false; });
  }
  syncAudio();
}

export function pauseAudio(p: boolean): void {
  suspended = p;
  syncAudio();
}

export const audioSettings = {
  set(key: Key, on: boolean): void {
    settings[key] = on;
    try { localStorage.setItem('chillfix_audio', JSON.stringify(settings)); } catch { /* ignore */ }
    if (foley && key !== 'haptic') {
      const gain = key === 'sound' ? sfxBus.gain : musicBus.gain;
      gain.setTargetAtTime(on ? (key === 'sound' ? SFX_LEVEL : MUSIC_LEVEL) : 0, foley.a.currentTime, .012);
      updateTimer();
    }
  },
  get(key: Key): boolean {
    return settings[key];
  },
};

export function haptic(ms = 12): void {
  if (!settings.haptic || suspended) return;
  try { navigator.vibrate?.(ms); } catch { /* ignore */ }
}

function sound(): Foley | undefined {
  if (settings.sound && !suspended && !document.hidden && (unlocking || foley?.a.state === 'running')) return foley;
}

const vary = (range = .045) => 1 + (Math.random() * 2 - 1) * range;
const pitch = (semitones: number) => 2 ** (semitones / 12);

function chimes(notes: number[], gap: number, level: number): void {
  const f = sound();
  if (!f || !f.ready('chime', .115)) return;
  notes.forEach((note, i) => f.hit('tine', level * (1 - i * .045), pitch(note), i * gap));
}

export const sfx = {
  tap(): void { sound()?.hit('plastic', .18, 1.7 * vary()); },
  blip(voice = 1): void {
    const f = sound();
    if (!f?.ready('voice', .05)) return;
    // Rounded syllables with a small pitch inflection per character.
    const hz = 328 * voice * vary(.085);
    f.tone(hz, .077, .053, 0, hz * .93, .007, .012);
    f.tone(hz * 2, .042, .019, 0, hz * 1.85);
  },
  pop(): void {
    const f = sound();
    f?.hit('rubber', .32, 1.9 * vary());
    f?.tone(426, .115, .14, .004, 920);
  },
  lift(): void {
    const f = sound();
    f?.hiss(740, .15, .165, 0, 1950, .017);
    f?.hit('plastic', .13, 1.14 * vary(), .027);
  },
  place(mat: PartDef['mat'] = 'plastic'): void {
    const f = sound();
    if (!f) return;
    const rate = vary(.085);
    f.hit('wood', mat === 'rubber' ? .21 : .32, rate);
    f.hit(mat, mat === 'metal' || mat === 'glass' ? .145 : .2, rate, .003);
    f.hiss(1140, .07, .155, 0, 445);
    if (mat !== 'rubber') f.hit(mat, .044, rate * 1.04, .034);
  },
  ratchet(n = 6): void {
    const f = sound();
    if (!f) return;
    const shutter = n >= 10;
    const speed = (shutter ? .63 : 1.07) * vary();
    f.hiss(shutter ? 450 : 1120, n * .07, .09, 0, shutter ? 210 : 820, .02, n * .044);
    for (let i = 0; i < n; i++) {
      const at = i * .07 + Math.random() * .004;
      f.hit('latch', (i % 3 === 0 ? .26 : .19) * vary(.1), speed * vary(.08), at);
      f.hit(shutter ? 'wood' : 'metal', shutter ? .13 : .05, speed * .8, at + .011);
    }
  },
  clink(): void {
    const f = sound();
    f?.hit('metal', .205, 1.18 * vary());
    f?.hit('latch', .14, .91, .004);
  },
  screwIn(): void {
    const f = sound();
    if (!f) return;
    // Successive contacts in the tray lose height and get closer together.
    const rate = vary(.085);
    f.hit('metal', .21, rate);
    f.hit('glass', .15, .87);
    f.hit('metal', .105, rate * 1.12, .069);
    f.hit('metal', .061, rate * .92, .112);
    f.hit('latch', .053, rate, .139);
  },
  whoosh(): void { sound()?.hiss(490, .31, .19, 0, 1830, .083); },
  clean(act: Act, x = .5): void { sound()?.clean(act, x); },
  scrub(): void { sound()?.hiss(1850 * vary(.23), .21, .16, 0, 530, .032); },
  bubble(): void {
    const f = sound();
    if (!f?.ready('bubble', .035)) return;
    const hz = 755 * vary(.4);
    f.tone(hz, .075, .101, 0, hz * 1.67);
  },
  ting(): void { sound()?.hit('tine', .22, pitch(19)); },
  keyTone(index:number):void { chimes([12+([0,2,4,5,7,9,11][index]??0)],.09,.13); },
  sparkle(): void { chimes([15, 22, 27, 31], .063, .113); },
  success(): void { chimes([3, 7, 10, 14, 15], .085, .21); },
  fanfare(): void {
    chimes([-2, 3, 7, 10, 14, 19], .081, .23);
    sound()?.hiss(3700, .57, .065, .18, 5200, .18);
  },
  cash(): void {
    const f = sound();
    f?.hit('latch', .27, .75);
    f?.hit('wood', .25, 1.1, .052);
    f?.hit('bell', .19, 1.13, .084);
  },
  coin(): void {
    const f = sound();
    if (!f?.ready('coin', .037)) return;
    f.hit('metal', .12, 1.17 * vary());
    f.hit('tine', .13, 4, .023);
  },
  stamp(): void {
    const f = sound();
    f?.hit('wood', .46, .76);
    f?.hiss(680, .095, .31, 0, 320);
    f?.hit('latch', .16, .67, .072);
  },
  error(): void {
    const f = sound();
    if (!f?.ready('error', .135)) return;
    f.hit('wood', .25, 1.37);
    f.hit('wood', .25, 1.08, .091);
  },
  box(): void {
    const f = sound();
    f?.hiss(640, .31, .28, 0, 1250, .036);
    f?.hiss(1750, .2, .16, .095, 560, .025);
    f?.hit('wood', .19, .89 * vary(), .19);
  },
  pageTurn(backwards=false): void {
    const f=sound();
    if (!f) return;
    f.hiss(920,.12,.095,0,3350,.028);
    f.hiss(2850,.135,.12,.064,540,.021);
    f.hit('plastic',.052,backwards?.61:.72,.175);
  },
  photoCard(): void {
    const f=sound();
    f?.hiss(1750,.27,.136,.092,450,.032);
    f?.hit('latch',.13,1.5,.27);
    f?.hit('plastic',.095,.73,.325);
  },
  flip(): void { sound()?.hiss(1620, .29, .17, 0, 450, .069); },
  connect(step = 0): void {
    const f = sound();
    if (!f?.ready('connect', .021)) return;
    // Preserve a rising octave while keeping long puzzle runs in range.
    f.hit('tine', .215, pitch(step <= 12 ? step : 5 + (step - 5) % 12));
  },
  zap(): void {
    const f = sound();
    f?.hiss(5200, .071, .19, 0, 1220);
    f?.tone(965, .076, .085, 0, 1870);
    f?.hit('latch', .099, 1.38, .042);
  },
  sizzle(): void {
    const f = sound();
    if (!f?.ready('sizzle', .069)) return;
    f.hiss(4560 * vary(.16), .205, .09, 0, 3700, .02, .068);
    for (let i = 0; i < 3; i++) {
      f.hiss(2650 * vary(.3), .016, .165, Math.random() * .095, 1380, .001);
    }
  },
  popit(rate = 1): void {
    const f = sound();
    f?.hit('rubber', .35, 1.4 * rate * vary());
    f?.tone(355 * rate, .079, .21, .004, 101 * rate);
    f?.hit('plastic', .077, 1.34, .019);
  },
  peel(): void {
    const f = sound();
    if (!f?.ready('peel', .028)) return;
    f.hiss(3250 * vary(.3), .083, .123, 0, 4700, .006, .009);
    f.hit('latch', .06, 1.1 * vary(.25), .012 * vary(.85));
  },
  blow(): void {
    const f = sound();
    f?.hit('rubber', .17, 1.38);
    f?.hiss(580, .39, .29, 0, 2040, .044);
    f?.hiss(3230, .215, .084, .032, 950, .019);
  },
  squish(): void {
    const f = sound();
    if (!f?.ready('squish', .055)) return;
    f.tone(186 * vary(.2), .164, .197, 0, 76, .011);
    f.hiss(1060, .16, .18, .015, 510, .016);
    f.tone(354 * vary(.21), .063, .075, .051, 690);
  },
  tick(): void {
    const f = sound();
    if (f?.ready('tick', .022)) f.hit('latch', .183, vary(.08));
  },
  lightSwitch(on:boolean): void {
    const f=sound();
    f?.hit('plastic',.24,on?1.32:.92);
    f?.hit('latch',.36,on?1.26:.79,.018);
    f?.hit('plastic',.1,on?1.62:1.1,.046);
  },
  snap(): void {
    const f = sound();
    f?.hit('latch', .28, .87 * vary());
    f?.hit('plastic', .21, .83, .016);
    f?.hit('latch', .09, 1.11, .044);
  },
  bell(): void {
    const f = sound();
    f?.hit('latch', .09, 1.15);
    f?.hit('bell', .184, 1, .008);
  },
  door(): void {
    const f = sound();
    f?.hit('wood', .18, .84);
    f?.hit('bell', .145, .95, .042);
    f?.hit('bell', .114, .753, .193);
    f?.hit('metal', .051, 1.2, .305);
  },
  rotate(): void {
    const f = sound();
    f?.hiss(980, .101, .118, 0, 2100);
    f?.hit('plastic', .21, 1.56, .035);
  },
  heat(): void { sfx.device('dryer'); },
  shutter(): void { sfx.device('camera'); },
  device(id: string, demo = false): void {
    sfx.stopDevice();
    const f = sound();
    if (!f) return;
    demoBus = f.a.createGain();
    demoBus.connect(f.out);
    playDevice(new Foley(f.a, demoBus, f), id, demo);
  },
  stopDevice(): void {
    if (!demoBus) return;
    demoBus.gain.setTargetAtTime(0, demoBus.context.currentTime, .013);
    demoBus = undefined;
  },
};

// Soft electric piano, muted bass and brushed percussion. Eight bars of
// close voicings with a second, sparser response on alternate passes.
const CHORDS = [
  [41, 57, 60, 64, 67], [40, 55, 59, 62, 67], [38, 53, 57, 60, 64], [36, 52, 55, 59, 62],
  [41, 53, 57, 60, 64], [45, 55, 60, 64, 67], [38, 53, 57, 60, 64], [43, 53, 57, 60, 62],
];
const MELODY = [
  [76, 0, 74, 72, 0, 69, 0, 72], [71, 0, 0, 67, 0, 0, 0, 0],
  [72, 0, 0, 69, 0, 67, 0, 0], [64, 0, 0, 0, 0, 0, 0, 0],
];
const EIGHTH = 30 / 76;

function key(f: Foley, note: number, t: number, dur: number, level: number): void {
  const hz = 440 * pitch(note - 69);
  f.tone(hz, dur, level, t, hz * .998, .014, dur * .15);
  f.tone(hz * 2.006, dur * .57, level * .32, t, hz * 2, .006, 0);
}

function scheduleMusic(): void {
  const f = band;
  if (!f || suspended || !settings.music || f.a.state !== 'running') return;
  if (nextBeat < f.a.currentTime) nextBeat = f.a.currentTime + .04;
  while (nextBeat < f.a.currentTime + .4) {
    const bar = Math.floor(beatIndex / 8) % 8, step = beatIndex % 8;
    const chord = CHORDS[bar];
    const t = nextBeat - f.a.currentTime + (step % 2 ? .039 : 0);
    if (step === 0) {
      for (let i = 1; i < chord.length; i++) key(f, chord[i], t + i * .011, 3.08, .061 * vary(.1));
    }
    if (step === 0 || step === 5) key(f, chord[0], t, 1.28, step ? .081 : .12);
    const mel = MELODY[bar % 4][step];
    if (mel && (beatIndex % 128 < 64 ? bar % 2 === 1 : bar % 2 === 0)) key(f, mel, t + .014, 1.16, .055);
    if (step === 0 || (bar % 2 === 0 && step === 3)) {
      f.tone(113, .29, .21, t, 43, .005, .022);
    }
    if (step === 4) {
      f.hit('wood', .12, 1.63, t + .015);
      f.hiss(1780, .17, .067, t, 730, .015, 0);
    }
    if (step !== 7) f.hiss(5300, .095, step % 2 ? .021 : .037, t, 4000, .004, 0);
    nextBeat += EIGHTH;
    beatIndex++;
  }
}
