/**
 * Zustand store for sprite configuration.
 * Bridges React UI ↔ Phaser game for action-based custom sprite management.
 * Supports both cache (IndexedDB) and local-data sources.
 */

import { create } from 'zustand';
import type { EntityId, ActionState, SpriteConfig, ActionImage } from './spriteTypes';
import { createEmptySpriteConfig, createEmptyLevel } from './spriteTypes';
import { validateImageFile, decodeImageDimensions } from '../../lib/imageValidator';
import {
  saveConfig,
  loadConfig as loadConfigFromDB,
  saveImageBlob,
  deleteImageBlob,
  loadImageBlob,
} from '../../lib/spriteStorage';

export interface SpriteStoreState {
  // Config data (persisted to IndexedDB)
  config: SpriteConfig;

  // Runtime state
  isLoaded: boolean;
  loadingSlot: string | null; // "entityId-levelIndex-action"
  errorMessage: string | null;
  /** Images that could not be loaded for the current match; default art stands in for them */
  missingImages: number;

  // Actions — config
  loadConfig: () => Promise<void>;
  setActionImage: (
    entityId: EntityId,
    levelIndex: number,
    action: ActionState,
    file: File,
  ) => Promise<void>;
  removeActionImage: (entityId: EntityId, levelIndex: number, action: ActionState) => Promise<void>;
  clearLevel: (entityId: EntityId, levelIndex: number) => Promise<void>;

  // Actions — levels
  /** Upload several images at once: each becomes the idle image of the next empty level */
  addIdleImages: (entityId: EntityId, files: File[]) => Promise<void>;
  addLevel: (entityId: EntityId) => Promise<void>;
  removeLevel: (entityId: EntityId, levelIndex: number) => Promise<void>;
  moveLevel: (entityId: EntityId, from: number, to: number) => Promise<void>;
  resetAll: () => Promise<void>;

  // Queries
  getImageBlob: (imageId: string) => Promise<Blob | null>;
}

/** Generate a short unique ID */
function nanoid(size: number = 8): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let id = '';
  const values = crypto.getRandomValues(new Uint8Array(size));
  for (let i = 0; i < size; i++) {
    id += chars[values[i] % chars.length];
  }
  return id;
}

export const useSpriteStore = create<SpriteStoreState>((set, get) => ({
  config: createEmptySpriteConfig(),
  isLoaded: false,
  loadingSlot: null,
  errorMessage: null,
  missingImages: 0,

  loadConfig: async () => {
    try {
      const saved = await loadConfigFromDB();
      if (saved && saved.version === 2) {
        // Configs saved before Bill and Deadline had slots lack those two
        const slots = { ...createEmptySpriteConfig().slots, ...saved.slots };
        set({ config: { ...saved, slots }, isLoaded: true, errorMessage: null });
      } else {
        // Version mismatch or no data — start fresh
        const fresh = createEmptySpriteConfig();
        set({ config: fresh, isLoaded: true, errorMessage: null });
      }
    } catch (err) {
      console.error('[spriteStore] Failed to load config:', err);
      set({
        config: createEmptySpriteConfig(),
        isLoaded: true,
        errorMessage: 'Không tải được cấu hình sprite',
      });
    }
  },

  setActionImage: async (entityId, levelIndex, action, file) => {
    const validation = validateImageFile(file);
    if (!validation.valid) {
      set({ errorMessage: validation.error ?? 'File không hợp lệ' });
      return;
    }

    const slotKey = `${entityId}-${levelIndex}-${action}`;
    set({ loadingSlot: slotKey, errorMessage: null });

    try {
      const dims = await decodeImageDimensions(file);
      const imageId = `${entityId}-${levelIndex}-${action}-${nanoid(6)}`;

      // Store blob
      const blob = new Blob([await file.arrayBuffer()], { type: file.type });
      await saveImageBlob(imageId, blob);

      const actionImage: ActionImage = {
        id: imageId,
        fileName: file.name,
        mimeType: file.type,
        fileSize: file.size,
        width: dims.width,
        height: dims.height,
        blobKey: `blob:${imageId}`,
        createdAt: Date.now(),
      };

      // Delete old blob if replacing
      const config = structuredClone(get().config);
      const oldImage = config.slots[entityId].levels[levelIndex]?.actions[action];
      if (oldImage) {
        await deleteImageBlob(oldImage.id).catch(() => {});
      }

      // Ensure level exists
      while (config.slots[entityId].levels.length <= levelIndex) {
        config.slots[entityId].levels.push(createEmptyLevel());
      }

      config.slots[entityId].levels[levelIndex].actions[action] = actionImage;
      config.lastModified = Date.now();

      await saveConfig(config);
      set({ config, loadingSlot: null, errorMessage: null });
    } catch (err) {
      console.error('[spriteStore] Failed to set action image:', err);
      set({
        loadingSlot: null,
        errorMessage: err instanceof Error ? err.message : 'Tải ảnh thất bại',
      });
    }
  },

  removeActionImage: async (entityId, levelIndex, action) => {
    try {
      const config = structuredClone(get().config);
      const level = config.slots[entityId].levels[levelIndex];
      if (!level) return;

      const image = level.actions[action];
      if (image) {
        await deleteImageBlob(image.id);
        delete level.actions[action];
        config.lastModified = Date.now();
        await saveConfig(config);
        set({ config, errorMessage: null });
      }
    } catch (err) {
      console.error('[spriteStore] Failed to remove action image:', err);
      set({ errorMessage: 'Xóa ảnh thất bại' });
    }
  },

  clearLevel: async (entityId, levelIndex) => {
    try {
      const config = structuredClone(get().config);
      const level = config.slots[entityId].levels[levelIndex];
      if (!level) return;

      for (const img of Object.values(level.actions)) {
        if (img) await deleteImageBlob(img.id);
      }

      level.actions = {};
      config.lastModified = Date.now();
      await saveConfig(config);
      set({ config, errorMessage: null });
    } catch (err) {
      console.error('[spriteStore] Failed to clear level:', err);
      set({ errorMessage: 'Xóa ảnh của cấp này thất bại' });
    }
  },

  addIdleImages: async (entityId, files) => {
    const errors: string[] = [];
    // Levels without any image are filled first, so the initial empty level is not skipped
    let levelIndex = 0;
    for (const file of files) {
      const { levels } = get().config.slots[entityId];
      while (levels[levelIndex] && Object.keys(levels[levelIndex].actions).length > 0) levelIndex++;
      await get().setActionImage(entityId, levelIndex, 'idle', file);
      const { errorMessage } = get();
      if (errorMessage) errors.push(`${file.name}: ${errorMessage}`);
    }
    if (errors.length > 0) set({ errorMessage: errors.join(' ') });
  },

  addLevel: async (entityId) => {
    const config = structuredClone(get().config);
    config.slots[entityId].levels.push(createEmptyLevel());
    set({ config });
    await saveConfig(config).catch(console.warn);
  },

  removeLevel: async (entityId, levelIndex) => {
    try {
      const config = structuredClone(get().config);
      const levels = config.slots[entityId].levels;
      if (levels.length <= 1) return; // keep at least 1 level

      const [removed] = levels.splice(levelIndex, 1);
      for (const img of Object.values(removed?.actions ?? {})) {
        await deleteImageBlob(img.id);
      }
      await saveConfig(config);
      set({ config, errorMessage: null });
    } catch (err) {
      console.error('[spriteStore] Failed to remove level:', err);
      set({ errorMessage: 'Xóa cấp thất bại' });
    }
  },

  moveLevel: async (entityId, from, to) => {
    const config = structuredClone(get().config);
    const { levels } = config.slots[entityId];
    if (from === to || !levels[from] || !levels[to]) return;
    levels.splice(to, 0, ...levels.splice(from, 1));
    set({ config });
    await saveConfig(config).catch(console.warn);
  },

  resetAll: async () => {
    const { slots } = get().config;
    const fresh = createEmptySpriteConfig();
    set({ config: fresh, errorMessage: null, missingImages: 0 });
    await saveConfig(fresh);
    for (const { levels } of Object.values(slots)) {
      for (const { actions } of levels) {
        for (const img of Object.values(actions)) await deleteImageBlob(img.id);
      }
    }
  },

  getImageBlob: async (imageId) => {
    return loadImageBlob(imageId);
  },
}));
