/**
 * Asset manifest: the drawn size of every entity, plus the plain shape that
 * stands in if its SVG in public/assets/ cannot be loaded.
 * Physics bodies are sized in the entity classes and do not depend on these.
 */

export interface AssetEntry {
  /** Texture key, also the SVG file name in public/assets/ */
  key: string;
  /** Fallback shape */
  type: 'circle' | 'rectangle' | 'triangle';
  /** Fallback color, also used to tint effects that belong to this entity */
  color: number;
  /** Size on screen, in arena pixels */
  width: number;
  height: number;
}

/** Textures are drawn larger than their on-screen size so they stay sharp on dense displays. */
export const TEXTURE_SCALE = 2;

export const AssetManifest: Record<string, AssetEntry> = {
  kitty: { key: 'kitty', type: 'circle', color: 0xffb3d1, width: 54, height: 54 },
  doggo: { key: 'doggo', type: 'rectangle', color: 0xf2a65a, width: 54, height: 54 },
  'enemy-bill': { key: 'enemy-bill', type: 'triangle', color: 0xff6b5e, width: 44, height: 44 },
  'enemy-deadline': {
    key: 'enemy-deadline',
    type: 'triangle',
    color: 0xffa01e,
    width: 42,
    height: 42,
  },
  'enemy-ex-lover': {
    key: 'enemy-ex-lover',
    type: 'rectangle',
    color: 0x9b5de5,
    width: 84,
    height: 84,
  },
  coin: { key: 'coin', type: 'circle', color: 0xffd23f, width: 26, height: 26 },
  'projectile-ranged': {
    key: 'projectile-ranged',
    type: 'circle',
    color: 0xff5c86,
    width: 20,
    height: 20,
  },
  'projectile-baggage': {
    key: 'projectile-baggage',
    type: 'rectangle',
    color: 0x9b5de5,
    width: 30,
    height: 30,
  },
  'particle-heart': {
    key: 'particle-heart',
    type: 'circle',
    color: 0xff5c86,
    width: 18,
    height: 18,
  },
};
