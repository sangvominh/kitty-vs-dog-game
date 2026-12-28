/** Photos of the two people: reading them from a file, cropping, and dressing them up in Phaser. */

/** Side of the stored photo in pixels. Small, because both photos have to fit in a link. */
const FACE_SIZE = 96;
const FACE_QUALITY = 0.62;

const MAX_FILE_SIZE = 30 * 1024 * 1024;

/** Largest side kept while cropping; phone photos are far larger than the screen needs */
const MAX_CROP_SIDE = 1200;

/** Where the photo sits on the character, as a share of its size. Ears stay visible above it. */
export const FACE_CIRCLE = { x: 0.5, y: 0.56, radius: 0.36 };

/** Throws an Error with a message for the user. */
export async function readPhoto(file: File): Promise<HTMLCanvasElement> {
  if (file.size > MAX_FILE_SIZE) throw new Error('Ảnh lớn quá 30 MB. Bạn chọn ảnh khác nhé.');
  const url = URL.createObjectURL(file);
  try {
    const img = await loadImage(url);
    const scale = Math.min(1, MAX_CROP_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
    canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas;
  } catch {
    throw new Error('Không đọc được ảnh này. Bạn thử ảnh JPG hoặc PNG nhé.');
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Image failed to load'));
    img.src = url;
  });
}

/** Cut a square out of the photo, as base64 JPEG. x, y and side are in photo pixels. */
export function cropFace(photo: HTMLCanvasElement, x: number, y: number, side: number): string {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = FACE_SIZE;
  const ctx = canvas.getContext('2d')!;
  // JPEG has no transparency
  ctx.fillStyle = '#fff8ea';
  ctx.fillRect(0, 0, FACE_SIZE, FACE_SIZE);
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(photo, x, y, side, side, 0, 0, FACE_SIZE, FACE_SIZE);
  // Safari cannot write WebP, so JPEG
  return canvas.toDataURL('image/jpeg', FACE_QUALITY).split(',')[1];
}

/** The character, with the photo if there is one in place of its face. Matches GiftFace in the UI. */
export async function drawCharacter(
  artUrl: string,
  photoUrl: string | null,
): Promise<HTMLCanvasElement> {
  const [art, photo] = await Promise.all([loadImage(artUrl), photoUrl && loadImage(photoUrl)]);
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(art, 0, 0, size, size);
  if (!photo) return canvas;

  const x = FACE_CIRCLE.x * size;
  const y = FACE_CIRCLE.y * size;
  const radius = FACE_CIRCLE.radius * size;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.save();
  ctx.clip();
  ctx.drawImage(photo, x - radius, y - radius, radius * 2, radius * 2);
  ctx.restore();
  ctx.lineWidth = size * 0.045;
  ctx.strokeStyle = '#2a1437';
  ctx.stroke();
  return canvas;
}
