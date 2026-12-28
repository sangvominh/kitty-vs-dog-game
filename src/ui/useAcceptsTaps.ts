import { useEffect, useState } from 'react';

/** Panels open under the players' thumbs, so taps this soon after are meant for the sticks */
const IGNORE_TAPS_MS = 600;

/** False for a moment after a panel has opened in the middle of a match. */
export function useAcceptsTaps(): boolean {
  const [acceptsTaps, setAcceptsTaps] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setAcceptsTaps(true), IGNORE_TAPS_MS);
    return () => clearTimeout(timer);
  }, []);

  return acceptsTaps;
}
