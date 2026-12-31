import Phaser from 'phaser';
import type { Player } from '../entities/Player';
import { touchSticks, type StickVector } from '../touchInput';
import { Body } from '../matter';
import type { CompanionSystem } from './CompanionSystem';

export class InputSystem {
  private scene: Phaser.Scene;
  private kitty: Player;
  private doggo: Player;
  /** Walks one of the two when somebody plays alone; every control then moves the other one */
  public companion: CompanionSystem | null = null;

  // Key bindings
  private keyW!: Phaser.Input.Keyboard.Key;
  private keyA!: Phaser.Input.Keyboard.Key;
  private keyS!: Phaser.Input.Keyboard.Key;
  private keyD!: Phaser.Input.Keyboard.Key;

  private keyUp!: Phaser.Input.Keyboard.Key;
  private keyDown!: Phaser.Input.Keyboard.Key;
  private keyLeft!: Phaser.Input.Keyboard.Key;
  private keyRight!: Phaser.Input.Keyboard.Key;

  constructor(scene: Phaser.Scene, kitty: Player, doggo: Player) {
    this.scene = scene;
    this.kitty = kitty;
    this.doggo = doggo;

    this.setupKeys();
  }

  private setupKeys(): void {
    const keyboard = this.scene.input.keyboard;
    if (!keyboard) return;

    // WASD for Kitty
    this.keyW = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W);
    this.keyA = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A);
    this.keyS = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.S);
    this.keyD = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D);

    // Arrow keys for Doggo
    this.keyUp = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.UP);
    this.keyDown = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.DOWN);
    this.keyLeft = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.LEFT);
    this.keyRight = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.RIGHT);
  }

  update(): void {
    const kitty = this.read(this.kitty, this.keyW, this.keyA, this.keyS, this.keyD);
    const doggo = this.read(this.doggo, this.keyUp, this.keyLeft, this.keyDown, this.keyRight);
    if (this.companion) {
      const { self } = this.companion;
      const human = self === this.kitty ? this.doggo : this.kitty;
      this.move(human, { x: kitty.x + doggo.x, y: kitty.y + doggo.y });
      this.move(self, this.companion.steer());
    } else {
      this.move(this.kitty, kitty);
      this.move(this.doggo, doggo);
    }
  }

  private read(
    player: Player,
    up: Phaser.Input.Keyboard.Key,
    left: Phaser.Input.Keyboard.Key,
    down: Phaser.Input.Keyboard.Key,
    right: Phaser.Input.Keyboard.Key,
  ): StickVector {
    let { x, y } = touchSticks[player.id];
    if (up.isDown) y -= 1;
    if (down.isDown) y += 1;
    if (left.isDown) x -= 1;
    if (right.isDown) x += 1;
    return { x, y };
  }

  private move(player: Player, { x, y }: StickVector): void {
    // A gentle push on the thumbstick walks slower than a full one. Diagonals, or stick and
    // keys together, must not exceed full speed.
    const speed = player.getEffectiveSpeed() / Math.max(1, Math.hypot(x, y));
    Body.setVelocity(player.body, { x: x * speed, y: y * speed });
  }
}
