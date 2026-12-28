/** Panels shown over a gift match: a note after each stage, the letter, and a lost match. */
import { useGameStore } from '../game/state/gameStore';
import { STAGE_COUNT, useGiftStore } from '../gift/giftStore';
import { faceUrl } from '../gift/giftCode';
import { GiftFace } from './GiftFace';
import { GiftLetter } from './GiftLetter';
import { Icon } from './Icon';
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
            ? 'Chặng cuối: hạ Người Yêu Cũ để mở thư. Quét dây trúng thì hắn bị choáng.'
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
  const isPreview = useGiftStore((s) => s.isPreview);
  const acceptsTaps = useAcceptsTaps();
  if (!gift) return null;

  return (
    <div role="dialog" aria-modal="true" aria-labelledby="letter-title" className="overlay">
      <GiftLetter gift={gift}>
        <div className="grid gap-3 sm:grid-cols-2">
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
            className={`btn px-3 ${isPreview ? 'btn-primary sm:col-span-2' : ''}`}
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
          Hai bạn chơi tiếp ngay từ chặng {stage}, lần này có thêm máu. Nhớ chạm vào nhau để hồi máu
          nhé.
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
