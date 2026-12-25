/** True when the main way to point is a finger (phones and tablets). */
export function isTouchDevice(): boolean {
  return window.matchMedia('(pointer: coarse)').matches;
}

/** Canvas pixels per CSS pixel. Capped, because 3x phone screens cost more GPU time than they show. */
export function renderScale(): number {
  return Math.min(window.devicePixelRatio || 1, 2);
}
