/**
 * BackgroundRenderer — draws preset or custom backgrounds behind the arena.
 * Presets are painted once into a single texture (see backgroundPainters.ts), so
 * the whole scenery costs one draw call per frame plus a few drifting particles.
 *
 * All elements are placed at depth <= -90 so gameplay renders above.
 */

import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT } from '../config';
import type { BackgroundId } from '../state/backgroundStore';
import { useBackgroundStore } from '../state/backgroundStore';
import { getMatchBackground } from '../state/matchRules';
import { loadBlobAsTexture } from '../scenes/BootScene';
import { isSceneAlive } from '../visuals';
import { BACKGROUND_PAINTERS, BRIGHT_BACKGROUNDS, paintFrame } from './backgroundPainters';

const DEPTH_BASE = -100;

/** Painted larger than the arena so it stays sharp on big or dense screens */
const PAINT_SCALE = 1.5;

type Painter = (ctx: CanvasRenderingContext2D) => void;

export class BackgroundRenderer {
  private scene: Phaser.Scene;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
  }

  /**
   * Render the currently selected background.
   * Called once from a scene's create().
   */
  async render(): Promise<void> {
    const bgId: BackgroundId = getMatchBackground();
    if (bgId === 'custom') {
      const shown = await this.drawCustom();
      if (shown || !isSceneAlive(this.scene)) return;
    }
    this.drawPreset(bgId === 'custom' || !(bgId in BACKGROUND_PAINTERS) ? 'night-sky' : bgId);
  }

  private drawPreset(id: string): void {
    this.addPainted(
      `__bg_${id}`,
      (ctx) => {
        BACKGROUND_PAINTERS[id](ctx);
        paintFrame(ctx, BRIGHT_BACKGROUNDS.has(id));
      },
      DEPTH_BASE,
    );

    switch (id) {
      case 'night-sky':
        this.addDrift('fx-star', [0xfff8ea, 0xffb3d1, 0xffd23f], { speedY: [-6, 6], scale: 0.35 });
        break;
      case 'sunset-city':
        this.addDrift('particle-white', [0xffd23f, 0xff8a5c], { speedY: [-22, -8], scale: 0.3 });
        break;
      case 'sakura':
        this.addDrift(this.petalTexture(), [0xffb3d1, 0xff8fb8, 0xffd9e8], {
          speedY: [18, 40],
          scale: 0.8,
        });
        break;
      case 'neon-grid':
        this.addDrift('particle-white', [0xff5cf4, 0x5ce1ff], { speedY: [-16, -4], scale: 0.25 });
        break;
      case 'sunny-meadow':
        this.addDrift(this.petalTexture(), [0xffffff, 0xffb3d1], { speedY: [6, 18], scale: 0.6 });
        break;
      case 'deep-ocean':
        this.addDrift('fx-ring', [0x9be7ff], { speedY: [-30, -14], scale: 0.05 });
        break;
    }
  }

  /** Returns false when there is no usable upload, so the caller can fall back to a preset. */
  private async drawCustom(): Promise<boolean> {
    const store = useBackgroundStore.getState();
    const texKey = store.customTextureKey;

    if (!this.scene.textures.exists(texKey)) {
      const blob = await store.getCustomBlob();
      if (!blob || !isSceneAlive(this.scene)) return false;
      try {
        await loadBlobAsTexture(this.scene, texKey, blob, GAME_WIDTH * PAINT_SCALE);
      } catch (err) {
        console.warn('[BackgroundRenderer] Failed to load custom bg:', err);
        return false;
      }
    }

    // Cover the arena. Cropped to it, because the camera can show what lies outside.
    const img = this.scene.add.image(GAME_WIDTH / 2, GAME_HEIGHT / 2, texKey).setDepth(DEPTH_BASE);
    const scale = Math.max(GAME_WIDTH / img.width, GAME_HEIGHT / img.height);
    const cropWidth = GAME_WIDTH / scale;
    const cropHeight = GAME_HEIGHT / scale;
    img
      .setScale(scale)
      .setCrop((img.width - cropWidth) / 2, (img.height - cropHeight) / 2, cropWidth, cropHeight);

    this.addPainted('__bg_frame', (ctx) => paintFrame(ctx), DEPTH_BASE + 1);
    return true;
  }

  private addPainted(key: string, paint: Painter, depth: number): void {
    if (!this.scene.textures.exists(key)) {
      const texture = this.scene.textures.createCanvas(
        key,
        GAME_WIDTH * PAINT_SCALE,
        GAME_HEIGHT * PAINT_SCALE,
      );
      if (!texture) return;
      texture.context.scale(PAINT_SCALE, PAINT_SCALE);
      paint(texture.context);
      texture.refresh();
    }
    this.scene.add
      .image(GAME_WIDTH / 2, GAME_HEIGHT / 2, key)
      .setDisplaySize(GAME_WIDTH, GAME_HEIGHT)
      .setDepth(depth);
  }

  private petalTexture(): string {
    const key = '__bg_petal';
    if (!this.scene.textures.exists(key)) {
      const texture = this.scene.textures.createCanvas(key, 20, 20);
      if (texture) {
        const ctx = texture.context;
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.moveTo(10, 1);
        ctx.quadraticCurveTo(20, 9, 10, 19);
        ctx.quadraticCurveTo(0, 9, 10, 1);
        ctx.fill();
        texture.refresh();
      }
    }
    return key;
  }

  /** A few slow particles so the scenery is not completely still */
  private addDrift(
    texture: string,
    tint: number[],
    { speedY, scale }: { speedY: [number, number]; scale: number },
  ): void {
    this.scene.add
      .particles(0, 0, texture, {
        x: { min: 0, max: GAME_WIDTH },
        y: { min: 0, max: GAME_HEIGHT },
        speedX: { min: -10, max: 10 },
        speedY: { min: speedY[0], max: speedY[1] },
        rotate: { start: 0, end: 180 },
        scale: { min: scale * 0.5, max: scale },
        alpha: {
          onEmit: () => 0,
          onUpdate: (_particle, _key, t) => Math.sin(t * Math.PI) * 0.45,
        },
        lifespan: { min: 5000, max: 9000 },
        frequency: 350,
        tint,
        advance: 6000,
      })
      .setDepth(DEPTH_BASE + 2);
  }
}
