import Phaser from 'phaser';
import type { Player } from '../entities/Player';
import type { Tether } from '../entities/Tether';
import type { DamageNumberSystem } from './DamageNumberSystem';
import { playSound } from '../audio/gameAudio';
import { useGameStore } from '../state/gameStore';
import { DEPTH } from '../visuals';

/**
 * Hugging (standing within the tether's TOUCH_DISTANCE):
 * - The moment they meet: all ammo and stamina refilled, hearts burst.
 *   Every few seconds at most, the hug also heals a little and mends or re-ties the rope.
 * - While they stay together: slow healing, at the price of weaker attacks.
 */
export class LoveReloadSystem {
  public scene: Phaser.Scene;
  private kitty: Player;
  private doggo: Player;
  private tether: Tether;
  private damageNumbers: DamageNumberSystem | null = null;

  // Reload at the start of a hug
  private readonly REARM_DISTANCE = 90; // they must part this far before the next one
  private readonly HUG_HEAL = 5;
  private readonly HUG_REPAIR = 30;
  private readonly HUG_BONUS_COOLDOWN = 3000; // so bouncing off each other is no endless healing
  private armed: boolean = true;
  private lastHugBonusTime: number = -Infinity;

  // Heal while touching
  private readonly HEAL_INTERVAL = 800; // heal every 0.8s while touching
  private readonly HEAL_AMOUNT = 2;
  private lastHealTime: number = 0;

  // Attack debuff while touching
  public readonly TOUCH_DAMAGE_MULTIPLIER = 0.4; // 40% damage while hugging

  // Heart particles
  private particles: Phaser.GameObjects.Particles.ParticleEmitter | null = null;
  private lastParticleTime: number = 0;

  constructor(scene: Phaser.Scene, kitty: Player, doggo: Player, tether: Tether) {
    this.scene = scene;
    this.kitty = kitty;
    this.doggo = doggo;
    this.tether = tether;

    this.setupParticles();
  }

  setDamageNumbers(dn: DamageNumberSystem): void {
    this.damageNumbers = dn;
  }

  private setupParticles(): void {
    if (!this.scene.textures.exists('particle-heart')) return;
    this.particles = this.scene.add.particles(0, 0, 'particle-heart', {
      x: { min: -22, max: 22 },
      speed: { min: 40, max: 80 },
      angle: { min: 250, max: 290 },
      rotate: { min: -20, max: 20 },
      lifespan: 1100,
      scale: { start: 0.65, end: 0.25 },
      alpha: { start: 1, end: 0 },
      quantity: 0,
      emitting: false,
    });
    this.particles.setDepth(DEPTH.effects);
  }

  update(time: number): void {
    const store = useGameStore.getState();
    const touching = this.tether.playersTouching;
    store.setPlayersTouching(touching);

    if (!touching) {
      if (this.tether.currentLength >= this.REARM_DISTANCE) this.armed = true;
      return;
    }

    if (this.armed) {
      this.armed = false;
      this.reload(time);
      return;
    }

    if (time - this.lastHealTime >= this.HEAL_INTERVAL) {
      this.lastHealTime = time;
      this.heal(this.HEAL_AMOUNT);
    }

    // Heart particles periodically
    if (time - this.lastParticleTime > 500) {
      this.lastParticleTime = time;
      this.emitHearts(4);
    }
  }

  private reload(time: number): void {
    const store = useGameStore.getState();
    for (const player of [this.kitty, this.doggo]) player.ammo = player.maxAmmo;
    store.setKittyAmmo(this.kitty.ammo);
    store.setDoggoStamina(this.doggo.ammo);

    if (time - this.lastHugBonusTime >= this.HUG_BONUS_COOLDOWN) {
      this.lastHugBonusTime = time;
      this.heal(this.HUG_HEAL);
      this.tether.repair(this.HUG_REPAIR);
    }

    this.lastHealTime = time;
    this.lastParticleTime = time;
    this.emitHearts(16);
    playSound('hug');
  }

  private heal(amount: number): void {
    const store = useGameStore.getState();
    if (store.health <= 0 || store.health >= store.maxHealth) return;
    store.setHealth(store.health + amount);
    const { x, y } = this.tether.getMidpoint();
    this.damageNumbers?.spawnHeal(x, y, amount);
  }

  /** Whether the damage debuff is active (players touching) */
  get isDamageReduced(): boolean {
    return this.tether.playersTouching;
  }

  private emitHearts(count: number): void {
    const { x, y } = this.tether.getMidpoint();
    this.particles?.explode(count, x, y - 20);
  }

  destroy(): void {
    this.particles?.destroy();
  }
}
