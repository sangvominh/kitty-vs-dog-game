/**
 * Canvas painters for the preset backgrounds, in arena coordinates (1280 × 720).
 * Contrast is kept low in the middle, where the fighting happens, and a fixed
 * seed makes each background look the same every run.
 */

import { GAME_WIDTH as W, GAME_HEIGHT as H } from '../config';

type Ctx = CanvasRenderingContext2D;
type Random = () => number;

function seeded(seed: number): Random {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ── Shared pieces ───────────────────────────────────────────────────

function fillGradient(ctx: Ctx, stops: [number, string][]): void {
  const gradient = ctx.createLinearGradient(0, 0, 0, H);
  for (const [stop, color] of stops) gradient.addColorStop(stop, color);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, W, H);
}

/** Soft round glow; `rgb` is "r,g,b" */
function glow(ctx: Ctx, x: number, y: number, r: number, rgb: string, alpha: number): void {
  const gradient = ctx.createRadialGradient(x, y, 0, x, y, r);
  gradient.addColorStop(0, `rgba(${rgb},${alpha})`);
  gradient.addColorStop(0.5, `rgba(${rgb},${alpha * 0.4})`);
  gradient.addColorStop(1, `rgba(${rgb},0)`);
  ctx.fillStyle = gradient;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

function dot(ctx: Ctx, x: number, y: number, r: number): void {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function sparkle(ctx: Ctx, x: number, y: number, r: number): void {
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.quadraticCurveTo(x, y, x, y + r);
  ctx.quadraticCurveTo(x, y, x - r, y);
  ctx.quadraticCurveTo(x, y, x, y - r);
  ctx.fill();
}

function stars(ctx: Ctx, random: Random, count: number, maxY: number, colors: string[]): void {
  for (let i = 0; i < count; i++) {
    ctx.fillStyle = colors[Math.floor(random() * colors.length)];
    ctx.globalAlpha = 0.2 + random() * 0.5;
    const x = random() * W;
    const y = random() * maxY;
    if (i % 9 === 0) sparkle(ctx, x, y, 5 + random() * 5);
    else dot(ctx, x, y, 0.6 + random() * 1.1);
  }
  ctx.globalAlpha = 1;
}

/** A row of overlapping puffs along the bottom edge */
function cloudBank(ctx: Ctx, random: Random, y: number, size: number, color: string): void {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let x = -size; x < W + size; x += size * 0.8) {
    const r = size * (0.7 + random() * 0.5);
    ctx.moveTo(x + r, y);
    ctx.arc(x, y + size * 0.3, r, 0, Math.PI * 2);
  }
  ctx.rect(0, y + size * 0.3, W, H);
  ctx.fill();
}

/** Darker corners and a stitched border that shows where the arena ends */
export function paintFrame(ctx: Ctx, bright = false): void {
  const vignette = ctx.createRadialGradient(W / 2, H / 2, H * 0.45, W / 2, H / 2, W * 0.62);
  const shade = bright ? '30,90,60' : '18,8,38';
  vignette.addColorStop(0, `rgba(${shade},0)`);
  vignette.addColorStop(1, `rgba(${shade},${bright ? 0.16 : 0.45})`);
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, W, H);

  ctx.save();
  ctx.strokeStyle = bright ? 'rgba(220,39,80,0.6)' : 'rgba(255,92,134,0.5)';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.setLineDash([16, 12]);
  ctx.beginPath();
  ctx.roundRect(8, 8, W - 16, H - 16, 22);
  ctx.stroke();
  ctx.restore();
}

// ── Night Sky ───────────────────────────────────────────────────────

/** Star positions and the lines between them, in a 100 × 100 box */
const CAT_STARS: [number, number][] = [
  [12, 8],
  [32, 26],
  [68, 26],
  [88, 8],
  [94, 58],
  [72, 90],
  [28, 90],
  [6, 58],
];
const DOG_STARS: [number, number][] = [
  [30, 14],
  [70, 14],
  [92, 26],
  [98, 62],
  [80, 60],
  [66, 92],
  [34, 92],
  [20, 60],
  [2, 62],
  [8, 26],
];

function constellation(ctx: Ctx, points: [number, number][], x: number, y: number, size: number) {
  const at = points.map(([px, py]) => [x + (px / 100) * size, y + (py / 100) * size]);
  ctx.strokeStyle = 'rgba(255,248,234,0.16)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  at.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)));
  ctx.closePath();
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,248,234,0.5)';
  for (const [px, py] of at) sparkle(ctx, px, py, 7);
  // Eyes and nose
  dot(ctx, x + size * 0.34, y + size * 0.52, 2);
  dot(ctx, x + size * 0.66, y + size * 0.52, 2);
  dot(ctx, x + size * 0.5, y + size * 0.66, 2.5);
}

function paintNightSky(ctx: Ctx): void {
  const random = seeded(7);
  fillGradient(ctx, [
    [0, '#1b1036'],
    [0.55, '#2a1a52'],
    [1, '#452a6b'],
  ]);
  glow(ctx, 260, 200, 380, '122,74,190', 0.35);
  glow(ctx, 980, 330, 430, '200,70,140', 0.22);
  glow(ctx, 640, 640, 420, '90,80,200', 0.25);
  stars(ctx, random, 130, H * 0.85, ['#fff8ea', '#ffd9e8', '#cfc4ff']);

  constellation(ctx, CAT_STARS, 190, 170, 170);
  constellation(ctx, DOG_STARS, 830, 120, 170);

  // Crescent moon, its shadow cut out of the disc
  const moonX = 1130;
  const moonY = 170;
  glow(ctx, moonX, moonY, 170, '255,236,190', 0.3);
  ctx.fillStyle = 'rgba(255,240,205,0.85)';
  ctx.beginPath();
  ctx.arc(moonX, moonY, 46, Math.PI * 0.3486, Math.PI * 1.6514, false);
  ctx.arc(moonX + 24, moonY, 41, Math.PI * 1.4772, Math.PI * 0.5228, true);
  ctx.closePath();
  ctx.fill();

  cloudBank(ctx, random, H - 60, 80, 'rgba(94,62,146,0.45)');
  cloudBank(ctx, random, H - 22, 58, 'rgba(120,82,172,0.45)');
}

// ── Sunset City ─────────────────────────────────────────────────────

function skyline(ctx: Ctx, random: Random, color: string, min: number, max: number, lit: string) {
  let x = -10;
  while (x < W) {
    const width = 50 + random() * 55;
    const height = min + random() * (max - min);
    const top = H - height;
    ctx.fillStyle = color;
    ctx.fillRect(x, top, width + 1, height);
    if (random() > 0.6) ctx.fillRect(x + width / 2 - 2, top - 22, 4, 22);
    ctx.fillStyle = lit;
    for (let wy = top + 14; wy < H - 14; wy += 20) {
      for (let wx = x + 10; wx < x + width - 12; wx += 15) {
        if (random() > 0.55) ctx.fillRect(wx, wy, 6, 9);
      }
    }
    x += width;
  }
}

function paintSunsetCity(ctx: Ctx): void {
  const random = seeded(21);
  fillGradient(ctx, [
    [0, '#2b1650'],
    [0.35, '#6b2a63'],
    [0.62, '#b4485f'],
    [0.82, '#dc7a55'],
    [1, '#e9a05a'],
  ]);
  stars(ctx, random, 45, H * 0.3, ['#fff8ea', '#ffd9b8']);

  glow(ctx, W / 2, 470, 420, '255,190,110', 0.45);
  ctx.fillStyle = 'rgba(255,214,140,0.75)';
  dot(ctx, W / 2, 470, 74);

  // Long flat clouds
  ctx.fillStyle = 'rgba(255,190,160,0.16)';
  for (let i = 0; i < 9; i++) {
    const width = 160 + random() * 240;
    ctx.beginPath();
    ctx.roundRect(random() * W - 100, 110 + random() * 300, width, 12 + random() * 10, 11);
    ctx.fill();
  }

  skyline(ctx, random, '#7a3560', 110, 230, 'rgba(255,214,140,0.12)');
  skyline(ctx, random, '#3a1c4a', 50, 150, 'rgba(255,214,140,0.4)');
}

// ── Sakura ──────────────────────────────────────────────────────────

function blossom(ctx: Ctx, x: number, y: number, r: number, turn: number, color: string): void {
  ctx.fillStyle = color;
  for (let i = 0; i < 5; i++) {
    const angle = turn + (i * Math.PI * 2) / 5;
    dot(ctx, x + Math.cos(angle) * r * 0.62, y + Math.sin(angle) * r * 0.62, r * 0.5);
  }
  ctx.fillStyle = '#ffe9a8';
  dot(ctx, x, y, r * 0.24);
}

function branch(ctx: Ctx, random: Random, points: [number, number][]): void {
  ctx.strokeStyle = '#3b1c3a';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (let i = 0; i < points.length - 1; i++) {
    ctx.lineWidth = 12 - (i * 9) / points.length;
    ctx.beginPath();
    ctx.moveTo(...points[i]);
    ctx.lineTo(...points[i + 1]);
    ctx.stroke();
  }
  const colors = ['#ffb3d1', '#ff9cc2', '#ffd3e4'];
  for (let i = 0; i < points.length - 1; i++) {
    const [ax, ay] = points[i];
    const [bx, by] = points[i + 1];
    for (let n = 0; n < 7; n++) {
      const t = random();
      const x = ax + (bx - ax) * t + (random() - 0.5) * 46;
      const y = ay + (by - ay) * t + (random() - 0.5) * 46;
      blossom(ctx, x, y, 9 + random() * 8, random() * 6, colors[Math.floor(random() * 3)]);
    }
  }
}

function paintSakura(ctx: Ctx): void {
  const random = seeded(33);
  fillGradient(ctx, [
    [0, '#3a1d4f'],
    [0.5, '#6b3468'],
    [1, '#a0557f'],
  ]);
  glow(ctx, 640, 260, 480, '255,190,215', 0.22);
  for (let i = 0; i < 16; i++) {
    glow(ctx, random() * W, random() * H, 30 + random() * 70, '255,190,215', 0.2);
  }

  // Hills
  ctx.fillStyle = 'rgba(74,34,84,0.45)';
  ctx.beginPath();
  ctx.moveTo(0, H);
  ctx.lineTo(0, 620);
  ctx.bezierCurveTo(260, 500, 420, 660, 660, 610);
  ctx.bezierCurveTo(900, 560, 1060, 520, W, 630);
  ctx.lineTo(W, H);
  ctx.fill();

  branch(ctx, random, [
    [-20, 60],
    [110, 105],
    [220, 95],
    [330, 140],
  ]);
  branch(ctx, random, [
    [W + 20, 40],
    [W - 120, 95],
    [W - 250, 85],
    [W - 340, 125],
  ]);
  branch(ctx, random, [
    [W + 20, 560],
    [W - 80, 590],
    [W - 170, 575],
  ]);
}

// ── Neon Grid ───────────────────────────────────────────────────────

function paintNeonGrid(ctx: Ctx): void {
  const random = seeded(80);
  const horizon = H * 0.45;
  fillGradient(ctx, [
    [0, '#12062e'],
    [0.44, '#4a1470'],
    [0.46, '#1d0a3e'],
    [1, '#150730'],
  ]);
  stars(ctx, random, 80, horizon, ['#ffffff', '#ffb3f5', '#a8efff']);

  // Striped sun, only above the horizon
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, W, horizon);
  ctx.clip();
  glow(ctx, W / 2, horizon, 340, '255,80,200', 0.45);
  const sun = ctx.createLinearGradient(0, horizon - 130, 0, horizon);
  sun.addColorStop(0, 'rgba(255,200,110,0.8)');
  sun.addColorStop(1, 'rgba(255,70,170,0.8)');
  ctx.fillStyle = sun;
  // Bands get thinner towards the horizon, leaving gaps between them
  ctx.beginPath();
  ctx.rect(0, 0, W, horizon - 78);
  for (let i = 0; i < 5; i++) ctx.rect(0, horizon - 72 + i * 15, W, 11 - i * 1.6);
  ctx.clip();
  dot(ctx, W / 2, horizon, 130);
  ctx.restore();

  ctx.save();
  ctx.beginPath();
  ctx.rect(0, horizon, W, H - horizon);
  ctx.clip();
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 16; i++) {
    const t = i / 15;
    ctx.strokeStyle = `rgba(200,90,255,${0.12 + t * 0.22})`;
    const y = horizon + (H - horizon) * t * t;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(200,90,255,0.24)';
  for (let i = -22; i <= 22; i++) {
    ctx.beginPath();
    ctx.moveTo(W / 2 + i * 30, horizon);
    ctx.lineTo(W / 2 + i * 150, H);
    ctx.stroke();
  }
  ctx.restore();

  ctx.fillStyle = 'rgba(255,110,220,0.7)';
  ctx.fillRect(0, horizon - 1, W, 2.5);
}

// ── Deep Ocean ──────────────────────────────────────────────────────

function seaweed(ctx: Ctx, x: number, height: number, bend: number, color: string): void {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x - 9, H);
  ctx.bezierCurveTo(
    x - 24,
    H - height * 0.4,
    x + bend,
    H - height * 0.6,
    x + bend * 0.6,
    H - height,
  );
  ctx.bezierCurveTo(x + bend + 16, H - height * 0.55, x - 2, H - height * 0.35, x + 10, H);
  ctx.fill();
}

function paintDeepOcean(ctx: Ctx): void {
  const random = seeded(55);
  fillGradient(ctx, [
    [0, '#1f6b93'],
    [0.3, '#1a4a7c'],
    [0.7, '#182f63'],
    [1, '#151d47'],
  ]);

  // Light shafts
  for (let i = 0; i < 6; i++) {
    const x = 90 + i * 215 + random() * 70;
    const width = 40 + random() * 60;
    const shaft = ctx.createLinearGradient(0, 0, 0, H * 0.85);
    shaft.addColorStop(0, 'rgba(170,235,255,0.2)');
    shaft.addColorStop(1, 'rgba(170,235,255,0)');
    ctx.fillStyle = shaft;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + width, 0);
    ctx.lineTo(x + width - 60, H * 0.85);
    ctx.lineTo(x - width - 100, H * 0.85);
    ctx.fill();
  }

  // Bubbles
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 34; i++) {
    const x = random() * W;
    const y = random() * H;
    const r = 3 + random() * 8;
    ctx.strokeStyle = 'rgba(190,240,255,0.28)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    dot(ctx, x - r * 0.35, y - r * 0.35, r * 0.2);
  }

  // Seabed and plants
  ctx.fillStyle = '#2b3f74';
  ctx.beginPath();
  ctx.moveTo(0, H);
  ctx.lineTo(0, H - 44);
  ctx.bezierCurveTo(320, H - 84, 520, H - 18, 800, H - 46);
  ctx.bezierCurveTo(1000, H - 66, 1150, H - 30, W, H - 54);
  ctx.lineTo(W, H);
  ctx.fill();
  const greens = ['#1f7a7a', '#2a9183', '#1c5f78'];
  for (const cluster of [70, 200, 480, 860, 1090, 1220]) {
    for (let i = 0; i < 4; i++) {
      seaweed(
        ctx,
        cluster + (i - 1.5) * 22,
        70 + random() * 95,
        (random() - 0.5) * 60,
        greens[i % 3],
      );
    }
  }
}

// ── Sunny Meadow (light theme) ──────────────────────────────────────

function cloud(ctx: Ctx, x: number, y: number, size: number, alpha: number): void {
  // One path, so overlapping puffs do not show through each other
  ctx.fillStyle = `rgba(255,255,255,${alpha})`;
  ctx.beginPath();
  for (const [dx, dy, r] of [
    [-0.95, 0.12, 0.38],
    [-0.4, -0.12, 0.55],
    [0.25, -0.2, 0.62],
    [0.85, 0.08, 0.42],
  ]) {
    ctx.moveTo(x + (dx + r) * size, y + dy * size);
    ctx.arc(x + dx * size, y + dy * size, r * size, 0, Math.PI * 2);
  }
  ctx.roundRect(x - size * 1.33, y, size * 2.6, size * 0.5, size * 0.25);
  ctx.fill();
}

function hill(ctx: Ctx, color: string, top: number, wave: number, phase: number): void {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, H);
  for (let x = 0; x <= W; x += 16) {
    ctx.lineTo(
      x,
      top + Math.sin(x * 0.0055 + phase) * wave + Math.sin(x * 0.013 + phase) * wave * 0.3,
    );
  }
  ctx.lineTo(W, H);
  ctx.fill();
}

function paintSunnyMeadow(ctx: Ctx): void {
  const random = seeded(12);
  const sky = ctx.createLinearGradient(0, 0, 0, 300);
  sky.addColorStop(0, '#8fd6ff');
  sky.addColorStop(1, '#dff5ff');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  glow(ctx, 1110, 90, 230, '255,244,190', 0.9);
  ctx.fillStyle = '#ffe58a';
  dot(ctx, 1110, 90, 42);
  cloud(ctx, 210, 95, 62, 0.95);
  cloud(ctx, 610, 65, 46, 0.8);
  cloud(ctx, 890, 135, 52, 0.85);

  hill(ctx, '#c3e9ad', 205, 26, 0.6);
  hill(ctx, '#a5dd8b', 245, 24, 2.6);
  hill(ctx, '#83cf77', 290, 14, 4.4);

  // The meadow itself gets slightly deeper towards the viewer
  const grass = ctx.createLinearGradient(0, 330, 0, H);
  grass.addColorStop(0, 'rgba(108,195,106,0)');
  grass.addColorStop(0.5, '#6cc36a');
  grass.addColorStop(1, '#5cb560');
  ctx.fillStyle = grass;
  ctx.fillRect(0, 330, W, H - 330);

  // Grass tufts, then flowers kept out of the middle, where they look like pickups
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(52,140,74,0.4)';
  for (let i = 0; i < 90; i++) {
    const x = random() * W;
    const y = 360 + random() * (H - 380);
    ctx.beginPath();
    for (const lean of [-5, 0, 5]) {
      ctx.moveTo(x + lean * 0.6, y);
      ctx.lineTo(x + lean * 1.4, y - 9);
    }
    ctx.stroke();
  }
  for (let i = 0; i < 80; i++) {
    const x = random() * W;
    const y = 350 + random() * (H - 370);
    const central = Math.abs(x - W / 2) < W * 0.3 && y < H - 90;
    if (central) continue;
    blossom(ctx, x, y, 6 + random() * 4, random() * 6, random() > 0.5 ? '#ffb3d1' : '#fff8ea');
  }
}

/** Backgrounds light enough to need stronger range rings and a softer frame */
export const BRIGHT_BACKGROUNDS: ReadonlySet<string> = new Set(['sunny-meadow']);

/** Keyed by background id. A preset without a painter falls back to the night sky. */
export const BACKGROUND_PAINTERS: Record<string, (ctx: Ctx) => void> = {
  'night-sky': paintNightSky,
  'sunset-city': paintSunsetCity,
  sakura: paintSakura,
  'neon-grid': paintNeonGrid,
  'deep-ocean': paintDeepOcean,
  'sunny-meadow': paintSunnyMeadow,
};
