/** The tunes of the game, composed for it and played note by note, on a loop. */
import { bell, tone } from './sounds';

export interface Tune {
  /** Seconds per step */
  step: number;
  /** Steps until the tune starts over */
  steps: number;
  /** Schedule step number `step` at time `at` */
  playStep: (out: AudioNode, step: number, at: number) => void;
}

/** How far ahead notes are handed to the browser, so a slow frame leaves no hole in the tune */
const LOOKAHEAD = 0.6;
const CHECK_EVERY = 150; // ms

// Notes are MIDI numbers (60 is middle C); 0 is a rest
const pitch = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

/** Eight steps make a bar */
const STEP = 0.32;
const BAR = 8;
const CHORDS = [
  [48, 55, 64], // C
  [45, 52, 60], // Am
  [53, 60, 69], // F
  [43, 55, 62], // G
  [48, 55, 64], // C
  [52, 59, 67], // Em
  [53, 60, 69], // F
  [43, 55, 62], // G
];
const PLUCKS = [0, 1, 2, 1, 0, 1, 2, 1];
const MELODY = [
  [76, 0, 0, 74, 72, 0, 0, 0],
  [69, 0, 72, 0, 74, 0, 0, 0],
  [72, 0, 0, 69, 67, 0, 69, 0],
  [74, 0, 0, 0, 0, 0, 0, 0],
  [79, 0, 0, 76, 74, 0, 72, 0],
  [74, 0, 76, 0, 71, 0, 0, 0],
  [69, 0, 0, 72, 74, 0, 72, 0],
  [67, 0, 0, 0, 0, 0, 0, 0],
];

/** During a match: a slow pentatonic melody over plucked chords */
const match: Tune = {
  step: STEP,
  steps: MELODY.length * BAR,
  playStep(out, step, at) {
    const bar = Math.floor(step / BAR);
    const beat = step % BAR;
    const chord = CHORDS[bar];

    if (beat === 0) {
      for (const note of chord) {
        const length = STEP * BAR * 1.1;
        tone(out, { from: pitch(note + 12), at, length, volume: 0.05, attack: 0.5 });
      }
    }
    const pluck = pitch(chord[PLUCKS[beat]] + 12);
    tone(out, { type: 'triangle', from: pluck, at, length: 0.5, volume: 0.09 });

    const note = MELODY[bar][beat];
    if (note) tone(out, { from: pitch(note), at, length: 1.1, volume: 0.16, attack: 0.02 });
  },
};

/** Six steps make a bar of the waltz: a chord note on every other one, the melody above */
const BOX_BAR = 6;
const BOX = [
  { chord: [60, 67, 76], melody: [79, 0, 0, 0, 84, 0] }, // C
  { chord: [57, 64, 72], melody: [83, 0, 81, 0, 76, 0] }, // Am
  { chord: [53, 65, 72], melody: [77, 0, 0, 81, 84, 0] }, // F
  { chord: [55, 67, 74], melody: [83, 0, 0, 0, 0, 0] }, // G
  { chord: [60, 67, 76], melody: [79, 0, 0, 0, 88, 0] }, // C
  { chord: [52, 64, 71], melody: [86, 0, 83, 0, 79, 0] }, // Em
  { chord: [53, 65, 72], melody: [81, 0, 0, 84, 83, 81] }, // F
  { chord: [55, 67, 74], melody: [79, 0, 0, 0, 0, 0] }, // G
  { chord: [57, 64, 72], melody: [84, 0, 0, 83, 81, 0] }, // Am
  { chord: [52, 64, 71], melody: [83, 0, 0, 79, 76, 0] }, // Em
  { chord: [53, 65, 72], melody: [81, 0, 79, 0, 77, 0] }, // F
  { chord: [60, 67, 72], melody: [76, 0, 0, 0, 79, 0] }, // C
  { chord: [53, 65, 72], melody: [81, 0, 0, 84, 86, 0] }, // F
  { chord: [55, 67, 74], melody: [88, 0, 86, 0, 83, 0] }, // G
  { chord: [60, 67, 76], melody: [84, 0, 0, 0, 0, 0] }, // C
  { chord: [60, 67, 76], melody: [0, 0, 0, 0, 0, 0] }, // C, a breath before it starts over
];

/** Around the envelope and the letter: a waltz on a music box */
const musicBox: Tune = {
  step: 0.29,
  steps: BOX.length * BOX_BAR,
  playStep(out, step, at) {
    const { chord, melody } = BOX[Math.floor(step / BOX_BAR)];
    const beat = step % BOX_BAR;
    if (beat % 2 === 0) bell(out, { from: pitch(chord[beat / 2]), at, length: 1.4, volume: 0.09 });
    if (melody[beat]) bell(out, { from: pitch(melody[beat]), at, length: 1.9, volume: 0.2 });
  },
};

export const TUNES = { match, musicBox };
export type TuneName = keyof typeof TUNES;

/** Start a tune from the top. Returns the functions that control it. */
export function startMusic(out: AudioNode, tune: Tune) {
  const { context } = out;
  const bus = new GainNode(context, { gain: 0 });
  bus.connect(out);

  let step = 0;
  let nextAt = context.currentTime + 0.1;
  const schedule = () => {
    while (nextAt < context.currentTime + LOOKAHEAD) {
      tune.playStep(bus, step, nextAt);
      step = (step + 1) % tune.steps;
      nextAt += tune.step;
    }
  };
  schedule();
  const timer = setInterval(schedule, CHECK_EVERY);

  const setVolume = (volume: number) => bus.gain.setTargetAtTime(volume, context.currentTime, 0.15);
  return {
    setVolume,
    stop: () => {
      clearInterval(timer);
      setVolume(0);
      // Long enough for the fade; notes already scheduled go with the bus
      setTimeout(() => bus.disconnect(), 1000);
    },
  };
}
