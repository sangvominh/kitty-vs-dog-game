/**
 * BackgroundPicker — UI panel for selecting preset backgrounds or uploading custom.
 * Rendered as a tab inside CustomizeOverlay. Each preset shows a small picture of
 * the scene that BackgroundRenderer draws in the match.
 */

import { useRef } from 'react';
import type { ReactNode } from 'react';
import { useBackgroundStore, PRESET_BACKGROUNDS } from '../game/state/backgroundStore';
import type { PresetBackgroundId } from '../game/state/backgroundStore';

/** Sky gradients, same stops as BackgroundRenderer */
const PREVIEW_GRADIENT: Record<PresetBackgroundId, string> = {
  'sunny-meadow': 'linear-gradient(#8fd6ff, #dff5ff 70%)',
  'night-sky': 'linear-gradient(#0b0e2a, #151040 35%, #1a0a3e 65%, #0d0d1a)',
  'sunset-city':
    'linear-gradient(#1a0533, #4a1942 20%, #c0392b 45%, #e67e22 60%, #f39c12 75%, #1a1a2e)',
  sakura: 'linear-gradient(#1a0a1e, #2d132c 30%, #3d1f3d 60%, #1a0a1e)',
  'neon-grid': 'linear-gradient(#0a0015, #150030 40%, #1a0040 70%, #0a0015)',
  'deep-ocean': 'linear-gradient(#001030, #001845 30%, #002060 60%, #000a20)',
};

/** Fixed [x, y, radius] spots on the 160×90 preview, reused as stars, petals and bubbles */
const SPOTS = [
  [12, 14, 1.2],
  [28, 38, 0.8],
  [41, 10, 0.9],
  [55, 27, 1.4],
  [70, 52, 0.8],
  [83, 16, 1],
  [97, 36, 0.8],
  [110, 9, 1.3],
  [124, 47, 1],
  [137, 22, 0.8],
  [150, 35, 1.2],
  [18, 63, 0.9],
  [48, 72, 1.1],
  [104, 68, 0.9],
  [143, 74, 1],
];

const PREVIEW_ART: Record<PresetBackgroundId, ReactNode> = {
  'sunny-meadow': (
    <>
      <circle cx="26" cy="22" r="10" fill="#ffd23f" />
      <path d="M96 34a8 8 0 0 1 3-15 12 12 0 0 1 23-3 10 10 0 0 1 14 18z" fill="#fff" />
      <path d="M0 58Q40 34 84 54T160 48V90H0z" fill="#a5dd8b" />
      <path d="M0 74Q50 54 100 70T160 66V90H0z" fill="#6cc36a" />
      <circle cx="40" cy="78" r="2.5" fill="#ffb3d1" />
      <circle cx="112" cy="80" r="2.5" fill="#fff8ea" />
    </>
  ),
  'night-sky': (
    <>
      <circle cx="45" cy="40" r="30" fill="#6c3483" opacity="0.25" />
      <circle cx="115" cy="55" r="34" fill="#2e86c1" opacity="0.18" />
      {SPOTS.map(([x, y, r]) => (
        <circle key={x} cx={x} cy={y} r={r} fill="#fff" />
      ))}
    </>
  ),
  'sunset-city': (
    <>
      <circle cx="80" cy="56" r="20" fill="#f39c12" opacity="0.4" />
      <circle cx="80" cy="56" r="13" fill="#ffeaa7" opacity="0.9" />
      <path
        d="M0 90V62h14v-8h12v14h10V50h14v20h12v-9h16v12h12V56h12v10h14V46h12v22h12v-9h14v7h16v24z"
        fill="#0a0a1a"
      />
    </>
  ),
  sakura: (
    <>
      <path
        d="M160 8C130 12 118 24 92 22M128 14c-6 10-14 12-20 20"
        stroke="#6d3a5f"
        strokeWidth="3"
        fill="none"
        strokeLinecap="round"
      />
      {SPOTS.map(([x, y, r], i) => (
        <ellipse
          key={x}
          cx={x}
          cy={y}
          rx={r * 3}
          ry={r * 1.7}
          fill={i % 2 ? '#ff69b4' : '#ffb6c1'}
          transform={`rotate(${i * 37} ${x} ${y})`}
        />
      ))}
    </>
  ),
  'neon-grid': (
    <>
      <circle cx="80" cy="44" r="20" fill="#ff00ff" opacity="0.25" />
      <circle cx="80" cy="44" r="14" fill="#ff6ec7" opacity="0.8" />
      <rect y="50" width="160" height="40" fill="#12002a" />
      <path
        d="M0 50h160M0 55h160M0 63h160M0 75h160M80 50v40M66 50 40 90M94 50l26 40M50 50-4 90M110 50l54 40M34 50-50 90M126 50l84 40"
        stroke="#c04bdb"
        strokeWidth="1"
        fill="none"
      />
    </>
  ),
  'deep-ocean': (
    <>
      <path d="M30 0h16L28 90H-6zM84 0h14l18 90H78z" fill="#74b9ff" opacity="0.12" />
      {SPOTS.map(([x, y, r]) => (
        <circle key={x} cx={x} cy={y} r={r * 2.4} fill="none" stroke="#74b9ff" opacity="0.7" />
      ))}
      <path
        d="M22 90c-6-10 6-14 0-26M32 90c-5-8 5-10 0-18M134 90c-6-10 6-16 0-30M146 90c-5-8 5-10 0-18"
        stroke="#00b894"
        strokeWidth="3"
        fill="none"
        strokeLinecap="round"
      />
    </>
  ),
};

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
            <svg
              viewBox="0 0 160 90"
              preserveAspectRatio="xMidYMid slice"
              aria-hidden="true"
              className="block h-full w-full"
              style={{ background: PREVIEW_GRADIENT[preset.id] }}
            >
              {PREVIEW_ART[preset.id]}
            </svg>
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
