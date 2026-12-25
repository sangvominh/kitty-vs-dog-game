import type Phaser from 'phaser';
import { Enemy } from './Enemy';
import { setRelativeScale } from '../visuals';

/**
 * "The Bill" — slow swarm enemy type.
 * 20 HP, speed 1.0, 5 contact damage, drops 1 coin.
 */
export class EnemyBill extends Enemy {
  constructor(scene: Phaser.Scene) {
    super(scene, {
      type: 'bill',
      health: 20,
      maxHealth: 20,
      movementSpeed: 1.0,
      contactDamage: 5,
      coinDropValue: 1,
      bodyRadius: 14,
      textureKey: 'enemy-bill',
    });
  }

  /** Flutters like a sheet of paper */
  protected animate(time: number): void {
    this.sprite.setAngle(Math.sin(time * 0.005) * 10);
    setRelativeScale(
      this.sprite,
      1 + Math.sin(time * 0.01) * 0.06,
      1 - Math.sin(time * 0.01) * 0.06,
    );
  }
}
