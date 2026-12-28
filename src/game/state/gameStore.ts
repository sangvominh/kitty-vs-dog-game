import { create } from 'zustand';

export type GameState =
  'playing' | 'paused' | 'level-up' | 'game-over' | 'gift-note' | 'gift-letter';
/** What the first match is teaching right now */
export type TutorialStep = 'move' | 'sweep' | 'hug';
export type UpgradeType = 'tether-length' | 'damage' | 'speed' | 'ammo' | 'attack-speed';

export interface GameStore {
  // Health
  health: number;
  maxHealth: number;
  setHealth: (hp: number) => void;

  // Ammo
  kittyAmmo: number;
  doggoStamina: number;
  setKittyAmmo: (n: number) => void;
  setDoggoStamina: (n: number) => void;

  // Coins & Level
  coins: number;
  level: number;
  nextLevelThreshold: number;
  setCoins: (n: number) => void;
  setLevel: (n: number) => void;
  setNextLevelThreshold: (n: number) => void;

  // Timer & Wave
  elapsedTime: number;
  waveNumber: number;
  /** Match time at which the wave ends; null when it lasts until its boss falls */
  waveEndsAt: number | null;
  setElapsedTime: (ms: number) => void;
  setWaveNumber: (n: number) => void;
  setWaveEndsAt: (ms: number | null) => void;

  // Game State
  gameState: GameState;
  setGameState: (state: GameState) => void;

  tutorialStep: TutorialStep | null;

  // Level-Up Selection
  selectedUpgrade: UpgradeType | null;
  setSelectedUpgrade: (u: UpgradeType | null) => void;

  // Tether durability
  tetherDurability: number;
  maxTetherDurability: number;
  tetherBroken: boolean;
  setTetherDurability: (n: number) => void;
  setTetherBroken: (b: boolean) => void;

  // Proximity
  playersTouching: boolean;
  setPlayersTouching: (b: boolean) => void;

  // Customization screen
  showCustomize: boolean;
  setShowCustomize: (show: boolean) => void;

  // Max health setter (for difficulty)
  setMaxHealth: (hp: number) => void;

  // Reset
  reset: () => void;

  /** Changes on every restart; App uses it as the key that remounts the Phaser game */
  runId: number;
  /** Start a new run on the current difficulty */
  restart: () => void;
}

const initialState = {
  health: 100,
  maxHealth: 100,
  kittyAmmo: 10,
  doggoStamina: 8,
  coins: 0,
  level: 1,
  nextLevelThreshold: 10,
  elapsedTime: 0,
  waveNumber: 1,
  waveEndsAt: null as number | null,
  gameState: 'playing' as GameState,
  tutorialStep: null as TutorialStep | null,
  selectedUpgrade: null as UpgradeType | null,
  tetherDurability: 100,
  maxTetherDurability: 100,
  tetherBroken: false,
  playersTouching: false,
  showCustomize: false,
};

export const useGameStore = create<GameStore>((set, get) => ({
  ...initialState,

  setHealth: (hp: number) => set({ health: Math.max(0, Math.min(hp, get().maxHealth)) }),
  setKittyAmmo: (n: number) => set({ kittyAmmo: Math.max(0, n) }),
  setDoggoStamina: (n: number) => set({ doggoStamina: Math.max(0, n) }),
  setCoins: (n: number) => set({ coins: n }),
  setLevel: (n: number) => set({ level: n }),
  setNextLevelThreshold: (n: number) => set({ nextLevelThreshold: n }),
  setElapsedTime: (ms: number) => set({ elapsedTime: ms }),
  setWaveNumber: (n: number) => set({ waveNumber: n }),
  setWaveEndsAt: (ms: number | null) => set({ waveEndsAt: ms }),
  setGameState: (state: GameState) => set({ gameState: state }),
  setSelectedUpgrade: (u: UpgradeType | null) => set({ selectedUpgrade: u }),
  tetherDurability: 100,
  maxTetherDurability: 100,
  tetherBroken: false,
  setTetherDurability: (n: number) => set({ tetherDurability: Math.max(0, n) }),
  setTetherBroken: (b: boolean) => set({ tetherBroken: b }),
  playersTouching: false,
  setPlayersTouching: (b: boolean) => set({ playersTouching: b }),
  showCustomize: false,
  setShowCustomize: (show: boolean) => set({ showCustomize: show }),
  setMaxHealth: (hp: number) => set({ maxHealth: hp, health: hp }),
  reset: () => set(initialState),
  runId: 0,
  restart: () => set({ ...initialState, runId: get().runId + 1 }),
}));
