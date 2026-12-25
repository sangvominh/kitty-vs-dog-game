/**
 * CustomizeOverlay — full-screen overlay for sprite and background customization.
 * Tabs: Kitty, Doggo, Hóa Đơn, Deadline, Boss, Phông nền, Cài đặt.
 * Wide screens show the tabs as a sidebar, narrow screens as a labelled bar on top.
 */

import { useEffect, useState } from 'react';
import { SpriteSlotPanel } from './SpriteSlotPanel';
import { BackgroundPicker } from './BackgroundPicker';
import { useSpriteStore } from '../game/state/spriteStore';
import { useGameStore } from '../game/state/gameStore';
import { useSettingsStore } from '../lib/settingsStore';
import { ENTITY_IDS, ENTITY_ACTIONS } from '../game/state/spriteTypes';
import type { EntityId, DataSource } from '../game/state/spriteTypes';

interface CustomizeOverlayProps {
  onClose: () => void;
}

type TabId = EntityId | 'background' | 'settings';

interface TabConfig {
  id: TabId;
  label: string;
  /** Label for the narrow tab bar */
  shortLabel: string;
  /** Character tabs show their picture, the others a Material icon */
  picture?: string;
  icon?: string;
  title: string;
  desc: string;
}

const TABS: TabConfig[] = [
  {
    id: 'kitty',
    label: 'Kitty (P1)',
    shortLabel: 'Kitty',
    picture: '/assets/kitty.svg',
    title: 'Trang phục Kitty',
    desc: 'Mỗi cấp có một bộ ảnh, mỗi hành động một ảnh.',
  },
  {
    id: 'doggo',
    label: 'Doggo (P2)',
    shortLabel: 'Doggo',
    picture: '/assets/doggo.svg',
    title: 'Trang phục Doggo',
    desc: 'Mỗi cấp có một bộ ảnh, mỗi hành động một ảnh.',
  },
  {
    id: 'bill',
    label: 'Hóa Đơn',
    shortLabel: 'Hóa Đơn',
    picture: '/assets/enemy-bill.svg',
    title: 'Hình ảnh Hóa Đơn',
    desc: 'Con quái chậm mà đông.',
  },
  {
    id: 'deadline',
    label: 'Deadline',
    shortLabel: 'Deadline',
    picture: '/assets/enemy-deadline.svg',
    title: 'Hình ảnh Deadline',
    desc: 'Con quái lao rất nhanh.',
  },
  {
    id: 'boss',
    label: 'Boss',
    shortLabel: 'Boss',
    picture: '/assets/enemy-ex-lover.svg',
    title: 'Hình ảnh Boss',
    desc: 'Mỗi lần Boss xuất hiện có thể dùng một bộ ảnh riêng.',
  },
  {
    id: 'background',
    label: 'Phông nền',
    shortLabel: 'Nền',
    icon: 'landscape',
    title: 'Phông nền trận đấu',
    desc: 'Chọn một phông nền có sẵn hoặc dùng ảnh của bạn.',
  },
  {
    id: 'settings',
    label: 'Cài đặt',
    shortLabel: 'Cài đặt',
    icon: 'settings',
    title: 'Nguồn ảnh',
    desc: 'Chọn nơi lưu và đọc ảnh nhân vật.',
  },
];

function DataSourceSettings() {
  const dataSource = useSettingsStore((s) => s.dataSource);
  const setDataSource = useSettingsStore((s) => s.setDataSource);

  const options: { id: DataSource; label: string; desc: string; icon: string }[] = [
    {
      id: 'cache',
      label: 'Bộ nhớ trình duyệt',
      desc: 'Ảnh bạn tải lên được giữ ngay trong trình duyệt này.',
      icon: 'storage',
    },
    {
      id: 'local',
      label: 'Thư mục local-data',
      desc: 'Đọc ảnh từ thư mục local-data/. Bạn tự quản lý các file.',
      icon: 'folder_open',
    },
  ];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {options.map((opt) => {
          const isActive = dataSource === opt.id;
          return (
            <button
              key={opt.id}
              onClick={() => setDataSource(opt.id)}
              aria-pressed={isActive}
              className={`text-left p-5 rounded-xl border-2 transition-all ${
                isActive
                  ? 'border-thread bg-thread/5'
                  : 'border-ink/15 bg-white hover:border-ink/40 hover:bg-cream-dark'
              }`}
            >
              <div className="flex items-center gap-3 mb-2">
                <span
                  className={`material-icons-round text-2xl ${isActive ? 'text-thread' : 'text-ink/50'}`}
                >
                  {opt.icon}
                </span>
                <span className={`font-bold ${isActive ? 'text-thread' : 'text-ink/80'}`}>
                  {opt.label}
                </span>
                {isActive && (
                  <span className="ml-auto material-icons-round text-thread text-xl">
                    check_circle
                  </span>
                )}
              </div>
              <p className="text-sm text-ink/80 leading-relaxed">{opt.desc}</p>
            </button>
          );
        })}
      </div>

      {dataSource === 'local' && (
        <div className="well p-4 flex items-start gap-3">
          <span className="material-icons-round text-ink/70 text-xl mt-0.5">info</span>
          <div className="text-sm text-ink/80 leading-relaxed">
            <strong>Cấu trúc thư mục:</strong> Đặt file{' '}
            <code className="bg-white px-1 rounded">manifest.json</code> vào{' '}
            <code className="bg-white px-1 rounded">local-data/</code> cùng thư mục{' '}
            <code className="bg-white px-1 rounded">sprites/</code>. Xem{' '}
            <code className="bg-white px-1 rounded">local-data/README.md</code> để biết chi tiết.
          </div>
        </div>
      )}
    </div>
  );
}

/** Asks before resetting; "Hủy" holds the initial focus so Enter never deletes by accident. */
function ResetDialog({ onCancel, onConfirm }: { onCancel: () => void; onConfirm: () => void }) {
  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center bg-stage/70 p-4">
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="reset-title"
        aria-describedby="reset-desc"
        className="panel w-full max-w-sm p-6"
      >
        <h2 id="reset-title" className="font-display text-xl font-bold">
          Khôi phục nhân vật mặc định?
        </h2>
        <p id="reset-desc" className="mt-2 text-sm text-ink/80">
          Toàn bộ ảnh của Kitty, Doggo, quái và Boss sẽ bị gỡ. Bạn không thể hoàn tác. Phông nền
          được giữ nguyên.
        </p>
        <div className="mt-6 flex justify-end gap-3">
          <button autoFocus onClick={onCancel} className="btn">
            Hủy
          </button>
          <button onClick={onConfirm} className="btn btn-primary">
            Khôi phục
          </button>
        </div>
      </div>
    </div>
  );
}

export function CustomizeOverlay({ onClose }: CustomizeOverlayProps) {
  const [activeTab, setActiveTab] = useState<TabId>('kitty');
  const [confirmingReset, setConfirmingReset] = useState(false);
  const isLoaded = useSpriteStore((s) => s.isLoaded);
  const errorMessage = useSpriteStore((s) => s.errorMessage);
  const slots = useSpriteStore((s) => s.config.slots);
  // True only when opened from a match; the menu uses the 'customizing' screen instead
  const isMidMatch = useGameStore((s) => s.showCustomize);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      // Keep Escape from also reaching the paused match underneath
      e.stopImmediatePropagation();
      if (confirmingReset) setConfirmingReset(false);
      else onClose();
    };
    window.addEventListener('keydown', onKeyDown, { capture: true });
    return () => window.removeEventListener('keydown', onKeyDown, { capture: true });
  }, [confirmingReset, onClose]);

  const handleResetDefaults = async () => {
    setConfirmingReset(false);
    await useSpriteStore.getState().resetAll();
  };

  if (!isLoaded) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-stage/90">
        <div className="panel px-8 py-6 font-display text-xl font-bold flex items-center gap-3">
          <span className="material-icons-round animate-spin text-thread">sync</span>
          Đang tải cấu hình...
        </div>
      </div>
    );
  }

  const tab = TABS.find((t) => t.id === activeTab)!;
  const entityTab = ENTITY_IDS.find((id) => id === activeTab);
  const imageCount = (id: EntityId) =>
    slots[id].levels.reduce(
      (sum, level) => sum + ENTITY_ACTIONS[id].filter((action) => level.actions[action]).length,
      0,
    );
  const hasCustomSprites = ENTITY_IDS.some((id) => imageCount(id) > 0);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-stage/90 sm:p-4 lg:p-8 short:p-0">
      <div className="panel max-sm:rounded-none max-sm:border-0 w-full h-full max-w-[1200px] relative flex flex-col overflow-hidden animate-pop-in">
        <header className="shrink-0 px-4 lg:px-6 py-3 short:py-0 flex items-center justify-between border-b border-ink/15">
          <div className="flex items-center gap-3">
            <span className="material-icons-round text-2xl text-thread">palette</span>
            <h1 className="font-display text-xl font-bold text-ink">Tùy chỉnh</h1>
          </div>
          <button
            onClick={onClose}
            aria-label="Đóng"
            title="Đóng (Esc)"
            className="w-11 h-11 rounded-full text-ink/70 hover:bg-cream-dark hover:text-ink flex items-center justify-center transition-colors"
          >
            <span className="material-icons-round text-xl">close</span>
          </button>
        </header>

        <div className="flex-1 min-h-0 flex flex-col md:flex-row short:flex-row">
          <nav
            aria-label="Danh mục tùy chỉnh"
            className="shrink-0 flex overflow-x-auto md:flex-col short:flex-col md:w-52 gap-1 p-2 md:p-3 border-b md:border-b-0 md:border-r short:border-b-0 short:border-r short:overflow-y-auto border-ink/15"
          >
            {TABS.map((t) => {
              const isActive = t.id === activeTab;
              const entity = ENTITY_IDS.find((id) => id === t.id);
              const count = entity ? imageCount(entity) : 0;
              const total = entity
                ? slots[entity].levels.length * ENTITY_ACTIONS[entity].length
                : 0;
              return (
                <button
                  key={t.id}
                  onClick={() => setActiveTab(t.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`flex-1 md:flex-none short:flex-none min-w-16 min-h-12 flex flex-col md:flex-row items-center justify-center md:justify-start gap-0.5 md:gap-3 px-1 md:px-3 rounded-xl transition-colors ${
                    isActive ? 'bg-thread text-white' : 'text-ink/80 hover:bg-cream-dark'
                  }`}
                >
                  {t.picture ? (
                    <img src={t.picture} alt="" className="w-7 h-7 object-contain" />
                  ) : (
                    <span className="material-icons-round w-7 text-center text-2xl">{t.icon}</span>
                  )}
                  <span className="md:hidden text-xs font-semibold whitespace-nowrap">
                    {t.shortLabel}
                  </span>
                  <span className="hidden md:block text-sm font-semibold">{t.label}</span>
                  {count > 0 && (
                    <span className="hidden md:block ml-auto text-xs font-semibold tabular-nums">
                      {count}/{total}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <main key={activeTab} className="flex-1 min-h-0 overflow-y-auto p-4 lg:p-6">
            <h2 className="text-xl font-display font-extrabold text-ink">{tab.title}</h2>
            <p className="mt-0.5 text-sm text-ink/80">{tab.desc}</p>
            {isMidMatch && (
              <p className="mt-2 flex items-center gap-1.5 text-sm font-semibold">
                <span className="material-icons-round text-lg text-thread">info</span>
                Thay đổi sẽ áp dụng từ trận sau.
              </p>
            )}

            <div className="mt-5">
              {entityTab ? (
                <SpriteSlotPanel
                  key={entityTab}
                  entityId={entityTab}
                  defaultPicture={tab.picture!}
                />
              ) : activeTab === 'background' ? (
                <BackgroundPicker />
              ) : (
                <DataSourceSettings />
              )}
            </div>
          </main>
        </div>

        {errorMessage && (
          <div
            role="alert"
            className="shrink-0 flex items-center gap-2 pl-4 lg:pl-6 pr-2 bg-red-50 border-t border-red-200 text-sm text-red-700"
          >
            <span className="material-icons-round text-lg">error_outline</span>
            <p className="flex-1 py-2">{errorMessage}</p>
            <button
              onClick={() => useSpriteStore.setState({ errorMessage: null })}
              aria-label="Ẩn thông báo lỗi"
              className="w-11 h-11 rounded-full hover:bg-red-100 flex items-center justify-center"
            >
              <span className="material-icons-round text-lg">close</span>
            </button>
          </div>
        )}

        <footer className="shrink-0 border-t border-ink/15 px-4 lg:px-6 py-3 short:py-1.5 flex items-center gap-3">
          {entityTab && hasCustomSprites && (
            <button
              onClick={() => setConfirmingReset(true)}
              className="min-h-11 -ml-2 px-2 rounded-full text-sm font-semibold text-ink/80 hover:bg-cream-dark hover:text-ink flex items-center gap-1.5 transition-colors"
            >
              <span className="material-icons-round text-lg">restart_alt</span>
              Khôi phục mặc định
            </button>
          )}
          <span className="ml-auto text-xs text-ink/70 hidden sm:block">
            Thay đổi được lưu tự động
          </span>
          <button onClick={onClose} className="btn btn-primary ml-auto sm:ml-0 px-8">
            Xong
          </button>
        </footer>

        {confirmingReset && (
          <ResetDialog onCancel={() => setConfirmingReset(false)} onConfirm={handleResetDefaults} />
        )}
      </div>
    </div>
  );
}
