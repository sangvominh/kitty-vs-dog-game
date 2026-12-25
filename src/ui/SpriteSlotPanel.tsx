/**
 * SpriteSlotPanel — the uploaded images of one entity.
 * On top the ordered list of levels, which can be extended, reordered and shortened;
 * below it one card per action for the selected level.
 */

import { useRef, useState } from 'react';
import { useSpriteStore } from '../game/state/spriteStore';
import {
  ACTION_LABELS,
  ACTION_ICONS,
  ENTITY_ACTIONS,
  WAVES_PER_ENEMY_LEVEL,
} from '../game/state/spriteTypes';
import type { EntityId, ActionState } from '../game/state/spriteTypes';
import { ActionSlotCard } from './SpriteListItem';
import { useThumbnailUrl } from './useThumbnailUrl';

const PROGRESSION_HINT: Record<EntityId, string> = {
  kitty: 'Lên cấp là Kitty đổi sang bộ ảnh kế tiếp.',
  doggo: 'Lên cấp là Doggo đổi sang bộ ảnh kế tiếp.',
  bill: `Cứ ${WAVES_PER_ENEMY_LEVEL} đợt, Hóa Đơn đổi sang ảnh kế tiếp.`,
  deadline: `Cứ ${WAVES_PER_ENEMY_LEVEL} đợt, Deadline đổi sang ảnh kế tiếp.`,
  boss: 'Mỗi Boss mới trong trận dùng bộ ảnh kế tiếp.',
};

/** When in a match this level is shown. The last one has no end. */
function levelLabel(entityId: EntityId, index: number, isLast: boolean): string {
  if (entityId === 'bill' || entityId === 'deadline') {
    const first = index * WAVES_PER_ENEMY_LEVEL + 1;
    return isLast ? `Đợt ${first}+` : `Đợt ${first}–${first + WAVES_PER_ENEMY_LEVEL - 1}`;
  }
  return `${entityId === 'boss' ? 'Boss' : 'Cấp'} ${index + 1}${isLast ? '+' : ''}`;
}

interface LevelTabProps {
  label: string;
  imageId: string | null;
  isActive: boolean;
  isDropTarget: boolean;
  onSelect: () => void;
  onDragStart: () => void;
  onDragOver: () => void;
  onDragEnd: () => void;
  onDrop: () => void;
}

function LevelTab({
  label,
  imageId,
  isActive,
  isDropTarget,
  onSelect,
  onDragStart,
  onDragOver,
  onDragEnd,
  onDrop,
}: LevelTabProps) {
  const thumbnailUrl = useThumbnailUrl(imageId);
  return (
    <button
      draggable
      onClick={onSelect}
      onDragStart={(e) => {
        e.dataTransfer.effectAllowed = 'move';
        // Firefox only starts a drag that carries data
        e.dataTransfer.setData('text/plain', label);
        onDragStart();
      }}
      onDragOver={(e) => {
        e.preventDefault();
        onDragOver();
      }}
      onDrop={(e) => {
        e.preventDefault();
        onDrop();
      }}
      onDragEnd={onDragEnd}
      aria-pressed={isActive}
      className={`flex min-h-11 items-center gap-2 rounded-xl border-2 px-3 py-1 text-sm font-bold transition-colors ${
        isActive ? 'border-thread bg-thread text-white' : 'border-ink/15 bg-white text-ink/80'
      } ${isDropTarget ? 'outline-3 outline-offset-2 outline-thread' : ''}`}
    >
      {thumbnailUrl && (
        <img
          src={thumbnailUrl}
          alt=""
          draggable={false}
          className="size-9 rounded-md bg-white object-contain"
        />
      )}
      {label}
    </button>
  );
}

interface SpriteSlotPanelProps {
  entityId: EntityId;
  /** Stands in for the character until it has an idle image */
  defaultPicture: string;
}

export function SpriteSlotPanel({ entityId, defaultPicture }: SpriteSlotPanelProps) {
  const levels = useSpriteStore((s) => s.config.slots[entityId].levels);
  const addIdleImages = useSpriteStore((s) => s.addIdleImages);
  const addLevel = useSpriteStore((s) => s.addLevel);
  const removeLevel = useSpriteStore((s) => s.removeLevel);
  const moveLevel = useSpriteStore((s) => s.moveLevel);
  const setActionImage = useSpriteStore((s) => s.setActionImage);
  const removeActionImage = useSpriteStore((s) => s.removeActionImage);
  const clearLevel = useSpriteStore((s) => s.clearLevel);
  const loadingSlot = useSpriteStore((s) => s.loadingSlot);

  const actions = ENTITY_ACTIONS[entityId];
  const bulkInputRef = useRef<HTMLInputElement>(null);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dropIndex, setDropIndex] = useState<number | null>(null);
  const [activeLevelIndex, setActiveLevelIndex] = useState(0);
  // Deleting several images at once takes a second click on the same button
  const [confirming, setConfirming] = useState<'clear' | 'remove-level' | null>(null);

  // Clamp active level index
  const safeIndex = Math.min(activeLevelIndex, levels.length - 1);
  if (safeIndex !== activeLevelIndex) setActiveLevelIndex(safeIndex);

  const currentLevel = levels[safeIndex];
  const imageCount = actions.filter((action) => currentLevel.actions[action]).length;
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
    addLevel(entityId);
    handleSelectLevel(levels.length); // will be new last index
  };

  const handleMoveLevel = (from: number, to: number) => {
    moveLevel(entityId, from, to);
    handleSelectLevel(to);
  };

  const handleBulkUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    addIdleImages(entityId, files);
  };

  const handleRemoveLevel = () => {
    if (imageCount > 0 && confirming !== 'remove-level') {
      setConfirming('remove-level');
      return;
    }
    removeLevel(entityId, safeIndex);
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
      <div>
        <ol className="flex flex-wrap items-stretch gap-2">
          {levels.map((level, idx) => (
            <li key={idx}>
              <LevelTab
                label={levelLabel(entityId, idx, idx === levels.length - 1)}
                imageId={level.actions.idle?.id ?? null}
                isActive={idx === safeIndex}
                isDropTarget={dropIndex === idx && dragIndex !== idx}
                onSelect={() => handleSelectLevel(idx)}
                onDragStart={() => setDragIndex(idx)}
                onDragOver={() => dragIndex !== null && setDropIndex(idx)}
                onDragEnd={() => {
                  setDragIndex(null);
                  setDropIndex(null);
                }}
                onDrop={() => dragIndex !== null && handleMoveLevel(dragIndex, idx)}
              />
            </li>
          ))}
          <li className="flex">
            <button
              onClick={handleAddLevel}
              className="min-h-11 pl-3 pr-4 rounded-xl border-2 border-dashed border-ink/40 text-sm font-bold text-ink/80 hover:border-thread hover:text-thread transition-colors flex items-center gap-1"
            >
              <span className="material-icons-round text-lg">add</span>
              Thêm
            </button>
          </li>
        </ol>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <input
            ref={bulkInputRef}
            type="file"
            multiple
            accept="image/png,image/jpeg,image/webp,image/gif"
            onChange={handleBulkUpload}
            className="hidden"
          />
          <button onClick={() => bulkInputRef.current?.click()} className="btn">
            <span className="material-icons-round text-lg">add_photo_alternate</span>
            Thêm nhiều ảnh
          </button>
          {levels.length > 1 && (
            <>
              <button
                onClick={() => handleMoveLevel(safeIndex, safeIndex - 1)}
                disabled={safeIndex === 0}
                aria-label="Chuyển lên trước"
                title="Chuyển lên trước"
                className="btn btn-icon"
              >
                <span className="material-icons-round">chevron_left</span>
              </button>
              <button
                onClick={() => handleMoveLevel(safeIndex, safeIndex + 1)}
                disabled={safeIndex === levels.length - 1}
                aria-label="Chuyển ra sau"
                title="Chuyển ra sau"
                className="btn btn-icon"
              >
                <span className="material-icons-round">chevron_right</span>
              </button>
            </>
          )}
          <p className="min-w-48 flex-1 text-xs text-ink/80">{PROGRESSION_HINT[entityId]}</p>
        </div>
      </div>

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
              : `Đã có ảnh cho ${imageCount}/${actions.length} hành động`}
          </p>
          <p className="text-xs text-ink/80 mt-0.5">
            {actions.length === 1
              ? 'Mỗi đợt chỉ cần một ảnh.'
              : idleImage
                ? 'Hành động chưa có ảnh sẽ dùng ảnh Đứng yên.'
                : 'Thêm ảnh Đứng yên trước, các hành động khác sẽ dùng tạm ảnh đó.'}
          </p>
          <p className="text-xs text-ink/70 mt-0.5">
            PNG, JPG, WebP hoặc GIF, tối đa 5MB. Đẹp nhất là PNG nền trong suốt.
          </p>
        </div>
        {(imageCount > 0 || levels.length > 1) && (
          <div className="flex flex-wrap gap-1">
            {imageCount > 0 && (
              <button onClick={handleClearLevel} className={dangerButton(confirming === 'clear')}>
                <span className="material-icons-round text-lg">delete_sweep</span>
                {confirming === 'clear' ? `Bấm lại để xóa ${imageCount} ảnh` : 'Xóa hết ảnh'}
              </button>
            )}
            {levels.length > 1 && (
              <button
                onClick={handleRemoveLevel}
                className={dangerButton(confirming === 'remove-level')}
              >
                <span className="material-icons-round text-lg">delete</span>
                {confirming === 'remove-level' ? 'Bấm lại để xóa mục này' : 'Xóa mục này'}
              </button>
            )}
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
        {actions.map((action) => (
          <ActionSlotCard
            key={`${safeIndex}-${action}`}
            label={actions.length === 1 ? 'Hình dạng' : ACTION_LABELS[action]}
            icon={actions.length === 1 ? 'image' : ACTION_ICONS[action]}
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
