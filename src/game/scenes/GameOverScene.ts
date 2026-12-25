import Phaser from 'phaser';
import { AssetManifest } from '../assets/AssetManifest';
import type { PlayerId } from '../entities/Player';
import { textureKeyFor } from '../state/spriteTypes';
import { useBackgroundStore } from '../state/backgroundStore';
import { showWholeArena } from '../systems/ArenaCamera';
import { BRIGHT_BACKGROUNDS } from '../systems/backgroundPainters';
import { BackgroundRenderer } from '../systems/BackgroundRenderer';
import { applyCustomSpriteSize } from '../systems/SpriteProgressionSystem';
import { COLOR, DEPTH, fitSprite, stageColors } from '../visuals';
import { GAME_WIDTH, GAME_HEIGHT } from '../config';

export interface GameOverData {
  fallen?: { id: PlayerId; x: number; y: number }[];
}

/** What stays behind the game-over screen: the arena at dusk with both players knocked over. */
export class GameOverScene extends Phaser.Scene {
  constructor() {
    super({ key: 'GameOverScene' });
  }

  create(data: GameOverData): void {
    showWholeArena(this);

    // Stop all physics
    this.matter.world.pause();

    new BackgroundRenderer(this).render();

    // A pale veil over a night arena would only turn it grey, so match the arena first
    const isBright = BRIGHT_BACKGROUNDS.has(useBackgroundStore.getState().selectedBg);
    const veil = isBright
      ? Phaser.Display.Color.ValueToColor(stageColors().background).color
      : COLOR.night;
    this.add
      .rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, veil, 0.45)
      .setDepth(DEPTH.range);

    for (const { id, x, y } of data.fallen ?? []) {
      this.knockOver(id, x, y);
    }
  }

  private knockOver(id: PlayerId, x: number, y: number): void {
    const deathKey = textureKeyFor(id, 0, 'death');
    const idleKey = textureKeyFor(id, 0, 'idle');
    const hasDeathArt = this.textures.exists(deathKey);
    const customKey = hasDeathArt ? deathKey : idleKey;
    const isCustom = this.textures.exists(customKey);

    const sprite = this.add.sprite(x, y, isCustom ? customKey : id).setDepth(DEPTH.player);
    if (isCustom) {
      applyCustomSpriteSize(sprite, id);
    } else {
      fitSprite(sprite, AssetManifest[id].width, AssetManifest[id].height);
    }

    // Uploaded death art already shows the fall
    if (!hasDeathArt) {
      sprite.setTint(0xb9aed0);
      this.tweens.add({
        targets: sprite,
        angle: id === 'kitty' ? -100 : 100,
        y: y + 10,
        duration: 700,
        ease: 'Bounce.easeOut',
      });
    }

    this.add
      .particles(x, y - 20, 'particle-heart', {
        speedY: { min: -45, max: -25 },
        speedX: { min: -12, max: 12 },
        scale: { start: 0.6, end: 0.2 },
        alpha: { start: 0.8, end: 0 },
        rotate: { min: -25, max: 25 },
        lifespan: 1800,
        frequency: 700,
      })
      .setDepth(DEPTH.effects);
  }
}
