import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT } from '../config';
import { CATEGORY, MASK } from './CollisionCategories';
import type { ActionState } from '../state/spriteTypes';
import { useBackgroundStore } from '../state/backgroundStore';
import { BRIGHT_BACKGROUNDS } from '../systems/backgroundPainters';
import { AssetManifest } from '../assets/AssetManifest';
import { DEPTH, fitSprite, setRelativeScale } from '../visuals';

export type PlayerId = 'kitty' | 'doggo';
export type PlayerRole = 'ranged' | 'melee';

export interface PlayerConfig {
  id: PlayerId;
  role: PlayerRole;
  x: number;
  y: number;
  textureKey: string;
}

export class Player {
  public readonly id: PlayerId;
  public readonly role: PlayerRole;
  public body: MatterJS.BodyType;
  public sprite: Phaser.GameObjects.Sprite;
  public scene: Phaser.Scene;

  // Combat stats
  public ammo: number;
  public maxAmmo: number;
  public movementSpeed: number;
  public attackRange: number;
  public attackDamage: number;
  public attackCooldown: number;
  public lastAttackTime: number = 0;

  // Slow debuff
  public isSlowed: boolean = false;
  public slowExpiry: number = 0;

  // Passive regen
  private lastRegenTime: number = 0;
  private readonly REGEN_INTERVAL = 3000; // 1 ammo/stamina every 3 seconds

  // Visual indicator for empty weapon
  private emptyIndicator: Phaser.GameObjects.Image;

  // Attack range visual indicator
  private rangeIndicator: Phaser.GameObjects.Image;
  private readonly rangeAlpha: number;

  // ── Action State Tracking ──
  public currentAction: ActionState = 'idle';
  /** Timestamp when a temporary action (attack/hurt) should revert to idle/run */
  private actionRevertTime: number = 0;
  private readonly ACTION_REVERT_DELAY = 300; // ms for attack/hurt animation

  constructor(scene: Phaser.Scene, config: PlayerConfig) {
    this.scene = scene;
    this.id = config.id;
    this.role = config.role;

    // Role-specific stats
    if (config.role === 'ranged') {
      this.ammo = 10;
      this.maxAmmo = 10;
      this.movementSpeed = 3.0;
      this.attackRange = 250;
      this.attackDamage = 10;
      this.attackCooldown = 1000;
    } else {
      this.ammo = 8;
      this.maxAmmo = 8;
      this.movementSpeed = 3.0;
      this.attackRange = 60;
      this.attackDamage = 15;
      this.attackCooldown = 800;
    }

    // Create sprite
    this.sprite = scene.add.sprite(config.x, config.y, config.textureKey).setDepth(DEPTH.player);
    const { width, height } = AssetManifest[config.textureKey];
    fitSprite(this.sprite, width, height);

    // Create Matter.js body
    const bodyRadius = config.role === 'ranged' ? 16 : 16;
    this.body = scene.matter.add.circle(config.x, config.y, bodyRadius, {
      label: `player-${config.id}`,
      frictionAir: 0.15,
      friction: 0.1,
      restitution: 0.3,
      collisionFilter: {
        category: CATEGORY.PLAYER,
        mask: MASK.PLAYER,
      },
    });

    this.emptyIndicator = scene.add
      .image(config.x, config.y, 'fx-empty')
      .setDepth(DEPTH.indicator)
      .setVisible(false);

    this.rangeAlpha = BRIGHT_BACKGROUNDS.has(useBackgroundStore.getState().selectedBg) ? 0.7 : 0.38;
    this.rangeIndicator = scene.add
      .image(config.x, config.y, `range-${config.id}`)
      .setDepth(DEPTH.range);
  }

  get x(): number {
    return this.body.position.x;
  }

  get y(): number {
    return this.body.position.y;
  }

  getEffectiveSpeed(): number {
    return this.isSlowed ? this.movementSpeed * 0.5 : this.movementSpeed;
  }

  update(time: number): void {
    // Clear slow debuff
    if (this.isSlowed && time > this.slowExpiry) {
      this.isSlowed = false;
      this.slowExpiry = 0;
    }

    // Passive ammo/stamina regen
    if (this.ammo < this.maxAmmo && time - this.lastRegenTime >= this.REGEN_INTERVAL) {
      this.ammo++;
      this.lastRegenTime = time;
    }

    // Clamp position to arena bounds
    const x = Phaser.Math.Clamp(this.body.position.x, 16, GAME_WIDTH - 16);
    const y = Phaser.Math.Clamp(this.body.position.y, 16, GAME_HEIGHT - 16);
    if (x !== this.body.position.x || y !== this.body.position.y) {
      ((Phaser.Physics.Matter as any).Matter as any).Body.setPosition(this.body, { x, y });
    }

    // Update action state based on movement/temporary actions
    this.updateActionState(time);

    // Sync sprite to the body and animate it
    this.animateSprite(time);

    // Show empty weapon indicator
    this.updateEmptyIndicator(time);

    // Move attack range circle
    this.updateRangeIndicator(time);
  }

  /**
   * Set a temporary action (attack/hurt) that auto-reverts after a delay.
   */
  setTemporaryAction(action: 'attack' | 'hurt', time: number): void {
    this.currentAction = action;
    this.actionRevertTime = time + this.ACTION_REVERT_DELAY;
  }

  /**
   * Determine current action state from physics state and temporary actions.
   */
  private updateActionState(time: number): void {
    // If a temporary action is active, check if it should revert
    if (this.currentAction === 'attack' || this.currentAction === 'hurt') {
      if (time < this.actionRevertTime) return; // still in temporary action
      // Revert
    }

    // Determine from velocity
    const vx = this.body.velocity.x;
    const vy = this.body.velocity.y;
    const speed = Math.sqrt(vx * vx + vy * vy);

    this.currentAction = speed > 0.3 ? 'run' : 'idle';
  }

  /** The ring turns slowly and fades when the player has nothing left to attack with */
  private updateRangeIndicator(time: number): void {
    this.rangeIndicator
      .setPosition(this.x, this.y)
      .setDisplaySize(this.attackRange * 2, this.attackRange * 2)
      .setRotation(time * 0.0001)
      .setAlpha(this.ammo > 0 ? this.rangeAlpha : this.rangeAlpha * 0.4);
  }

  private updateEmptyIndicator(time: number): void {
    this.emptyIndicator.setVisible(this.ammo <= 0);
    if (this.ammo > 0) return;
    const pulse = 1 + Math.sin(time * 0.01) * 0.12;
    this.emptyIndicator
      .setPosition(this.x + 22, this.y - 30)
      .setDisplaySize(24 * pulse, 24 * pulse);
  }

  /** Bounce, lean and squash. Changes only the sprite, never the body. */
  private animateSprite(time: number): void {
    const { x: vx } = this.body.velocity;
    let scaleX = 1;
    let scaleY = 1;
    let angle = 0;
    let lift = 0;

    if (this.currentAction === 'attack') {
      const t =
        1 - Phaser.Math.Clamp((this.actionRevertTime - time) / this.ACTION_REVERT_DELAY, 0, 1);
      const punch = Math.sin(t * Math.PI) * 0.2;
      scaleX = 1 + punch;
      scaleY = 1 + punch;
    } else if (this.currentAction === 'hurt') {
      scaleX = 1.15;
      scaleY = 0.85;
      angle = Math.sin(time * 0.06) * 10;
    } else if (this.currentAction === 'run') {
      const hop = Math.abs(Math.sin(time * 0.014));
      lift = hop * 6;
      scaleX = 1.05 - hop * 0.08;
      scaleY = 0.95 + hop * 0.08;
      angle = Phaser.Math.Clamp(vx * 4, -12, 12);
    } else {
      const breath = Math.sin(time * 0.004) * 0.03;
      scaleX = 1 - breath;
      scaleY = 1 + breath;
    }

    this.sprite.setPosition(this.x, this.y - lift).setAngle(angle);
    setRelativeScale(this.sprite, scaleX, scaleY);

    if (this.currentAction === 'hurt') {
      this.sprite.setTint(0xff8080);
    } else if (this.isSlowed) {
      this.sprite.setTint(0xb79cff);
    } else {
      this.sprite.clearTint();
    }
  }

  destroy(): void {
    this.sprite.destroy();
    this.emptyIndicator.destroy();
    this.rangeIndicator.destroy();
    this.scene.matter.world.remove(this.body);
  }
}
