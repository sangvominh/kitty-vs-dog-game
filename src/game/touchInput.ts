/**
 * Thumbstick positions, written by TouchControls and read by InputSystem every frame.
 * A plain object rather than a store: it changes on every finger move and nothing renders from it.
 */
import type { PlayerId } from './entities/Player';

/** Direction and strength of the push; length is between 0 and 1 */
export interface StickVector {
  x: number;
  y: number;
}

export const touchSticks: Record<PlayerId, StickVector> = {
  kitty: { x: 0, y: 0 },
  doggo: { x: 0, y: 0 },
};

/** Share of the stick's travel that is ignored, so a resting thumb does not drift */
const DEAD_ZONE = 0.15;

/** Turn a finger offset from the stick's centre into a movement vector. */
export function stickVector(dx: number, dy: number, radius: number): StickVector {
  const distance = Math.hypot(dx, dy);
  const push = Math.min(distance / radius, 1);
  if (push <= DEAD_ZONE) return { x: 0, y: 0 };

  const strength = (push - DEAD_ZONE) / (1 - DEAD_ZONE);
  return { x: (dx / distance) * strength, y: (dy / distance) * strength };
}
