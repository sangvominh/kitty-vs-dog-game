import type Phaser from 'phaser';
import { Enemy } from './Enemy';
import { setRelativeScale } from '../visuals';

/**
 * "The Deadline" — fast rusher enemy type.
 * 10 HP, speed 3.0, 8 contact damage, drops 2 coins.
 */
export class EnemyDeadline extends Enemy {
  constructor(scene: Phaser.Scene) {
    super(scene, {
      type: 'deadline',
      health: 10,
      maxHealth: 10,
      movementSpeed: 3.0,
      contactDamage: 8,
      coinDropValue: 2,
      bodyRadius: 12,
      textureKey: 'enemy-deadline',
    });
  }

  /** Rings in short bursts like an alarm clock */
  protected animate(time: number): void {
    const ringing = time % 900 < 550;
    this.sprite.setAngle(ringing ? Math.sin(time * 0.05) * 11 : 0);
    setRelativeScale(this.sprite, ringing ? 1.05 : 1);
  }
}
