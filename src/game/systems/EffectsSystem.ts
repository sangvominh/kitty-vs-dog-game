import Phaser from 'phaser';
import { COLOR, DEPTH, prefersReducedMotion } from '../visuals';

/**
 * Short combat effects: hit sparks, death puffs, coin sparkles, Doggo's swipe and rope snaps.
 * Purely visual. Emitters are shared, so a busy wave does not allocate new ones.
 */
export class EffectsSystem {
  private scene: Phaser.Scene;
  private sparks: Phaser.GameObjects.Particles.ParticleEmitter;
  private puffs: Phaser.GameObjects.Particles.ParticleEmitter;
  private stars: Phaser.GameObjects.Particles.ParticleEmitter;
  private slash: Phaser.GameObjects.Image;
  private readonly calm = prefersReducedMotion();

  constructor(scene: Phaser.Scene) {
    this.scene = scene;

    this.sparks = scene.add
      .particles(0, 0, 'particle-white', {
        speed: { min: 80, max: 190 },
        scale: { start: 0.45, end: 0 },
        lifespan: 280,
        emitting: false,
      })
      .setDepth(DEPTH.effects);

    this.puffs = scene.add
      .particles(0, 0, 'particle-white', {
        speed: { min: 30, max: 110 },
        scale: { start: 1.1, end: 0 },
        alpha: { start: 0.9, end: 0.2 },
        lifespan: 420,
        emitting: false,
      })
      .setDepth(DEPTH.effects);

    this.stars = scene.add
      .particles(0, 0, 'fx-star', {
        speed: { min: 40, max: 120 },
        scale: { start: 0.6, end: 0 },
        rotate: { min: 0, max: 90 },
        lifespan: 450,
        emitting: false,
      })
      .setDepth(DEPTH.effects);

    this.slash = scene.add.image(0, 0, 'fx-slash').setDepth(DEPTH.effects).setVisible(false);
  }

  hit(x: number, y: number, color: number): void {
    this.sparks.setParticleTint(color);
    this.sparks.explode(6, x, y);
  }

  enemyDeath(x: number, y: number, color: number, big: boolean): void {
    this.puffs.setParticleTint(color);
    this.puffs.explode(big ? 30 : 9, x, y);
    if (big) {
      this.stars.setParticleTint(COLOR.cream);
      this.stars.explode(16, x, y);
      this.shake(250, 0.006);
    }
  }

  coinPickup(x: number, y: number): void {
    this.stars.setParticleTint(COLOR.coin);
    this.stars.explode(5, x, y);
  }

  ropeSnap(x: number, y: number): void {
    this.puffs.setParticleTint(COLOR.threadLight);
    this.puffs.explode(18, x, y);
    this.shake(200, 0.005);
  }

  playerHurt(x: number, y: number): void {
    this.hit(x, y, 0xff4d5e);
    this.shake(90, 0.003);
  }

  /** One spin at the exact melee range, because the swing hits everything around Doggo */
  meleeSwing(x: number, y: number, range: number): void {
    this.scene.tweens.killTweensOf(this.slash);
    this.slash
      .setPosition(x, y)
      .setDisplaySize(range * 2, range * 2)
      .setTint(COLOR.doggo)
      .setAlpha(0.95)
      .setAngle(0)
      .setVisible(true);
    this.scene.tweens.add({
      targets: this.slash,
      angle: 330,
      alpha: { value: 0, ease: 'Quad.easeIn' },
      duration: 260,
      ease: 'Cubic.easeOut',
      onComplete: () => this.slash.setVisible(false),
    });
  }

  private shake(duration: number, intensity: number): void {
    if (this.calm) return;
    this.scene.cameras.main.shake(duration, intensity);
  }
}
