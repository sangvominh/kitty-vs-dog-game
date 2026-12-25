import Phaser from 'phaser';
import type { Player } from './Player';
import { useGameStore } from '../state/gameStore';
import { COLOR, DEPTH } from '../visuals';
import { Body } from '../matter';
import { matchClock } from '../matchClock';

interface Point {
  x: number;
  y: number;
}

export class Tether {
  public scene: Phaser.Scene;
  public playerA: Player;
  public playerB: Player;

  // Rope parameters
  public restLength: number = 200;
  public maxDistance: number = 300;

  // Clothesline parameters
  public clotheslineDamage: number = 50;
  public clotheslineKnockback: number = 8.0;
  public minActiveLength: number = 50;

  // Durability
  public durability: number = 100;
  public maxDurability: number = 100;
  public broken: boolean = false;
  private readonly DURABILITY_COST_PER_HIT = 3;

  // Proximity detection
  public readonly TOUCH_DISTANCE = 45;

  // Rendering
  public graphics: Phaser.GameObjects.Graphics;
  private heart: Phaser.GameObjects.Image;

  // Clothesline timing
  private clotheslineFlashTimer: number = 0;

  constructor(scene: Phaser.Scene, playerA: Player, playerB: Player) {
    this.scene = scene;
    this.playerA = playerA;
    this.playerB = playerB;

    // No Matter.js constraint — we handle all rope physics manually
    // This allows players to freely get close (touch for healing)
    // while enforcing max distance and gentle pull when stretched

    this.graphics = scene.add.graphics().setDepth(DEPTH.tether);
    this.heart = scene.add.image(0, 0, 'particle-heart').setDepth(DEPTH.tether).setVisible(false);
  }

  get currentLength(): number {
    const posA = this.playerA.body.position;
    const posB = this.playerB.body.position;
    const dx = posB.x - posA.x;
    const dy = posB.y - posA.y;
    return Math.sqrt(dx * dx + dy * dy);
  }

  get isActive(): boolean {
    return !this.broken && this.currentLength > this.minActiveLength;
  }

  /** Are the two players close enough to be "touching"? */
  get playersTouching(): boolean {
    return this.currentLength <= this.TOUCH_DISTANCE;
  }

  /** Reduce durability after a clothesline hit. Returns true if just broke. */
  consumeDurability(): boolean {
    if (this.broken) return false;
    this.durability = Math.max(0, this.durability - this.DURABILITY_COST_PER_HIT);
    const store = useGameStore.getState();
    store.setTetherDurability(this.durability);
    if (this.durability <= 0) {
      this.broken = true;
      store.setTetherBroken(true);
      return true;
    }
    return false;
  }

  /** Mend the rope, tying it again if it had snapped. */
  repair(amount: number): void {
    this.durability = Math.min(this.maxDurability, this.durability + amount);
    this.broken = false;
    const store = useGameStore.getState();
    store.setTetherDurability(this.durability);
    store.setTetherBroken(false);
  }

  /**
   * Enforce rope physics — called every frame after physics step.
   * - Players can freely move between 0 and restLength (no force).
   * - Between restLength and maxDistance: gentle elastic pull inward.
   * - Beyond maxDistance: hard clamp.
   */
  enforceMaxDistance(): void {
    if (this.broken) return;

    const posA = this.playerA.body.position;
    const posB = this.playerB.body.position;

    const dx = posB.x - posA.x;
    const dy = posB.y - posA.y;
    const dist = Math.sqrt(dx * dx + dy * dy);

    if (dist <= this.restLength) return; // Free movement zone

    const nx = dx / dist;
    const ny = dy / dist;

    if (dist > this.maxDistance) {
      // Hard clamp — snap back to maxDistance
      const midX = (posA.x + posB.x) / 2;
      const midY = (posA.y + posB.y) / 2;
      const halfMax = this.maxDistance / 2;

      Body.setPosition(this.playerA.body, {
        x: midX - nx * halfMax,
        y: midY - ny * halfMax,
      });
      Body.setPosition(this.playerB.body, {
        x: midX + nx * halfMax,
        y: midY + ny * halfMax,
      });

      // The taut rope makes them share their speed along it, so one drags the other
      const velA = this.playerA.body.velocity;
      const velB = this.playerB.body.velocity;
      const alongA = velA.x * nx + velA.y * ny;
      const alongB = velB.x * nx + velB.y * ny;
      if (alongB > alongA) {
        const change = (alongB - alongA) / 2;
        Body.setVelocity(this.playerA.body, { x: velA.x + change * nx, y: velA.y + change * ny });
        Body.setVelocity(this.playerB.body, { x: velB.x - change * nx, y: velB.y - change * ny });
      }
    } else {
      // Elastic zone (restLength < dist <= maxDistance)
      // Inward pull that increases with stretch, and springs them back when they let go
      const stretch = (dist - this.restLength) / (this.maxDistance - this.restLength);
      const pullStrength = stretch * 0.003;

      Body.applyForce(this.playerA.body, posA, {
        x: nx * pullStrength,
        y: ny * pullStrength,
      });
      Body.applyForce(this.playerB.body, posB, {
        x: -nx * pullStrength,
        y: -ny * pullStrength,
      });
    }
  }

  /**
   * Draw the red thread: it sags when slack, straightens and turns gold near its
   * limit, blinks when almost worn out, and leaves two loose ends once it snaps.
   */
  render(): void {
    this.graphics.clear();
    this.heart.setVisible(false);

    if (this.broken) {
      this.drawLooseEnd(this.playerA, -1);
      this.drawLooseEnd(this.playerB, 1);
      return;
    }

    // Hidden while the players hug
    if (this.playersTouching) return;

    const posA = this.playerA.body.position;
    const posB = this.playerB.body.position;
    const now = matchClock.now;
    const stretch = Math.min(this.currentLength / this.maxDistance, 1);

    let color: number = COLOR.threadLight;
    if (stretch > 0.85) {
      const t = (stretch - 0.85) / 0.15;
      const from = Phaser.Display.Color.ValueToColor(COLOR.threadLight);
      const to = Phaser.Display.Color.ValueToColor(COLOR.coin);
      const mix = Phaser.Display.Color.Interpolate.ColorWithColor(from, to, 100, t * 100);
      color = Phaser.Display.Color.GetColor(mix.r, mix.g, mix.b);
    }
    if (this.durability / this.maxDurability < 0.3 && Math.sin(now * 0.012) > 0) {
      color = COLOR.thread;
    }
    if (this.clotheslineFlashTimer > 0) {
      color = 0xffffff;
      this.clotheslineFlashTimer -= 16; // ~1 frame at 60fps
    }

    // Hits are tested against the straight line, so the sag stays small
    const midX = (posA.x + posB.x) / 2;
    const midY = (posA.y + posB.y) / 2;
    const sag = (1 - stretch) * 22 + Math.sin(now * 0.003) * 2;
    const thickness = 6 - stretch * 2;

    this.strokeRope(posA, { x: midX, y: midY + sag }, posB, thickness, color);

    const beat = 1 + Math.max(0, Math.sin(now * 0.006)) ** 4 * 0.25;
    this.heart
      .setVisible(true)
      .setPosition(midX, midY + sag / 2)
      .setDisplaySize(20 * beat, 20 * beat);
  }

  /** Ink outline, thread, then short light stitches that make it read as twisted yarn */
  private strokeRope(
    from: Point,
    control: Point,
    to: Point,
    thickness: number,
    color: number,
  ): void {
    const length = Math.hypot(to.x - from.x, to.y - from.y);
    const segments = Math.max(6, Math.ceil(length / 12));
    const points: Phaser.Math.Vector2[] = [];
    for (let i = 0; i <= segments; i++) {
      const t = i / segments;
      points.push(
        new Phaser.Math.Vector2(
          Phaser.Math.Interpolation.QuadraticBezier(t, from.x, control.x, to.x),
          Phaser.Math.Interpolation.QuadraticBezier(t, from.y, control.y, to.y),
        ),
      );
    }

    this.graphics.lineStyle(thickness + 4, COLOR.ink, 1);
    this.graphics.strokePoints(points);
    this.graphics.lineStyle(thickness, color, 1);
    this.graphics.strokePoints(points);
    this.graphics.lineStyle(1.5, 0xffffff, 0.55);
    for (let i = 0; i < segments; i++) {
      const a = points[i];
      const b = points[i + 1];
      this.graphics.lineBetween(a.x, a.y - 1, (a.x + b.x) / 2, (a.y + b.y) / 2 + 1);
    }
  }

  private drawLooseEnd(player: Player, side: number): void {
    const { x, y } = player.body.position;
    const sway = Math.sin(matchClock.now * 0.004 + side) * 6;
    this.strokeRope(
      { x, y: y + 10 },
      { x: x + side * 34, y: y + 12 },
      { x: x + side * 32 + sway, y: y + 44 },
      4,
      COLOR.threadLight,
    );
  }

  triggerFlash(): void {
    this.clotheslineFlashTimer = 100; // 100ms flash
  }

  getMidpoint(): { x: number; y: number } {
    return {
      x: (this.playerA.x + this.playerB.x) / 2,
      y: (this.playerA.y + this.playerB.y) / 2,
    };
  }

  destroy(): void {
    this.graphics.destroy();
    this.heart.destroy();
  }
}
