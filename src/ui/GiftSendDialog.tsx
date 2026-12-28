import { useEffect, useState } from 'react';
import { encodeGift, receiverOf, type Gift } from '../gift/giftCode';
import { fileMessage, giftFile, linkFor } from '../gift/giftLink';
import { Icon } from './Icon';

interface GiftSendDialogProps {
  gift: Gift;
  onClose: () => void;
}

/** Hands the finished gift over as a link, or as a file for apps that cut long links. */
export function GiftSendDialog({ gift, onClose }: GiftSendDialogProps) {
  const [code, setCode] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [message, setMessage] = useState('');
  const receiver = gift.names[receiverOf(gift)].trim();

  useEffect(() => {
    let current = true;
    encodeGift(gift).then(
      (result) => current && setCode(result),
      () => current && setFailed(true),
    );
    return () => {
      current = false;
    };
  }, [gift]);

  const link = code ? linkFor(code) : '';
  const invitation = `${gift.names[gift.from].trim()} có một món quà cho ${receiver}. Rủ nhau mở nhé!`;

  const shareLink = () => share({ text: invitation, url: link });

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setMessage('Đã sao chép link.');
    } catch {
      setMessage('Trình duyệt không cho sao chép. Bạn chọn link ở trên rồi tự sao chép nhé.');
    }
  };

  const sendFile = async () => {
    const file = giftFile(code!);
    if (navigator.canShare?.({ files: [file] })) {
      await share({ files: [file], text: fileMessage() });
      return;
    }
    const url = URL.createObjectURL(file);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = file.name;
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
    setMessage(
      `Đã tải tệp ${file.name}. Bạn gửi tệp này cho ${receiver}, cách mở ghi sẵn trong tệp.`,
    );
  };

  /** Opens the share menu of the phone. Closing it without choosing an app is not an error. */
  const share = async (data: ShareData) => {
    try {
      await navigator.share(data);
      setMessage('');
    } catch (err) {
      if ((err as Error).name !== 'AbortError') {
        setMessage('Không mở được bảng chia sẻ. Bạn sao chép link nhé.');
      }
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="send-title"
      className="overlay z-40"
      onKeyDown={(e) => e.key === 'Escape' && onClose()}
    >
      <div className="panel w-full max-w-md animate-pop-in p-5 short:p-3">
        <h2 id="send-title" className="text-center font-display text-2xl font-bold">
          Gửi quà cho {receiver}
        </h2>

        {failed ? (
          <p role="alert" className="my-6 text-center font-semibold text-thread">
            Không gói được món quà. Bạn đóng lại rồi thử lần nữa nhé.
          </p>
        ) : !code ? (
          <p role="status" className="my-6 text-center font-semibold">
            Đang gói quà…
          </p>
        ) : (
          <>
            <input
              readOnly
              value={link}
              aria-label="Link món quà"
              className="field mt-4 text-sm"
              onFocus={(e) => e.target.select()}
            />
            <div className="mt-3 grid gap-3">
              {'share' in navigator && (
                <button type="button" className="btn btn-primary" onClick={shareLink}>
                  <Icon name="send" />
                  Gửi link
                </button>
              )}
              <button
                type="button"
                className={`btn ${'share' in navigator ? '' : 'btn-primary'}`}
                onClick={copyLink}
              >
                <Icon name="content_copy" />
                Sao chép link
              </button>
              <button type="button" className="btn" onClick={sendFile}>
                <Icon name="attach_file" />
                Gửi bằng tệp
              </button>
            </div>
            <p role="status" className="mt-3 min-h-5 text-center text-sm font-semibold">
              {message}
            </p>
            <ul className="well mt-2 list-disc space-y-1 py-3 pr-3 pl-8 text-sm">
              <li>Ai có link hoặc tệp này đều xem được ảnh và thư.</li>
              <li>Quà nằm trọn trong link, game không lưu quà trên máy chủ nào.</li>
              <li>Link khá dài. Nếu app nhắn tin cắt mất link, bạn gửi bằng tệp nhé.</li>
            </ul>
          </>
        )}

        <button type="button" autoFocus className="btn mt-4 w-full" onClick={onClose}>
          Xong
        </button>
      </div>
    </div>
  );
}
