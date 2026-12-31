import type { Player } from '../entities/Player';
import type { Tether } from '../entities/Tether';
import type { StickVector } from '../touchInput';
import { useGameStore } from '../state/gameStore';
import type { SpawnSystem } from './SpawnSystem';

/** How far from the partner it walks: near while nothing is around, far enough to sweep otherwise */
const STROLL_DISTANCE = 110;
const SWEEP_DISTANCE = 190;

/** Enemies this close to the partner are worth sweeping away */
const DANGER_DISTANCE = 330;

/** Angle to go past an enemy, so the rope crosses it, in radians */
const OVERSHOOT = 0.7;

/** Steps between two hugs that the companion starts, a little over the cooldown of the hug bonus */
const HUG_EVERY_STEPS = 60 * 8;
/** Give up on a hug that the partner keeps running from */
const HUG_MAX_STEPS = 60 * 2;

const HUG_BELOW_HEALTH = 0.6;
const HUG_BELOW_AMMO = 0.3;

/**
 * Walks the sender's character when the receiver opens a gift alone. It swings around the
 * partner to sweep enemies with the rope, and comes in for a hug when the pair needs one.
 */
export class CompanionSystem {
  public readonly self: Player;
  private partner: Player;
  private tether: Tether;
  private spawnSystem: SpawnSystem;

  /** Direction from the partner to this character, in radians */
  private angle = 0;
  /** Which way around it is sweeping */
  private turn = 1;
  private stepsSinceHug = 0;
  private hugSteps = 0;

  constructor(self: Player, partner: Player, tether: Tether, spawnSystem: SpawnSystem) {
    this.self = self;
    this.partner = partner;
    this.tether = tether;
    this.spawnSystem = spawnSystem;
  }

  /** Where to walk in this step, as a push on a thumbstick */
  steer(): StickVector {
    this.stepsSinceHug++;
    if (this.tether.playersTouching) {
      this.stepsSinceHug = 0;
      this.hugSteps = 0;
    }
    this.angle = Math.atan2(this.self.y - this.partner.y, this.self.x - this.partner.x);

    if (this.wantsHug()) {
      this.hugSteps++;
      return this.walkTo(this.partner.x, this.partner.y);
    }

    const threat = this.nearestThreat();
    if (!threat) return this.walkAround(this.angle, STROLL_DISTANCE);

    const enemyAngle = Math.atan2(threat.y - this.partner.y, threat.x - this.partner.x);
    const gap = wrapAngle(enemyAngle - this.angle);
    // Keep turning until well past the enemy, then come back for the next one
    if (Math.abs(gap) > OVERSHOOT) this.turn = Math.sign(gap);
    return this.walkAround(this.angle + this.turn * 0.5, SWEEP_DISTANCE);
  }

  private wantsHug(): boolean {
    if (this.hugSteps >= HUG_MAX_STEPS) {
      this.hugSteps = 0;
      this.stepsSinceHug = 0;
      return false;
    }
    if (this.tether.broken) return true;
    if (this.stepsSinceHug < HUG_EVERY_STEPS) return false;
    const { health, maxHealth } = useGameStore.getState();
    return (
      health < maxHealth * HUG_BELOW_HEALTH ||
      [this.self, this.partner].some(({ ammo, maxAmmo }) => ammo < maxAmmo * HUG_BELOW_AMMO)
    );
  }

  private nearestThreat(): { x: number; y: number } | null {
    let nearest = null;
    let nearestDistance = DANGER_DISTANCE;
    for (const enemy of this.spawnSystem.getActiveEnemies()) {
      const distance = Math.hypot(enemy.x - this.partner.x, enemy.y - this.partner.y);
      if (distance >= nearestDistance) continue;
      nearest = enemy;
      nearestDistance = distance;
    }
    return nearest;
  }

  private walkAround(angle: number, distance: number): StickVector {
    return this.walkTo(
      this.partner.x + Math.cos(angle) * distance,
      this.partner.y + Math.sin(angle) * distance,
    );
  }

  /** Slows down close to the goal, so it does not tremble there */
  private walkTo(x: number, y: number): StickVector {
    const dx = x - this.self.x;
    const dy = y - this.self.y;
    const distance = Math.max(30, Math.hypot(dx, dy));
    return { x: dx / distance, y: dy / distance };
  }
}

/** The same angle between -π and π */
function wrapAngle(angle: number): number {
  return Math.atan2(Math.sin(angle), Math.cos(angle));
}
