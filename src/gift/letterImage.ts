/** The letter as a picture to keep, laid out like GiftLetter in the UI. */
import { drawCharacter } from './facePhoto';
import { occasionOf } from './occasions';
import { faceUrl, PLAYER_IDS, receiverOf, type Gift } from './giftCode';

const WIDTH = 1080;
const MARGIN = 72;
const PADDING = 48;
const FACE_SIZE = 260;

const INK = '#2a1437';
const THREAD = '#dc2750';
const CREAM = '#fff8ea';
const CREAM_DARK = '#f6e7cb';

const DISPLAY = "'Baloo 2 Variable', system-ui, sans-serif";
const BODY = "'Plus Jakarta Sans Variable', system-ui, sans-serif";

interface TextStyle {
  font: string;
  lineHeight: number;
}
const TITLE: TextStyle = { font: `700 64px ${DISPLAY}`, lineHeight: 76 };
const GREETING: TextStyle = { font: `700 46px ${DISPLAY}`, lineHeight: 60 };
const LETTER: TextStyle = { font: `400 38px ${BODY}`, lineHeight: 60 };
const SIGNATURE: TextStyle = { font: `700 50px ${DISPLAY}`, lineHeight: 64 };
const NOTE: TextStyle = { font: `500 32px ${BODY}`, lineHeight: 48 };
const FOOTER: TextStyle = { font: `600 28px ${BODY}`, lineHeight: 40 };

export async function drawLetter(gift: Gift): Promise<File> {
  const { greeting } = occasionOf(gift);
  const text = [greeting, gift.letter, ...gift.notes, ...Object.values(gift.names)].join('');
  // Fonts come in parts, one for each script, and the page may not have needed them all yet
  await Promise.all(
    [GREETING, TITLE, LETTER, SIGNATURE, NOTE, FOOTER].map(({ font }) =>
      document.fonts.load(font, text),
    ),
  );
  const [kitty, doggo] = await Promise.all(
    PLAYER_IDS.map((player) =>
      drawCharacter(`${import.meta.env.BASE_URL}assets/${player}.svg`, faceUrl(gift, player)),
    ),
  );

  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  const ctx = canvas.getContext('2d')!;

  const inner = WIDTH - 2 * MARGIN;
  const noteIndent = 56;
  const title = wrap(ctx, `Gửi ${gift.names[receiverOf(gift)]}`, TITLE, inner);
  const letter = wrap(ctx, gift.letter, LETTER, inner - 2 * PADDING);
  const signature = wrap(ctx, gift.names[gift.from], SIGNATURE, inner);
  const notes = gift.notes.filter(Boolean).map((note) => wrap(ctx, note, NOTE, inner - noteIndent));

  const greetingTop = MARGIN + FACE_SIZE + 24;
  const titleTop = greetingTop + (greeting ? GREETING.lineHeight : 0);
  const boxTop = titleTop + title.length * TITLE.lineHeight + 32;
  const boxHeight = letter.length * LETTER.lineHeight + 2 * PADDING;
  const signatureTop = boxTop + boxHeight + 24;
  const notesTop = signatureTop + signature.length * SIGNATURE.lineHeight + 40;
  const noteLines = notes.reduce((sum, lines) => sum + lines.length, 0);
  const notesHeight = notes.length ? noteLines * NOTE.lineHeight + notes.length * 16 + 32 : 0;
  const footerTop = notesTop + notesHeight;
  // Setting the size also clears the canvas and its state, so draw only from here on
  canvas.height = footerTop + FOOTER.lineHeight + MARGIN;

  ctx.fillStyle = CREAM;
  ctx.fillRect(0, 0, WIDTH, canvas.height);
  ctx.strokeStyle = THREAD;
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.roundRect(24, 24, WIDTH - 48, canvas.height - 48, 48);
  ctx.stroke();

  drawTilted(ctx, kitty, WIDTH / 2 - FACE_SIZE * 0.46, MARGIN + FACE_SIZE / 2, -0.1);
  drawTilted(ctx, doggo, WIDTH / 2 + FACE_SIZE * 0.46, MARGIN + FACE_SIZE / 2, 0.1);
  drawHeart(ctx, WIDTH / 2, MARGIN + FACE_SIZE / 2, 88);

  if (greeting) drawLines(ctx, [greeting], GREETING, WIDTH / 2, greetingTop, 'center', THREAD);
  drawLines(ctx, title, TITLE, WIDTH / 2, titleTop, 'center');
  ctx.fillStyle = CREAM_DARK;
  ctx.beginPath();
  ctx.roundRect(MARGIN, boxTop, inner, boxHeight, 32);
  ctx.fill();
  drawLines(ctx, letter, LETTER, MARGIN + PADDING, boxTop + PADDING, 'left');
  drawLines(ctx, signature, SIGNATURE, WIDTH - MARGIN, signatureTop, 'right');

  let y = notesTop;
  for (const lines of notes) {
    drawHeart(ctx, MARGIN + 18, y + NOTE.lineHeight / 2, 32);
    drawLines(ctx, lines, NOTE, MARGIN + noteIndent, y, 'left');
    y += lines.length * NOTE.lineHeight + 16;
  }
  drawLines(ctx, ['Dây Tơ Hồng'], FOOTER, WIDTH / 2, footerTop, 'center');

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('Could not save the letter as an image');
  return new File([blob], 'la-thu-day-to-hong.png', { type: 'image/png' });
}

/** Break text into lines that fit, keeping the line breaks of the writer. */
function wrap(
  ctx: CanvasRenderingContext2D,
  text: string,
  { font }: TextStyle,
  maxWidth: number,
): string[] {
  ctx.font = font;
  const fits = (line: string) => ctx.measureText(line).width <= maxWidth;
  return text.split('\n').flatMap((paragraph) => {
    const lines: string[] = [];
    let line = '';
    for (const word of paragraph.split(' ')) {
      const longer = line ? `${line} ${word}` : word;
      if (fits(longer)) {
        line = longer;
        continue;
      }
      if (line) lines.push(line);
      line = '';
      // A word wider than the page, such as a link or a row of emoji
      for (const char of word) {
        if (line && !fits(line + char)) {
          lines.push(line);
          line = '';
        }
        line += char;
      }
    }
    return [...lines, line];
  });
}

function drawLines(
  ctx: CanvasRenderingContext2D,
  lines: string[],
  { font, lineHeight }: TextStyle,
  x: number,
  top: number,
  align: CanvasTextAlign,
  color = INK,
): void {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  lines.forEach((line, i) => ctx.fillText(line, x, top + (i + 0.5) * lineHeight));
}

function drawTilted(
  ctx: CanvasRenderingContext2D,
  image: HTMLCanvasElement,
  x: number,
  y: number,
  angle: number,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.drawImage(image, -FACE_SIZE / 2, -FACE_SIZE / 2, FACE_SIZE, FACE_SIZE);
  ctx.restore();
}

/** Centred on x, y */
function drawHeart(ctx: CanvasRenderingContext2D, x: number, y: number, size: number): void {
  const half = size / 2;
  ctx.beginPath();
  ctx.moveTo(x, y + half);
  ctx.bezierCurveTo(x - size, y - half * 0.2, x - half, y - half * 1.5, x, y - half * 0.4);
  ctx.bezierCurveTo(x + half, y - half * 1.5, x + size, y - half * 0.2, x, y + half);
  ctx.fillStyle = THREAD;
  ctx.fill();
}
