import { useGiftStore } from '../../gift/giftStore';
import { useBackgroundStore, type BackgroundId } from './backgroundStore';
import { useSettingsStore } from '../../lib/settingsStore';
import { getDifficulty, GIFT_DIFFICULTY, type DifficultyLevel } from './difficultyConfig';

/** The rules of the current match: those of the gift being played, or the difficulty picked */
export type MatchRules = Omit<DifficultyLevel, 'id'>;

export function getMatchRules(): MatchRules {
  const { active, progress } = useGiftStore.getState();
  if (!active) return getDifficulty(useSettingsStore.getState().difficultyId);
  // Every loss adds health and thins out the enemies, so everyone gets to read the letter
  const { playerMaxHealth, enemyHpMultiplier, spawnRateMultiplier } = GIFT_DIFFICULTY;
  const help = 1 + progress.losses / 2;
  return {
    ...GIFT_DIFFICULTY,
    playerMaxHealth: playerMaxHealth * help,
    enemyHpMultiplier: enemyHpMultiplier / help,
    spawnRateMultiplier: spawnRateMultiplier * help,
  };
}

/** Scenery of the current match: what the sender of the gift picked, or this device's own choice */
export function getMatchBackground(): BackgroundId {
  return useGiftStore.getState().active?.background ?? useBackgroundStore.getState().selectedBg;
}
