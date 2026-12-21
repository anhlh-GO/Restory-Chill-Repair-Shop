import type { Act } from '../scenes/grime';

// Resonant modes of small objects: Hz, amplitude, seconds to decay by 60 dB.
// Hard surfaces ring longer, with partials that aren't integer harmonics.
const MODES = {
  rubber:  [[134, .72, .09], [282, .27, .044], [682, .12, .016]],
  plastic: [[369, .49, .1], [758, .32, .066], [1307, .24, .038], [2910, .17, .015]],
  pcb:     [[546, .45, .074], [1267, .34, .08], [2456, .23, .042], [3910, .13, .022]],
  metal:   [[1478, .42, .24], [2264, .36, .18], [3909, .22, .13], [5487, .15, .066]],
  glass:   [[1078, .49, .35], [2378, .23, .23], [3057, .14, .12], [4008, .09, .11]],
  wood:    [[157, .59, .19], [306, .26, .095], [463, .2, .084], [870, .19, .04]],
  latch:   [[730, .42, .04], [1780, .38, .031], [3279, .32, .02], [4523, .2, .012]],
  bell:    [[1390, .46, 1.2], [1393, .23, .92], [2798, .16, .55], [3832, .11, .4]],
  tine:    [[440, .66, .67], [881, .14, .34], [1753, .08, .13], [2302, .04, .075]],
};
type Surface = keyof typeof MODES;

// Render once per surface. A whole ratchet can then use one source per tooth
// instead of a tree of oscillators, filters and envelopes on every click.
function impact(a: AudioContext, surface: Surface): AudioBuffer {
  const modes = MODES[surface], rate = a.sampleRate;
  const length = Math.ceil(Math.max(...modes.map(m => m[2])) * rate);
  const b = a.createBuffer(1, length, rate);
  const samples = b.getChannelData(0);
  for (const [hz, level, decay] of modes) {
    // Damped sine recurrence. Start at zero and decay to silence.
    const angle = 2 * Math.PI * hz / rate;
    const r = Math.pow(.001, 1 / (decay * rate));
    const c = 2 * r * Math.cos(angle), d = r * r;
    let prev = 0, cur = level * Math.sin(angle);
    for (let i = 1; i < decay * rate; i++) {
      samples[i] += cur;
      const next = c * cur - d * prev;
      prev = cur;
      cur = next;
    }
  }
  return b;
}

// Centre frequency, resonance, gain and how long to bridge gaps between
// pointer events. A wet sponge is darker than bristles or an atomiser.
const TOOLS: Record<Act, [number, number, number, number]> = {
  detail: [1520, .94, .18, .061],
  brush: [2950, 1.05, .15, .052],
  scrub: [980, .77, .22, .057],
  wipe: [1260, .61, .14, .06],
  polish: [1730, .9, .11, .068],
  foam: [1850, .82, .18, .09],
  rinse: [2420, .55, .16, .09],
  mist: [4830, 1.14, .135, .09],
  dry: [655, .48, .23, .1],
  air: [1370, .66, .20, .09],
};

function runTool(a: AudioContext, noise: AudioBuffer, out: AudioNode, act: Act) {
  const source = a.createBufferSource();
  source.buffer = noise;
  source.loop = true;
  const filter = a.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = TOOLS[act][0];
  filter.Q.value = TOOLS[act][1];
  const gain = a.createGain();
  gain.gain.value = 0;
  const pan = a.createStereoPanner?.();
  source.connect(filter).connect(gain);
  if (pan) gain.connect(pan).connect(out);
  else gain.connect(out);
  source.start(a.currentTime, Math.random() * noise.duration);
  let motor: OscillatorNode | undefined;
  if (act === 'dry') {
    // Motor starts below operating speed, then settles under the air stream.
    motor = a.createOscillator();
    motor.frequency.setValueAtTime(82, a.currentTime);
    motor.frequency.exponentialRampToValueAtTime(203, a.currentTime + .2);
    const motorGain = a.createGain();
    motorGain.gain.value = .125;
    motor.connect(motorGain).connect(gain);
    motor.start();
  }
  return { act, source, motor, filter, gain: gain.gain, pan: pan?.pan, last: -1, detail: 0 };
}

export class Foley {
  private buffers: Map<Surface, AudioBuffer>;
  private noise: AudioBuffer;
  private tool?: ReturnType<typeof runTool>;
  private times = new Map<string, number>();

  constructor(readonly a: AudioContext, readonly out: AudioNode, share?: Foley) {
    this.buffers = share?.buffers ?? new Map();
    if (share) {
      this.noise = share.noise;
      return;
    }
    this.noise = a.createBuffer(1, a.sampleRate, a.sampleRate);
    const data = this.noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }

  /** Coalesce rapid swipes that cross several points in a single frame. */
  ready(id: string, interval: number): boolean {
    const now = this.a.currentTime;
    if (now < (this.times.get(id) ?? 0)) return false;
    this.times.set(id, now + interval);
    return true;
  }

  hit(surface: Surface, volume: number, rate = 1, at = 0): void {
    let buffer = this.buffers.get(surface);
    if (!buffer) this.buffers.set(surface, buffer = impact(this.a, surface));
    const source = this.a.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = rate;
    const gain = this.a.createGain();
    gain.gain.value = volume;
    source.connect(gain).connect(this.out);
    source.start(this.a.currentTime + at);
  }

  private envelope(t: number, seconds: number, volume: number, rise: number, hold: number): GainNode {
    const gain = this.a.createGain();
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(volume, t + rise);
    if (hold > 0) gain.gain.linearRampToValueAtTime(volume * .84, t + rise + hold);
    gain.gain.exponentialRampToValueAtTime(.0001, t + seconds);
    gain.connect(this.out);
    return gain;
  }

  tone(hz: number, seconds: number, volume: number, at = 0, end = hz, rise = .003, hold = 0): void {
    const t = this.a.currentTime + at;
    const source = this.a.createOscillator();
    source.frequency.setValueAtTime(hz, t);
    if (hz !== end) source.frequency.exponentialRampToValueAtTime(end, t + seconds);
    source.connect(this.envelope(t, seconds, volume, rise, hold));
    source.start(t);
    source.stop(t + seconds);
  }

  hiss(hz: number, seconds: number, volume: number, at = 0, end = hz, rise = .004, hold = 0): void {
    const t = this.a.currentTime + at;
    const source = this.a.createBufferSource();
    source.buffer = this.noise;
    source.loop = true;
    const filter = this.a.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(hz, t);
    if (hz !== end) filter.frequency.exponentialRampToValueAtTime(end, t + seconds);
    source.connect(filter).connect(this.envelope(t, seconds, volume, rise, hold));
    source.start(t, Math.random() * this.noise.duration);
    source.stop(t + seconds);
  }

  clean(act: Act, x: number): void {
    const t = this.a.currentTime;
    const [hz, , level, bridge] = TOOLS[act];
    let v = this.tool;
    if (!v || v.act !== act || t - v.last >= bridge + .09) {
      v = this.tool = runTool(this.a, this.noise, this.out, act);
    }
    if (t - v.last < .025) return;
    v.last = t;
    v.pan?.setTargetAtTime(Math.max(-.48, Math.min(.48, x - .5)), t, .035);
    v.filter.frequency.setTargetAtTime(hz * (.78 + .44 * Math.random()), t, .035);
    // Renew a short release on contact. Stopping input, leaving a scene, and
    // pointercancel all fade the stream out without a per-tool stop callback.
    v.gain.cancelScheduledValues(t);
    v.gain.setTargetAtTime(level * (.86 + .28 * Math.random()), t, .012);
    v.gain.setTargetAtTime(0, t + bridge, .022);
    v.source.stop(t + bridge + .16);
    v.motor?.stop(t + bridge + .16);
    if (t < v.detail) return;
    v.detail = t + .065 + Math.random() * .105;
    if (act === 'detail' || act === 'foam' || act === 'scrub' || act === 'rinse') {
      const f = (act === 'rinse' ? 970 : 490) * (.75 + Math.random());
      this.tone(f, .043, .045, 0, f * 1.8);
    } else if (act === 'brush') {
      this.hiss(4900, .045, .075, 0, 2300);
    } else if (act === 'air') {
      this.hiss(840, .14, .1, 0, 2200, .026);
    }
  }
}
