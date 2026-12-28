import Phaser from 'phaser';
import { BootScene } from './scenes/BootScene';
import { GameScene } from './scenes/GameScene';
import { GameOverScene } from './scenes/GameOverScene';

// Size of the arena in world units. The canvas itself fills the screen; see ArenaCamera.
export const GAME_WIDTH = 1280;
export const GAME_HEIGHT = 720;

export const gameConfig: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  backgroundColor: '#1b1036',
  render: { powerPreference: 'high-performance' },
  // TouchControls handles touches, so Phaser does not need to listen for them
  input: { mouse: false, touch: false },
  // gameAudio makes the sounds, so Phaser does not need an audio context of its own
  audio: { noAudio: true },
  physics: {
    default: 'matter',
    matter: {
      gravity: { x: 0, y: 0 },
      debug: false,
      // GameScene steps the physics itself, at a fixed rate
      autoUpdate: false,
    },
  },
  scene: [BootScene, GameScene, GameOverScene],
  scale: {
    // PhaserGame resizes the canvas to match the screen
    mode: Phaser.Scale.NONE,
  },
};
