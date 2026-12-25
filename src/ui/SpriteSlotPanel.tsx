/**
 * SpriteSlotPanel — action-based sprite grid for one entity.
 * Shows how many of the 6 actions have an image, then one card per action.
 * Boss entities support multiple levels with add/remove.
 */

import { useState } from 'react';
import { useSpriteStore } from '../game/state/spriteStore';
import { ACTION_STATES, ACTION_LABELS, ACTION_ICONS } from '../game/state/spriteTypes';
import type { EntityId, ActionState } from '../game/state/spriteTypes';
import { ActionSlotCard } from './SpriteListItem';
import { useThumbnailUrl } from './useThumbnailUrl';

interface SpriteSlotPanelProps {
  entityId: EntityId;
  /** Stands in for the character until it has an idle image */
  defaultPicture: string;
}

export function SpriteSlotPanel({ entityId, defaultPicture }: SpriteSlotPanelProps) {
  const levels = useSpriteStore((s) => s.config.slots[entityId].levels);
  const addBossLevel = useSpriteStore((s) => s.addBossLevel);
  const removeBossLevel = useSpriteStore((s) => s.removeBossLevel);
  const setActionImage = useSpriteStore((s) => s.setActionImage);
  const removeActionImage = useSpriteStore((s) => s.removeActionImage);
  const clearLevel = useSpriteStore((s) => s.clearLevel);
  const loadingSlot = useSpriteStore((s) => s.loadingSlot);

  const isBoss = entityId === 'boss';
  const [activeLevelIndex, setActiveLevelIndex] = useState(0);
  // Deleting several images at once takes a second click on the same button
  const [confirming, setConfirming] = useState<'clear' | 'remove-level' | null>(null);

  // Clamp active level index
  const safeIndex = Math.min(activeLevelIndex, levels.length - 1);
  if (safeIndex !== activeLevelIndex) setActiveLevelIndex(safeIndex);

  const currentLevel = levels[safeIndex];
  const imageCount = Object.keys(currentLevel.actions).length;
  const idleImage = currentLevel.actions.idle ?? null;
  const previewUrl = useThumbnailUrl(idleImage?.id ?? null);

  const handleUpload = async (action: ActionState, file: File) => {
    await setActionImage(entityId, safeIndex, action, file);
  };

  const handleRemove = async (action: ActionState) => {
    await removeActionImage(entityId, safeIndex, action);
  };

  const handleClearLevel = () => {
    if (confirming !== 'clear') {
      setConfirming('clear');
      return;
    }
    setConfirming(null);
    clearLevel(entityId, safeIndex);
  };

  const handleSelectLevel = (idx: number) => {
    setConfirming(null);
    setActiveLevelIndex(idx);
  };

  const handleAddLevel = () => {
    addBossLevel();
    handleSelectLevel(levels.length); // will be new last index
  };

  const handleRemoveLevel = () => {
    if (imageCount > 0 && confirming !== 'remove-level') {
      setConfirming('remove-level');
      return;
    }
    removeBossLevel(safeIndex);
    handleSelectLevel(Math.max(0, safeIndex - 1));
  };

  const dangerButton = (isConfirming: boolean) =>
    `min-h-11 px-3 rounded-full text-sm font-semibold flex items-center gap-1.5 transition-colors ${
      isConfirming
        ? 'bg-red-600 text-white hover:bg-red-700'
        : 'text-ink/80 hover:bg-red-50 hover:text-red-600'
    }`;

  return (
    <div className="space-y-4">
      {isBoss && (
        <div className="flex items-center gap-2 flex-wrap">
          {levels.map((level, idx) => {
            const isActive = idx === safeIndex;
            const count = Object.keys(level.actions).length;
            return (
              <button
                key={idx}
                onClick={() => handleSelectLevel(idx)}
                aria-pressed={isActive}
                className={`min-h-11 px-4 rounded-full border text-sm font-bold transition-colors ${
                  isActive
                    ? 'border-thread bg-thread text-white'
                    : 'border-ink/15 bg-white text-ink/80 hover:bg-white'
                }`}
              >
                Level {idx + 1}
                {count > 0 && (
                  <span className="ml-2 font-semibold tabular-nums">
                    {count}/{ACTION_STATES.length}
                  </span>
                )}
              </button>
            );
          })}
          <button
            onClick={handleAddLevel}
            className="min-h-11 pl-3 pr-4 rounded-full border border-dashed border-ink/40 text-sm font-bold text-ink/80 hover:border-thread hover:text-thread transition-colors flex items-center gap-1"
          >
            <span className="material-icons-round text-lg">add</span>
            Thêm level
          </button>
        </div>
      )}

      {/* Character summary */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 well p-3">
        <div className="w-16 h-16 shrink-0 rounded-lg bg-white flex items-center justify-center overflow-hidden">
          <img
            src={previewUrl ?? defaultPicture}
            alt=""
            className="w-full h-full object-contain p-1"
          />
        </div>
        <div className="flex-1 min-w-48">
          <p className="text-sm font-bold text-ink">
            {imageCount === 0
              ? 'Chưa có ảnh riêng'
              : `Đã có ảnh cho ${imageCount}/${ACTION_STATES.length} hành động`}
          </p>
          <p className="text-xs text-ink/80 mt-0.5">
            {idleImage
              ? 'Hành động chưa có ảnh sẽ dùng ảnh Đứng yên.'
              : 'Thêm ảnh Đứng yên trước, các hành động khác sẽ dùng tạm ảnh đó.'}
          </p>
          <p className="text-xs text-ink/70 mt-0.5">
            PNG, JPG, WebP hoặc GIF, tối đa 5MB. Đẹp nhất là PNG nền trong suốt.
          </p>
        </div>
        {(imageCount > 0 || (isBoss && levels.length > 1)) && (
          <div className="flex flex-wrap gap-1">
            {imageCount > 0 && (
              <button onClick={handleClearLevel} className={dangerButton(confirming === 'clear')}>
                <span className="material-icons-round text-lg">delete_sweep</span>
                {confirming === 'clear' ? `Bấm lại để xóa ${imageCount} ảnh` : 'Xóa hết ảnh'}
              </button>
            )}
            {isBoss && levels.length > 1 && (
              <button
                onClick={handleRemoveLevel}
                className={dangerButton(confirming === 'remove-level')}
              >
                <span className="material-icons-round text-lg">delete</span>
                {confirming === 'remove-level'
                  ? `Bấm lại để xóa Level ${safeIndex + 1}`
                  : `Xóa Level ${safeIndex + 1}`}
              </button>
            )}
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
        {ACTION_STATES.map((action) => (
          <ActionSlotCard
            key={`${safeIndex}-${action}`}
            label={ACTION_LABELS[action]}
            icon={ACTION_ICONS[action]}
            image={currentLevel.actions[action] ?? null}
            usesIdleImage={idleImage !== null}
            isLoading={loadingSlot === `${entityId}-${safeIndex}-${action}`}
            onUpload={(file) => handleUpload(action, file)}
            onRemove={() => handleRemove(action)}
          />
        ))}
      </div>
    </div>
  );
}
