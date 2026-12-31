import type { Occasion } from '../gift/occasions';
import { Icon } from './Icon';

/** From the tap until the letter is out of the envelope: the flap, then the letter */
export const ENVELOPE_OPENS_MS = 1300;

interface EnvelopeProps {
  receiver: string;
  occasion: Occasion;
  isOpening: boolean;
  onOpen: () => void;
}

/** A sealed envelope that opens when tapped. */
export function Envelope({ receiver, occasion, isOpening, onOpen }: EnvelopeProps) {
  const { envelope: colors, icon } = occasion;
  /** SVG groups turn around the top edge of the envelope, where the flap is hinged */
  const hinge = { transformOrigin: '150px 90px' };
  return (
    <button
      type="button"
      aria-label="Mở quà"
      disabled={isOpening}
      onClick={onOpen}
      className="flex w-full max-w-sm flex-col items-center rounded-3xl short:max-w-56"
    >
      <span className={`relative block w-full ${isOpening ? '' : 'animate-bob'}`}>
        <svg
          viewBox="0 0 300 290"
          aria-hidden="true"
          className="-mt-14 block w-full stroke-ink sm:-mt-20 short:-mt-12"
          strokeWidth="4"
          strokeLinejoin="round"
        >
          {/* Flap, once it stands open behind the letter */}
          <path
            d="M12 90 L150 6 L288 90 Z"
            fill={colors.inside}
            className="transition-transform delay-250 duration-250 ease-out"
            style={{ ...hinge, transform: isOpening ? 'none' : 'scaleY(0)' }}
          />
          <rect x="12" y="90" width="276" height="180" rx="12" fill={colors.inside} />
          <g
            className="transition-transform delay-500 duration-600 ease-out"
            style={{ transform: isOpening ? 'translateY(-70px)' : 'none' }}
          >
            <rect x="36" y="102" width="228" height="150" rx="8" className="fill-cream" />
            <path
              d="M150 158c-34-24-24-44-10-44 6 0 10 5 10 9 0-4 4-9 10-9 14 0 24 20-10 44z"
              className="fill-thread stroke-none"
            />
          </g>
          {/* Front pocket */}
          <path
            d="M12 90 L150 184 L288 90 V258 a12 12 0 0 1 -12 12 H24 a12 12 0 0 1 -12 -12 Z"
            fill={colors.front}
          />
          {/* Flap while closed, with its seal */}
          <g
            className="transition-transform duration-250 ease-in"
            style={{ ...hinge, transform: isOpening ? 'scaleY(0)' : 'none' }}
          >
            <path d="M14 90 H286 L160 184 Q150 191 140 184 Z" fill={colors.flap} />
            <circle cx="150" cy="176" r="24" fill={colors.seal} />
            <text
              x="150"
              y="191"
              textAnchor="middle"
              style={{ fontSize: 30 }}
              fill={colors.icon}
              className="material-icons-round stroke-none"
            >
              {icon}
            </text>
          </g>
        </svg>
        <span
          className="absolute inset-x-6 bottom-[9%] truncate text-center font-display text-xl font-bold short:text-base"
          style={{ color: colors.text }}
        >
          Gửi {receiver}
        </span>
      </span>
      <span
        className={`btn btn-primary mt-4 w-full py-3 text-2xl transition-opacity short:mt-1 short:py-1 short:text-xl ${isOpening ? 'opacity-0' : ''}`}
      >
        <Icon name="card_giftcard" className="text-2xl" />
        Mở quà
      </span>
    </button>
  );
}
