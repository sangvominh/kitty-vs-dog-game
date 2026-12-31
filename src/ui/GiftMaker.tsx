import { useEffect, useRef, useState } from 'react';
import type { PlayerId } from '../game/entities/Player';
import { PRESET_BACKGROUNDS } from '../game/state/backgroundStore';
import { readPhoto } from '../gift/facePhoto';
import { bossOf, faceUrl, LIMITS, PLAYER_IDS, receiverOf, type Gift } from '../gift/giftCode';
import { OCCASIONS } from '../gift/occasions';
import { useGiftStore } from '../gift/giftStore';
import { BackgroundPreview } from './BackgroundPreview';
import { GiftFace } from './GiftFace';
import { GiftSendDialog } from './GiftSendDialog';
import { Icon } from './Icon';
import { MenuScene } from './MenuScene';
import { PhotoCropper } from './PhotoCropper';

const NOTE_HINTS = [
  'Một kỷ niệm hai đứa hay nhắc lại',
  'Một điều mình thích ở người ấy',
  'Một điều mình chưa kịp nói',
];

const CHARACTERS: Record<PlayerId, string> = { kitty: 'Kitty', doggo: 'Doggo' };

interface GiftMakerProps {
  onPreview: () => void;
  onClose: () => void;
}

/** One page to put a gift together: the two people, three notes, and the letter. */
export function GiftMaker({ onPreview, onClose }: GiftMakerProps) {
  const gift = useGiftStore((s) => s.draft);
  const loaded = useGiftStore((s) => s.draftLoaded);
  const loadDraft = useGiftStore((s) => s.loadDraft);
  const edit = useGiftStore((s) => s.editDraft);
  const [showMissing, setShowMissing] = useState(false);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    loadDraft();
  }, [loadDraft]);

  const missing = missingField(gift);

  /** Run the action, or point at the first field that still has to be filled in */
  const whenComplete = (action: () => void) => {
    if (!missing) return action();
    setShowMissing(true);
    document.getElementById(missing)?.focus();
  };

  if (!loaded) {
    return (
      <div className="absolute inset-0 z-30">
        <MenuScene />
        <p role="status" className="absolute inset-0 m-auto h-fit text-center font-semibold">
          Đang mở món quà đang soạn…
        </p>
      </div>
    );
  }

  const receiver = gift.names[receiverOf(gift)] || 'người ấy';
  const error = (field: string) =>
    showMissing && isMissing(gift, field) ? (
      <p id={`${field}-error`} className="mt-1 text-sm font-semibold text-thread">
        {field === 'gift-letter' ? 'Bạn viết vài dòng nhé.' : 'Bạn điền tên nhé.'}
      </p>
    ) : null;

  return (
    <div className="absolute inset-0 z-30">
      <MenuScene />
      <div className="absolute inset-0 flex justify-center sm:p-4">
        <div className="panel flex w-full max-w-2xl flex-col overflow-hidden max-sm:rounded-none max-sm:border-0">
          <header className="flex shrink-0 items-center gap-2 border-b border-ink/15 px-4 py-2 short:py-0">
            <Icon name="card_giftcard" className="text-2xl text-thread" />
            <h1 className="flex-1 font-display text-xl font-bold">Tạo quà</h1>
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng"
              title="Đóng"
              className="flex size-11 items-center justify-center rounded-full text-xl hover:bg-cream-dark"
            >
              <Icon name="close" />
            </button>
          </header>

          <main className="flex-1 space-y-7 overflow-y-auto px-4 py-5 sm:px-6">
            <section aria-labelledby="who-heading">
              <SectionTitle id="who-heading" title="Hai bạn là ai?">
                Hai gương mặt này sẽ chạy trong game.
              </SectionTitle>
              <div className="grid grid-cols-2 gap-3">
                {PLAYER_IDS.map((player) => (
                  <PersonFields key={player} player={player} gift={gift} edit={edit}>
                    {error(`gift-name-${player}`)}
                  </PersonFields>
                ))}
              </div>
            </section>

            <section aria-labelledby="occasion-heading">
              <SectionTitle id="occasion-heading" title="Tặng dịp gì?">
                Phong bì và lời chúc đổi theo dịp.
              </SectionTitle>
              <div className="flex flex-wrap gap-2">
                {OCCASIONS.map(({ id, name, icon, envelope }) => (
                  <label
                    key={id}
                    className="relative flex min-h-11 cursor-pointer items-center gap-2 rounded-full border-2 border-ink/15 bg-white py-1 pr-4 pl-1.5 text-sm font-semibold has-checked:border-thread has-checked:ring-2 has-checked:ring-thread/40 has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-ink"
                  >
                    <input
                      type="radio"
                      name="gift-occasion"
                      checked={gift.occasion === id}
                      onChange={() => edit({ occasion: id })}
                      className="sr-only"
                    />
                    <span
                      className="flex size-8 items-center justify-center rounded-full"
                      style={{ backgroundColor: envelope.seal, color: envelope.icon }}
                    >
                      <Icon name={icon} className="text-lg" />
                    </span>
                    <span>{name}</span>
                  </label>
                ))}
              </div>
            </section>

            <section aria-labelledby="background-heading">
              <SectionTitle id="background-heading" title="Khung cảnh">
                Nơi hai bạn chơi cùng nhau.
              </SectionTitle>
              <div className="grid grid-cols-3 gap-2 sm:gap-3">
                {PRESET_BACKGROUNDS.map(({ id, name }) => (
                  <label
                    key={id}
                    className="relative cursor-pointer overflow-hidden rounded-xl border-2 border-ink/15 bg-white text-center text-xs font-semibold has-checked:border-thread has-checked:ring-2 has-checked:ring-thread/40 has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-ink sm:text-sm"
                  >
                    <input
                      type="radio"
                      name="gift-background"
                      checked={gift.background === id}
                      onChange={() => edit({ background: id })}
                      className="sr-only"
                    />
                    <span className="block aspect-video">
                      <BackgroundPreview id={id} />
                    </span>
                    <span className="block px-1 py-2">{name}</span>
                  </label>
                ))}
              </div>
            </section>

            <section aria-labelledby="notes-heading">
              <SectionTitle id="notes-heading" title="Ba lời nhắn mở dần">
                Qua mỗi chặng, {receiver} đọc được một lời. Bỏ trống cũng được.
              </SectionTitle>
              <div className="space-y-3">
                {gift.notes.map((note, i) => (
                  <label key={i} className="block">
                    <span className="text-sm font-semibold">Chặng {i + 1}</span>
                    <input
                      type="text"
                      value={note}
                      maxLength={LIMITS.note}
                      placeholder={NOTE_HINTS[i]}
                      onChange={(e) =>
                        edit({ notes: gift.notes.map((n, j) => (j === i ? e.target.value : n)) })
                      }
                      className="field"
                    />
                  </label>
                ))}
              </div>
            </section>

            <section>
              <SectionTitle id="boss-heading" title="Trùm cuối tên gì?">
                Kẻ ngáng đường hai bạn phải hạ, ví dụ Khoảng Cách. Bỏ trống thì là Người Yêu Cũ.
              </SectionTitle>
              <input
                type="text"
                aria-labelledby="boss-heading"
                value={gift.boss}
                maxLength={LIMITS.boss}
                placeholder="Người Yêu Cũ"
                onChange={(e) => edit({ boss: e.target.value })}
                className="field"
              />
            </section>

            <section>
              <SectionTitle id="letter-heading" title="Lá thư cuối">
                Mở ra khi hạ được {bossOf(gift)}.
              </SectionTitle>
              <textarea
                id="gift-letter"
                aria-labelledby="letter-heading"
                aria-describedby={showMissing ? 'gift-letter-error' : undefined}
                aria-invalid={showMissing && !gift.letter.trim()}
                rows={6}
                value={gift.letter}
                maxLength={LIMITS.letter}
                placeholder={`Gửi ${receiver},`}
                onChange={(e) => edit({ letter: e.target.value })}
                className="field resize-y"
              />
              <p className="mt-1 text-right text-xs tabular-nums">
                {gift.letter.length}/{LIMITS.letter}
              </p>
              {error('gift-letter')}
            </section>
          </main>

          <footer className="flex shrink-0 gap-3 border-t border-ink/15 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] short:py-1.5">
            <button
              type="button"
              className="btn flex-1 px-3"
              onClick={() => whenComplete(onPreview)}
            >
              <Icon name="visibility" />
              Chơi thử
            </button>
            <button
              type="button"
              className="btn btn-primary flex-1 px-3"
              onClick={() => whenComplete(() => setSending(true))}
            >
              <Icon name="send" />
              Gửi quà
            </button>
          </footer>
        </div>
      </div>
      {sending && <GiftSendDialog gift={gift} onClose={() => setSending(false)} />}
    </div>
  );
}

const REQUIRED = [...PLAYER_IDS.map((player) => `gift-name-${player}`), 'gift-letter'];

function isMissing(gift: Gift, field: string): boolean {
  if (field === 'gift-letter') return !gift.letter.trim();
  return !gift.names[field.replace('gift-name-', '') as PlayerId].trim();
}

/** Element id of the first required field that is empty */
function missingField(gift: Gift): string | undefined {
  return REQUIRED.find((field) => isMissing(gift, field));
}

interface SectionTitleProps {
  id: string;
  title: string;
  children: React.ReactNode;
}

function SectionTitle({ id, title, children }: SectionTitleProps) {
  return (
    <div className="mb-3">
      <h2 id={id} className="font-display text-xl leading-tight font-bold">
        {title}
      </h2>
      <p className="text-sm">{children}</p>
    </div>
  );
}

interface PersonFieldsProps {
  player: PlayerId;
  gift: Gift;
  edit: (changes: Partial<Gift>) => void;
  /** Error message */
  children: React.ReactNode;
}

function PersonFields({ player, gift, edit, children }: PersonFieldsProps) {
  const fileInput = useRef<HTMLInputElement>(null);
  const [photo, setPhoto] = useState<HTMLCanvasElement | null>(null);
  const [reading, setReading] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const character = CHARACTERS[player];
  const name = gift.names[player];
  const face = faceUrl(gift, player);

  const choosePhoto = async (file: File | undefined) => {
    if (!file) return;
    setPhotoError(null);
    setReading(true);
    try {
      setPhoto(await readPhoto(file));
    } catch (err) {
      setPhotoError((err as Error).message);
    } finally {
      setReading(false);
    }
  };

  const removePhoto = () => {
    const faces = { ...gift.faces };
    delete faces[player];
    edit({ faces });
  };

  return (
    <div className="well flex min-w-0 flex-col items-center p-3">
      <GiftFace player={player} photo={face} className="size-24" />
      <button
        type="button"
        disabled={reading}
        className="btn mt-2 w-full px-2 text-sm"
        aria-label={`${face ? 'Đổi' : 'Thêm'} ảnh cho ${character}`}
        onClick={() => fileInput.current?.click()}
      >
        <Icon name="add_a_photo" className="text-lg" />
        {reading ? 'Đang mở…' : face ? 'Đổi ảnh' : 'Thêm ảnh'}
      </button>
      <input
        ref={fileInput}
        type="file"
        accept="image/*"
        data-player={player}
        className="hidden"
        onChange={(e) => {
          choosePhoto(e.target.files?.[0]);
          e.target.value = ''; // so the same photo can be chosen again
        }}
      />
      {face && (
        <button type="button" className="min-h-11 text-sm underline" onClick={removePhoto}>
          Bỏ ảnh
        </button>
      )}
      {photoError && (
        <p role="alert" className="mt-1 text-sm font-semibold text-thread">
          {photoError}
        </p>
      )}

      <label className="mt-2 block w-full">
        <span className="text-sm font-semibold">Tên của {character}</span>
        <input
          id={`gift-name-${player}`}
          type="text"
          value={name}
          maxLength={LIMITS.name}
          autoComplete="off"
          onChange={(e) => edit({ names: { ...gift.names, [player]: e.target.value } })}
          className="field"
        />
      </label>
      {children}
      <label className="mt-2 flex min-h-11 w-full items-center gap-2 text-sm font-semibold">
        <input
          type="radio"
          name="gift-from"
          checked={gift.from === player}
          onChange={() => edit({ from: player })}
          className="size-5 accent-thread"
        />
        Đây là mình
      </label>

      {photo && (
        <PhotoCropper
          photo={photo}
          name={name || character}
          onCancel={() => setPhoto(null)}
          onDone={(cropped) => {
            edit({ faces: { ...gift.faces, [player]: cropped } });
            setPhoto(null);
          }}
        />
      )}
    </div>
  );
}
