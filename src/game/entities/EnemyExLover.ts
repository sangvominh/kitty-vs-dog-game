import Phaser from 'phaser';
import { Enemy } from './Enemy';
import { Projectile } from './Projectile';
import { COLOR, DEPTH, setRelativeScale } from '../visuals';
import { Body } from '../matter';
import { matchClock } from '../matchClock';

const BAR_WIDTH = 84;
const BAR_HEIGHT = 8;

export type BossState = 'SPAWN' | 'CHASE' | 'ATTACK' | 'COOLDOWN' | 'STUNNED';

/**
 * "The Ex-Lover" — boss enemy type.
 * 500 HP, speed 1.5, 15 contact damage, drops 10 coins.
 * 4-state FSM: SPAWN → CHASE → ATTACK → COOLDOWN → CHASE ...
 * Fires 3 fan-spread "Emotional Baggage" projectiles during ATTACK.
 */
export class EnemyExLover extends Enemy {
  public fsmState: BossState = 'SPAWN';
  private stateTimer: number = 0;
  private projectiles: Projectile[] = [];
  private targetMidX: number = 0;
  private targetMidY: number = 0;

  // Health bar above the boss
  private healthBar!: Phaser.GameObjects.Graphics;
  private spawnHealth: number = 1;
  private drawnHealth: number = -1;

  // FSM timing
  private readonly SPAWN_DURATION = 1000;
  private readonly ATTACK_DURATION = 400;
  private readonly ATTACK_COOLDOWN = 2000;
  private readonly STUN_DURATION = 500;
  private readonly CHASE_MIN_DIST = 200;

  constructor(scene: Phaser.Scene) {
    super(scene, {
      type: 'ex-lover',
      health: 500,
      maxHealth: 500,
      movementSpeed: 1.5,
      contactDamage: 15,
      coinDropValue: 10,
      bodyRadius: 24,
      textureKey: 'enemy-ex-lover',
    });

    this.healthBar = scene.add.graphics().setDepth(DEPTH.indicator).setVisible(false);

    // Pre-allocate projectile pool for emotional baggage
    for (let i = 0; i < 9; i++) {
      const proj = new Projectile(scene, 'emotional-baggage');
      this.projectiles.push(proj);
    }
  }

  activate(x: number, y: number, healthMultiplier: number = 1, speedMultiplier: number = 1): void {
    super.activate(x, y, healthMultiplier, speedMultiplier);
    this.spawnHealth = Math.max(1, this.health);
    this.drawnHealth = -1;
    this.healthBar.setVisible(true);
    this.fsmState = 'SPAWN';
    this.stateTimer = matchClock.now;
  }

  setTarget(midX: number, midY: number): void {
    this.targetMidX = midX;
    this.targetMidY = midY;
  }

  stun(): void {
    this.fsmState = 'STUNNED';
    this.stateTimer = matchClock.now;
    Body.setVelocity(this.body, { x: 0, y: 0 });
  }

  updateFSM(time: number): void {
    if (!this.active) return;

    const elapsed = time - this.stateTimer;

    switch (this.fsmState) {
      case 'SPAWN':
        Body.setVelocity(this.body, { x: 0, y: 0 });
        if (elapsed >= this.SPAWN_DURATION) {
          this.fsmState = 'CHASE';
          this.stateTimer = time;
        }
        break;

      case 'CHASE':
        this.seekTarget(this.targetMidX, this.targetMidY);
        {
          const distToTarget = Phaser.Math.Distance.Between(
            this.x,
            this.y,
            this.targetMidX,
            this.targetMidY,
          );
          if (distToTarget <= this.CHASE_MIN_DIST) {
            this.fsmState = 'ATTACK';
            this.stateTimer = time;
            this.fireEmotionalBaggage();
          }
        }
        break;

      case 'ATTACK':
        Body.setVelocity(this.body, { x: 0, y: 0 });
        // The shots left on entering this state; hold the pose long enough to be seen
        if (elapsed >= this.ATTACK_DURATION) {
          this.fsmState = 'COOLDOWN';
          this.stateTimer = time;
        }
        break;

      case 'COOLDOWN':
        Body.setVelocity(this.body, { x: 0, y: 0 });
        if (elapsed >= this.ATTACK_COOLDOWN) {
          this.fsmState = 'CHASE';
          this.stateTimer = time;
        }
        break;

      case 'STUNNED':
        if (!this.isKnockedBack) Body.setVelocity(this.body, { x: 0, y: 0 });
        if (elapsed >= this.STUN_DURATION) {
          this.fsmState = 'CHASE';
          this.stateTimer = time;
        }
        break;
    }

    // Update projectiles
    for (const proj of this.projectiles) {
      proj.update();
    }

    this.update();
  }

  /** Beats like a heart; wobbles while stunned */
  protected animate(time: number): void {
    if (this.fsmState === 'STUNNED') {
      this.sprite.setAngle(Math.sin(time * 0.06) * 14);
      setRelativeScale(this.sprite, 1.05, 0.92);
    } else {
      const beat = Math.max(0, Math.sin(time * 0.008)) ** 6 * 0.12;
      this.sprite.setAngle(Math.sin(time * 0.002) * 4);
      setRelativeScale(this.sprite, 1 + beat);
    }
    this.updateHealthBar();
  }

  private updateHealthBar(): void {
    this.healthBar.setPosition(this.x - BAR_WIDTH / 2, this.y - 62);
    if (this.health === this.drawnHealth) return;
    this.drawnHealth = this.health;

    const ratio = Phaser.Math.Clamp(this.health / this.spawnHealth, 0, 1);
    this.healthBar.clear();
    this.healthBar.fillStyle(COLOR.cream, 1);
    this.healthBar.fillRoundedRect(-4, -4, BAR_WIDTH + 8, BAR_HEIGHT + 8, 8);
    this.healthBar.fillStyle(COLOR.ink, 1);
    this.healthBar.fillRoundedRect(-2, -2, BAR_WIDTH + 4, BAR_HEIGHT + 4, 6);
    if (ratio > 0) {
      this.healthBar.fillStyle(COLOR.threadLight, 1);
      this.healthBar.fillRoundedRect(0, 0, Math.max(BAR_HEIGHT, BAR_WIDTH * ratio), BAR_HEIGHT, 4);
    }
  }

  private fireEmotionalBaggage(): void {
    const dx = this.targetMidX - this.x;
    const dy = this.targetMidY - this.y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    if (dist < 1) return;

    const baseAngle = Math.atan2(dy, dx);
    const fanSpread = Math.PI / 6; // 30 degrees
    const speed = 4.0;

    // Fire 3 fan-spread projectiles
    for (let i = -1; i <= 1; i++) {
      const angle = baseAngle + i * fanSpread;
      const vx = Math.cos(angle) * speed;
      const vy = Math.sin(angle) * speed;

      const proj = this.projectiles.find((p) => !p.active);
      if (proj) {
        proj.activate(this.x, this.y, vx, vy, 0, 'ex-lover', 5000);
      }
    }
  }

  getProjectiles(): Projectile[] {
    return this.projectiles;
  }

  deactivate(): void {
    super.deactivate();
    // The base constructor calls this before the bar exists
    this.healthBar?.setVisible(false);
    if (this.projectiles) {
      for (const proj of this.projectiles) {
        proj.deactivate();
      }
    }
  }

  destroy(): void {
    if (this.projectiles) {
      for (const proj of this.projectiles) {
        proj.destroy();
      }
    }
    this.projectiles = [];
    this.healthBar.destroy();
    super.destroy();
  }
}
