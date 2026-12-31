import { create } from 'zustand';
import { get as idbGet, set as idbSet } from 'idb-keyval';
import type { PlayerId } from '../game/entities/Player';
import { decodeGift, emptyGift, NOTE_COUNT, type Gift } from './giftCode';
import { findCode } from './giftLink';

const DRAFT_KEY = 'gift-draft';
const PROGRESS_KEY = 'gift-progress';

/** The three stages that each reveal a note, then the boss */
export const STAGE_COUNT = NOTE_COUNT + 1;

/** How far the receiver got, so losing or closing the page never starts the gift over */
interface Progress {
  /** Stage to play next, from 1 */
  stage: number;
  finished: boolean;
  /** Matches lost; each one makes the next a little easier */
  losses: number;
}

const START: Progress = { stage: 1, finished: false, losses: 0 };

interface GiftStore {
  /** The gift being made on this device */
  draft: Gift;
  draftLoaded: boolean;
  /** The gift being opened or played. Null in an ordinary match. */
  active: Gift | null;
  /** True while the maker tries out the draft */
  isPreview: boolean;
  /** The character that the computer walks, when somebody plays alone */
  companion: PlayerId | null;
  progress: Progress;

  loadDraft: () => Promise<void>;
  editDraft: (changes: Partial<Gift>) => void;
  /** Open the gift inside a link or a file. Throws if there is none or it is damaged. */
  open: (text: string) => Promise<void>;
  preview: () => void;
  close: () => void;
  /** Alone, the sender's character comes along by itself */
  setAlone: (alone: boolean) => void;
  reachStage: (stage: number) => void;
  recordLoss: () => void;
  finish: () => void;
  replay: () => void;
}

export const useGiftStore = create<GiftStore>((set, get) => {
  /** Identifies the open gift among those played on this device */
  let activeId = '';

  const saveProgress = (changes: Partial<Progress>) => {
    const progress = { ...get().progress, ...changes };
    set({ progress });
    if (get().isPreview) return;
    try {
      localStorage.setItem(
        PROGRESS_KEY,
        JSON.stringify({ ...loadProgress(), [activeId]: progress }),
      );
    } catch {
      // Storage is blocked or full: the progress then lasts until the page closes
    }
  };

  return {
    draft: emptyGift(),
    draftLoaded: false,
    active: null,
    isPreview: false,
    companion: null,
    progress: START,

    loadDraft: async () => {
      if (get().draftLoaded) return;
      const saved = await idbGet<Gift>(DRAFT_KEY).catch(() => undefined);
      if (!get().draftLoaded) set({ draft: { ...get().draft, ...saved }, draftLoaded: true });
    },

    editDraft: (changes) => {
      const draft = { ...get().draft, ...changes };
      set({ draft });
      idbSet(DRAFT_KEY, draft).catch(console.warn);
    },

    open: async (text) => {
      const code = findCode(text);
      if (!code) throw new Error('No gift in this text');
      const gift = await decodeGift(code);
      const id = hash(code);
      activeId = id;
      set({
        active: gift,
        isPreview: false,
        companion: null,
        progress: loadProgress()[id] ?? START,
      });
    },

    // The maker tries it alone, in the place of the receiver
    preview: () => {
      const { draft } = get();
      set({ active: draft, isPreview: true, companion: draft.from, progress: START });
    },
    close: () => set({ active: null, isPreview: false, companion: null }),
    setAlone: (alone) => set({ companion: (alone && get().active?.from) || null }),

    reachStage: (stage) => saveProgress({ stage }),
    recordLoss: () => saveProgress({ losses: get().progress.losses + 1 }),
    finish: () => saveProgress({ finished: true, stage: 1, losses: 0 }),
    replay: () => saveProgress({ stage: 1 }),
  };
});

/**
 * Progress in every gift played on this device. In localStorage, because it writes at once: the
 * page may be closed the moment the letter opens.
 */
function loadProgress(): Record<string, Progress> {
  try {
    return JSON.parse(localStorage.getItem(PROGRESS_KEY) ?? '{}') ?? {};
  } catch {
    return {};
  }
}

function hash(text: string): string {
  let value = 5381;
  for (let i = 0; i < text.length; i++) value = (value * 33 + text.charCodeAt(i)) | 0;
  return `${text.length}-${value >>> 0}`;
}
