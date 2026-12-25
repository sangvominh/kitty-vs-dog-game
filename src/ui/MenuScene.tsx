/** Scenery behind the main menu: a sunny day in the light theme, a starry night in the dark one. */
export function MenuScene() {
  return (
    <div aria-hidden="true" className="absolute inset-0 overflow-hidden bg-stage">
      <div className="absolute inset-0 bg-linear-to-b from-sky-top to-sky-bottom" />

      {/* Sun or moon */}
      <div className="absolute -left-8 -top-8 size-24 rounded-full border-4 border-sun-rim bg-sun sm:left-[6%] sm:top-[8%] sm:size-32 short:size-16" />

      {/* Clouds by day */}
      <svg
        viewBox="0 0 1280 400"
        preserveAspectRatio="xMidYMin slice"
        className="absolute inset-x-0 top-0 h-3/5 w-full fill-white dark:hidden"
      >
        <path d="M60 250 a34 34 0 0 1 18 -64 a50 50 0 0 1 94 -14 a40 40 0 0 1 62 30 a25 25 0 0 1 -4 48 Z" />
        <path d="M985 150 a30 30 0 0 1 14 -56 a46 46 0 0 1 86 -12 a36 36 0 0 1 56 28 a21 21 0 0 1 -4 40 Z" />
        <path
          opacity="0.7"
          d="M1050 330 a22 22 0 0 1 10 -42 a34 34 0 0 1 64 -8 a27 27 0 0 1 42 20 a16 16 0 0 1 -4 30 Z"
        />
      </svg>

      {/* Stars by night */}
      <svg
        viewBox="0 0 1280 400"
        preserveAspectRatio="xMidYMin slice"
        className="absolute inset-x-0 top-0 hidden h-3/5 w-full fill-cream dark:block"
      >
        {STARS.map(([x, y, r]) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r={r} />
        ))}
      </svg>

      {/* Hills */}
      <svg
        viewBox="0 0 1280 320"
        preserveAspectRatio="none"
        className="absolute inset-x-0 bottom-0 h-2/5 w-full"
      >
        <path className="fill-hill-far" d="M0 130 Q230 10 520 110 T1000 80 T1280 110 V320 H0 Z" />
        <path className="fill-hill-near" d="M0 210 Q300 110 640 190 T1280 170 V320 H0 Z" />
      </svg>
    </div>
  );
}

/** x, y, radius */
const STARS = [
  [90, 210, 2],
  [210, 60, 3],
  [330, 170, 2],
  [420, 40, 2],
  [560, 20, 3],
  [700, 60, 2],
  [840, 30, 2],
  [930, 150, 3],
  [1010, 60, 2],
  [1090, 220, 2],
  [1160, 90, 3],
  [1230, 180, 2],
  [260, 270, 2],
  [1190, 300, 2],
];
