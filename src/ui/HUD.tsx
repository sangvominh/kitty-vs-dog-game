import { useEffect } from 'react';
import { useGameStore } from '../game/state/gameStore';
import { coinsToFinishLevel } from '../game/state/difficultyConfig';
import { getMatchRules } from '../game/state/matchRules';
import { bossOf } from '../gift/giftCode';
import { STAGE_COUNT, useGiftStore } from '../gift/giftStore';
import { useSpriteStore } from '../game/state/spriteStore';
import { isTouchDevice } from '../lib/device';
import { formatTime } from './formatTime';

export function HUD() {
  const gameState = useGameStore((s) => s.gameState);
  const setGameState = useGameStore((s) => s.setGameState);
  const health = useGameStore((s) => s.health);
  const maxHealth = useGameStore((s) => s.maxHealth);
  const kittyAmmo = useGameStore((s) => s.kittyAmmo);
  const doggoStamina = useGameStore((s) => s.doggoStamina);
  const elapsedTime = useGameStore((s) => s.elapsedTime);
  const waveNumber = useGameStore((s) => s.waveNumber);
  const coins = useGameStore((s) => s.coins);
  const level = useGameStore((s) => s.level);
  const nextLevelThreshold = useGameStore((s) => s.nextLevelThreshold);
  const tetherDurability = useGameStore((s) => s.tetherDurability);
  const maxTetherDurability = useGameStore((s) => s.maxTetherDurability);
  const tetherBroken = useGameStore((s) => s.tetherBroken);
  const playersTouching = useGameStore((s) => s.playersTouching);
  const waveEndsAt = useGameStore((s) => s.waveEndsAt);
  const isGift = useGiftStore((s) => s.active !== null);
  const boss = useGiftStore((s) => s.active && bossOf(s.active));

  // Esc or P pauses and resumes. Level-up and game-over keep their own screens.
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat || (e.key !== 'Escape' && e.key.toLowerCase() !== 'p')) return;
      const store = useGameStore.getState();
      if (store.showCustomize) return;
      if (store.gameState === 'playing') store.setGameState('paused');
      else if (store.gameState === 'paused') store.setGameState('playing');
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const healthPct = maxHealth > 0 ? (health / maxHealth) * 100 : 0;
  const tetherPct = maxTetherDurability > 0 ? (tetherDurability / maxTetherDurability) * 100 : 0;
  const lowHealth = healthPct <= 30;
  const healing = playersTouching && health < maxHealth;

  // Coins are never spent, so progress runs from the previous level's threshold.
  const previousThreshold = coinsToFinishLevel(level - 1, getMatchRules());
  const xpRange = nextLevelThreshold - previousThreshold;
  const xpPct =
    xpRange > 0 ? Math.max(0, Math.min(100, ((coins - previousThreshold) / xpRange) * 100)) : 0;

  const healthColor = lowHealth ? 'bg-stage-thread' : healthPct <= 60 ? 'bg-amber-500' : 'bg-heal';

  return (
    <div className="absolute inset-0 z-10 pointer-events-none">
      {/* Red screen edge as a low-health warning, visible without looking at the bar */}
      {lowHealth && gameState === 'playing' && (
        <div className="absolute inset-0 shadow-[inset_0_0_90px_var(--color-thread)] motion-safe:animate-pulse" />
      )}

      <MissingImagesNotice />
      <TutorialHint />

      <div className="relative flex flex-wrap items-start justify-between gap-2 p-2 sm:flex-nowrap sm:p-3">
        {/* Health and the thread between the two players */}
        <div className="relative min-w-0 flex-1 sm:w-64 sm:flex-none">
          <div className="hud-plate px-3 py-2">
            <div className="flex items-center gap-2">
              <HudIcon name="favorite" className="text-lg text-stage-thread" />
              <div
                role="progressbar"
                aria-label="Máu"
                aria-valuenow={health}
                aria-valuemin={0}
                aria-valuemax={maxHealth}
                className="h-3 flex-1 overflow-hidden rounded-full bg-on-stage/20"
              >
                <div
                  className={`h-full rounded-full transition-all duration-300 ${healthColor}`}
                  style={{ width: `${healthPct}%` }}
                />
              </div>
              <span className="text-sm font-bold tabular-nums">
                {health}
                <span className="text-xs font-medium text-on-stage/80">/{maxHealth}</span>
              </span>
            </div>

            <div className="mt-1.5 flex items-center gap-2 text-sm font-bold tabular-nums">
              <PlayerAmmo sprite="assets/kitty.svg" label="Đạn của Kitty" value={kittyAmmo} />
              {tetherBroken ? (
                <span className="flex-1 text-center text-xs text-stage-thread">
                  Dây đứt, ôm để nối
                </span>
              ) : (
                <div
                  role="progressbar"
                  aria-label="Độ bền dây"
                  title="Độ bền dây"
                  aria-valuenow={Math.round(tetherPct)}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  className="h-1.5 flex-1 overflow-hidden rounded-full bg-on-stage/20"
                >
                  <div
                    className={`mx-auto h-full rounded-full transition-all duration-300 ${
                      tetherPct < 30 ? 'bg-amber-500' : 'bg-stage-thread'
                    }`}
                    style={{ width: `${tetherPct}%` }}
                  />
                </div>
              )}
              <PlayerAmmo
                sprite="assets/doggo.svg"
                label="Thể lực của Doggo"
                value={doggoStamina}
              />
            </div>
          </div>

          {/* Out of flow so the panel does not resize during play */}
          {healing && (
            <div className="absolute left-0 top-full mt-1 flex items-center gap-1 rounded-full border-2 border-ink bg-heal px-2.5 py-0.5 text-xs font-bold text-ink">
              <HudIcon name="add" className="text-sm" />
              Đang hồi máu
            </div>
          )}
        </div>

        {/* Wave, time, level progress */}
        <div className="hud-plate order-last w-full px-3 py-2 sm:order-none sm:w-64">
          <div className="flex items-baseline justify-between">
            <span className="font-display text-lg font-bold leading-tight">
              {isGift ? `Chặng ${waveNumber}/${STAGE_COUNT}` : `Đợt ${waveNumber}`}
            </span>
            {isGift ? (
              <span className="text-sm font-bold tabular-nums">
                {waveEndsAt === null
                  ? `Hạ ${boss}!`
                  : `Còn ${formatTime(Math.max(0, waveEndsAt - elapsedTime))}`}
              </span>
            ) : (
              <span className="text-base font-bold tabular-nums">{formatTime(elapsedTime)}</span>
            )}
          </div>
          <div className="mt-1 flex items-center gap-2 text-xs font-bold">
            <span>Cấp {level}</span>
            <div
              role="progressbar"
              aria-label="Tiến độ lên cấp"
              aria-valuenow={Math.round(xpPct)}
              aria-valuemin={0}
              aria-valuemax={100}
              className="h-2 flex-1 overflow-hidden rounded-full bg-on-stage/20"
            >
              <div
                className="h-full rounded-full bg-amber-500 transition-all duration-500"
                style={{ width: `${xpPct}%` }}
              />
            </div>
            <span className="tabular-nums text-stage-coin">
              {coins}/{nextLevelThreshold} xu
            </span>
          </div>
        </div>

        {/* Same width as the left panel on wide screens, which keeps the middle one centered */}
        <div className="flex justify-end lg:w-64">
          <button
            type="button"
            onClick={() => setGameState('paused')}
            disabled={gameState !== 'playing'}
            aria-label="Tạm dừng"
            title="Tạm dừng (Esc)"
            className="btn btn-icon pointer-events-auto"
          >
            <HudIcon name="pause" />
          </button>
        </div>
      </div>
    </div>
  );
}

/** One thing to try, shown during the first match until the pair has done it */
function TutorialHint() {
  const step = useGameStore((s) => s.tutorialStep);
  const isPlaying = useGameStore((s) => s.gameState === 'playing');
  const names = useGiftStore((s) => s.active?.names);
  const companion = useGiftStore((s) => s.companion);
  if (!step || !isPlaying) return null;

  const kitty = names?.kitty || 'Kitty';
  const doggo = names?.doggo || 'Doggo';
  const [me, partner] = companion === 'kitty' ? [doggo, kitty] : [kitty, doggo];
  const alone = {
    move: isTouchDevice()
      ? `Kéo trên màn hình để ${me} đi. ${partner} tự đi cùng.`
      : `W A S D hoặc phím mũi tên để ${me} đi. ${partner} tự đi cùng.`,
    hug: `Chạm vào ${partner} để ôm: đầy đạn, hồi máu, vá dây.`,
  };
  const hints = {
    move: companion
      ? alone.move
      : isTouchDevice()
        ? `Kéo bên trái màn hình để ${kitty} đi, bên phải để ${doggo} đi.`
        : `W A S D để ${kitty} đi, phím mũi tên để ${doggo} đi.`,
    sweep: 'Kéo căng dây rồi quét qua quái để đánh chúng.',
    hug: companion ? alone.hug : 'Chạm vào nhau để ôm: đầy đạn, hồi máu, vá dây.',
  };
  return (
    <p
      key={step}
      role="status"
      className="hud-plate absolute inset-x-0 top-44 mx-auto w-fit max-w-[90%] animate-pop-in px-4 py-2 text-center font-bold wrap-anywhere sm:top-28 short:top-22"
    >
      {hints[step]}
    </p>
  );
}

/** Tells the player why a character does not look the way they set it up */
function MissingImagesNotice() {
  const missing = useSpriteStore((s) => s.missingImages);

  useEffect(() => {
    if (missing === 0) return;
    const timer = setTimeout(() => useSpriteStore.setState({ missingImages: 0 }), 8000);
    return () => clearTimeout(timer);
  }, [missing]);

  if (missing === 0) return null;
  return (
    <p
      role="status"
      className="hud-plate absolute inset-x-0 top-44 mx-auto w-fit max-w-[90%] px-4 py-2 text-center text-sm font-bold sm:top-28"
    >
      Không tìm thấy {missing} ảnh bạn đã tải lên, nên game dùng hình thay thế.
    </p>
  );
}

function PlayerAmmo({ sprite, label, value }: { sprite: string; label: string; value: number }) {
  return (
    <span className="flex items-center gap-1" title={label}>
      <img src={sprite} alt="" className="size-6" />
      <span className="sr-only">{label}</span>
      <span className={`min-w-[2ch] text-center ${value === 0 ? 'text-stage-thread' : ''}`}>
        {value}
      </span>
    </span>
  );
}

function HudIcon({ name, className = '' }: { name: string; className?: string }) {
  return (
    <span aria-hidden="true" className={`material-icons-round ${className}`}>
      {name}
    </span>
  );
}
