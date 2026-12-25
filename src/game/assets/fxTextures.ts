/**
 * Small textures for effects, drawn once at boot and reused by every system.
 * White ones are tinted where they are used.
 */

import type Phaser from 'phaser';
import { CSS, FONT_DISPLAY } from '../visuals';

function draw(
  scene: Phaser.Scene,
  key: string,
  size: number,
  paint: (ctx: CanvasRenderingContext2D, center: number) => void,
): void {
  if (scene.textures.exists(key)) return;
  const texture = scene.textures.createCanvas(key, size, size);
  if (!texture) return;
  paint(texture.context, size / 2);
  texture.refresh();
}

/** Dashed attack-range ring, drawn at 2× so it stays crisp */
function drawRangeRing(scene: Phaser.Scene, key: string, radius: number, color: string): void {
  draw(scene, key, radius * 4, (ctx, c) => {
    const r = c - 5;
    const fill = ctx.createRadialGradient(c, c, r * 0.6, c, c, r);
    fill.addColorStop(0, 'rgba(255,255,255,0)');
    fill.addColorStop(1, `${color}2e`);
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.arc(c, c, r, 0, Math.PI * 2);
    ctx.fill();

    const dashes = Math.max(12, Math.round((Math.PI * 2 * r) / 56));
    const step = (Math.PI * 2 * r) / dashes;
    ctx.setLineDash([step * 0.5, step * 0.5]);
    ctx.lineCap = 'round';
    // Ink outline keeps the ring readable on bright backgrounds
    ctx.lineWidth = 9;
    ctx.strokeStyle = CSS.ink;
    ctx.stroke();
    ctx.lineWidth = 5;
    ctx.strokeStyle = color;
    ctx.stroke();
  });
}

export function createFxTextures(scene: Phaser.Scene): void {
  draw(scene, 'particle-white', 16, (ctx, c) => {
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(c, c, c - 1, 0, Math.PI * 2);
    ctx.fill();
  });

  draw(scene, 'fx-star', 32, (ctx, c) => {
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.moveTo(c, 0);
    ctx.quadraticCurveTo(c, c, c * 2, c);
    ctx.quadraticCurveTo(c, c, c, c * 2);
    ctx.quadraticCurveTo(c, c, 0, c);
    ctx.quadraticCurveTo(c, c, c, 0);
    ctx.fill();
  });

  draw(scene, 'fx-ring', 256, (ctx, c) => {
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.arc(c, c, c - 8, 0, Math.PI * 2);
    ctx.stroke();
  });

  draw(scene, 'fx-glow', 128, (ctx, c) => {
    const glow = ctx.createRadialGradient(c, c, 0, c, c, c);
    glow.addColorStop(0, 'rgba(255,255,255,0.9)');
    glow.addColorStop(0.5, 'rgba(255,255,255,0.45)');
    glow.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, c * 2, c * 2);
  });

  // Doggo's swipe: a crescent, thick in the middle and pointed at both ends
  draw(scene, 'fx-slash', 256, (ctx, c) => {
    const tip = Math.PI * 0.6;
    const outer = c - 4;
    const shift = 26;
    const tipX = Math.cos(tip) * outer;
    const tipY = Math.sin(tip) * outer;
    const inner = Math.hypot(tipX - shift, tipY);
    const innerTip = Math.atan2(tipY, tipX - shift);
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(c, c, outer, tip, Math.PI * 2 - tip);
    ctx.arc(c + shift, c, inner, -innerTip, innerTip, true);
    ctx.fill();
  });

  // Shown above a player who has run out of ammo or stamina
  draw(scene, 'fx-empty', 64, (ctx, c) => {
    ctx.fillStyle = CSS.hurt;
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(c, c, c - 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.font = `800 42px ${FONT_DISPLAY}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('!', c, c + 4);
  });

  drawRangeRing(scene, 'range-kitty', 250, CSS.kitty);
  drawRangeRing(scene, 'range-doggo', 60, CSS.doggo);
}
