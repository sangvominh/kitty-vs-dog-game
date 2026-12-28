import { PhaserGame } from './game/PhaserGame';
import { HUD } from './ui/HUD';
import { LevelUpOverlay } from './ui/LevelUpOverlay';
import { GameOverOverlay } from './ui/GameOverOverlay';
import { PauseOverlay } from './ui/PauseOverlay';
import { CustomizeOverlay } from './ui/CustomizeOverlay';
import { GiftLetterOverlay, GiftLostOverlay, GiftNoteOverlay } from './ui/GiftOverlays';
import { GiftMaker } from './ui/GiftMaker';
import { GiftOpening } from './ui/GiftOpening';
import { DifficultySelect } from './ui/DifficultySelect';
import { useGameStore } from './game/state/gameStore';
import { useSpriteStore } from './game/state/spriteStore';
import { useSettingsStore } from './lib/settingsStore';
import { useBackgroundStore } from './game/state/backgroundStore';
import { receiverOf } from './gift/giftCode';
import { opensGift } from './gift/giftLink';
import { useGiftStore } from './gift/giftStore';
import { useEffect, useState } from 'react';

function App() {
  const gameState = useGameStore((s) => s.gameState);
  const showCustomize = useGameStore((s) => s.showCustomize);
  const setShowCustomize = useGameStore((s) => s.setShowCustomize);

  const runId = useGameStore((s) => s.runId);
  const restart = useGameStore((s) => s.restart);

  // Settings store (difficulty, menu screen)
  const screen = useSettingsStore((s) => s.screen);
  const setScreen = useSettingsStore((s) => s.setScreen);
  const settingsLoaded = useSettingsStore((s) => s.loaded);
  const loadFromStorage = useSettingsStore((s) => s.loadFromStorage);

  // Load sprite config on mount
  const loadConfig = useSpriteStore((s) => s.loadConfig);
  const isLoaded = useSpriteStore((s) => s.isLoaded);

  // Load background settings on mount
  const bgLoaded = useBackgroundStore((s) => s.isLoaded);
  const loadBgSettings = useBackgroundStore((s) => s.loadFromStorage);

  // Load settings from IndexedDB on mount
  useEffect(() => {
    if (!settingsLoaded) {
      loadFromStorage();
    }
  }, [settingsLoaded, loadFromStorage]);

  useEffect(() => {
    if (!isLoaded) {
      loadConfig();
    }
  }, [isLoaded, loadConfig]);

  useEffect(() => {
    if (!bgLoaded) {
      loadBgSettings();
    }
  }, [bgLoaded, loadBgSettings]);

  const isGift = useGiftStore((s) => s.active !== null);

  /** Counts gift links opened in this tab; a new one starts the opening screen afresh */
  const [linksOpened, setLinksOpened] = useState(0);

  // A gift link opened while the game is already open in this tab
  useEffect(() => {
    const onHashChange = () => {
      if (!opensGift(location.hash)) return;
      useGiftStore.getState().close();
      setLinksOpened((n) => n + 1);
      setScreen('gift-opening');
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, [setScreen]);

  const play = () => {
    restart();
    setScreen('playing');
  };

  /** Forget the open gift, so the same link can be opened again later */
  const leaveGift = (next: 'main-menu' | 'gift-maker') => {
    history.replaceState(null, '', location.pathname + location.search);
    useGiftStore.getState().close();
    setScreen(next);
  };

  /** Start a gift in the other direction, unless one is already being written on this device */
  const replyToGift = async () => {
    const gift = useGiftStore.getState();
    const received = gift.active;
    await gift.loadDraft();
    const { draft } = useGiftStore.getState();
    if (received && !draft.letter && !draft.notes.some(Boolean)) {
      const { names, faces } = received;
      gift.editDraft({ names, faces, from: receiverOf(received) });
    }
    leaveGift('gift-maker');
  };

  const closeCustomize = () => {
    setShowCustomize(false);
    if (screen === 'customizing') setScreen('main-menu');
  };

  return (
    <div className="relative w-screen h-dvh overflow-hidden bg-stage">
      {screen === 'playing' && (
        <>
          <PhaserGame key={runId} />
          <HUD />

          {gameState === 'paused' && <PauseOverlay />}
          {gameState === 'level-up' && <LevelUpOverlay />}
          {gameState === 'game-over' && (isGift ? <GiftLostOverlay /> : <GameOverOverlay />)}
          {gameState === 'gift-note' && <GiftNoteOverlay />}
          {gameState === 'gift-letter' && <GiftLetterOverlay onReply={replyToGift} />}
        </>
      )}

      {screen === 'main-menu' && (
        <DifficultySelect
          onPlay={play}
          onCustomize={() => setScreen('customizing')}
          onMakeGift={() => setScreen('gift-maker')}
        />
      )}

      {screen === 'gift-maker' && (
        <GiftMaker
          onPreview={() => {
            useGiftStore.getState().preview();
            play();
          }}
          onClose={() => setScreen('main-menu')}
        />
      )}

      {screen === 'gift-opening' && (
        <GiftOpening
          key={linksOpened}
          onPlay={play}
          onReply={replyToGift}
          onClose={() => leaveGift('main-menu')}
        />
      )}

      {/* Drawn over the match instead of replacing it, so opening it does not end the run */}
      {(showCustomize || screen === 'customizing') && <CustomizeOverlay onClose={closeCustomize} />}
    </div>
  );
}

export default App;
