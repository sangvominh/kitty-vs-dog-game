/**
 * A gift, and the text it travels as. The whole gift is packed into the part of the link after
 * "#", which browsers never send to a server, so nobody but the holder of the link can read it.
 */
import type { PlayerId } from '../game/entities/Player';
import { PRESET_BACKGROUNDS, type PresetBackgroundId } from '../game/state/backgroundStore';

export const PLAYER_IDS: PlayerId[] = ['kitty', 'doggo'];

import { OCCASIONS, type OccasionId } from './occasions';

/** Notes the match reveals one at a time, before the boss and the letter */
export const NOTE_COUNT = 3;

export const LIMITS = { name: 20, note: 120, letter: 1000, boss: 20 };

export interface Gift {
  /** Which of the two made the gift; the other one receives it */
  from: PlayerId;
  names: Record<PlayerId, string>;
  /** Square photos as base64 JPEG, without the data: prefix. Missing ones show the default art. */
  faces: Partial<Record<PlayerId, string>>;
  notes: string[];
  letter: string;
  /** Scenery of the match */
  background: PresetBackgroundId;
  occasion: OccasionId;
  /** Name for the boss of the last stage; empty for the usual one */
  boss: string;
}

export function emptyGift(): Gift {
  return {
    from: 'kitty',
    names: { kitty: '', doggo: '' },
    faces: {},
    notes: Array.from({ length: NOTE_COUNT }, () => ''),
    letter: '',
    background: 'sunny-meadow',
    occasion: 'any',
    boss: '',
  };
}

export function receiverOf(gift: Gift): PlayerId {
  return gift.from === 'kitty' ? 'doggo' : 'kitty';
}

export function bossOf(gift: Gift): string {
  return gift.boss.trim() || 'Người Yêu Cũ';
}

export function faceUrl(gift: Gift, player: PlayerId): string | null {
  const face = gift.faces[player];
  return face ? `data:image/jpeg;base64,${face}` : null;
}

/** First character of a code: how the rest is packed */
const PLAIN = '0';
const DEFLATED = '1';

/** Far above any real gift; stops a crafted link from filling the memory */
const MAX_CODE_LENGTH = 200_000;
const MAX_JSON_BYTES = 400_000;

export async function encodeGift(gift: Gift): Promise<string> {
  const json = new TextEncoder().encode(JSON.stringify(gift));
  // Missing before Safari 16.4
  if (typeof CompressionStream === 'undefined') return PLAIN + toBase64Url(json);
  const packed = await readAll(
    new Blob([json]).stream().pipeThrough(new CompressionStream('deflate')),
  );
  return DEFLATED + toBase64Url(packed);
}

/** The gift may be fine, but this browser cannot unpack it (Safari before 16.4) */
export class OldBrowserError extends Error {}

/** Throws if the code is damaged, for example cut short by a chat app. */
export async function decodeGift(code: string): Promise<Gift> {
  if (code.length > MAX_CODE_LENGTH) throw new Error('Gift code too long');
  const bytes = fromBase64Url(code.slice(1));
  let json: Uint8Array;
  if (code[0] === PLAIN) {
    json = bytes;
  } else if (code[0] === DEFLATED) {
    if (typeof DecompressionStream === 'undefined') throw new OldBrowserError();
    // "deflate" ends with a checksum, so a damaged code fails here
    json = await readAll(
      new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate')),
    );
  } else {
    throw new Error('Unknown gift code');
  }
  return parseGift(JSON.parse(new TextDecoder().decode(json)));
}

/** Links come from outside, so keep only what a gift can hold. */
function parseGift(data: unknown): Gift {
  if (typeof data !== 'object' || data === null) throw new Error('Not a gift');
  const raw = data as Record<string, unknown>;
  const names = (raw.names ?? {}) as Record<string, unknown>;
  const faces = (raw.faces ?? {}) as Record<string, unknown>;
  const notes = Array.isArray(raw.notes) ? raw.notes : [];

  const gift = emptyGift();
  gift.from = raw.from === 'doggo' ? 'doggo' : 'kitty';
  gift.letter = text(raw.letter, LIMITS.letter);
  gift.boss = text(raw.boss, LIMITS.boss);
  // Older gifts have no background or occasion
  const background = PRESET_BACKGROUNDS.find(({ id }) => id === raw.background);
  if (background) gift.background = background.id;
  const occasion = OCCASIONS.find(({ id }) => id === raw.occasion);
  if (occasion) gift.occasion = occasion.id;
  gift.notes = gift.notes.map((_, i) => text(notes[i], LIMITS.note));
  for (const player of PLAYER_IDS) {
    gift.names[player] = text(names[player], LIMITS.name);
    const face = faces[player];
    if (typeof face === 'string' && /^[A-Za-z0-9+/]+=*$/.test(face)) gift.faces[player] = face;
  }
  if (!gift.names.kitty || !gift.names.doggo || !gift.letter) throw new Error('Incomplete gift');
  return gift;
}

function text(value: unknown, limit: number): string {
  return typeof value === 'string' ? value.slice(0, limit).trim() : '';
}

async function readAll(stream: ReadableStream<Uint8Array>): Promise<Uint8Array<ArrayBuffer>> {
  const reader = stream.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > MAX_JSON_BYTES) {
      await reader.cancel();
      throw new Error('Gift too large');
    }
    chunks.push(value);
  }
  const all = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    all.set(chunk, offset);
    offset += chunk.length;
  }
  return all;
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(code: string): Uint8Array<ArrayBuffer> {
  const binary = atob(code.replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}
