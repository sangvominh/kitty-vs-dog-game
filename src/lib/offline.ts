/** Keep a copy of the game on this device, so it also opens without a network */
export function enableOffline(): void {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  const register = () => {
    navigator.serviceWorker.register('./sw.js').catch((error: unknown) => {
      // Some in-app browsers refuse; the game still works with a network
      console.warn('[offline] The game will need a network to open', error);
    });
  };
  // After loading, so the copy does not slow down the first open
  if (document.readyState === 'complete') register();
  else window.addEventListener('load', register, { once: true });
}
