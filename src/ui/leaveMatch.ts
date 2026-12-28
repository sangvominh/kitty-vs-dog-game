import { useGiftStore } from '../gift/giftStore';
import { useSettingsStore } from '../lib/settingsStore';

/** Leave the match for the screen it was started from. */
export function leaveMatch(): void {
  const { active, isPreview, close } = useGiftStore.getState();
  const { setScreen } = useSettingsStore.getState();
  if (isPreview) {
    close();
    setScreen('gift-maker');
  } else {
    setScreen(active ? 'gift-opening' : 'main-menu');
  }
}
