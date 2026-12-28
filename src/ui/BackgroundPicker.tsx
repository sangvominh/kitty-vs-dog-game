/**
 * BackgroundPicker — UI panel for selecting preset backgrounds or uploading custom.
 * Rendered as a tab inside CustomizeOverlay. Each preset shows a small picture of
 * the scene that BackgroundRenderer draws in the match.
 */

import { useRef } from 'react';
import type { ReactNode } from 'react';
import { useBackgroundStore, PRESET_BACKGROUNDS } from '../game/state/backgroundStore';
import { BackgroundPreview } from './BackgroundPreview';

interface BackgroundTileProps {
  name: string;
  description: string;
  isSelected: boolean;
  onClick: () => void;
  children: ReactNode;
}

function BackgroundTile({ name, description, isSelected, onClick, children }: BackgroundTileProps) {
  return (
    <button
      onClick={onClick}
      aria-pressed={isSelected}
      className={`relative flex flex-col overflow-hidden rounded-xl border-2 bg-white text-left transition-colors ${
        isSelected ? 'border-thread ring-2 ring-thread/30' : 'border-ink/15 hover:border-ink/40'
      }`}
    >
      <div className="aspect-video w-full overflow-hidden">{children}</div>
      {isSelected && (
        <span className="material-icons-round absolute top-2 right-2 flex h-7 w-7 items-center justify-center rounded-full bg-thread text-lg text-white">
          check
        </span>
      )}
      <div className="p-3">
        <span className="block text-sm font-bold text-ink">{name}</span>
        <span className="mt-0.5 block text-xs text-ink/80">{description}</span>
      </div>
    </button>
  );
}

export function BackgroundPicker() {
  const selectedBg = useBackgroundStore((s) => s.selectedBg);
  const customBlobUrl = useBackgroundStore((s) => s.customBlobUrl);
  const errorMessage = useBackgroundStore((s) => s.errorMessage);
  const setBackground = useBackgroundStore((s) => s.setBackground);
  const uploadCustom = useBackgroundStore((s) => s.uploadCustom);
  const removeCustom = useBackgroundStore((s) => s.removeCustom);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      await uploadCustom(file);
    }
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const openFilePicker = () => fileInputRef.current?.click();

  return (
    <div className="space-y-4">
      {errorMessage && (
        <div
          role="alert"
          className="flex items-center gap-2 text-sm text-red-700 bg-red-50 px-4 py-2 rounded-xl border border-red-200"
        >
          <span className="material-icons-round text-lg">error_outline</span>
          {errorMessage}
        </div>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 lg:gap-4">
        {PRESET_BACKGROUNDS.map((preset) => (
          <BackgroundTile
            key={preset.id}
            name={preset.name}
            description={preset.description}
            isSelected={selectedBg === preset.id}
            onClick={() => setBackground(preset.id)}
          >
            <BackgroundPreview id={preset.id} />
          </BackgroundTile>
        ))}

        {customBlobUrl ? (
          <BackgroundTile
            name="Ảnh của bạn"
            description="Phông nền bạn đã tải lên"
            isSelected={selectedBg === 'custom'}
            onClick={() => setBackground('custom')}
          >
            <img src={customBlobUrl} alt="" className="h-full w-full object-cover" />
          </BackgroundTile>
        ) : (
          <button
            onClick={openFilePicker}
            className="flex min-h-40 flex-col items-center justify-center rounded-xl border-2 border-dashed border-ink/40 bg-white p-3 text-center transition-colors hover:border-thread hover:bg-white"
          >
            <span className="material-icons-round mb-2 text-4xl text-thread">
              add_photo_alternate
            </span>
            <span className="text-sm font-bold text-ink">Dùng ảnh của bạn</span>
            <span className="mt-0.5 text-xs text-ink/80">PNG, JPG hoặc WebP, tối đa 10MB</span>
          </button>
        )}
      </div>

      {customBlobUrl && (
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={openFilePicker}
            className="min-h-11 px-4 rounded-full border border-ink/15 bg-white text-sm font-semibold text-ink/80 hover:bg-white transition-colors flex items-center gap-2"
          >
            <span className="material-icons-round text-lg">swap_horiz</span>
            Đổi ảnh của bạn
          </button>
          <button
            onClick={removeCustom}
            className="min-h-11 px-4 rounded-full text-sm font-semibold text-ink/80 hover:bg-red-50 hover:text-red-600 transition-colors flex items-center gap-2"
          >
            <span className="material-icons-round text-lg">delete</span>
            Xóa ảnh của bạn
          </button>
        </div>
      )}

      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        onChange={handleFileChange}
        className="hidden"
      />
    </div>
  );
}
