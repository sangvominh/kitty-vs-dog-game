/**
 * Type definitions for the action-based custom sprite system.
 * Every entity has an ordered list of levels, each with one image per action.
 * Players move to the next level when they level up, enemies as the waves advance, and each
 * new boss uses the next one. Past the end of the list, the last level stays in use.
 */

// ── Action States ──

export const ACTION_STATES = ['idle', 'run', 'jump', 'attack', 'hurt', 'death'] as const;
export type ActionState = (typeof ACTION_STATES)[number];

export const ACTION_LABELS: Record<ActionState, string> = {
  idle: 'Đứng yên',
  run: 'Chạy',
  jump: 'Nhảy',
  attack: 'Tấn công',
  hurt: 'Chịu đòn',
  death: 'Chết',
};

export const ACTION_ICONS: Record<ActionState, string> = {
  idle: 'accessibility_new',
  run: 'directions_run',
  jump: 'swap_vert',
  attack: 'flash_on',
  hurt: 'heart_broken',
  death: 'dangerous',
};

// ── Entity IDs (customizable entities only) ──

export type EntityId = 'kitty' | 'doggo' | 'bill' | 'deadline' | 'boss';

export const ENTITY_IDS: EntityId[] = ['kitty', 'doggo', 'bill', 'deadline', 'boss'];

/** The actions each entity can show in the game */
export const ENTITY_ACTIONS: Record<EntityId, ActionState[]> = {
  kitty: ['idle', 'run', 'attack', 'hurt', 'death'],
  doggo: ['idle', 'run', 'attack', 'hurt', 'death'],
  bill: ['idle'],
  deadline: ['idle'],
  boss: ['idle', 'run', 'attack', 'hurt'],
};

/** Waves that Bill and Deadline spend on each level of their list */
export const WAVES_PER_ENEMY_LEVEL = 2;

// ── Display Size Configuration ──

/** Box an uploaded image is fitted into, in arena pixels: a little larger than the default art */
export const CUSTOM_SPRITE_SIZE: Record<EntityId, number> = {
  kitty: 60,
  doggo: 60,
  bill: 48,
  deadline: 46,
  boss: 92,
};

// ── Action Image (one image per action slot) ──

export interface ActionImage {
  id: string;
  fileName: string;
  mimeType: string;
  fileSize: number;
  width: number;
  height: number;
  blobKey: string;
  createdAt: number;
}

// ── Sprite Level (6 action slots) ──

export interface SpriteLevel {
  actions: Partial<Record<ActionState, ActionImage>>;
}

// ── Sprite Slot (per entity) ──

export interface SpriteSlot {
  entityId: EntityId;
  levels: SpriteLevel[];
}

// ── Sprite Config (root persisted object) ──

export interface SpriteConfig {
  version: number;
  slots: Record<EntityId, SpriteSlot>;
  lastModified: number;
}

// ── Level Tier (VFX configuration) ──

export interface LevelTier {
  minLevel: number;
  color: number;
  name: string;
  glowStrength: number;
  burstCount: number;
  hasFireTrail: boolean;
}

export const TIER_CONFIG: LevelTier[] = [
  {
    minLevel: 1,
    color: 0x88ccff,
    name: 'blue',
    glowStrength: 3,
    burstCount: 16,
    hasFireTrail: false,
  },
  {
    minLevel: 3,
    color: 0xaa66ff,
    name: 'purple',
    glowStrength: 5,
    burstCount: 20,
    hasFireTrail: false,
  },
  {
    minLevel: 5,
    color: 0xffaa00,
    name: 'gold',
    glowStrength: 7,
    burstCount: 24,
    hasFireTrail: false,
  },
  {
    minLevel: 8,
    color: 0xff4400,
    name: 'fire',
    glowStrength: 9,
    burstCount: 28,
    hasFireTrail: true,
  },
  {
    minLevel: 12,
    color: 0xff0066,
    name: 'legendary',
    glowStrength: 12,
    burstCount: 32,
    hasFireTrail: true,
  },
];

// ── Factories ──

export function createEmptyLevel(): SpriteLevel {
  return { actions: {} };
}

function createEmptySlot(entityId: EntityId): SpriteSlot {
  return { entityId, levels: [createEmptyLevel()] };
}

export function createEmptySpriteConfig(): SpriteConfig {
  return {
    version: 2,
    slots: {
      kitty: createEmptySlot('kitty'),
      doggo: createEmptySlot('doggo'),
      bill: createEmptySlot('bill'),
      deadline: createEmptySlot('deadline'),
      boss: createEmptySlot('boss'),
    },
    lastModified: Date.now(),
  };
}

/** Build texture key for a specific entity/level/action combination */
export function textureKeyFor(entityId: EntityId, levelIndex: number, action: ActionState): string {
  return `${entityId}-L${levelIndex}-${action}`;
}

// ── Data Source ──

export type DataSource = 'cache' | 'local';

// ── Local Manifest ──

export interface LocalManifest {
  version: number;
  entities: Partial<Record<EntityId, { levels: Partial<Record<ActionState, string>>[] }>>;
}
