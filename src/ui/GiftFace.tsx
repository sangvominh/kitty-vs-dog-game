import type { PlayerId } from '../game/entities/Player';
import { FACE_CIRCLE } from '../gift/facePhoto';

interface GiftFaceProps {
  player: PlayerId;
  /** Photo shown in place of the character's face; the default art without one */
  photo?: string | null;
  className?: string;
}

/** Kitty or Doggo, wearing the face from a gift. Matches drawCharacter(), used in the match. */
export function GiftFace({ player, photo, className = '' }: GiftFaceProps) {
  return (
    <span className={`relative block shrink-0 ${className}`}>
      <img src={`${import.meta.env.BASE_URL}assets/${player}.svg`} alt="" className="size-full" />
      {photo && (
        <img
          src={photo}
          alt=""
          className="absolute rounded-full border-3 border-ink object-cover"
          style={{
            left: `${(FACE_CIRCLE.x - FACE_CIRCLE.radius) * 100}%`,
            top: `${(FACE_CIRCLE.y - FACE_CIRCLE.radius) * 100}%`,
            width: `${FACE_CIRCLE.radius * 200}%`,
            height: `${FACE_CIRCLE.radius * 200}%`,
          }}
        />
      )}
    </span>
  );
}
