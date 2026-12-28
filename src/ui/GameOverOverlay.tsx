import { useEffect, useRef, useState } from 'react';
import { useGameStore } from '../game/state/gameStore';
import { useSettingsStore } from '../lib/settingsStore';
import { getDifficulty } from '../game/state/difficultyConfig';
import { loadSettings, recordGameEnd } from '../lib/settingsStorage';
import { formatTime } from './formatTime';

const QUOTES = [
  'Deadline không đợi ai, kể cả người đang yêu.',
  'Người yêu cũ vẫn khỏe. Hai bạn thì không.',
  'Hóa đơn tháng này đã thanh toán luôn hai bạn.',
  'Tình thì đầy mà máu thì cạn.',
  'Yêu nhau mấy núi cũng trèo, gặp deadline thì nằm.',
];

export function GameOverOverlay() {
  const gameState = useGameStore((s) => s.gameState);
  const waveNumber = useGameStore((s) => s.waveNumber);
  const coins = useGameStore((s) => s.coins);
  const level = useGameStore((s) => s.level);
  const elapsedTime = useGameStore((s) => s.elapsedTime);
  const setShowCustomize = useGameStore((s) => s.setShowCustomize);
  const restart = useGameStore((s) => s.restart);
  const setScreen = useSettingsStore((s) => s.setScreen);
  const difficultyId = useSettingsStore((s) => s.difficultyId);
  const diff = getDifficulty(difficultyId);

  const [quote] = useState(() => QUOTES[Math.floor(Math.random() * QUOTES.length)]);
  /** Best wave before this match; null until loaded. */
  const [previousBest, setPreviousBest] = useState<number | null>(null);
  const recorded = useRef(false);

  useEffect(() => {
    // Record once per match, and read the old best before it is overwritten
    if (gameState !== 'game-over' || recorded.current) return;
    recorded.current = true;
    loadSettings()
      .then((settings) => {
        setPreviousBest(settings.bestWaves[difficultyId] ?? 0);
        return recordGameEnd(waveNumber, difficultyId);
      })
      // The menu shows the best wave from the store
      .then((settings) => useSettingsStore.setState({ settings }))
      .catch(console.warn);
  }, [gameState, waveNumber, difficultyId]);

  if (gameState !== 'game-over') return null;

  const isRecord = previousBest !== null && waveNumber > previousBest;

  return (
    <div role="dialog" aria-modal="true" aria-labelledby="game-over-title" className="overlay">
      <div className="panel w-full max-w-md animate-pop-in p-6 text-center short:p-4">
        <div className="mb-2 flex justify-center gap-1 short:hidden">
          <img src="assets/kitty.svg" alt="" className="size-16 -rotate-12" />
          <img src="assets/doggo.svg" alt="" className="size-16 rotate-12" />
        </div>
        <h2 id="game-over-title" className="font-display text-3xl font-bold leading-tight">
          Trận đấu kết thúc
        </h2>
        <p className="mt-1 text-sm">{quote}</p>

        <div className="well my-4 p-4 short:my-3 short:p-2">
          <div className="font-display text-5xl font-extrabold leading-none text-thread short:text-4xl">
            Đợt {waveNumber}
          </div>
          {/* Fixed height so the panel does not jump when the saved best loads */}
          <p className="mt-1 h-5 text-sm font-semibold">
            {isRecord
              ? `Kỷ lục mới ở mức ${diff.name}!`
              : previousBest !== null && `Kỷ lục mức ${diff.name}: đợt ${previousBest}`}
          </p>
          <dl className="mt-3 grid grid-cols-3 gap-2 short:mt-1">
            <Stat label="Thời gian" value={formatTime(elapsedTime)} />
            <Stat label="Cấp" value={String(level)} />
            <Stat label="Xu" value={String(coins)} />
          </dl>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            autoFocus
            className="btn btn-primary col-span-2 min-h-13 text-xl"
            onClick={restart}
          >
            <Icon name="replay" />
            Chơi lại
          </button>
          <button type="button" className="btn px-3" onClick={() => setShowCustomize(true)}>
            <Icon name="checkroom" />
            Trang phục
          </button>
          <button type="button" className="btn px-3" onClick={() => setScreen('main-menu')}>
            <Icon name="home" />
            Về menu
          </button>
        </div>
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

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col-reverse">
      <dt className="text-xs font-medium">{label}</dt>
      <dd className="font-display text-xl font-bold leading-tight tabular-nums">{value}</dd>
    </div>
  );
}
