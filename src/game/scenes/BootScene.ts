import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT } from '../config';
import { AssetManifest, TEXTURE_SCALE, type AssetEntry } from '../assets/AssetManifest';
import { createFxTextures } from '../assets/fxTextures';
import { COLOR, FONT_DISPLAY, fitSprite, isSceneAlive, stageColors } from '../visuals';
import { useSpriteStore } from '../state/spriteStore';
import { loadImageBlob, loadLocalManifest, loadLocalImageBlob } from '../../lib/spriteStorage';
import type { SpriteConfig } from '../state/spriteTypes';
import { ENTITY_IDS, textureKeyFor, ACTION_STATES, type EntityId } from '../state/spriteTypes';
import { useBackgroundStore } from '../state/backgroundStore';
import { showWholeArena } from '../systems/ArenaCamera';
import { useSettingsStore } from '../../lib/settingsStore';
import { drawCharacter } from '../../gift/facePhoto';
import { faceUrl, PLAYER_IDS, type Gift } from '../../gift/giftCode';
import { useGiftStore } from '../../gift/giftStore';

/** Uploaded characters are small on screen; storing them larger only costs phones memory */
const MAX_SPRITE_PIXELS = 256;

/** Shrink an image so that neither side is longer than maxSize. */
function shrink(img: HTMLImageElement, maxSize: number): HTMLCanvasElement {
  const scale = Math.min(1, maxSize / Math.max(img.naturalWidth, img.naturalHeight));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas;
}

/**
 * Load an image blob as a Phaser texture at runtime, no larger than maxSize on either side.
 */
export function loadBlobAsTexture(
  scene: Phaser.Scene,
  key: string,
  blob: Blob,
  maxSize: number,
): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      if (!isSceneAlive(scene)) {
        URL.revokeObjectURL(url);
        reject(new Error('Game closed while loading textures'));
        return;
      }
      // Remove old texture if key already exists (for re-upload)
      if (scene.textures.exists(key)) {
        scene.textures.remove(key);
      }
      scene.textures.addCanvas(key, shrink(img, maxSize));
      URL.revokeObjectURL(url);
      resolve(key);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error(`Failed to load image for texture: ${key}`));
    };
    img.src = url;
  });
}

/**
 * Restore all custom textures from IndexedDB (cache mode).
 * Returns how many images could not be loaded.
 */
async function restoreCacheTextures(scene: Phaser.Scene, config: SpriteConfig): Promise<number> {
  const loadPromises: Promise<void>[] = [];
  let missing = 0;

  for (const entityId of ENTITY_IDS) {
    const slot = config.slots[entityId as EntityId];
    if (!slot) continue;

    for (let li = 0; li < slot.levels.length; li++) {
      const level = slot.levels[li];
      for (const action of ACTION_STATES) {
        const image = level.actions[action];
        if (!image) continue;
        const tKey = textureKeyFor(entityId, li, action);

        const promise = (async () => {
          try {
            const blob = await loadImageBlob(image.id);
            if (!blob) {
              missing++;
              console.warn(`[BootScene] Missing blob for ${image.id}`);
              return;
            }
            await loadBlobAsTexture(scene, tKey, blob, MAX_SPRITE_PIXELS);
          } catch (err) {
            missing++;
            console.warn(`[BootScene] Failed to restore texture ${tKey}:`, err);
          }
        })();
        loadPromises.push(promise);
      }
    }
  }

  await Promise.all(loadPromises);
  return missing;
}

/**
 * Load textures from local-data/ folder using manifest.json (local mode).
 */
async function restoreLocalTextures(scene: Phaser.Scene): Promise<number> {
  const manifest = await loadLocalManifest();
  if (!manifest) {
    console.warn('[BootScene] No local manifest found at /local-data/manifest.json');
    return 0;
  }

  const loadPromises: Promise<void>[] = [];
  let missing = 0;

  for (const entityId of ENTITY_IDS) {
    const entityManifest = manifest.entities[entityId];
    if (!entityManifest?.levels) continue;

    for (let li = 0; li < entityManifest.levels.length; li++) {
      const levelPaths = entityManifest.levels[li];
      for (const action of ACTION_STATES) {
        const relativePath = levelPaths[action];
        if (!relativePath) continue;

        const tKey = textureKeyFor(entityId, li, action);
        const promise = (async () => {
          try {
            const blob = await loadLocalImageBlob(relativePath);
            if (!blob) {
              missing++;
              console.warn(`[BootScene] Missing local file: ${relativePath}`);
              return;
            }
            await loadBlobAsTexture(scene, tKey, blob, MAX_SPRITE_PIXELS);
          } catch (err) {
            missing++;
            console.warn(`[BootScene] Failed to load local texture ${relativePath}:`, err);
          }
        })();
        loadPromises.push(promise);
      }
    }
  }

  await Promise.all(loadPromises);
  return missing;
}

/** Put the photos from a gift on both players. Returns how many could not be loaded. */
async function loadGiftFaces(scene: Phaser.Scene, gift: Gift): Promise<number> {
  let missing = 0;
  await Promise.all(
    PLAYER_IDS.map(async (player) => {
      const photo = faceUrl(gift, player);
      if (!photo) return;
      try {
        const art = `${import.meta.env.BASE_URL}assets/${player}.svg`;
        const canvas = await drawCharacter(art, photo);
        if (isSceneAlive(scene)) scene.textures.addCanvas(textureKeyFor(player, 0, 'idle'), canvas);
      } catch (err) {
        missing++;
        console.warn(`[BootScene] Failed to load the gift photo of ${player}:`, err);
      }
    }),
  );
  return missing;
}

/** Canvas text only picks up a web font that has already loaded, so wait briefly for it. */
async function loadDisplayFont(): Promise<void> {
  const timeout = new Promise<void>((resolve) => setTimeout(resolve, 1500));
  const load = document.fonts
    .load("800 22px 'Baloo 2 Variable'", 'Cấp 0123456789')
    .then(() => undefined);
  await Promise.race([load.catch(() => undefined), timeout]);
}

export class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: 'BootScene' });
  }

  preload(): void {
    for (const { key, width, height } of Object.values(AssetManifest)) {
      this.load.svg(key, `${import.meta.env.BASE_URL}assets/${key}.svg`, {
        width: width * TEXTURE_SCALE,
        height: height * TEXTURE_SCALE,
      });
    }
  }

  async create(): Promise<void> {
    showWholeArena(this);

    // Any SVG that failed to load gets a plain shape instead
    for (const entry of Object.values(AssetManifest)) {
      this.generateFallbackTexture(entry);
    }

    this.showLoadingScreen();

    await loadDisplayFont();
    if (!isSceneAlive(this)) return;
    createFxTextures(this);

    // Load sprite config and restore custom textures from appropriate source
    try {
      const spriteStore = useSpriteStore.getState();
      await spriteStore.loadConfig();

      // Load settings to determine data source
      await useSettingsStore.getState().loadFromStorage();
      const dataSource = useSettingsStore.getState().dataSource;

      const gift = useGiftStore.getState().active;
      let missing: number;
      if (gift) {
        // The match looks the way the maker of the gift meant it to
        missing = await loadGiftFaces(this, gift);
      } else if (dataSource === 'local') {
        missing = await restoreLocalTextures(this);
        console.log('[BootScene] Custom textures loaded from local-data/');
      } else {
        // Read again: loadConfig() replaced the config held by the snapshot above
        missing = await restoreCacheTextures(this, useSpriteStore.getState().config);
        console.log('[BootScene] Custom textures restored from IndexedDB');
      }
      useSpriteStore.setState({ missingImages: missing });
    } catch (err) {
      console.warn('[BootScene] Failed to restore custom textures:', err);
    }

    // Load background settings
    try {
      await useBackgroundStore.getState().loadFromStorage();
      console.log('[BootScene] Background settings loaded');
    } catch (err) {
      console.warn('[BootScene] Failed to load background settings:', err);
    }

    // The player may have left or restarted while the textures were loading
    if (!isSceneAlive(this)) return;

    // Transition to GameScene
    this.scene.start('GameScene');
  }

  /** Kitty and Doggo hopping at both ends of the thread. Usually seen for a moment only. */
  private showLoadingScreen(): void {
    const stage = stageColors();
    this.cameras.main.setBackgroundColor(stage.background);

    const x = GAME_WIDTH / 2;
    const y = GAME_HEIGHT / 2;

    this.add
      .line(0, 0, x - 90, y, x + 90, y, COLOR.threadLight)
      .setOrigin(0)
      .setLineWidth(3);

    ['kitty', 'doggo'].forEach((key, i) => {
      const sprite = this.add.sprite(x + (i === 0 ? -90 : 90), y, key);
      fitSprite(sprite, 80, 80);
      this.tweens.add({
        targets: sprite,
        y: y - 18,
        duration: 320,
        delay: i * 160,
        yoyo: true,
        repeat: -1,
        ease: 'Quad.easeOut',
      });
    });

    this.add
      .text(x, y + 80, 'Đang buộc dây tơ hồng…', {
        fontFamily: FONT_DISPLAY,
        fontSize: '24px',
        fontStyle: '700',
        color: stage.text,
        resolution: 2,
      })
      .setOrigin(0.5);
  }

  private generateFallbackTexture(entry: AssetEntry): void {
    if (this.textures.exists(entry.key)) return;

    const width = entry.width * TEXTURE_SCALE;
    const height = entry.height * TEXTURE_SCALE;
    const graphics = this.add.graphics();
    graphics.fillStyle(entry.color, 1);

    switch (entry.type) {
      case 'circle':
        graphics.fillCircle(width / 2, height / 2, width / 2);
        break;
      case 'rectangle':
        graphics.fillRect(0, 0, width, height);
        break;
      case 'triangle':
        graphics.fillTriangle(width / 2, 0, 0, height, width, height);
        break;
    }

    graphics.generateTexture(entry.key, width, height);
    graphics.destroy();
  }
}
