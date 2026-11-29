// GRAVITARIA — Bengkel Runtuh. Every tuning number lives here, so the rest of
// the game reads like a recipe instead of a pile of magic constants.
export const VIEW_W = 1280;
export const VIEW_H = 720;
export const GROUND_Y = 648;
export const GRAVITY_NORMAL = 980;
export const GRAVITY_LOW = 320;
export const TIME_STEP = 1 / 60;
export const SUBSTEPS = 3;
export const ITERATIONS = 10;
export const MAX_BODIES = 80;
export const TARGET_Y = 250;
export const PIXELS_PER_METER = 100;
export const HOLD_SECONDS = 5;
export const WIND_SECONDS = 2.5;
export const WIND_STRENGTH = 420;
export const QUAKE_SECONDS = 1.2;
export const QUAKE_STRENGTH = 950;

// Parts the player can spawn from the toolbar.
export const PARTS = {
  box: { name: 'Balok', w: 110, h: 44, key: '1' },
  ball: { name: 'Bola', r: 30, key: '2' },
  wheel: { name: 'Roda', r: 34, key: '3' },
  plank: { name: 'Papan', w: 150, h: 20, key: '4' },
  hinge: { name: 'Engsel', key: '5' },
  erase: { name: 'Hapus', key: '6' },
};

export const PALETTE = {
  skyTop: '#1d3a5f',
  skyMid: '#4a7ba6',
  skyLow: '#f2b879',
  sun: '#ffd98a',
  hillFar: '#3d6b52',
  hillNear: '#2e5442',
  ground: '#6b4a2f',
  groundDark: '#54371f',
  grass: '#5da24a',
  wood: '#b07a3e',
  woodDark: '#8a5a28',
  woodLight: '#d09a58',
  metal: '#9aa7b5',
  metalDark: '#6d7a88',
  rubber: '#e05252',
  rubberDark: '#a83232',
  wheel: '#2b2f36',
  hub: '#c8ccd2',
  rope: '#d8c690',
  target: '#ff5d5d',
  ink: '#1c2733',
  panel: 'rgba(16, 26, 38, 0.82)',
};
