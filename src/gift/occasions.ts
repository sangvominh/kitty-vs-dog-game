/** What a gift is for. It dresses the envelope and adds a greeting to the letter. */
export type OccasionId = 'any' | 'new-year' | 'birthday' | 'valentine' | 'anniversary';

export interface Occasion {
  id: OccasionId;
  name: string;
  /** Shown to the receiver; empty for an ordinary day */
  greeting: string;
  /** Material icon on the seal */
  icon: string;
  envelope: {
    front: string;
    flap: string;
    inside: string;
    seal: string;
    icon: string;
    text: string;
  };
}

const INK = '#2a1437';
const CREAM = '#fff8ea';

export const OCCASIONS: Occasion[] = [
  {
    id: 'any',
    name: 'Ngày thường',
    greeting: '',
    icon: 'favorite',
    envelope: {
      front: '#ffb3d1',
      flap: '#ff9cc3',
      inside: '#b0163b',
      seal: '#dc2750',
      icon: CREAM,
      text: INK,
    },
  },
  {
    id: 'new-year',
    name: 'Năm mới',
    greeting: 'Chúc mừng năm mới!',
    icon: 'celebration',
    // Red and gold, like the envelopes of lucky money
    envelope: {
      front: '#d92a3f',
      flap: '#c01c33',
      inside: '#7d0f22',
      seal: '#ffd23f',
      icon: INK,
      text: CREAM,
    },
  },
  {
    id: 'birthday',
    name: 'Sinh nhật',
    greeting: 'Chúc mừng sinh nhật!',
    icon: 'cake',
    envelope: {
      front: '#a5e6d6',
      flap: '#85d6c3',
      inside: '#23786a',
      seal: '#f2a65a',
      icon: INK,
      text: INK,
    },
  },
  {
    id: 'valentine',
    name: 'Valentine',
    greeting: 'Valentine vui vẻ!',
    icon: 'local_florist',
    envelope: {
      front: '#ff94b4',
      flap: '#ff779f',
      inside: '#8f1140',
      seal: '#dc2750',
      icon: CREAM,
      text: INK,
    },
  },
  {
    id: 'anniversary',
    name: 'Kỷ niệm',
    greeting: 'Mừng ngày kỷ niệm!',
    icon: 'diamond',
    envelope: {
      front: '#dccbff',
      flap: '#c7b0f8',
      inside: '#5f3fa3',
      seal: '#ffd23f',
      icon: INK,
      text: INK,
    },
  },
];

export function occasionOf({ occasion }: { occasion: OccasionId }): Occasion {
  return OCCASIONS.find(({ id }) => id === occasion)!;
}
