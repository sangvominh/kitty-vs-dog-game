import type { PlayerId } from '../game/entities/Player';
import { GiftFace } from './GiftFace';

const PLAYERS = {
  kitty: { name: 'Kitty', role: 'Bắn xa', keys: ['W', 'A', 'S', 'D'], keysLabel: 'Phím W A S D' },
  doggo: {
    name: 'Doggo',
    role: 'Cận chiến',
    keys: ['↑', '←', '↓', '→'],
    keysLabel: 'Các phím mũi tên',
  },
} as const;

/** On-screen thumbstick, shown instead of the keys on touch screens */
const STICKS = { kitty: 'Cần trái', doggo: 'Cần phải' };

interface PlayerCardProps {
  player: PlayerId;
  /** Name and photo from a gift */
  name?: string;
  photo?: string | null;
}

/** One of the two players, with the keys or thumbstick that move them. */
export function PlayerCard({ player, name, photo }: PlayerCardProps) {
  const { name: defaultName, role, keys, keysLabel } = PLAYERS[player];
  return (
    <div className="flex max-w-40 min-w-0 shrink-0 flex-col items-center text-center">
      <GiftFace
        player={player}
        photo={photo}
        className="size-20 animate-bob sm:size-36 short:size-12"
      />
      <p className="mt-1 font-display text-lg leading-tight font-bold wrap-anywhere short:text-sm">
        {name || defaultName}
      </p>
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
        {STICKS[player]}
      </p>
    </div>
  );
}

/** The two players tied together by the red thread */
export function Couple({ names, photos }: CoupleProps) {
  return (
    <div className="flex w-full max-w-3xl items-start justify-center">
      <PlayerCard player="kitty" name={names?.kitty} photo={photos?.kitty} />
      <Thread />
      <PlayerCard player="doggo" name={names?.doggo} photo={photos?.doggo} />
    </div>
  );
}

interface CoupleProps {
  names?: Record<PlayerId, string>;
  photos?: Record<PlayerId, string | null>;
}

/** Red thread that ties itself into a heart between the two players. */
function Thread() {
  return (
    <svg
      viewBox="0 0 400 130"
      aria-hidden="true"
      className="-mx-3 mt-6 min-w-0 flex-1 text-stage-thread sm:mt-10 short:-mx-9 short:-mt-4 short:max-w-60"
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
