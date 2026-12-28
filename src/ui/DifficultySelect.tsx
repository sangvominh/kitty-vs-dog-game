import {
  DIFFICULTY_LEVELS,
  getDifficulty,
  type DifficultyId,
} from '../game/state/difficultyConfig';
import { useSettingsStore } from '../lib/settingsStore';
import { MenuScene } from './MenuScene';
import { Couple } from './PlayerCard';
import { SoundToggle } from './SoundToggle';
import { ThemeToggle } from './ThemeToggle';

interface DifficultySelectProps {
  onPlay: () => void;
  onCustomize: () => void;
  onMakeGift: () => void;
}

export function DifficultySelect({ onPlay, onCustomize, onMakeGift }: DifficultySelectProps) {
  const difficultyId = useSettingsStore((s) => s.difficultyId);
  const setDifficulty = useSettingsStore((s) => s.setDifficulty);
  const bestWave = useSettingsStore((s) => s.settings?.bestWaves[s.difficultyId]);
  const selected = getDifficulty(difficultyId);

  return (
    <div className="absolute inset-0 z-30 text-on-stage">
      <MenuScene />
      <div className="absolute inset-0 flex overflow-y-auto">
        <main className="relative m-auto flex w-full max-w-4xl flex-col items-center gap-3 px-4 pt-14 sm:gap-6 sm:pt-6 short:gap-1 short:pt-2">
          <h1 className="text-center font-display text-5xl leading-none font-extrabold min-[380px]:text-6xl sm:text-8xl short:text-3xl">
            Dây Tơ Hồng
          </h1>
          <p className="-mt-1 text-center font-semibold sm:-mt-4 sm:text-lg short:hidden">
            Món quà hai người phải cùng chơi mới mở được
          </p>

          <Couple />

          <section
            aria-labelledby="difficulty-heading"
            className="panel w-full p-3 text-center sm:p-4 short:p-2"
          >
            <h2
              id="difficulty-heading"
              className="mb-2 font-display text-xl sm:mb-3 leading-tight font-bold short:sr-only"
            >
              Chọn độ khó
            </h2>
            <div className="grid grid-cols-4 gap-2 sm:grid-cols-7">
              {DIFFICULTY_LEVELS.map((d) => {
                const isSelected = d.id === difficultyId;
                return (
                  <button
                    key={d.id}
                    onClick={() => setDifficulty(d.id as DifficultyId)}
                    aria-pressed={isSelected}
                    className={`flex flex-col items-center justify-center gap-1 rounded-2xl border-3 px-1 py-1.5 transition-colors sm:py-3 short:py-1 ${
                      isSelected
                        ? 'border-ink bg-thread text-white'
                        : 'border-transparent bg-cream-dark hover:border-ink/40'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className="text-2xl leading-none sm:text-3xl short:text-xl"
                    >
                      {d.icon}
                    </span>
                    <span className="font-display text-sm leading-tight font-bold sm:text-base short:text-xs">
                      {d.name}
                    </span>
                  </button>
                );
              })}
            </div>
            <p
              aria-live="polite"
              className="mt-2 text-sm font-medium sm:mt-3 sm:text-base short:mt-1"
            >
              {selected.description}. {selected.playerMaxHealth} máu
              {bestWave ? `, kỷ lục: đợt ${bestWave}` : ''}.
            </p>
          </section>

          {/* Sticks to the bottom, so the way into a match is on screen however small the phone */}
          <div className="sticky bottom-0 -mx-4 flex w-screen max-w-4xl items-center justify-center gap-3 bg-linear-to-t from-hill-near from-60% px-4 pt-2 pb-[max(1rem,env(safe-area-inset-bottom))] sm:gap-4 sm:bg-none sm:pt-0 sm:pb-6 short:pb-2">
            <button
              onClick={onPlay}
              className="btn flex-1 px-3 py-3 text-xl whitespace-nowrap sm:flex-none sm:px-8 short:py-1"
            >
              <Icon name="play_arrow" />
              Bắt đầu
            </button>
            <button
              onClick={onMakeGift}
              className="btn btn-primary flex-1 px-3 py-3 text-xl whitespace-nowrap sm:flex-none sm:px-10 sm:text-2xl short:py-1 short:text-xl"
            >
              <Icon name="card_giftcard" />
              Tạo quà
            </button>
          </div>
        </main>
      </div>
      <button
        onClick={onCustomize}
        aria-label="Tùy chỉnh nhân vật"
        title="Tùy chỉnh nhân vật"
        className="btn btn-icon absolute left-17 top-3"
      >
        <Icon name="checkroom" />
      </button>
      <SoundToggle className="absolute left-3 top-3" />
      <ThemeToggle className="absolute right-3 top-3" />
    </div>
  );
}

function Icon({ name }: { name: string }) {
  return (
    <span aria-hidden="true" className="material-icons-round text-2xl">
      {name}
    </span>
  );
}
