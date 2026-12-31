import { useEffect, useRef, useState } from 'react';
import { bossOf, faceUrl, NOTE_COUNT, OldBrowserError, receiverOf } from '../gift/giftCode';
import { playSound } from '../game/audio/gameAudio';
import { asksForFile } from '../gift/giftLink';
import { occasionOf } from '../gift/occasions';
import { useGiftStore } from '../gift/giftStore';
import { Envelope, ENVELOPE_OPENS_MS } from './Envelope';
import { GiftLetter } from './GiftLetter';
import { Icon } from './Icon';
import { KeepLetterButton } from './KeepLetterButton';
import { MenuScene } from './MenuScene';
import { Couple } from './PlayerCard';
import { SoundToggle } from './SoundToggle';

interface GiftOpeningProps {
  onPlay: () => void;
  onReply: () => void;
  onClose: () => void;
}

/** What the receiver sees first: who the gift is from, how to play, and one button to open it. */
export function GiftOpening({ onPlay, onReply, onClose }: GiftOpeningProps) {
  const gift = useGiftStore((s) => s.active);
  const { stage, finished } = useGiftStore((s) => s.progress);
  const open = useGiftStore((s) => s.open);
  const replay = useGiftStore((s) => s.replay);
  const [problem, setProblem] = useState<
    'none' | 'damaged-link' | 'damaged-file' | 'needs-file' | 'old-browser'
  >(() => (asksForFile(location.hash) ? 'needs-file' : 'none'));
  /** Choosing how to play a gift once more */
  const [replaying, setReplaying] = useState(false);
  const [envelope, setEnvelope] = useState<'sealed' | 'opening' | 'open'>('sealed');
  const setAlone = useGiftStore((s) => s.setAlone);
  const play = (alone: boolean) => {
    setAlone(alone);
    onPlay();
  };
  const [readingLetter, setReadingLetter] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (useGiftStore.getState().active || asksForFile(location.hash)) return;
    open(location.hash).catch((err) => {
      console.warn('[GiftOpening] Could not open the gift:', err);
      setProblem(err instanceof OldBrowserError ? 'old-browser' : 'damaged-link');
    });
  }, [open]);

  useEffect(() => {
    if (envelope !== 'opening') return;
    const timer = setTimeout(() => setEnvelope('open'), ENVELOPE_OPENS_MS);
    return () => clearTimeout(timer);
  }, [envelope]);

  const openFile = async (file: File | undefined) => {
    if (!file) return;
    try {
      await open(await file.text());
    } catch (err) {
      setProblem(err instanceof OldBrowserError ? 'old-browser' : 'damaged-file');
    }
  };

  let content;
  if (gift && readingLetter) {
    content = (
      <GiftLetter gift={gift}>
        <div className="grid gap-3 sm:grid-cols-2">
          <KeepLetterButton gift={gift} />
          <button type="button" className="btn" onClick={() => setReadingLetter(false)}>
            Xong
          </button>
        </div>
      </GiftLetter>
    );
  } else if (gift) {
    const receiver = gift.names[receiverOf(gift)];
    const occasion = occasionOf(gift);
    const title = (
      <h1
        className={`text-center font-display text-3xl leading-tight font-extrabold text-balance wrap-anywhere transition-opacity sm:text-5xl short:text-2xl ${envelope === 'opening' ? 'opacity-0' : ''}`}
      >
        {occasion.greeting && (
          <span className="block text-xl font-bold text-stage-thread sm:text-3xl short:text-base">
            {occasion.greeting}
          </span>
        )}
        {gift.names[gift.from]} gửi {receiver} một món quà
      </h1>
    );
    const isNew = !finished && stage === 1;
    content =
      isNew && envelope !== 'open' ? (
        <>
          {title}
          <Envelope
            receiver={receiver}
            occasion={occasion}
            isOpening={envelope === 'opening'}
            onOpen={() => {
              playSound('openEnvelope');
              setEnvelope('opening');
            }}
          />
        </>
      ) : (
        <>
          {title}
          <Couple
            names={gift.names}
            photos={{ kitty: faceUrl(gift, 'kitty'), doggo: faceUrl(gift, 'doggo') }}
          />
          <div className="panel w-full max-w-md p-5 text-center short:max-w-2xl short:p-3">
            {finished && !replaying ? (
              <>
                <p className="mb-4 font-semibold short:mb-2">Hai bạn đã mở món quà này rồi.</p>
                <div className="grid gap-3 short:grid-cols-3">
                  <button
                    type="button"
                    className="btn btn-primary px-3"
                    onClick={() => setReadingLetter(true)}
                  >
                    <Icon name="mail" />
                    Đọc lại thư
                  </button>
                  <button
                    type="button"
                    className="btn px-3"
                    onClick={() => {
                      replay();
                      setReplaying(true);
                    }}
                  >
                    <Icon name="replay" />
                    Chơi lại
                  </button>
                  <button type="button" className="btn px-3" onClick={onReply}>
                    <Icon name="card_giftcard" />
                    Tạo quà đáp lại
                  </button>
                </div>
              </>
            ) : (
              <>
                <p className="mb-4 short:mb-2">
                  Qua {NOTE_COUNT} chặng rồi hạ {bossOf(gift)} để đọc thư. Ở xa nhau thì chơi một
                  mình, {gift.names[gift.from]} tự đi cùng bạn.
                </p>
                <div className="grid gap-3 short:grid-cols-2">
                  <button
                    type="button"
                    autoFocus
                    className="btn btn-primary px-3 text-lg"
                    onClick={() => play(false)}
                  >
                    <Icon name="group" className="text-2xl" />
                    Cùng chơi hai người
                  </button>
                  <button type="button" className="btn px-3 text-lg" onClick={() => play(true)}>
                    <Icon name="person" className="text-2xl" />
                    Chơi một mình
                  </button>
                </div>
                {stage > 1 && (
                  <p className="mt-3 text-sm font-semibold short:mt-1">
                    Chơi tiếp từ chặng {stage}.
                  </p>
                )}
              </>
            )}
          </div>
        </>
      );
  } else if (problem === 'none') {
    content = (
      <p role="status" className="font-display text-2xl font-bold">
        Đang mở quà…
      </p>
    );
  } else {
    const needsFile = problem === 'needs-file';
    content = (
      <div className="panel w-full max-w-md p-6 text-center">
        <h1 className="font-display text-2xl leading-tight font-bold">
          {needsFile ? 'Chọn tệp quà' : 'Món quà này chưa mở được'}
        </h1>
        <p role={needsFile ? undefined : 'alert'} className="mt-2 mb-5">
          {problem === 'needs-file' &&
            'Chọn tệp qua-day-to-hong.txt mà người ấy gửi cho bạn. Bạn cần lưu tệp về máy trước.'}
          {problem === 'damaged-link' &&
            'Link bị thiếu một đoạn, thường là do app nhắn tin cắt bớt. Bạn nhờ người gửi bấm "Gửi bằng tệp", rồi chọn tệp đó ở đây.'}
          {problem === 'old-browser' &&
            'Trình duyệt trên máy này cũ quá nên không mở được quà. Bạn cập nhật máy, hoặc mở link này trên một máy mới hơn nhé.'}
          {problem === 'damaged-file' &&
            'Tệp này không chứa món quà nào, hoặc đã bị hỏng. Bạn chọn lại, hoặc nhờ người gửi gửi lại tệp.'}
        </p>
        {problem !== 'old-browser' && (
          <>
            <button
              type="button"
              className="btn btn-primary w-full"
              onClick={() => fileInput.current?.click()}
            >
              <Icon name="attach_file" />
              Chọn tệp quà
            </button>
            <input
              ref={fileInput}
              type="file"
              className="hidden"
              onChange={(e) => {
                openFile(e.target.files?.[0]);
                e.target.value = '';
              }}
            />
          </>
        )}
      </div>
    );
  }

  return (
    <div className="absolute inset-0 z-30 text-on-stage">
      <MenuScene />
      <div className="absolute inset-0 flex overflow-y-auto">
        <main className="relative m-auto flex w-full max-w-4xl flex-col items-center gap-5 px-4 py-6 sm:gap-8 short:gap-1 short:py-2">
          {content}
          {!readingLetter && (
            <button
              type="button"
              className="min-h-11 px-4 font-semibold underline"
              onClick={onClose}
            >
              Về menu game
            </button>
          )}
        </main>
        {gift && !readingLetter && <SoundToggle className="absolute left-3 top-3" />}
      </div>
    </div>
  );
}
