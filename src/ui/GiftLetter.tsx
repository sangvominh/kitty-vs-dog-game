import type { ReactNode } from 'react';
import { faceUrl, receiverOf, type Gift } from '../gift/giftCode';
import { occasionOf } from '../gift/occasions';
import { GiftFace } from './GiftFace';
import { SoundToggle } from './SoundToggle';

/** The letter at the end of a gift, with the three notes that led to it. */
export function GiftLetter({ gift, children }: { gift: Gift; children: ReactNode }) {
  const { greeting } = occasionOf(gift);
  const notes = gift.notes.filter(Boolean);
  return (
    <article
      aria-labelledby="letter-title"
      className="panel relative w-full max-w-lg animate-pop-in p-6 short:p-4"
    >
      <SoundToggle className="absolute left-3 top-3" />
      <div aria-hidden="true" className="mb-2 flex items-center justify-center">
        <GiftFace player="kitty" photo={faceUrl(gift, 'kitty')} className="size-20 -rotate-6" />
        <span className="material-icons-round z-10 -mx-3 text-4xl text-thread">favorite</span>
        <GiftFace player="doggo" photo={faceUrl(gift, 'doggo')} className="size-20 rotate-6" />
      </div>
      {greeting && (
        <p className="text-center font-display text-lg font-bold text-thread">{greeting}</p>
      )}
      <h2
        id="letter-title"
        className="text-center font-display text-2xl leading-tight font-bold wrap-anywhere"
      >
        Gửi {gift.names[receiverOf(gift)]}
      </h2>
      <p className="well mt-4 p-4 leading-relaxed whitespace-pre-wrap wrap-anywhere">
        {gift.letter}
      </p>
      <p className="mt-2 text-right font-display text-lg font-bold wrap-anywhere">
        {gift.names[gift.from]}
      </p>
      {notes.length > 0 && (
        <ul className="my-4 space-y-2 border-t border-ink/15 pt-4 text-sm">
          {notes.map((note, i) => (
            <li key={i} className="flex gap-2 wrap-anywhere">
              <span aria-hidden="true" className="material-icons-round text-lg text-thread">
                favorite
              </span>
              {note}
            </li>
          ))}
        </ul>
      )}
      {children}
    </article>
  );
}
