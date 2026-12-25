import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT } from '../config';
import type { Player } from '../entities/Player';
import { isTouchDevice, renderScale } from '../../lib/device';

/** Smallest scale, in CSS pixels per arena unit, at which characters are easy to see on a phone */
const COMFORTABLE_ZOOM = 0.75;
const MAX_ZOOM = 1;
/** Arena units kept visible around the two characters */
const PLAYER_MARGIN = 80;
/** Time in ms for the camera to cover about two thirds of the way to its target */
const SMOOTHING = 160;

/** Below this width the HUD stacks into two rows (Tailwind's `sm` breakpoint) */
const STACKED_HUD_MAX_WIDTH = 640;
/** Height of that stacked HUD, in CSS pixels */
const STACKED_HUD_HEIGHT = 144;

/** Part of the screen the arena may use, in CSS pixels */
interface ScreenArea {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Height of the thumbstick strip below the arena when a phone is held upright. */
function stickStripHeight(screenHeight: number): number {
  return Phaser.Math.Clamp(screenHeight * 0.26, 170, 260);
}

function arenaArea(scene: Phaser.Scene): ScreenArea {
  const width = scene.scale.width / renderScale();
  const height = scene.scale.height / renderScale();

  if (isTouchDevice() && height > width) {
    const y = width < STACKED_HUD_MAX_WIDTH ? STACKED_HUD_HEIGHT : 0;
    return { x: 0, y, width, height: height - y - stickStripHeight(height) };
  }
  return { x: 0, y: 0, width, height };
}

function wholeArenaZoom(area: ScreenArea): number {
  return Math.min(area.width / GAME_WIDTH, area.height / GAME_HEIGHT);
}

/** Point the camera at (x, y) without showing anything outside the arena. */
function frameArena(
  camera: Phaser.Cameras.Scene2D.Camera,
  area: ScreenArea,
  zoom: number,
  x: number,
  y: number,
): void {
  const pixels = renderScale();
  // Shrink to the arena when it does not fill the area, so enemies waiting outside stay hidden
  const width = Math.min(area.width, GAME_WIDTH * zoom);
  const height = Math.min(area.height, GAME_HEIGHT * zoom);

  camera.setViewport(
    Math.round((area.x + (area.width - width) / 2) * pixels),
    Math.round((area.y + (area.height - height) / 2) * pixels),
    Math.round(width * pixels),
    Math.round(height * pixels),
  );
  camera.setZoom(zoom * pixels);

  const halfWidth = width / zoom / 2;
  const halfHeight = height / zoom / 2;
  camera.centerOn(
    Phaser.Math.Clamp(x, halfWidth, GAME_WIDTH - halfWidth),
    Phaser.Math.Clamp(y, halfHeight, GAME_HEIGHT - halfHeight),
  );
}

/** Keep the whole arena in view, for scenes that have nobody to follow. */
export function showWholeArena(scene: Phaser.Scene): void {
  const update = () => {
    const area = arenaArea(scene);
    frameArena(scene.cameras.main, area, wholeArenaZoom(area), GAME_WIDTH / 2, GAME_HEIGHT / 2);
  };
  update();
  scene.scale.on('resize', update);
  scene.events.once('shutdown', () => scene.scale.off('resize', update));
}

/**
 * Shows the whole arena on desktop. On phones, where that would make everything tiny,
 * zooms in and follows both characters, pulling back when they move apart.
 */
export class ArenaCamera {
  private scene: Phaser.Scene;
  private kitty: Player;
  private doggo: Player;
  private zoom: number;
  private x: number;
  private y: number;

  constructor(scene: Phaser.Scene, kitty: Player, doggo: Player) {
    this.scene = scene;
    this.kitty = kitty;
    this.doggo = doggo;
    this.zoom = this.targetZoom(arenaArea(scene));
    this.x = (kitty.x + doggo.x) / 2;
    this.y = (kitty.y + doggo.y) / 2;

    this.update(0, 0);
    // Runs in every game state, so rotating the phone while paused still reframes the arena
    scene.events.on('postupdate', this.update, this);
  }

  private targetZoom(area: ScreenArea): number {
    const wholeArena = wholeArenaZoom(area);
    if (!isTouchDevice()) return wholeArena;

    const fillsArea = Math.max(area.width / GAME_WIDTH, area.height / GAME_HEIGHT);
    const closeUp = Phaser.Math.Clamp(fillsArea, COMFORTABLE_ZOOM, MAX_ZOOM);
    const fitsPlayers = Math.min(
      area.width / (Math.abs(this.kitty.x - this.doggo.x) + PLAYER_MARGIN * 2),
      area.height / (Math.abs(this.kitty.y - this.doggo.y) + PLAYER_MARGIN * 2),
    );
    return Math.max(wholeArena, Math.min(closeUp, fitsPlayers));
  }

  private update(_time: number, delta: number): void {
    const area = arenaArea(this.scene);
    const step = 1 - Math.exp(-delta / SMOOTHING);

    this.zoom += (this.targetZoom(area) - this.zoom) * step;
    // Never below the whole arena, e.g. right after the screen grows
    this.zoom = Math.max(this.zoom, wholeArenaZoom(area));
    this.x += ((this.kitty.x + this.doggo.x) / 2 - this.x) * step;
    this.y += ((this.kitty.y + this.doggo.y) / 2 - this.y) * step;

    frameArena(this.scene.cameras.main, area, this.zoom, this.x, this.y);
  }
}
