import { useGameStore, type PlayerId, type UpgradeType } from '../game/state/gameStore';

const PLAYERS: Record<PlayerId, { name: string; sprite: string; ammo: string }> = {
  kitty: { name: 'Kitty', sprite: '/assets/kitty.svg', ammo: 'đạn' },
  doggo: { name: 'Doggo', sprite: '/assets/doggo.svg', ammo: 'thể lực' },
};

type PlayerInfo = (typeof PLAYERS)[PlayerId];

// Order matches the 1-5 keys, and values match applyUpgrade(), both in LevelUpSystem.
const UPGRADES: {
  type: UpgradeType;
  icon: string;
  color: string;
  label: string;
  value: string;
  description: (p: PlayerInfo) => string;
}[] = [
  {
    type: 'tether-length',
    icon: 'link',
    color: 'bg-thread text-white',
    label: 'Dây dài hơn',
    value: '+50 tầm dây',
    description: () => 'Hai bạn có thể đứng cách xa nhau hơn.',
  },
  {
    type: 'damage',
    icon: 'whatshot',
    color: 'bg-doggo',
    label: 'Sát thương',
    value: '+5 sát thương',
    description: (p) => `${p.name} đánh mạnh hơn. Dây quét quái thêm 10 sát thương.`,
  },
  {
    type: 'speed',
    icon: 'directions_run',
    color: 'bg-kitty',
    label: 'Chạy nhanh',
    value: '+0,5 tốc độ',
    description: (p) => `${p.name} di chuyển nhanh hơn.`,
  },
  {
    type: 'ammo',
    icon: 'bolt',
    color: 'bg-coin',
    label: 'Nạp đầy',
    value: '+2 tối đa',
    description: (p) => `Nạp đầy ${p.ammo} của ${p.name} và tăng mức tối đa.`,
  },
  {
    type: 'attack-speed',
    icon: 'timer',
    color: 'bg-heal',
    label: 'Đánh nhanh',
    value: '−0,1 giây hồi',
    description: (p) => `${p.name} chờ ít hơn giữa hai đòn đánh.`,
  },
];

export function LevelUpOverlay() {
  const setSelectedUpgrade = useGameStore((s) => s.setSelectedUpgrade);
  const level = useGameStore((s) => s.level);
  const upgradingPlayer = useGameStore((s) => s.upgradingPlayer);
  const player = PLAYERS[upgradingPlayer ?? 'kitty'];

  return (
    <div role="dialog" aria-modal="true" aria-labelledby="level-up-title" className="overlay">
      <div className="w-full max-w-6xl animate-pop-in">
        <div className="mb-4 flex items-center justify-center gap-3 text-on-stage lg:mb-8">
          <img src={player.sprite} alt="" className="size-16 short:size-12 lg:size-24" />
          <div>
            {/* The store still holds the old level until an upgrade is applied */}
            <h2
              id="level-up-title"
              className="font-display text-4xl font-extrabold leading-none text-stage-thread dark:text-coin short:text-3xl lg:text-6xl"
            >
              Lên cấp {level + 1}!
            </h2>
            <p className="mt-1 font-semibold lg:text-xl">Chọn một nâng cấp cho {player.name}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-5 sm:gap-2 lg:gap-4">
          {UPGRADES.map((u, i) => (
            <button
              key={u.type}
              type="button"
              onClick={() => setSelectedUpgrade(u.type)}
              className="panel relative flex items-center gap-3 p-3 text-left transition-transform hover:-translate-y-1 hover:bg-white active:translate-y-1 sm:flex-col sm:gap-2 sm:text-center lg:gap-4 lg:px-4 lg:py-8"
            >
              <span
                className={`flex size-12 shrink-0 items-center justify-center rounded-full border-3 border-ink text-2xl lg:size-20 lg:text-5xl ${u.color}`}
              >
                <span aria-hidden="true" className="material-icons-round">
                  {u.icon}
                </span>
              </span>
              <span className="flex min-w-0 flex-1 flex-col sm:w-full lg:gap-1">
                <span className="font-display text-lg font-bold leading-tight lg:text-2xl">
                  {u.label}
                </span>
                <span className="text-sm font-bold text-thread lg:text-base">{u.value}</span>
                <span className="mt-0.5 text-xs text-ink/80 lg:text-sm">
                  {u.description(player)}
                </span>
              </span>
              <kbd className="keycap absolute right-2 top-2 hidden pointer-fine:inline-flex lg:right-3 lg:top-3">
                {i + 1}
              </kbd>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
