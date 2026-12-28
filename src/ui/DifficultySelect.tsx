import {
  DIFFICULTY_LEVELS,
  getDifficulty,
  type DifficultyId,
} from '../game/state/difficultyConfig';
import { useSettingsStore } from '../lib/settingsStore';
import { MenuScene } from './MenuScene';
import { SoundToggle } from './SoundToggle';
import { ThemeToggle } from './ThemeToggle';

interface DifficultySelectProps {
  onPlay: () => void;
  onCustomize: () => void;
}

export function DifficultySelect({ onPlay, onCustomize }: DifficultySelectProps) {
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

          {/* The couple, tied together by the thread */}
          <div className="flex w-full max-w-3xl items-start justify-center">
            <PlayerCard
              name="Kitty"
              role="Bắn xa"
              sprite="kitty"
              keys={['W', 'A', 'S', 'D']}
              keysLabel="Phím W A S D"
              stick="Cần trái"
            />
            <Thread />
            <PlayerCard
              name="Doggo"
              role="Cận chiến"
              sprite="doggo"
              keys={['↑', '←', '↓', '→']}
              keysLabel="Các phím mũi tên"
              stick="Cần phải"
            />
          </div>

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
                    <span aria-hidden="true" className="text-2xl leading-none sm:text-3xl short:text-xl">
                      {d.icon}
                    </span>
                    <span className="font-display text-sm leading-tight font-bold sm:text-base short:text-xs">
                      {d.name}
                    </span>
                  </button>
                );
              })}
            </div>
            <p aria-live="polite" className="mt-2 text-sm font-medium sm:mt-3 sm:text-base short:mt-1">
              {selected.description}. {selected.playerMaxHealth} máu
              {bestWave ? `, kỷ lục: đợt ${bestWave}` : ''}.
            </p>
          </section>

          {/* Sticks to the bottom, so the way into a match is on screen however small the phone */}
          <div className="sticky bottom-0 -mx-4 flex w-screen max-w-4xl items-center justify-center gap-3 bg-linear-to-t from-hill-near from-60% px-4 pt-2 pb-[max(1rem,env(safe-area-inset-bottom))] sm:gap-4 sm:bg-none sm:pt-0 sm:pb-6 short:pb-2">
            <button onClick={onCustomize} className="btn px-4 sm:px-5">
              <span aria-hidden="true" className="material-icons-round text-xl">
                checkroom
              </span>
              Tùy chỉnh
              <span className="-ml-1 hidden sm:inline">nhân vật</span>
            </button>
            <button
              onClick={onPlay}
              className="btn btn-primary flex-1 px-3 py-3 text-2xl whitespace-nowrap sm:flex-none sm:px-12 short:py-1 short:text-xl"
            >
              <span aria-hidden="true" className="material-icons-round text-3xl short:text-2xl">
                play_arrow
              </span>
              Bắt đầu
            </button>
          </div>
        </main>
      </div>
      <SoundToggle className="absolute left-3 top-3" />
      <ThemeToggle className="absolute right-3 top-3" />
    </div>
  );
}

interface PlayerCardProps {
  name: string;
  role: string;
  sprite: 'kitty' | 'doggo';
  keys: string[];
  keysLabel: string;
  /** On-screen thumbstick, shown instead of the keys on touch screens */
  stick: string;
}

function PlayerCard({ name, role, sprite, keys, keysLabel, stick }: PlayerCardProps) {
  return (
    <div className="flex shrink-0 flex-col items-center text-center">
      <img
        src={`${import.meta.env.BASE_URL}assets/${sprite}.svg`}
        alt=""
        className="size-20 animate-bob sm:size-36 short:size-12"
      />
      <p className="mt-1 font-display text-lg leading-tight font-bold short:text-sm">{name}</p>
      <p className="text-sm text-on-stage/90 short:hidden">{role}</p>
      <div
        role="img"
        aria-label={keysLabel}
        className="mt-2 flex gap-1 pointer-coarse:hidden short:mt-0.5"
      >
        {keys.map((k) => (
          <span key={k} aria-hidden="true" className="keycap">
            {k}
          </span>
        ))}
      </div>
      <p className="keycap mt-2 hidden whitespace-nowrap pointer-coarse:inline-flex short:mt-0.5">
        {stick}
      </p>
    </div>
  );
}

/** Red thread that ties itself into a heart between the two players. */
function Thread() {
  return (
    <svg
      viewBox="0 0 400 130"
      aria-hidden="true"
      className="-mx-3 mt-6 min-w-0 flex-1 text-stage-thread sm:mt-10 short:-mx-9 short:-mt-3 short:max-w-72"
    >
      <path
        d="M0 62 C60 122 140 122 200 100 C140 66 142 18 172 18 C190 18 200 32 200 44 C200 32 210 18 228 18 C258 18 260 66 200 100 C260 122 340 122 400 62"
        fill="none"
        stroke="currentColor"
        strokeWidth="7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
