import Phaser from 'phaser';
import { CSS, DEPTH, FONT_DISPLAY } from '../visuals';
import { matchClock } from '../matchClock';

/** Numbers appear this much larger, then settle */
const POP_SCALE = 1.5;

interface DamageNumber {
  text: Phaser.GameObjects.Text;
  startY: number;
  size: number;
  lifetime: number;
  spawnTime: number;
}

/**
 * Shows floating damage numbers above enemies/players when they take damage.
 */
export class DamageNumberSystem {
  private scene: Phaser.Scene;
  private pool: DamageNumber[] = [];
  private readonly FLOAT_DISTANCE = 40;
  private readonly DURATION = 800;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;

    // Pre-allocate text objects
    for (let i = 0; i < 20; i++) {
      const text = scene.add.text(0, 0, '', {
        fontSize: '22px',
        fontFamily: FONT_DISPLAY,
        color: CSS.cream,
        stroke: CSS.ink,
        strokeThickness: 5,
        fontStyle: '800',
        resolution: 2,
      });
      text.setOrigin(0.5, 0.5);
      text.setVisible(false);
      text.setDepth(DEPTH.text);
      this.pool.push({
        text,
        startY: 0,
        size: 1,
        lifetime: 0,
        spawnTime: 0,
      });
    }
  }

  spawn(x: number, y: number, amount: number, color: string): void {
    this.show(x + (Math.random() - 0.5) * 20, y, `${amount}`, color, 1);
  }

  /** Damage taken by a player: larger, so it is not mistaken for damage dealt */
  spawnHurt(x: number, y: number, amount: number): void {
    this.show(x, y, `-${amount}`, CSS.hurt, 1.25);
  }

  spawnHeal(x: number, y: number, amount: number): void {
    this.show(x, y, `+${amount}`, CSS.heal, 1.1);
  }

  private show(x: number, y: number, label: string, color: string, size: number): void {
    const entry = this.pool.find((e) => !e.text.visible);
    if (!entry) return;

    entry.text.setText(label);
    entry.text.setColor(color);
    entry.text.setPosition(x, y - 24);
    entry.text.setAlpha(1);
    entry.text.setScale(size * POP_SCALE);
    entry.text.setVisible(true);
    entry.size = size;
    entry.startY = entry.text.y;
    entry.spawnTime = matchClock.now;
    entry.lifetime = this.DURATION;
  }

  update(): void {
    const now = matchClock.now;

    for (const entry of this.pool) {
      if (!entry.text.visible) continue;

      const elapsed = now - entry.spawnTime;
      const progress = elapsed / entry.lifetime;

      if (progress >= 1) {
        entry.text.setVisible(false);
        continue;
      }

      // Float upward, slowing down
      entry.text.setY(entry.startY - this.FLOAT_DISTANCE * Phaser.Math.Easing.Cubic.Out(progress));

      const settle = Phaser.Math.Clamp(elapsed / 140, 0, 1);
      entry.text.setScale(entry.size * Phaser.Math.Linear(POP_SCALE, 1, settle));

      // Fade out
      entry.text.setAlpha(1 - progress ** 3);
    }
  }

  destroy(): void {
    for (const entry of this.pool) {
      entry.text.destroy();
    }
    this.pool = [];
  }
}
