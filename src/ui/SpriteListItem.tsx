/**
 * ActionSlotCard — renders a single action-state slot card.
 * The picture area is the upload target (click or drop); uploaded images get
 * replace and remove buttons underneath.
 */

import { useState, useRef } from 'react';
import { useThumbnailUrl } from './useThumbnailUrl';
import type { ActionImage } from '../game/state/spriteTypes';

interface ActionSlotCardProps {
  label: string;
  icon: string;
  image: ActionImage | null;
  /** The game shows the idle image for this action until it has its own */
  usesIdleImage: boolean;
  isLoading: boolean;
  onUpload: (file: File) => void;
  onRemove: () => void;
}

export function ActionSlotCard({
  label,
  icon,
  image,
  usesIdleImage,
  isLoading,
  onUpload,
  onRemove,
}: ActionSlotCardProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const thumbnailUrl = useThumbnailUrl(image?.id ?? null);
  const [isDragOver, setIsDragOver] = useState(false);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) onUpload(file);
    e.target.value = '';
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) onUpload(file);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
    setIsDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setIsDragOver(false);
  };

  const triggerUpload = () => fileInputRef.current?.click();

  return (
    <div
      onDrop={handleDrop}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      className={`relative flex flex-col overflow-hidden rounded-xl border-2 transition-colors ${
        isDragOver
          ? 'border-thread bg-thread/10'
          : image
            ? 'border-ink/15 bg-white'
            : 'border-dashed border-ink/40 bg-white hover:border-thread hover:bg-white'
      }`}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif"
        onChange={handleFileChange}
        className="hidden"
      />

      {isLoading && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-white">
          <span className="material-icons-round animate-spin text-2xl text-thread">sync</span>
        </div>
      )}

      {image ? (
        <>
          <div className="flex h-28 items-center justify-center p-2 sm:h-32">
            {thumbnailUrl && (
              <img
                src={thumbnailUrl}
                alt={`Ảnh ${label}`}
                className="h-full w-full object-contain"
                draggable={false}
              />
            )}
          </div>
          <p className="px-3 text-center text-sm font-bold text-ink">{label}</p>
          <div className="mt-2 flex border-t border-ink/15">
            <button
              type="button"
              onClick={triggerUpload}
              aria-label={`Đổi ảnh ${label}`}
              className="flex min-h-11 flex-1 items-center justify-center gap-1 text-sm font-semibold text-ink/80 transition-colors hover:bg-cream-dark hover:text-ink"
            >
              <span className="material-icons-round text-lg">edit</span>
              Đổi
            </button>
            <button
              type="button"
              onClick={onRemove}
              aria-label={`Xóa ảnh ${label}`}
              className="flex min-h-11 flex-1 items-center justify-center gap-1 border-l border-ink/15 text-sm font-semibold text-ink/80 transition-colors hover:bg-red-50 hover:text-red-600"
            >
              <span className="material-icons-round text-lg">delete</span>
              Xóa
            </button>
          </div>
        </>
      ) : (
        <button
          type="button"
          onClick={triggerUpload}
          aria-label={`Thêm ảnh ${label}`}
          className="flex min-h-40 flex-1 flex-col items-center justify-center p-3 text-center"
        >
          <span className="material-icons-round mb-2 text-4xl text-ink/50">{icon}</span>
          <span className="text-sm font-bold text-ink">{label}</span>
          <span className="mt-0.5 text-xs text-ink/70">
            {usesIdleImage ? 'Dùng ảnh Đứng yên' : 'Dùng hình mặc định'}
          </span>
          <span className="mt-2 flex items-center gap-1 text-sm font-semibold text-thread">
            <span className="material-icons-round text-lg">add_photo_alternate</span>
            Thêm ảnh
          </span>
        </button>
      )}
    </div>
  );
}
