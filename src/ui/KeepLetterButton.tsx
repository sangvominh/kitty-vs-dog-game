import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import type { Gift } from '../gift/giftCode';
import { drawLetter } from '../gift/letterImage';
import { downloadFile } from '../gift/saveFile';
import { Icon } from './Icon';

/** Turns the letter into a picture, so it can be kept outside the game. */
export function KeepLetterButton({ gift }: { gift: Gift }) {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <>
      <button type="button" className="btn px-3" onClick={() => setIsOpen(true)}>
        <Icon name="image" />
        Lưu thư thành ảnh
      </button>
      {/* Outside the panel, whose pop-in animation would confine it */}
      {isOpen &&
        createPortal(
          <KeepLetterDialog gift={gift} onClose={() => setIsOpen(false)} />,
          document.body,
        )}
    </>
  );
}

function KeepLetterDialog({ gift, onClose }: { gift: Gift; onClose: () => void }) {
  const [picture, setPicture] = useState<{ file: File; url: string } | null>(null);
  const [failed, setFailed] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    let url = '';
    let current = true;
    drawLetter(gift).then(
      (file) => {
        if (!current) return;
        url = URL.createObjectURL(file);
        setPicture({ file, url });
      },
      (err) => {
        console.warn('[KeepLetterDialog] Could not draw the letter:', err);
        if (current) setFailed(true);
      },
    );
    return () => {
      current = false;
      URL.revokeObjectURL(url);
    };
  }, [gift]);

  const save = async (file: File) => {
    // On phones the share menu is the way into the photo library
    if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file] });
        return;
      } catch (err) {
        if ((err as Error).name === 'AbortError') return;
      }
    }
    downloadFile(file);
    setMessage(`Đã tải ảnh ${file.name}.`);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="keep-title"
      className="overlay fixed z-40"
      onKeyDown={(e) => e.key === 'Escape' && onClose()}
    >
      <div className="panel w-full max-w-md animate-pop-in p-5 text-center short:p-3">
        <h2 id="keep-title" className="font-display text-2xl font-bold">
          Giữ lại lá thư
        </h2>
        {failed ? (
          <p role="alert" className="my-6 font-semibold text-thread">
            Không vẽ được ảnh. Bạn đóng lại rồi thử lần nữa, hoặc chụp màn hình lá thư nhé.
          </p>
        ) : !picture ? (
          <p role="status" className="my-6 font-semibold">
            Đang vẽ lá thư…
          </p>
        ) : (
          <>
            <img
              src={picture.url}
              alt="Lá thư dưới dạng ảnh"
              className="mx-auto my-3 max-h-[50dvh] rounded-lg border border-ink/15"
            />
            <button
              type="button"
              className="btn btn-primary w-full"
              onClick={() => save(picture.file)}
            >
              <Icon name="download" />
              Lưu ảnh
            </button>
            <p role="status" className="mt-3 text-sm font-semibold">
              {message || 'Không lưu được? Bạn nhấn giữ vào ảnh rồi chọn lưu.'}
            </p>
          </>
        )}
        <button type="button" autoFocus className="btn mt-3 w-full" onClick={onClose}>
          Đóng
        </button>
      </div>
    </div>
  );
}
