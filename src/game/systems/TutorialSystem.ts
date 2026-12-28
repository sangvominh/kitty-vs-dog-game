import type { Player } from '../entities/Player';
import type { Tether } from '../entities/Tether';
import { useGameStore, type TutorialStep } from '../state/gameStore';

const STEP_KEY = 'tutorial-step';
/** Sweeping comes last, because it has to wait for enemies */
const STEPS: TutorialStep[] = ['move', 'hug', 'sweep'];

/** How far each player has to walk before the first step counts as understood, in arena pixels */
const WALK_DISTANCE = 80;

/** Teaches the three things a pair can do, during their first matches. Each step ends by doing it. */
export class TutorialSystem {
  private step = loadStep();
  private walked: Record<Player['id'], number> = { kitty: 0, doggo: 0 };

  private players: Player[];
  private tether: Tether;

  constructor(players: Player[], tether: Tether) {
    this.players = players;
    this.tether = tether;
    this.show();
  }

  update(): void {
    if (this.step >= STEPS.length || !this.isDone(STEPS[this.step])) return;
    this.step++;
    this.show();
    saveStep(this.step);
  }

  private isDone(step: TutorialStep): boolean {
    switch (step) {
      case 'move':
        for (const { id, body } of this.players) {
          this.walked[id] += Math.hypot(body.velocity.x, body.velocity.y);
        }
        return this.players.every(({ id }) => this.walked[id] >= WALK_DISTANCE);
      case 'sweep':
        return this.tether.durability < this.tether.maxDurability;
      case 'hug':
        return this.tether.playersTouching;
    }
  }

  private show(): void {
    useGameStore.setState({ tutorialStep: STEPS[this.step] ?? null });
  }
}

/** Steps already learned on this device */
function loadStep(): number {
  try {
    return Number(localStorage.getItem(STEP_KEY)) || 0;
  } catch {
    return 0;
  }
}

function saveStep(step: number): void {
  try {
    localStorage.setItem(STEP_KEY, String(step));
  } catch {
    // Storage is blocked: the next match teaches again
  }
}
