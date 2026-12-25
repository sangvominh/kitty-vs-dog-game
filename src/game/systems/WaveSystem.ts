import Phaser from 'phaser';
import type { EnemyType } from '../entities/Enemy';
import type { EnemyExLover } from '../entities/EnemyExLover';
import type { Tether } from '../entities/Tether';
import type { SpawnSystem } from './SpawnSystem';
import type { SpriteProgressionSystem } from './SpriteProgressionSystem';
import { useGameStore } from '../state/gameStore';
import { getDifficulty, type DifficultyId, type DifficultyLevel } from '../state/difficultyConfig';

interface WaveConfig {
  spawnInterval: number;
  batchSize: number;
  enemyTypes: EnemyType[];
  hasBoss: boolean;
}

const WAVE_TABLE: WaveConfig[] = [
  { spawnInterval: 3000, batchSize: 1, enemyTypes: ['bill'], hasBoss: false }, // Wave 1
  { spawnInterval: 2500, batchSize: 2, enemyTypes: ['bill', 'deadline'], hasBoss: false }, // Wave 2
  { spawnInterval: 2200, batchSize: 2, enemyTypes: ['bill', 'deadline'], hasBoss: false }, // Wave 3
  { spawnInterval: 2000, batchSize: 2, enemyTypes: ['bill', 'deadline'], hasBoss: false }, // Wave 4
  { spawnInterval: 1800, batchSize: 3, enemyTypes: ['bill', 'deadline'], hasBoss: true }, // Wave 5
  { spawnInterval: 1500, batchSize: 3, enemyTypes: ['bill', 'deadline'], hasBoss: false }, // Wave 6
  { spawnInterval: 1300, batchSize: 3, enemyTypes: ['bill', 'deadline'], hasBoss: false }, // Wave 7
  { spawnInterval: 1100, batchSize: 4, enemyTypes: ['bill', 'deadline'], hasBoss: false }, // Wave 8
  { spawnInterval: 1000, batchSize: 4, enemyTypes: ['bill', 'deadline'], hasBoss: true }, // Wave 9
  { spawnInterval: 900, batchSize: 4, enemyTypes: ['bill', 'deadline'], hasBoss: false }, // Wave 10
];

export class WaveSystem {
  public scene: Phaser.Scene;
  public bossActive: boolean = false;
  public currentBoss: EnemyExLover | null = null;

  private spawnSystem: SpawnSystem;
  private tether: Tether;
  private spriteProgression: SpriteProgressionSystem | null = null;
  private waveNumber: number = 1;
  private waveDuration: number;
  private lastWaveTime: number = 0;
  /** A boss came due while another was alive; it arrives once that one is defeated */
  private bossPending: boolean = false;
  private difficulty: DifficultyLevel;

  constructor(
    scene: Phaser.Scene,
    spawnSystem: SpawnSystem,
    tether: Tether,
    difficultyId?: DifficultyId,
  ) {
    this.scene = scene;
    this.spawnSystem = spawnSystem;
    this.tether = tether;
    this.difficulty = getDifficulty(difficultyId ?? 'binh-thuong');
    this.waveDuration = this.difficulty.waveDuration;

    // Apply difficulty to spawn system
    this.spawnSystem.activeCap = this.difficulty.activeCap;
    this.spawnSystem.spawnDelay = this.difficulty.initialSpawnDelay;

    // Initialize enemy pools with difficulty-appropriate sizes
    const [bills, deadlines, bosses] = this.difficulty.poolSizes;
    this.spawnSystem.initPools(bills, deadlines, bosses);

    // Apply initial wave config
    this.applyWaveConfig();

    console.log(
      `[WaveSystem] Difficulty: ${this.difficulty.name} | Cap: ${this.difficulty.activeCap} | Pool: ${bills}/${deadlines}/${bosses} | SpawnDelay: ${this.difficulty.initialSpawnDelay}ms`,
    );
  }

  setSpriteProgression(sp: SpriteProgressionSystem): void {
    this.spriteProgression = sp;
  }

  update(time: number): void {
    // Check for wave transition
    if (time - this.lastWaveTime >= this.waveDuration) {
      this.advanceWave(time);
    }

    // Update boss FSM if active
    if (this.bossActive && this.currentBoss?.active) {
      const target = this.tether.getMidpoint();
      this.currentBoss.setTarget(target.x, target.y);
      this.currentBoss.updateFSM(time);
    }

    // Check if boss died
    if (this.bossActive && this.currentBoss && !this.currentBoss.active) {
      this.bossActive = false;
      this.currentBoss = null;
      if (this.bossPending) this.requestBossSpawn();
    }
  }

  private advanceWave(time: number): void {
    this.waveNumber++;
    this.lastWaveTime = time;

    const store = useGameStore.getState();
    store.setWaveNumber(this.waveNumber);

    for (const enemy of this.spawnSystem.getActiveEnemies()) {
      this.spriteProgression?.updateEnemyTexture(enemy, this.waveNumber);
    }

    this.applyWaveConfig();

    if (this.getWaveConfig().hasBoss) this.requestBossSpawn();
  }

  private getWaveConfig(): WaveConfig {
    if (this.waveNumber <= WAVE_TABLE.length) {
      return WAVE_TABLE[this.waveNumber - 1];
    }

    // Beyond wave 10: gradual scaling, boss frequency from difficulty
    const hasBoss = (this.waveNumber - 5) % this.difficulty.bossFrequency === 0;
    return {
      spawnInterval: Math.max(500, 900 - (this.waveNumber - WAVE_TABLE.length) * 30),
      batchSize: Math.min(6, 4 + Math.floor((this.waveNumber - WAVE_TABLE.length) / 3)),
      enemyTypes: ['bill', 'deadline'],
      hasBoss,
    };
  }

  private applyWaveConfig(): void {
    const config = this.getWaveConfig();

    // Base multipliers from wave progression (gentler curve)
    const baseHealthMul = 1 + 0.15 * (this.waveNumber - 1);
    const baseSpeedMul = 1 + 0.05 * Math.log2(Math.max(1, this.waveNumber));

    // Apply difficulty multipliers on top
    const healthMul = baseHealthMul * this.difficulty.enemyHpMultiplier;
    const speedMul = baseSpeedMul * this.difficulty.enemySpeedMultiplier;

    // Apply difficulty spawn rate and batch bonus
    const interval = Math.max(
      100,
      Math.round(config.spawnInterval * this.difficulty.spawnRateMultiplier),
    );
    const batchSize = Math.max(1, config.batchSize + this.difficulty.batchSizeBonus);

    this.spawnSystem.setSpawnConfig({
      interval,
      batchSize,
      enemyTypes: config.enemyTypes,
      healthMultiplier: healthMul,
      speedMultiplier: speedMul,
    });
  }

  private requestBossSpawn(): void {
    this.bossPending = this.bossActive;
    if (this.bossPending) return;

    // GameScene listens, and SpawnSystem creates the boss
    this.scene.events.emit('spawn-boss');
  }

  setBoss(boss: EnemyExLover): void {
    this.currentBoss = boss;
    this.bossActive = true;
  }

  destroy(): void {
    // Cleanup
  }
}
