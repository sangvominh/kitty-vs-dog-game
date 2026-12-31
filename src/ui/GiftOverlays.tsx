/** Panels shown over a gift match: a note after each stage, the letter, and a lost match. */
import { useEffect, useState } from 'react';
import { playSound } from '../game/audio/gameAudio';
import { useGameStore } from '../game/state/gameStore';
import { STAGE_COUNT, useGiftStore } from '../gift/giftStore';
import { bossOf, faceUrl, type Gift } from '../gift/giftCode';
import { GiftFace } from './GiftFace';
import { GiftLetter } from './GiftLetter';
import { Icon } from './Icon';
import { KeepLetterButton } from './KeepLetterButton';
import { leaveMatch } from './leaveMatch';
import { useAcceptsTaps } from './useAcceptsTaps';

export function GiftNoteOverlay() {
  const gift = useGiftStore((s) => s.active);
  const nextStage = useGameStore((s) => s.waveNumber);
  const setGameState = useGameStore((s) => s.setGameState);
  const acceptsTaps = useAcceptsTaps();
  if (!gift) return null;

  const cleared = nextStage - 1;
  const note = gift.notes[cleared - 1];
  return (
    <div role="dialog" aria-modal="true" aria-labelledby="note-title" className="overlay">
      <div className="panel w-full max-w-md animate-pop-in p-6 text-center short:p-4">
        <h2 id="note-title" className="font-display text-2xl leading-tight font-bold">
          Qua chặng {cleared}!
        </h2>
        {note ? (
          <figure className="well my-4 p-4 short:my-2 short:p-3">
            <GiftFace
              player={gift.from}
              photo={faceUrl(gift, gift.from)}
              className="mx-auto size-20 short:size-12"
            />
            <blockquote className="mt-2 text-lg leading-snug font-semibold wrap-anywhere">
              {note}
            </blockquote>
            <figcaption className="mt-1 text-sm">{gift.names[gift.from]}</figcaption>
          </figure>
        ) : (
          <div className="h-4" />
        )}
        <p className="mb-4 text-sm font-semibold short:mb-2">
          {nextStage === STAGE_COUNT
            ? `Chặng cuối: hạ ${bossOf(gift)} để mở thư. Quét dây trúng thì trùm bị choáng.`
            : `Còn ${STAGE_COUNT - cleared} chặng nữa là tới lá thư.`}
        </p>
        <button
          type="button"
          autoFocus
          className="btn btn-primary w-full text-xl"
          onClick={() => acceptsTaps && setGameState('playing')}
        >
          <Icon name="play_arrow" />
          Đi tiếp
        </button>
      </div>
    </div>
  );
}

export function GiftLetterOverlay({ onReply }: { onReply: () => void }) {
  const gift = useGiftStore((s) => s.active);
  const [hugging, setHugging] = useState(
    () => !matchMedia('(prefers-reduced-motion: reduce)').matches,
  );
  if (!gift) return null;
  return hugging ? (
    <HugScene gift={gift} onEnd={() => setHugging(false)} />
  ) : (
    <LetterPanel gift={gift} onReply={onReply} />
  );
}

/** When the two characters touch, as timed by the meet-* animations in index.css */
const MEET_MS = 950;
const HUG_SCENE_MS = 3200;

/** x offset in rem and delay in ms of the hearts that rise from the hug */
const HEARTS = [
  [0, 0],
  [-4, 150],
  [4, 300],
  [-2, 550],
  [2.5, 700],
  [-5, 850],
  [5, 1000],
];

/** With the Ex-Lover gone, the pair runs into each other's arms before the letter opens. */
function HugScene({ gift, onEnd }: { gift: Gift; onEnd: () => void }) {
  const acceptsTaps = useAcceptsTaps();

  useEffect(() => {
    const meet = setTimeout(() => playSound('hug'), MEET_MS);
    return () => clearTimeout(meet);
  }, []);

  useEffect(() => {
    const end = setTimeout(onEnd, HUG_SCENE_MS);
    return () => clearTimeout(end);
  }, [onEnd]);

  return (
    <div className="overlay overflow-hidden" onClick={() => acceptsTaps && onEnd()}>
      <div className="flex flex-col items-center gap-6 text-center text-on-stage short:gap-2">
        <div aria-hidden="true" className="relative flex">
          <div className="animate-meet-left">
            <GiftFace
              player="kitty"
              photo={faceUrl(gift, 'kitty')}
              className="-mr-5 size-36 sm:size-48 short:size-28"
            />
          </div>
          <div className="animate-meet-right">
            <GiftFace
              player="doggo"
              photo={faceUrl(gift, 'doggo')}
              className="-ml-5 size-36 sm:size-48 short:size-28"
            />
          </div>
          {HEARTS.map(([x, delay]) => (
            <span
              key={delay}
              className="material-icons-round absolute top-4 left-1/2 animate-float-up text-5xl text-stage-thread"
              style={{ marginLeft: `${x - 1.5}rem`, animationDelay: `${MEET_MS + delay}ms` }}
            >
              favorite
            </span>
          ))}
        </div>
        <p
          role="status"
          className="font-display text-3xl leading-tight font-extrabold text-balance sm:text-5xl short:text-2xl"
        >
          Hai bạn làm được rồi!
        </p>
      </div>
    </div>
  );
}

function LetterPanel({ gift, onReply }: { gift: Gift; onReply: () => void }) {
  const isPreview = useGiftStore((s) => s.isPreview);
  const acceptsTaps = useAcceptsTaps();

  return (
    <div role="dialog" aria-modal="true" aria-labelledby="letter-title" className="overlay">
      <GiftLetter gift={gift}>
        <div className="grid gap-3 sm:grid-cols-2">
          <KeepLetterButton gift={gift} />
          {!isPreview && (
            <button
              type="button"
              className="btn btn-primary px-3"
              onClick={() => acceptsTaps && onReply()}
            >
              <Icon name="card_giftcard" />
              Tạo quà đáp lại
            </button>
          )}
          <button
            type="button"
            className={`btn px-3 ${isPreview ? 'btn-primary' : 'sm:col-span-2'}`}
            onClick={() => acceptsTaps && leaveMatch()}
          >
            {isPreview ? 'Quay lại soạn quà' : 'Xong'}
          </button>
        </div>
      </GiftLetter>
    </div>
  );
}

export function GiftLostOverlay() {
  const stage = useGameStore((s) => s.waveNumber);
  const restart = useGameStore((s) => s.restart);
  const isPreview = useGiftStore((s) => s.isPreview);
  const acceptsTaps = useAcceptsTaps();

  return (
    <div role="dialog" aria-modal="true" aria-labelledby="lost-title" className="overlay">
      <div className="panel w-full max-w-md animate-pop-in p-6 text-center short:p-4">
        <h2 id="lost-title" className="font-display text-3xl leading-tight font-bold">
          Suýt nữa thôi!
        </h2>
        <p className="mt-2 mb-5">
          Hai bạn chơi tiếp ngay từ chặng {stage}, lần này nhiều máu hơn và ít quái hơn. Nhớ chạm
          vào nhau để hồi máu nhé.
        </p>
        <div className="grid gap-3">
          <button
            type="button"
            autoFocus
            className="btn btn-primary text-xl"
            onClick={() => acceptsTaps && restart()}
          >
            <Icon name="replay" />
            Chơi tiếp chặng {stage}
          </button>
          <button type="button" className="btn" onClick={() => acceptsTaps && leaveMatch()}>
            {isPreview ? 'Quay lại soạn quà' : 'Nghỉ một lát'}
          </button>
        </div>
      </div>
    </div>
  );
}
