import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { cropFace } from '../gift/facePhoto';

const MAX_ZOOM = 5;
/** Side of the canvas in its own pixels; CSS scales it to the dialog */
const VIEW = 480;

interface PhotoCropperProps {
  photo: HTMLCanvasElement;
  name: string;
  onDone: (face: string) => void;
  onCancel: () => void;
}

/** Drag and zoom a photo until the face fills the circle. */
export function PhotoCropper({ photo, name, onDone, onCancel }: PhotoCropperProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [zoom, setZoom] = useState(1);
  /** Centre of the crop, in photo pixels. Faces tend to be in the upper part of a portrait. */
  const [centre, setCentre] = useState({
    x: photo.width / 2,
    y: Math.min(photo.height / 2, photo.width * 0.6),
  });
  const dragFrom = useRef<{ x: number; y: number } | null>(null);

  const side = Math.min(photo.width, photo.height) / zoom;
  // Keep the crop inside the photo, also after zooming out
  const left = clamp(centre.x - side / 2, 0, photo.width - side);
  const top = clamp(centre.y - side / 2, 0, photo.height - side);

  useEffect(() => {
    const ctx = canvas.current?.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#fff8ea';
    ctx.fillRect(0, 0, VIEW, VIEW);
    ctx.drawImage(photo, left, top, side, side, 0, 0, VIEW, VIEW);
  }, [photo, left, top, side]);

  const moveBy = (dx: number, dy: number) =>
    setCentre({ x: left + side / 2 + dx, y: top + side / 2 + dy });

  const handleMove = (e: PointerEvent<HTMLCanvasElement>) => {
    if (!dragFrom.current) return;
    const scale = side / e.currentTarget.clientWidth;
    moveBy((dragFrom.current.x - e.clientX) * scale, (dragFrom.current.y - e.clientY) * scale);
    dragFrom.current = { x: e.clientX, y: e.clientY };
  };

  const handleKey = (e: KeyboardEvent) => {
    const step = side / 20;
    const moves: Record<string, [number, number]> = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
      ArrowDown: [0, step],
    };
    const move = moves[e.key];
    if (!move) return;
    e.preventDefault();
    moveBy(...move);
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
          <p className="mb-3 text-sm short:mb-1">Kéo ảnh để gương mặt nằm gọn trong vòng tròn.</p>
          <canvas
            ref={canvas}
            width={VIEW}
            height={VIEW}
            tabIndex={0}
            aria-label="Ảnh đang canh. Dùng phím mũi tên để dời ảnh."
            className="mx-auto aspect-square w-full max-w-72 cursor-grab touch-none rounded-full border-3 border-ink active:cursor-grabbing short:w-48"
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              dragFrom.current = { x: e.clientX, y: e.clientY };
            }}
            onPointerMove={handleMove}
            onPointerUp={() => (dragFrom.current = null)}
            onPointerCancel={() => (dragFrom.current = null)}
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
              value={zoom}
              onChange={(e) => setZoom(Number(e.target.value))}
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
