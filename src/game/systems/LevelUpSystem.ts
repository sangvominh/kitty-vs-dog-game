import Phaser from 'phaser';
import type { Player } from '../entities/Player';
import type { Tether } from '../entities/Tether';
import { playSound } from '../audio/gameAudio';
import { useGameStore, type UpgradeType } from '../state/gameStore';
import { useSettingsStore } from '../../lib/settingsStore';
import { coinsToFinishLevel, getDifficulty } from '../state/difficultyConfig';
import type { LevelUpVFXSystem } from './LevelUpVFXSystem';

export class LevelUpSystem {
  public scene: Phaser.Scene;

  private kitty: Player;
  private doggo: Player;
  private tether: Tether;
  private vfxSystem: LevelUpVFXSystem;
  private keyboardKeys: Phaser.Input.Keyboard.Key[] = [];

  constructor(
    scene: Phaser.Scene,
    kitty: Player,
    doggo: Player,
    tether: Tether,
    vfxSystem: LevelUpVFXSystem,
  ) {
    this.scene = scene;
    this.kitty = kitty;
    this.doggo = doggo;
    this.tether = tether;
    this.vfxSystem = vfxSystem;

    // Register keyboard keys 1-5 for upgrade selection
    if (scene.input.keyboard) {
      this.keyboardKeys = [
        scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ONE),
        scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.TWO),
        scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.THREE),
        scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.FOUR),
        scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.FIVE),
      ];
    }
  }

  update(): void {
    const store = useGameStore.getState();

    // Check for level-up trigger (while playing)
    if (store.gameState === 'playing') {
      if (store.coins >= store.nextLevelThreshold) {
        this.triggerLevelUp();
        return;
      }
    }

    // Poll for upgrade selection via keyboard or mouse (while in level-up state)
    if (store.gameState === 'level-up') {
      // Keyboard input: 1-5 keys
      this.checkKeyboardSelection();

      if (store.selectedUpgrade !== null) {
        this.applyUpgrade(store.selectedUpgrade);
        useGameStore.getState().setGameState('playing');
      }
    }
  }

  private checkKeyboardSelection(): void {
    const UPGRADE_ORDER: UpgradeType[] = [
      'tether-length',
      'damage',
      'speed',
      'ammo',
      'attack-speed',
    ];
    for (let i = 0; i < this.keyboardKeys.length; i++) {
      if (Phaser.Input.Keyboard.JustDown(this.keyboardKeys[i])) {
        if (i < UPGRADE_ORDER.length) {
          useGameStore.getState().setSelectedUpgrade(UPGRADE_ORDER[i]);
        }
        break;
      }
    }
  }

  private triggerLevelUp(): void {
    const store = useGameStore.getState();
    store.setGameState('level-up');
    playSound('levelUp');
  }

  /** The pair levels up together, so every upgrade counts for both players. */
  private applyUpgrade(upgrade: UpgradeType): void {
    const players = [this.kitty, this.doggo];

    switch (upgrade) {
      case 'tether-length':
        this.tether.maxDistance += 50;
        this.tether.restLength += 33;
        break;

      case 'damage':
        for (const player of players) player.attackDamage += 5;
        this.tether.clotheslineDamage += 10;
        break;

      case 'speed':
        for (const player of players) player.movementSpeed += 0.5;
        break;

      case 'ammo':
        for (const player of players) {
          player.maxAmmo += 2;
          player.ammo = player.maxAmmo;
        }
        break;

      case 'attack-speed':
        for (const player of players) {
          player.attackCooldown = Math.max(200, player.attackCooldown - 100);
        }
        break;
    }

    // Increment level and compute new threshold (scaled by difficulty)
    const store = useGameStore.getState();
    const newLevel = store.level + 1;
    const difficultyId = useSettingsStore.getState().difficultyId;
    const difficulty = getDifficulty(difficultyId);
    const newThreshold = coinsToFinishLevel(newLevel, difficulty);

    store.setLevel(newLevel);
    store.setNextLevelThreshold(newThreshold);

    for (const player of players) {
      this.vfxSystem.playLevelUpEffect(newLevel, player.sprite);
    }

    store.setSelectedUpgrade(null);
  }

  destroy(): void {
    // No specific cleanup needed
  }
}
