/**
 * Light/dark theme. Kept in localStorage rather than IndexedDB because index.html must read it
 * synchronously, before the first paint, to avoid a flash of the other theme.
 */
import { create } from 'zustand';
import { THEME_BACKGROUNDS, useBackgroundStore, type ThemeId } from '../game/state/backgroundStore';

/** Also read by the inline script in index.html */
const THEME_KEY = 'theme';

interface ThemeStore {
  theme: ThemeId;
  toggleTheme: () => void;
}

function applyTheme(theme: ThemeId) {
  const root = document.documentElement;
  root.dataset.theme = theme;
  // Browser bar color on phones
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', getComputedStyle(root).getPropertyValue('--color-stage').trim());
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // Storage can be blocked; the theme then lasts until the page closes
  }
}

export const useThemeStore = create<ThemeStore>((set, get) => ({
  theme: document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light',

  toggleTheme: () => {
    const previous = get().theme;
    const theme = previous === 'light' ? 'dark' : 'light';
    applyTheme(theme);
    set({ theme });

    // The arena follows the theme unless the player picked another background
    const { selectedBg, setBackground } = useBackgroundStore.getState();
    if (selectedBg === THEME_BACKGROUNDS[previous]) setBackground(THEME_BACKGROUNDS[theme]);
  },
}));
