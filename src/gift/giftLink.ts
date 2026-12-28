/** Turning a gift into a link or a file, and finding the gift in either. */

const LINK_KEY = '#qua=';

/** Opens the screen that asks for a gift file; the text sent along with a file points here */
const FILE_HASH = '#mo-tep';

function gameUrl(): string {
  return location.href.split('#')[0];
}

export function linkFor(code: string): string {
  return gameUrl() + LINK_KEY + code;
}

/** The gift code in some text: a link, or a file that contains one. Null if there is none. */
export function findCode(text: string): string | null {
  const start = text.indexOf(LINK_KEY);
  if (start < 0) return null;
  // Chat apps may add their own parameters to a link
  return /^[\w-]*/.exec(text.slice(start + LINK_KEY.length))![0];
}

export function asksForFile(hash: string): boolean {
  return hash === FILE_HASH;
}

/** Whether the page was opened to receive a gift, rather than to play or make one */
export function opensGift(hash: string): boolean {
  return asksForFile(hash) || hash.startsWith(LINK_KEY);
}

/** For chat apps that cut long links. A text file, because every phone can send and open those. */
export function giftFile(code: string): File {
  const lines = [
    'Đây là một món quà trong game Dây Tơ Hồng.',
    `Cách mở: vào ${gameUrl()}${FILE_HASH} rồi chọn tệp này.`,
    '',
    linkFor(code),
    '',
  ];
  return new File([lines.join('\n')], 'qua-day-to-hong.txt', { type: 'text/plain' });
}

export function fileMessage(): string {
  return `Có quà cho bạn! Lưu tệp này lại, rồi vào ${gameUrl()}${FILE_HASH} để mở.`;
}
