import Phaser from 'phaser';
import { CATEGORY, MASK } from './CollisionCategories';
import { AssetManifest } from '../assets/AssetManifest';
import { DEPTH, fitSprite, setRelativeScale } from '../visuals';
import { Body } from '../matter';
import { matchClock } from '../matchClock';

export class Coin {
  public scene: Phaser.Scene;
  public body!: MatterJS.BodyType;
  public sprite!: Phaser.GameObjects.Sprite;
  public active: boolean = false;
  public value: number = 1;
  private spawnTime: number = 0;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;

    this.sprite = scene.add.sprite(0, 0, 'coin').setDepth(DEPTH.coin);
    fitSprite(this.sprite, AssetManifest.coin.width, AssetManifest.coin.height);
    this.sprite.setVisible(false);

    // Sensor body — detects overlap but doesn't physically block
    this.body = scene.matter.add.circle(0, 0, 8, {
      isSensor: true,
      isStatic: true,
      label: 'coin',
      collisionFilter: {
        category: CATEGORY.COIN,
        mask: MASK.COIN,
      },
    });
  }

  activate(x: number, y: number, value: number): void {
    // Clamp position to 20px margin from edges
    const clampedX = Phaser.Math.Clamp(x, 20, 1260);
    const clampedY = Phaser.Math.Clamp(y, 20, 700);

    this.active = true;
    this.value = value;

    Body.setPosition(this.body, { x: clampedX, y: clampedY });
    Body.setStatic(this.body, false);
    this.body.collisionFilter.mask = MASK.COIN;

    this.spawnTime = matchClock.now;
    this.sprite.setPosition(clampedX, clampedY);
    this.sprite.setVisible(true);
    this.update(this.spawnTime);
  }

  get x(): number {
    return this.body.position.x;
  }

  get y(): number {
    return this.body.position.y;
  }

  /** Pop in, then keep turning and bobbing so coins stand out from the background */
  update(time: number): void {
    if (!this.active) return;
    const age = time - this.spawnTime;
    const pop = Phaser.Math.Easing.Back.Out(Phaser.Math.Clamp(age / 250, 0, 1));
    const turn = 0.65 + 0.35 * Math.cos(age * 0.004);
    setRelativeScale(this.sprite, pop * turn, pop);
    this.sprite.y = this.body.position.y + Math.sin(age * 0.004) * 2;
  }

  deactivate(): void {
    this.active = false;
    Body.setStatic(this.body, true);
    this.body.collisionFilter.mask = 0;
    this.sprite.setVisible(false);
  }

  destroy(): void {
    this.sprite.destroy();
    this.scene.matter.world.remove(this.body);
  }
}
