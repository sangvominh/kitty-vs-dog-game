/**
 * Decides when the game may be heard, and plays its sounds and music.
 *
 * Browsers only allow audio after a tap or key press, so nothing is created before one. The whole
 * audio context is suspended while the match is paused, the page is hidden or sound is off.
 */
import { useSettingsStore } from '../../lib/settingsStore';
import { useGiftStore } from '../../gift/giftStore';
import { useGameStore } from '../state/gameStore';
import { startMusic, TUNES, type TuneName } from './music';
import { SOUNDS, type SoundName } from './sounds';

const MUSIC_VOLUME = 0.5;
/** While the match waits for the player to read something */
const MUSIC_VOLUME_SOFT = 0.2;
const MUSIC_BOX_VOLUME = 0.4;
/** A crowd hit at once makes one sound, not a wall of noise */
const MIN_GAP = 0.07; // seconds

let context: AudioContext | null = null;
let output: AudioNode | null = null;
let music: ReturnType<typeof startMusic> | null = null;
let musicTune: TuneName | null = null;
let musicVolume = 0;
let interacted = false;
let wasAudible = false;

/** When each sound was last played, on the clock of the audio context */
export const lastPlayed = new Map<SoundName, number>();

function mayBeHeard(): boolean {
  const { loaded, soundEnabled, screen } = useSettingsStore.getState();
  const paused = screen === 'playing' && useGameStore.getState().gameState === 'paused';
  return interacted && loaded && soundEnabled && !paused && !document.hidden;
}

function wantedMusic(): { tune: TuneName | null; volume: number } {
  const { screen } = useSettingsStore.getState();
  const { gameState } = useGameStore.getState();
  const silence = { tune: null, volume: 0 };
  const musicBox = { tune: 'musicBox', volume: MUSIC_BOX_VOLUME } as const;
  // From the envelope until the match starts, but not over a link that failed to open
  if (screen === 'gift-opening') return useGiftStore.getState().active ? musicBox : silence;
  if (screen !== 'playing' || gameState === 'game-over') return silence;
  if (gameState === 'gift-letter') return musicBox;
  // A paused match is silent already; keeping its volume lets the tune go on where it stopped
  const loud = gameState === 'playing' || gameState === 'paused';
  return { tune: 'match', volume: loud ? MUSIC_VOLUME : MUSIC_VOLUME_SOFT };
}

/**
 * Bring the audio in line with the game. Runs on every store change, so it must stay cheap.
 * `retry` asks the browser again when nothing changed in the game: it can refuse to start audio
 * before a tap, and a phone stops it by itself, for example during a call.
 */
function sync(retry = false): void {
  const audible = mayBeHeard();
  const changed = audible !== wasAudible;
  wasAudible = audible;
  if (!context) {
    if (!audible) return;
    context = new AudioContext();
    context.onstatechange = () => sync(true);
    // Keeps many sounds at once from distorting
    output = new DynamicsCompressorNode(context, { threshold: -14, ratio: 6 });
    output.connect(context.destination);
  }

  if (changed || retry) {
    if (audible && context.state !== 'running') context.resume().catch(() => {});
    if (!audible && context.state === 'running') context.suspend().catch(() => {});
  }

  const { tune, volume } = wantedMusic();
  if (tune !== musicTune) {
    music?.stop();
    music = tune && startMusic(output!, TUNES[tune]);
    musicTune = tune;
  } else if (volume === musicVolume) return;
  musicVolume = volume;
  music?.setVolume(volume);
}

/** Play a sound now, or do nothing if the game is silent */
export function playSound(name: SoundName): void {
  if (!context || !output || !mayBeHeard()) return;
  const now = context.currentTime;
  if (now - (lastPlayed.get(name) ?? -Infinity) < MIN_GAP) return;
  lastPlayed.set(name, now);
  SOUNDS[name](output, now);
}

/** Call once, when the page loads */
export function initAudio(): void {
  const onInteraction = () => {
    interacted = true;
    sync(true);
  };
  for (const type of ['pointerup', 'click', 'keydown']) {
    window.addEventListener(type, onInteraction, { capture: true, passive: true });
  }
  document.addEventListener('visibilitychange', () => sync());
  useGameStore.subscribe(() => sync());
  useSettingsStore.subscribe(() => sync());
  useGiftStore.subscribe(() => sync());
}
