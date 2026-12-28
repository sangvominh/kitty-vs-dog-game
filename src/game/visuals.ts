/**
 * Shared look of everything Phaser draws: palette, layer order and sprite sizing.
 * Colors match the design tokens in src/index.css.
 */

import type Phaser from 'phaser';

export const COLOR = {
  night: 0x1b1036,
  cream: 0xfff8ea,
  ink: 0x2a1437,
  thread: 0xdc2750,
  threadLight: 0xff5c86,
  kitty: 0xffb3d1,
  doggo: 0xf2a65a,
  coin: 0xffd23f,
  heal: 0x2fbf71,
} as const;

/** CSS versions, for canvas text and canvas-drawn textures */
export const CSS = {
  night: '#1b1036',
  cream: '#fff8ea',
  ink: '#2a1437',
  threadLight: '#ff5c86',
  kitty: '#ffb3d1',
  doggo: '#ffbe7d',
  coin: '#ffd23f',
  heal: '#6be8a1',
  hurt: '#ff4d5e',
} as const;

export const FONT_DISPLAY =
  "'Baloo 2 Variable', 'Plus Jakarta Sans Variable', system-ui, sans-serif";

/** Draw order. Backgrounds sit at -100 to -90. */
export const DEPTH = {
  range: -20,
  aura: -10,
  coin: 5,
  enemy: 10,
  tether: 20,
  player: 30,
  projectile: 40,
  indicator: 50,
  effects: 60,
  text: 100,
} as const;

// Animations multiply the scale that makes a sprite its intended size, so that
// size has to be remembered separately from the current (animated) scale.
const baseScales = new WeakMap<Phaser.GameObjects.Sprite, number>();

/** Fit a sprite inside width × height, keeping its aspect ratio. */
export function fitSprite(sprite: Phaser.GameObjects.Sprite, width: number, height: number): void {
  const scale = Math.min(width / (sprite.width || width), height / (sprite.height || height));
  baseScales.set(sprite, scale);
  sprite.setScale(scale);
}

/** Squash or stretch a sprite relative to its fitted size. */
export function setRelativeScale(
  sprite: Phaser.GameObjects.Sprite,
  x: number,
  y: number = x,
): void {
  const base = baseScales.get(sprite) ?? 1;
  sprite.setScale(base * x, base * y);
}

/** False once the game has been destroyed, which can happen while an async create() is waiting. */
export function isSceneAlive(scene: Phaser.Scene): boolean {
  return Boolean(scene.sys.game);
}

export function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** Colors of the page theme around the arena. The fallbacks are the dark theme. */
export function stageColors(): { background: string; text: string } {
  const styles = getComputedStyle(document.documentElement);
  return {
    background: styles.getPropertyValue('--color-stage').trim() || CSS.night,
    text: styles.getPropertyValue('--color-on-stage').trim() || CSS.cream,
  };
}
