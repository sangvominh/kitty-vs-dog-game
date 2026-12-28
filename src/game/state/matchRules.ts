import { useGiftStore } from '../../gift/giftStore';
import { useBackgroundStore, type BackgroundId } from './backgroundStore';
import { useSettingsStore } from '../../lib/settingsStore';
import { getDifficulty, GIFT_DIFFICULTY, type DifficultyLevel } from './difficultyConfig';

/** The rules of the current match: those of the gift being played, or the difficulty picked */
export type MatchRules = Omit<DifficultyLevel, 'id'>;

export function getMatchRules(): MatchRules {
  const { active, progress } = useGiftStore.getState();
  if (!active) return getDifficulty(useSettingsStore.getState().difficultyId);
  // Half as much health again after every loss, so everyone gets to read the letter
  const playerMaxHealth = GIFT_DIFFICULTY.playerMaxHealth * (1 + progress.losses / 2);
  return { ...GIFT_DIFFICULTY, playerMaxHealth };
}

/** Scenery of the current match: what the sender of the gift picked, or this device's own choice */
export function getMatchBackground(): BackgroundId {
  return useGiftStore.getState().active?.background ?? useBackgroundStore.getState().selectedBg;
}
