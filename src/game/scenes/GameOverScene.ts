import Phaser from 'phaser';
import { showWholeArena } from '../systems/ArenaCamera';

export class GameOverScene extends Phaser.Scene {
  constructor() {
    super({ key: 'GameOverScene' });
  }

  create(): void {
    showWholeArena(this);

    // Stop all physics
    this.matter.world.pause();
  }
}
