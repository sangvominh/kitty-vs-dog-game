/**
 * SpriteProgressionSystem — picks which uploaded image each character shows.
 * The level in the list follows the pair's level for players, the wave for Bill and Deadline,
 * and the number of bosses met for the boss. Within a level, the current action decides.
 */

import type Phaser from 'phaser';
import { AssetManifest } from '../assets/AssetManifest';
import type { Player } from '../entities/Player';
import type { Enemy } from '../entities/Enemy';
import type { EnemyExLover, BossState } from '../entities/EnemyExLover';
import { useGameStore } from '../state/gameStore';
import {
  CUSTOM_SPRITE_SIZE,
  WAVES_PER_ENEMY_LEVEL,
  textureKeyFor,
  type EntityId,
  type ActionState,
} from '../state/spriteTypes';
import { fitSprite } from '../visuals';
import { useGiftStore } from '../../gift/giftStore';

/** Larger than other uploads: the photo fills only part of the character and must stay readable */
const GIFT_FACE_SIZE = 78;

const DEFAULT_ART: Record<EntityId, string> = {
  kitty: 'kitty',
  doggo: 'doggo',
  bill: 'enemy-bill',
  deadline: 'enemy-deadline',
  boss: 'enemy-ex-lover',
};

const BOSS_ACTIONS: Record<BossState, ActionState> = {
  SPAWN: 'idle',
  CHASE: 'run',
  ATTACK: 'attack',
  COOLDOWN: 'idle',
  STUNNED: 'hurt',
};

/**
 * Texture of the uploaded image to show, or null for the default art. Starts at the requested
 * level and goes down until a level has an image for the action, or an idle one to stand in.
 */
export function findCustomTexture(
  textures: Phaser.Textures.TextureManager,
  entityId: EntityId,
  levelIndex: number,
  action: ActionState,
): string | null {
  for (let level = levelIndex; level >= 0; level--) {
    for (const candidate of [action, 'idle'] as const) {
      const key = textureKeyFor(entityId, level, candidate);
      if (textures.exists(key)) return key;
    }
  }
  return null;
}

/** Show the right image on a sprite, at the right size. Does nothing if it is showing already. */
export function applyCharacterTexture(
  sprite: Phaser.GameObjects.Sprite,
  entityId: EntityId,
  levelIndex: number,
  action: ActionState,
): void {
  const customKey = findCustomTexture(sprite.scene.textures, entityId, levelIndex, action);
  const key = customKey ?? DEFAULT_ART[entityId];
  if (sprite.texture.key === key) return;

  sprite.setTexture(key);
  if (customKey) {
    const size = useGiftStore.getState().active ? GIFT_FACE_SIZE : CUSTOM_SPRITE_SIZE[entityId];
    fitSprite(sprite, size, size);
  } else {
    fitSprite(sprite, AssetManifest[key].width, AssetManifest[key].height);
  }
}

export class SpriteProgressionSystem {
  private kitty: Player;
  private doggo: Player;

  constructor(kitty: Player, doggo: Player) {
    this.kitty = kitty;
    this.doggo = doggo;
  }

  /** Called every frame, so a level-up shows at once */
  updatePlayerTextures(): void {
    const levelIndex = useGameStore.getState().level - 1;
    for (const player of [this.kitty, this.doggo]) {
      applyCharacterTexture(player.sprite, player.id, levelIndex, player.currentAction);
    }
  }

  /** @param bossIndex - how many bosses came before this one in the match */
  updateBossTexture(boss: EnemyExLover, bossIndex: number): void {
    applyCharacterTexture(boss.sprite, 'boss', bossIndex, BOSS_ACTIONS[boss.fsmState]);
  }

  /** Called when an enemy spawns, and for those already on screen when a wave begins */
  updateEnemyTexture(enemy: Enemy, waveNumber: number): void {
    // Bosses follow updateBossTexture() instead
    if (enemy.type === 'ex-lover') return;
    const levelIndex = Math.floor((waveNumber - 1) / WAVES_PER_ENEMY_LEVEL);
    applyCharacterTexture(enemy.sprite, enemy.type, levelIndex, 'idle');
  }
}
