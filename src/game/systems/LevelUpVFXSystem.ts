/**
 * LevelUpVFXSystem — shockwave, stars and a "Cấp N!" label on level-up,
 * plus a tier-colored aura that stays under the player for the rest of the run.
 * The aura is a plain image rather than a postFX glow, which costs a render pass per sprite.
 */

import Phaser from 'phaser';
import { TIER_CONFIG, type LevelTier } from '../state/spriteTypes';
import { CSS, DEPTH, FONT_DISPLAY } from '../visuals';

/**
 * Get the tier configuration for a given level.
 */
export function getTierForLevel(level: number): LevelTier {
  for (let i = TIER_CONFIG.length - 1; i >= 0; i--) {
    if (level >= TIER_CONFIG[i].minLevel) return TIER_CONFIG[i];
  }
  return TIER_CONFIG[0];
}

interface Aura {
  image: Phaser.GameObjects.Image;
  size: number;
}

export class LevelUpVFXSystem {
  private scene: Phaser.Scene;
  private auras: Map<Phaser.GameObjects.Sprite, Aura> = new Map();
  private stars: Phaser.GameObjects.Particles.ParticleEmitter;
  private embers: Phaser.GameObjects.Particles.ParticleEmitter;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;

    this.stars = scene.add
      .particles(0, 0, 'fx-star', {
        speed: { min: 90, max: 240 },
        scale: { start: 0.9, end: 0 },
        rotate: { min: 0, max: 180 },
        lifespan: { min: 500, max: 900 },
        emitting: false,
      })
      .setDepth(DEPTH.effects);

    this.embers = scene.add
      .particles(0, 0, 'particle-white', {
        speed: { min: 60, max: 150 },
        angle: { min: 250, max: 290 },
        scale: { start: 0.8, end: 0 },
        alpha: { start: 0.9, end: 0 },
        lifespan: { min: 500, max: 1000 },
        tint: [0xff4400, 0xff8800, 0xffcc00],
        emitting: false,
      })
      .setDepth(DEPTH.effects);

    scene.events.on(Phaser.Scenes.Events.POST_UPDATE, this.followSprites, this);
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      scene.events.off(Phaser.Scenes.Events.POST_UPDATE, this.followSprites, this);
      this.auras.clear();
    });
  }

  /**
   * Play the full level-up visual effect sequence.
   */
  playLevelUpEffect(level: number, sprite: Phaser.GameObjects.Sprite): void {
    const { x, y } = sprite;
    const tier = getTierForLevel(level);

    this.playShockwave(x, y, tier.color);
    this.stars.setParticleTint(tier.color);
    this.stars.explode(tier.burstCount, x, y);
    this.playTrail(sprite, tier);
    this.playLabel(x, y, level);
    this.setAura(sprite, tier);
  }

  /** Keep sparkling around the player, wherever they run, until the effect has lasted 2-3 seconds */
  private playTrail(sprite: Phaser.GameObjects.Sprite, tier: LevelTier): void {
    this.scene.time.addEvent({
      delay: 200,
      repeat: 9,
      callback: () => {
        this.stars.setParticleTint(tier.color);
        this.stars.explode(Math.round(tier.burstCount / 6), sprite.x, sprite.y);
        if (tier.hasFireTrail) this.embers.explode(8, sprite.x, sprite.y);
      },
    });
  }

  private playShockwave(x: number, y: number, color: number): void {
    const ring = this.scene.add
      .image(x, y, 'fx-ring')
      .setTint(color)
      .setScale(0.1)
      .setDepth(DEPTH.effects);
    this.scene.tweens.add({
      targets: ring,
      scale: 1.1,
      alpha: 0,
      duration: 550,
      ease: 'Cubic.easeOut',
      onComplete: () => ring.destroy(),
    });
  }

  private playLabel(x: number, y: number, level: number): void {
    const label = this.scene.add
      .text(x, y - 50, `Cấp ${level}!`, {
        fontFamily: FONT_DISPLAY,
        fontSize: '34px',
        fontStyle: '800',
        color: CSS.coin,
        stroke: CSS.ink,
        strokeThickness: 7,
        resolution: 2,
      })
      .setOrigin(0.5)
      .setScale(0.3)
      .setDepth(DEPTH.text);
    this.scene.tweens.chain({
      targets: label,
      tweens: [
        { scale: 1, y: y - 70, duration: 260, ease: 'Back.easeOut' },
        { alpha: 0, y: y - 100, delay: 600, duration: 350 },
      ],
      onComplete: () => label.destroy(),
    });
  }

  private setAura(sprite: Phaser.GameObjects.Sprite, tier: LevelTier): void {
    let aura = this.auras.get(sprite);
    if (!aura) {
      aura = {
        image: this.scene.add.image(0, 0, 'fx-glow').setDepth(DEPTH.aura).setAlpha(0.65),
        size: 0,
      };
      this.auras.set(sprite, aura);
    }
    aura.size = 84 + tier.glowStrength * 4;
    aura.image.setTint(tier.color);
  }

  private followSprites(time: number): void {
    for (const [sprite, { image, size }] of this.auras) {
      const pulse = size * (1 + Math.sin(time * 0.003) * 0.08);
      image.setPosition(sprite.x, sprite.y).setDisplaySize(pulse, pulse);
    }
  }
}
