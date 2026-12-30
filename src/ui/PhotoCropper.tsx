import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { cropFace } from '../gift/facePhoto';

const MAX_ZOOM = 5;
/** Side of the canvas in its own pixels; CSS scales it to the dialog */
const VIEW = 480;

interface Crop {
  x: number;
  y: number;
  zoom: number;
}

interface PhotoCropperProps {
  photo: HTMLCanvasElement;
  name: string;
  onDone: (face: string) => void;
  onCancel: () => void;
}

/** Drag and zoom a photo until the face fills the circle. */
export function PhotoCropper({ photo, name, onDone, onCancel }: PhotoCropperProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  /** Centre in photo pixels. Faces tend to be in the upper part of a portrait. */
  const [crop, setCrop] = useState<Crop>({
    x: photo.width / 2,
    y: Math.min(photo.height / 2, photo.width * 0.6),
    zoom: 1,
  });
  /** Fingers on the photo: one drags it, two also zoom it */
  const fingers = useRef(new Map<number, { x: number; y: number }>());

  const { left, top, side } = cropArea(photo, crop);

  useEffect(() => {
    const ctx = canvas.current?.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#fff8ea';
    ctx.fillRect(0, 0, VIEW, VIEW);
    ctx.drawImage(photo, left, top, side, side, 0, 0, VIEW, VIEW);
  }, [photo, left, top, side]);

  /**
   * Move by a share of the crop's side, and zoom. Works from the previous state, because two
   * fingers send two events before the next render.
   */
  const adjust = (dx: number, dy: number, zoomBy = 1) =>
    setCrop((previous) => {
      const area = cropArea(photo, previous);
      return {
        x: area.left + area.side * (0.5 + dx),
        y: area.top + area.side * (0.5 + dy),
        zoom: clamp(previous.zoom * zoomBy, 1, MAX_ZOOM),
      };
    });

  const handleMove = (e: PointerEvent<HTMLCanvasElement>) => {
    if (!fingers.current.has(e.pointerId)) return;
    const before = spanOf(fingers.current);
    fingers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const after = spanOf(fingers.current);

    const width = e.currentTarget.clientWidth;
    const zoomBy = before.distance > 0 ? after.distance / before.distance : 1;
    adjust((before.x - after.x) / width, (before.y - after.y) / width, zoomBy);
  };

  const handleEnd = (e: PointerEvent) => fingers.current.delete(e.pointerId);

  const handleKey = (e: KeyboardEvent) => {
    const step = 1 / 20;
    const moves: Record<string, [number, number]> = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
      ArrowDown: [0, step],
    };
    const move = moves[e.key];
    if (!move) return;
    e.preventDefault();
    adjust(...move);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="crop-title"
      className="overlay fixed z-50"
      onKeyDown={(e) => e.key === 'Escape' && onCancel()}
    >
      <div className="panel w-full max-w-sm p-5 text-center short:flex short:max-w-2xl short:items-center short:gap-5 short:p-3">
        <div className="short:shrink-0">
          <h2 id="crop-title" className="font-display text-xl font-bold">
            Canh gương mặt {name}
          </h2>
          <p className="mb-3 text-sm short:mb-1">
            Kéo và phóng ảnh để gương mặt nằm gọn trong vòng tròn.
          </p>
          <canvas
            ref={canvas}
            width={VIEW}
            height={VIEW}
            tabIndex={0}
            aria-label="Ảnh đang canh. Dùng phím mũi tên để dời ảnh."
            className="mx-auto aspect-square w-full max-w-72 cursor-grab touch-none rounded-full border-3 border-ink active:cursor-grabbing short:w-48"
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              fingers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
            }}
            onPointerMove={handleMove}
            onPointerUp={handleEnd}
            onPointerCancel={handleEnd}
            onKeyDown={handleKey}
          />
        </div>
        <div className="short:flex-1">
          <label className="mt-4 flex items-center gap-3 text-sm font-semibold">
            Phóng to
            <input
              type="range"
              min={1}
              max={MAX_ZOOM}
              step={0.05}
              value={crop.zoom}
              onChange={(e) => {
                const zoom = Number(e.target.value);
                setCrop((previous) => ({ ...previous, zoom }));
              }}
              className="h-11 flex-1 accent-thread"
            />
          </label>
          <div className="mt-3 grid grid-cols-2 gap-3">
            <button type="button" className="btn" onClick={onCancel}>
              Hủy
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => onDone(cropFace(photo, left, top, side))}
            >
              Dùng ảnh này
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

/** The square to cut out, kept inside the photo, also after zooming out */
function cropArea(photo: HTMLCanvasElement, { x, y, zoom }: Crop) {
  const side = Math.min(photo.width, photo.height) / zoom;
  return {
    side,
    left: clamp(x - side / 2, 0, photo.width - side),
    top: clamp(y - side / 2, 0, photo.height - side),
  };
}

/** Middle of the fingers, and how far the first two are apart (0 with a single finger) */
function spanOf(fingers: Map<number, { x: number; y: number }>) {
  const [a, b = a] = fingers.values();
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, distance: Math.hypot(a.x - b.x, a.y - b.y) };
}
