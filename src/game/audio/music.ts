/** The tune played during a match: a slow pentatonic melody over plucked chords, on a loop. */
import { tone } from './sounds';

/** Seconds per step; eight steps make a bar */
const STEP = 0.32;
const BAR = 8;
/** How far ahead notes are handed to the browser, so a slow frame leaves no hole in the tune */
const LOOKAHEAD = 0.6;
const CHECK_EVERY = 150; // ms

// Notes are MIDI numbers (60 is middle C); 0 is a rest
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

const pitch = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

export const LOOP_STEPS = MELODY.length * BAR;

/** Schedule step number `step` of the tune at time `at` */
export function playStep(out: AudioNode, step: number, at: number): void {
  const bar = Math.floor(step / BAR) % MELODY.length;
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
}

/** Start the tune from the top. Returns the functions that control it. */
export function startMusic(out: AudioNode) {
  const { context } = out;
  const bus = new GainNode(context, { gain: 0 });
  bus.connect(out);

  let step = 0;
  let nextAt = context.currentTime + 0.1;
  const schedule = () => {
    while (nextAt < context.currentTime + LOOKAHEAD) {
      playStep(bus, step, nextAt);
      step = (step + 1) % LOOP_STEPS;
      nextAt += STEP;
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
