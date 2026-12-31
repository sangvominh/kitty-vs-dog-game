/**
 * Every sound effect, made from oscillators and noise so there is nothing to download.
 * Each recipe schedules its own nodes on `out`, starting at time `at` (seconds).
 */
interface Tone {
  /** Pitch in Hz */
  from: number;
  /** Pitch it slides to; stays at `from` when left out */
  to?: number;
  at: number;
  length: number;
  volume: number;
  type?: OscillatorType;
  /** Time to reach full volume; longer sounds softer */
  attack?: number;
}

export function tone(out: AudioNode, note: Tone): void {
  const { from, to, at, length, volume, type = 'sine', attack = 0.005 } = note;
  const oscillator = new OscillatorNode(out.context, { type, frequency: from });
  if (to) {
    oscillator.frequency.setValueAtTime(from, at);
    oscillator.frequency.exponentialRampToValueAtTime(to, at + length);
  }
  oscillator.connect(envelope(out, at, length, volume, attack));
  oscillator.start(at);
  oscillator.stop(at + length);
}

/** A tine of a music box: a clear note with two higher ones that fade at once */
export function bell(out: AudioNode, note: Omit<Tone, 'type' | 'to' | 'attack'>): void {
  const { from, length, volume } = note;
  tone(out, note);
  tone(out, { ...note, from: from * 3, length: length * 0.35, volume: volume * 0.22 });
  tone(out, { ...note, from: from * 6.3, length: 0.08, volume: volume * 0.12 });
}

/** Filtered noise whose colour slides from one frequency to another: whooshes, snaps, thuds */
function noise(out: AudioNode, sweep: Omit<Tone, 'type'> & { to: number }): void {
  const { from, to, at, length, volume, attack = 0.005 } = sweep;
  const source = new AudioBufferSourceNode(out.context, { buffer: noiseBuffer(out.context) });
  const filter = new BiquadFilterNode(out.context, { type: 'bandpass', frequency: from, Q: 1 });
  filter.frequency.setValueAtTime(from, at);
  filter.frequency.exponentialRampToValueAtTime(to, at + length);
  source.connect(filter).connect(envelope(out, at, length, volume, attack));
  source.start(at);
  source.stop(at + length);
}

/** Rises to `volume`, then dies away, so no sound starts or ends with a click */
function envelope(
  out: AudioNode,
  at: number,
  length: number,
  volume: number,
  attack: number,
): GainNode {
  const gain = new GainNode(out.context, { gain: 0 });
  gain.gain.setValueAtTime(0, at);
  gain.gain.linearRampToValueAtTime(volume, at + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
  gain.connect(out);
  return gain;
}

const noiseBuffers = new WeakMap<BaseAudioContext, AudioBuffer>();

function noiseBuffer(context: BaseAudioContext): AudioBuffer {
  let buffer = noiseBuffers.get(context);
  if (!buffer) {
    buffer = context.createBuffer(1, context.sampleRate, context.sampleRate);
    const samples = buffer.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    noiseBuffers.set(context, buffer);
  }
  return buffer;
}

/** Notes one after another, `gap` seconds apart */
function run(out: AudioNode, pitches: number[], gap: number, note: Omit<Tone, 'from'>): void {
  pitches.forEach((from, i) => tone(out, { ...note, from, at: note.at + i * gap }));
}

export const SOUNDS = {
  /** Kitty shoots. Heard about once a second, so it stays quiet. */
  shoot: (out: AudioNode, at: number) =>
    tone(out, { type: 'triangle', from: 1050, to: 520, at, length: 0.12, volume: 0.13 }),

  /** Doggo swings */
  swing: (out: AudioNode, at: number) =>
    noise(out, { from: 1400, to: 400, at, length: 0.16, volume: 0.3, attack: 0.04 }),

  /** The rope sweeps an enemy away: a plucked string and a slap */
  ropeHit: (out: AudioNode, at: number) => {
    tone(out, { type: 'triangle', from: 420, to: 250, at, length: 0.24, volume: 0.35 });
    tone(out, { type: 'sawtooth', from: 840, to: 500, at, length: 0.09, volume: 0.08 });
    noise(out, { from: 2600, to: 900, at, length: 0.07, volume: 0.35 });
  },

  ropeSnap: (out: AudioNode, at: number) => {
    noise(out, { from: 3500, to: 1200, at, length: 0.12, volume: 0.5 });
    tone(out, { type: 'triangle', from: 620, to: 140, at, length: 0.45, volume: 0.3 });
  },

  /** The pair hugs: a warm chord that opens up */
  hug: (out: AudioNode, at: number) =>
    run(out, [523, 659, 784, 1047], 0.07, { at, length: 0.6, volume: 0.15, attack: 0.03 }),

  /** The seal pops, the flap folds back and the letter slides out, in step with ui/Envelope */
  openEnvelope: (out: AudioNode, at: number) => {
    tone(out, { type: 'triangle', from: 300, to: 620, at, length: 0.1, volume: 0.25 });
    noise(out, { from: 1800, to: 3200, at: at + 0.05, length: 0.4, volume: 0.25, attack: 0.1 });
    noise(out, { from: 1200, to: 4200, at: at + 0.5, length: 0.6, volume: 0.3, attack: 0.3 });
    [1047, 1319, 1568, 2093].forEach((from, i) =>
      bell(out, { from, at: at + 0.8 + i * 0.09, length: 0.75, volume: 0.13 }),
    );
  },

  coin: (out: AudioNode, at: number) =>
    run(out, [1175, 1760], 0.06, { type: 'triangle', at, length: 0.16, volume: 0.13 }),

  hurt: (out: AudioNode, at: number) => {
    tone(out, { type: 'triangle', from: 330, to: 130, at, length: 0.22, volume: 0.45 });
    noise(out, { from: 700, to: 250, at, length: 0.12, volume: 0.4 });
  },

  levelUp: (out: AudioNode, at: number) => {
    run(out, [523, 659, 784, 1047], 0.09, { type: 'triangle', at, length: 0.35, volume: 0.22 });
    tone(out, { from: 1568, at: at + 0.36, length: 0.7, volume: 0.12 });
  },

  /** The Ex-Lover arrives: two uneasy notes. High enough for phone speakers. */
  boss: (out: AudioNode, at: number) => {
    for (const [delay, pitch] of [
      [0, 220],
      [0.4, 208],
    ]) {
      const note = { at: at + delay, length: 0.75, attack: 0.05 };
      tone(out, { ...note, type: 'sawtooth', from: pitch, volume: 0.12 });
      tone(out, { ...note, type: 'triangle', from: pitch * 1.414, volume: 0.2 });
    }
  },

  bossDefeated: (out: AudioNode, at: number) => {
    noise(out, { from: 900, to: 200, at, length: 0.35, volume: 0.4 });
    run(out, [392, 523, 659, 784], 0.11, { type: 'triangle', at, length: 0.5, volume: 0.22 });
  },

  gameOver: (out: AudioNode, at: number) =>
    run(out, [659, 587, 523, 392], 0.2, { type: 'triangle', at, length: 0.6, volume: 0.2 }),
};

export type SoundName = keyof typeof SOUNDS;
