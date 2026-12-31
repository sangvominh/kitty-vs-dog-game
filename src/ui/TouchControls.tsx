import { useEffect, useRef, useState, type PointerEvent } from 'react';
import type { PlayerId } from '../game/entities/Player';
import { faceUrl } from '../gift/giftCode';
import { useGiftStore } from '../gift/giftStore';
import { stickVector, touchSticks } from '../game/touchInput';
import { GiftFace } from './GiftFace';

/** How far the knob travels from the centre, in CSS pixels */
const STICK_RADIUS = 48;

const STICKS = {
  kitty: { name: 'Kitty', side: 'left-0', rest: 'landscape:left-32', color: 'var(--color-kitty)' },
  doggo: {
    name: 'Doggo',
    side: 'right-0',
    rest: 'landscape:left-[calc(100%-8rem)]',
    color: 'var(--color-doggo)',
  },
} as const;

/**
 * Two thumbsticks: the left half of the screen moves Kitty, the right half moves Doggo. For
 * somebody playing alone, one stick on the whole screen.
 */
export function TouchControls() {
  const companion = useGiftStore((s) => s.companion);
  return (
    <div className="absolute inset-0 touch-none select-none [-webkit-touch-callout:none]">
      {companion !== 'kitty' && <Stick player="kitty" isAlone={companion !== null} />}
      {companion !== 'doggo' && <Stick player="doggo" isAlone={companion !== null} />}
    </div>
  );
}

function Stick({ player, isAlone }: { player: PlayerId; isAlone: boolean }) {
  const { name, side, rest, color } = STICKS[player];
  const photo = useGiftStore((s) => s.active && faceUrl(s.active, player));
  const pointerId = useRef<number | null>(null);
  const knob = useRef<HTMLDivElement>(null);
  /** Where the finger landed; the stick is centred there until it lifts */
  const [origin, setOrigin] = useState<{ x: number; y: number } | null>(null);

  const push = (dx: number, dy: number) => {
    Object.assign(touchSticks[player], stickVector(dx, dy, STICK_RADIUS));

    // Moved directly instead of through state, so dragging does not re-render
    const reach = Math.min(1, STICK_RADIUS / (Math.hypot(dx, dy) || 1));
    if (knob.current) {
      knob.current.style.transform = `translate(${dx * reach}px, ${dy * reach}px)`;
    }
  };

  // Stop the character if the match unmounts while a finger is down
  useEffect(() => () => void Object.assign(touchSticks[player], { x: 0, y: 0 }), [player]);

  const localPoint = (e: PointerEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - box.left, y: e.clientY - box.top };
  };

  const handleDown = (e: PointerEvent<HTMLDivElement>) => {
    if (pointerId.current !== null) return;
    pointerId.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    setOrigin(localPoint(e));
  };

  const handleMove = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerId !== pointerId.current || !origin) return;
    const point = localPoint(e);
    push(point.x - origin.x, point.y - origin.y);
  };

  // Also runs on pointercancel and on any lost capture, so a stick can never stay pushed
  const handleEnd = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerId !== pointerId.current) return;
    pointerId.current = null;
    push(0, 0);
    setOrigin(null);
  };

  return (
    <div
      data-stick={player}
      aria-label={`Cần điều khiển ${name}`}
      className={`absolute inset-y-0 ${isAlone ? 'w-full' : 'w-1/2'} ${side}`}
      onPointerDown={handleDown}
      onPointerMove={handleMove}
      onPointerUp={handleEnd}
      onPointerCancel={handleEnd}
      onLostPointerCapture={handleEnd}
    >
      <div
        className={`pointer-events-none absolute size-32 -translate-x-1/2 rounded-full border-3 border-ink bg-cream/35 ${
          origin
            ? '-translate-y-1/2'
            : `left-1/2 ${isAlone ? '' : rest} bottom-[calc(env(safe-area-inset-bottom)+3rem)] opacity-70 landscape:bottom-[calc(env(safe-area-inset-bottom)+1.25rem)]`
        }`}
        style={origin ? { left: origin.x, top: origin.y } : undefined}
      >
        <div
          ref={knob}
          className="absolute inset-0 m-auto flex size-16 items-center justify-center rounded-full border-3 border-ink"
          style={{ backgroundColor: color }}
        >
          <GiftFace player={player} photo={photo} className="size-11" />
        </div>
      </div>
    </div>
  );
}
