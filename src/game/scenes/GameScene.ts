import Phaser from 'phaser';
import { matchClock } from '../matchClock';
import { GAME_WIDTH, GAME_HEIGHT } from '../config';
import { CATEGORY, MASK } from '../entities/CollisionCategories';
import { Player } from '../entities/Player';
import { Tether } from '../entities/Tether';
import { ArenaCamera } from '../systems/ArenaCamera';
import { InputSystem } from '../systems/InputSystem';
import { CompanionSystem } from '../systems/CompanionSystem';
import { SpawnSystem } from '../systems/SpawnSystem';
import { CombatSystem } from '../systems/CombatSystem';
import { LoveReloadSystem } from '../systems/LoveReloadSystem';
import { WaveSystem } from '../systems/WaveSystem';
import { LevelUpSystem } from '../systems/LevelUpSystem';
import { TutorialSystem } from '../systems/TutorialSystem';
import { DamageNumberSystem } from '../systems/DamageNumberSystem';
import { SpriteProgressionSystem } from '../systems/SpriteProgressionSystem';
import { LevelUpVFXSystem } from '../systems/LevelUpVFXSystem';
import { BackgroundRenderer } from '../systems/BackgroundRenderer';
import { EffectsSystem } from '../systems/EffectsSystem';
import { playSound } from '../audio/gameAudio';
import { useGameStore } from '../state/gameStore';
import { useGiftStore } from '../../gift/giftStore';
import { coinsToFinishLevel } from '../state/difficultyConfig';
import { getMatchRules } from '../state/matchRules';

/** Length of one simulation step, in ms */
const STEP = 1000 / 60;
/** On a very slow device the match slows down rather than taking more than this many steps a frame */
const MAX_STEPS_PER_FRAME = 10;

export class GameScene extends Phaser.Scene {
  public kitty!: Player;
  public doggo!: Player;
  public tether!: Tether;
  public inputSystem!: InputSystem;
  public spawnSystem!: SpawnSystem;
  public combatSystem!: CombatSystem;
  public loveReloadSystem!: LoveReloadSystem;
  public waveSystem!: WaveSystem;
  public levelUpSystem!: LevelUpSystem;
  public damageNumbers!: DamageNumberSystem;
  public spriteProgression!: SpriteProgressionSystem;
  public vfxSystem!: LevelUpVFXSystem;

  private tutorial!: TutorialSystem;

  /** Real time that has passed but is not simulated yet, in ms */
  private pendingTime: number = 0;
  private lastTimerSecond: number = -1;

  // Bosses met this run; picks which uploaded boss sprite set to show
  private bossCount: number = 0;

  constructor() {
    super({ key: 'GameScene' });
  }

  create(): void {
    matchClock.now = 0;

    // Apply difficulty to player health and initial XP threshold
    const rules = getMatchRules();
    useGameStore.getState().setMaxHealth(rules.playerMaxHealth);
    useGameStore.getState().setNextLevelThreshold(coinsToFinishLevel(1, rules));

    // Draw background scenery (must be first so everything renders on top)
    const bgRenderer = new BackgroundRenderer(this);
    bgRenderer.render();

    // Create arena boundary walls
    this.createBoundaries();

    // Create players
    this.kitty = new Player(this, {
      id: 'kitty',
      role: 'ranged',
      x: 400,
      y: 360,
      textureKey: 'kitty',
    });

    this.doggo = new Player(this, {
      id: 'doggo',
      role: 'melee',
      x: 880,
      y: 360,
      textureKey: 'doggo',
    });

    // Create tether between players
    this.tether = new Tether(this, this.kitty, this.doggo);

    new ArenaCamera(this, this.kitty, this.doggo);

    // Create input system
    this.inputSystem = new InputSystem(this, this.kitty, this.doggo);

    // Create spawn system
    this.spawnSystem = new SpawnSystem(this, this.kitty, this.doggo);

    const { companion } = useGiftStore.getState();
    if (companion) {
      const [self, partner] =
        companion === 'kitty' ? [this.kitty, this.doggo] : [this.doggo, this.kitty];
      this.inputSystem.companion = new CompanionSystem(
        self,
        partner,
        this.tether,
        this.spawnSystem,
      );
    }

    // Create combat system
    this.combatSystem = new CombatSystem(this, this.kitty, this.doggo, this.tether);
    this.combatSystem.setSpawnSystem(this.spawnSystem);

    // Create damage number system
    this.damageNumbers = new DamageNumberSystem(this);
    this.combatSystem.setDamageNumbers(this.damageNumbers);

    this.combatSystem.setEffects(new EffectsSystem(this));

    // Create love reload system (proximity healing)
    this.loveReloadSystem = new LoveReloadSystem(this, this.kitty, this.doggo, this.tether);
    this.loveReloadSystem.setDamageNumbers(this.damageNumbers);

    // Connect love reload to combat for damage reduction
    this.combatSystem.setLoveReloadSystem(this.loveReloadSystem);

    // Create wave system (follows the match rules)
    this.waveSystem = new WaveSystem(this, this.spawnSystem, this.tether);

    // Create sprite progression system
    this.spriteProgression = new SpriteProgressionSystem(this.kitty, this.doggo);

    // Create VFX system
    this.vfxSystem = new LevelUpVFXSystem(this);

    // Wire sprite progression into spawn system
    this.spawnSystem.setSpriteProgression(this.spriteProgression);

    // Wire sprite progression into wave system
    this.waveSystem.setSpriteProgression(this.spriteProgression);

    // Create level-up system
    this.levelUpSystem = new LevelUpSystem(
      this,
      this.kitty,
      this.doggo,
      this.tether,
      this.vfxSystem,
    );

    this.tutorial = new TutorialSystem([this.kitty, this.doggo], this.tether);

    // Listen for boss spawn requests
    this.events.on('spawn-boss', () => {
      const boss = this.spawnSystem.spawnBoss();
      if (boss) {
        this.bossCount++;
        this.waveSystem.setBoss(boss);
        playSound('boss');
      }
    });

    // Switching apps or locking the phone pauses the match
    this.game.events.on(Phaser.Core.Events.HIDDEN, this.pauseMatch, this);
    this.events.once('shutdown', () => {
      this.game.events.off(Phaser.Core.Events.HIDDEN, this.pauseMatch, this);
    });

    this.cameras.main.fadeIn(250, 27, 16, 54);

    // Sync tether durability to store
    const store = useGameStore.getState();
    store.setTetherDurability(this.tether.durability);

    console.log('[GameScene] create() complete — all systems initialized');
  }

  update(): void {
    if (useGameStore.getState().gameState === 'level-up') this.levelUpSystem.update();
    if (useGameStore.getState().gameState !== 'playing') {
      this.pendingTime = 0;
      return;
    }

    // Fixed steps, so the match runs at the same speed whatever the frame rate
    this.pendingTime = Math.min(
      this.pendingTime + this.game.loop.rawDelta,
      STEP * MAX_STEPS_PER_FRAME,
    );
    while (this.pendingTime >= STEP && useGameStore.getState().gameState === 'playing') {
      this.pendingTime -= STEP;
      this.step();
    }

    this.draw();
  }

  /** Advance the match by one step */
  private step(): void {
    matchClock.now += STEP;
    const time = matchClock.now;

    // Runs the collision handlers of CombatSystem
    this.matter.world.step(STEP);
    if (useGameStore.getState().health <= 0) {
      this.endMatch();
      return;
    }

    this.inputSystem.update();
    this.kitty.update(time);
    this.doggo.update(time);
    this.tether.enforceMaxDistance();
    this.spawnSystem.update(time);
    this.combatSystem.update(time);
    this.loveReloadSystem.update(time);
    this.waveSystem.update(time);
    this.tutorial.update();
    // Last, because it can stop the match to ask for an upgrade
    this.levelUpSystem.update();
  }

  /** Bring everything that is only drawn or displayed up to date, once per frame */
  private draw(): void {
    const store = useGameStore.getState();

    this.spriteProgression.updatePlayerTextures();
    const boss = this.waveSystem.currentBoss;
    if (boss?.active) this.spriteProgression.updateBossTexture(boss, this.bossCount - 1);

    this.tether.render();
    this.damageNumbers.update();

    // Passive regen changes ammo outside the store
    store.setKittyAmmo(this.kitty.ammo);
    store.setDoggoStamina(this.doggo.ammo);

    const currentSecond = Math.floor(matchClock.now / 1000);
    if (currentSecond !== this.lastTimerSecond) {
      this.lastTimerSecond = currentSecond;
      store.setElapsedTime(matchClock.now);
    }
  }

  private endMatch(): void {
    const store = useGameStore.getState();
    store.setElapsedTime(matchClock.now);
    if (useGiftStore.getState().active) useGiftStore.getState().recordLoss();
    store.setGameState('game-over');
    playSound('gameOver');
    this.scene.start('GameOverScene', {
      fallen: [this.kitty, this.doggo].map(({ id, x, y }) => ({ id, x, y })),
      level: store.level,
    });
  }

  private pauseMatch(): void {
    const store = useGameStore.getState();
    if (store.gameState === 'playing') store.setGameState('paused');
  }

  private createBoundaries(): void {
    const wallThickness = 50;

    // Top wall
    this.matter.add.rectangle(GAME_WIDTH / 2, -wallThickness / 2, GAME_WIDTH, wallThickness, {
      isStatic: true,
      label: 'boundary',
      collisionFilter: {
        category: CATEGORY.BOUNDARY,
        mask: MASK.BOUNDARY,
      },
    });

    // Bottom wall
    this.matter.add.rectangle(
      GAME_WIDTH / 2,
      GAME_HEIGHT + wallThickness / 2,
      GAME_WIDTH,
      wallThickness,
      {
        isStatic: true,
        label: 'boundary',
        collisionFilter: {
          category: CATEGORY.BOUNDARY,
          mask: MASK.BOUNDARY,
        },
      },
    );

    // Left wall
    this.matter.add.rectangle(-wallThickness / 2, GAME_HEIGHT / 2, wallThickness, GAME_HEIGHT, {
      isStatic: true,
      label: 'boundary',
      collisionFilter: {
        category: CATEGORY.BOUNDARY,
        mask: MASK.BOUNDARY,
      },
    });

    // Right wall
    this.matter.add.rectangle(
      GAME_WIDTH + wallThickness / 2,
      GAME_HEIGHT / 2,
      wallThickness,
      GAME_HEIGHT,
      {
        isStatic: true,
        label: 'boundary',
        collisionFilter: {
          category: CATEGORY.BOUNDARY,
          mask: MASK.BOUNDARY,
        },
      },
    );
  }
}
