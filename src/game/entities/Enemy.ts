import Phaser from 'phaser';
import { CATEGORY, MASK } from './CollisionCategories';
import type { PlayerId } from './Player';
import { AssetManifest } from '../assets/AssetManifest';
import { DEPTH, fitSprite, setRelativeScale } from '../visuals';
import { Body } from '../matter';
import { matchClock } from '../matchClock';

const HIT_FLASH_MS = 90;
const KNOCKBACK_MS = 250;

export type EnemyType = 'bill' | 'deadline' | 'ex-lover';

export interface EnemyStats {
  type: EnemyType;
  health: number;
  maxHealth: number;
  movementSpeed: number;
  contactDamage: number;
  coinDropValue: number;
  bodyRadius: number;
  textureKey: string;
}

export class Enemy {
  public scene: Phaser.Scene;
  public body!: MatterJS.BodyType;
  public sprite!: Phaser.GameObjects.Sprite;
  public active: boolean = false;

  public type: EnemyType;
  public health: number;
  public maxHealth: number;
  public movementSpeed: number;
  public baseMovementSpeed: number;
  public contactDamage: number;
  public coinDropValue: number;
  public bodyRadius: number;

  // Per-player hit cooldown timestamps for contact damage
  public lastHitTimestamps: Map<PlayerId, number> = new Map();

  // Clothesline cooldown
  public lastClotheslineHit: number = -Infinity;
  private knockbackUntil: number = 0;

  private textureKey: string;

  // Visual only: white flash after a hit, and an offset so a crowd does not move in step
  private flashUntil: number = 0;
  protected readonly animationOffset: number = Math.random() * 1000;

  constructor(scene: Phaser.Scene, stats: EnemyStats) {
    this.scene = scene;
    this.type = stats.type;
    this.health = stats.health;
    this.maxHealth = stats.maxHealth;
    this.movementSpeed = stats.movementSpeed;
    this.baseMovementSpeed = stats.movementSpeed;
    this.contactDamage = stats.contactDamage;
    this.coinDropValue = stats.coinDropValue;
    this.bodyRadius = stats.bodyRadius;
    this.textureKey = stats.textureKey;

    this.createBody(0, 0);
    this.deactivate();
  }

  private createBody(x: number, y: number): void {
    this.sprite = this.scene.add.sprite(x, y, this.textureKey).setDepth(DEPTH.enemy);
    const { width, height } = AssetManifest[this.textureKey];
    fitSprite(this.sprite, width, height);
    this.sprite.setVisible(false);

    this.body = this.scene.matter.add.circle(x, y, this.bodyRadius, {
      label: `enemy-${this.type}`,
      frictionAir: 0.05,
      friction: 0,
      restitution: 0.2,
      collisionFilter: {
        category: CATEGORY.ENEMY,
        mask: MASK.ENEMY,
      },
    });
  }

  activate(x: number, y: number, healthMultiplier: number = 1, speedMultiplier: number = 1): void {
    this.active = true;
    this.health = Math.floor(this.maxHealth * healthMultiplier);
    this.movementSpeed = this.baseMovementSpeed * speedMultiplier;
    this.lastHitTimestamps.clear();
    this.lastClotheslineHit = -Infinity;
    this.knockbackUntil = 0;

    Body.setPosition(this.body, { x, y });
    Body.setStatic(this.body, false);
    this.body.collisionFilter.mask = MASK.ENEMY;

    this.flashUntil = 0;
    this.sprite.setPosition(x, y);
    this.sprite.setVisible(true);
  }

  deactivate(): void {
    this.active = false;
    Body.setStatic(this.body, true);
    Body.setVelocity(this.body, { x: 0, y: 0 });
    this.body.collisionFilter.mask = 0;
    this.sprite.setVisible(false);
  }

  get x(): number {
    return this.body.position.x;
  }

  get y(): number {
    return this.body.position.y;
  }

  /** Throw the enemy in the given direction; it cannot steer until the push wears off. */
  knockBack(velocity: { x: number; y: number }): void {
    this.knockbackUntil = matchClock.now + KNOCKBACK_MS;
    Body.setVelocity(this.body, velocity);
  }

  get isKnockedBack(): boolean {
    return matchClock.now < this.knockbackUntil;
  }

  seekTarget(targetX: number, targetY: number): void {
    if (!this.active || this.isKnockedBack) return;

    const dx = targetX - this.x;
    const dy = targetY - this.y;
    const dist = Math.sqrt(dx * dx + dy * dy);

    if (dist > 1) {
      const vx = (dx / dist) * this.movementSpeed;
      const vy = (dy / dist) * this.movementSpeed;
      Body.setVelocity(this.body, { x: vx, y: vy });
    }
  }

  takeDamage(amount: number): boolean {
    this.health -= amount;
    this.flashUntil = matchClock.now + HIT_FLASH_MS;
    return this.health <= 0;
  }

  canHitPlayer(playerId: PlayerId, currentTime: number, cooldown: number = 1000): boolean {
    const lastHit = this.lastHitTimestamps.get(playerId) ?? -Infinity;
    return currentTime - lastHit >= cooldown;
  }

  recordHit(playerId: PlayerId, currentTime: number): void {
    this.lastHitTimestamps.set(playerId, currentTime);
  }

  update(): void {
    if (!this.active) return;
    this.sprite.setPosition(this.body.position.x, this.body.position.y);

    const time = matchClock.now;
    this.animate(time + this.animationOffset);

    if (time < this.flashUntil) {
      this.sprite.setTintFill(0xffffff);
      this.sprite.setScale(this.sprite.scaleX * 1.12, this.sprite.scaleY * 1.12);
    } else {
      this.sprite.clearTint();
    }
  }

  /** Idle motion of this enemy type. Changes only the sprite, never the body. */
  protected animate(time: number): void {
    this.sprite.setAngle(Math.sin(time * 0.006) * 8);
    setRelativeScale(this.sprite, 1);
  }

  destroy(): void {
    this.sprite.destroy();
    this.scene.matter.world.remove(this.body);
  }
}
