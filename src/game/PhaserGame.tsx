import { useEffect, useRef } from 'react';
import Phaser from 'phaser';
import { gameConfig } from './config';
import { isTouchDevice, renderScale } from '../lib/device';
import { TouchControls } from '../ui/TouchControls';

export function PhaserGame() {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // Match the page around the arena, which depends on the light or dark theme
    const stageColor = getComputedStyle(document.documentElement)
      .getPropertyValue('--color-stage')
      .trim();

    const game = new Phaser.Game({
      ...gameConfig,
      backgroundColor: stageColor || gameConfig.backgroundColor,
      parent: container,
      width: Math.round(container.clientWidth * renderScale()),
      height: Math.round(container.clientHeight * renderScale()),
    });

    // The canvas has one pixel per screen pixel; CSS stretches it back over the container
    const resizeObserver = new ResizeObserver(() => {
      if (!container.clientWidth || !container.clientHeight) return;
      game.scale.resize(
        Math.round(container.clientWidth * renderScale()),
        Math.round(container.clientHeight * renderScale()),
      );
    });
    // Phaser boots after this effect, so start watching once it can be resized
    const startResizing = () => resizeObserver.observe(container);
    game.events.once(Phaser.Core.Events.READY, startResizing);

    return () => {
      game.events.off(Phaser.Core.Events.READY, startResizing);
      resizeObserver.disconnect();
      game.destroy(true);
    };
  }, []);

  return (
    <div className="absolute inset-0 z-0">
      <div ref={containerRef} className="absolute inset-0 [&>canvas]:size-full!" />
      {isTouchDevice() && <TouchControls />}
    </div>
  );
}
