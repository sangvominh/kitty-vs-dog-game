import { useState } from 'react';
import { useGameStore } from '../game/state/gameStore';
import { getMatchRules } from '../game/state/matchRules';
import { useGiftStore } from '../gift/giftStore';
import { leaveMatch } from './leaveMatch';
import { formatTime } from './formatTime';
import { SoundToggle } from './SoundToggle';
import { ThemeToggle } from './ThemeToggle';

export function PauseOverlay() {
  const gameState = useGameStore((s) => s.gameState);
  const setGameState = useGameStore((s) => s.setGameState);
  const setShowCustomize = useGameStore((s) => s.setShowCustomize);
  const restart = useGameStore((s) => s.restart);
  const waveNumber = useGameStore((s) => s.waveNumber);
  const elapsedTime = useGameStore((s) => s.elapsedTime);
  const isGift = useGiftStore((s) => s.active !== null);
  const rules = getMatchRules();
  const progress = `${isGift ? 'chặng' : 'đợt'} ${waveNumber}`;
  /** Restart and menu throw the current match away, so they ask first. */
  const [leaving, setLeaving] = useState<'restart' | 'menu' | null>(null);

  if (gameState !== 'paused') return null;

  return (
    <div role="dialog" aria-modal="true" aria-labelledby="pause-title" className="overlay">
      <div className="panel relative w-full max-w-sm animate-pop-in p-6 text-center short:p-4">
        {leaving ? (
          <>
            <h2 id="pause-title" className="font-display text-3xl font-bold leading-tight">
              {leaving === 'restart'
                ? isGift
                  ? 'Chơi lại chặng này?'
                  : 'Chơi lại từ đầu?'
                : isGift
                  ? 'Rời trận?'
                  : 'Về menu chính?'}
            </h2>
            <p className="mb-5 mt-2 text-sm">
              {isGift
                ? `Hai bạn sẽ chơi lại từ đầu ${progress}. Các chặng đã qua vẫn được giữ.`
                : `Trận đang chơi (${progress}, ${formatTime(elapsedTime)}) sẽ kết thúc và không được lưu.`}
            </p>
            <div className="grid grid-cols-2 gap-3">
              <button
                key="cancel"
                type="button"
                autoFocus
                className="btn"
                onClick={() => setLeaving(null)}
              >
                Quay lại
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => (leaving === 'restart' ? restart() : leaveMatch())}
              >
                {leaving === 'restart' ? 'Chơi lại' : isGift ? 'Rời trận' : 'Về menu'}
              </button>
            </div>
          </>
        ) : (
          <>
            <SoundToggle className="absolute left-3 top-3" />
            <ThemeToggle className="absolute right-3 top-3" />
            <h2 id="pause-title" className="font-display text-4xl font-bold leading-tight">
              Tạm dừng
            </h2>
            <p className="mb-5 mt-1 text-sm font-semibold short:mb-3">
              {rules.icon} {rules.name}, {progress}, {formatTime(elapsedTime)}
            </p>

            <div className="grid grid-cols-2 gap-3">
              <button
                key="resume"
                type="button"
                autoFocus
                className="btn btn-primary col-span-2 min-h-13 text-xl"
                onClick={() => setGameState('playing')}
              >
                <Icon name="play_arrow" />
                Tiếp tục
              </button>
              {/* Stays paused: the customize screen is drawn over the match */}
              {!isGift && (
                <button
                  type="button"
                  className="btn col-span-2"
                  onClick={() => setShowCustomize(true)}
                >
                  <Icon name="checkroom" />
                  Trang phục
                </button>
              )}
              <button type="button" className="btn px-3" onClick={() => setLeaving('restart')}>
                <Icon name="replay" />
                Chơi lại
              </button>
              <button type="button" className="btn px-3" onClick={() => setLeaving('menu')}>
                <Icon name="home" />
                {isGift ? 'Rời trận' : 'Về menu'}
              </button>
            </div>

            <dl className="well mt-5 hidden justify-around gap-2 p-3 text-sm font-semibold pointer-fine:flex short:hidden!">
              <Controls name="Kitty" sprite="assets/kitty.svg" keys={['W', 'A', 'S', 'D']} />
              <Controls name="Doggo" sprite="assets/doggo.svg" keys={['↑', '←', '↓', '→']} />
            </dl>
          </>
        )}
      </div>
    </div>
  );
}

function Icon({ name }: { name: string }) {
  return (
    <span aria-hidden="true" className="material-icons-round text-xl">
      {name}
    </span>
  );
}

function Controls({ name, sprite, keys }: { name: string; sprite: string; keys: string[] }) {
  return (
    <div>
      <dt className="mb-1 flex items-center justify-center gap-1">
        <img src={sprite} alt="" className="size-6" />
        {name}
      </dt>
      <dd className="flex gap-0.5">
        {keys.map((k) => (
          <kbd key={k} className="keycap">
            {k}
          </kbd>
        ))}
      </dd>
    </div>
  );
}
