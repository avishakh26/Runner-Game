/**
 * AssetConfig.js
 * Central asset manifest — all sprite URLs/Base64 strings live here.
 * Swap any value at runtime via the Admin Panel or Character Lab.
 *
 * Sprite sheet spec  (see README § Asset Map):
 *   runner_sheet   : 512 x 64 px  — 8 frames × 64×64 px
 *   fighter_sheet  : 256 x 64 px  — 4 frames × 64×64 px
 *   obstacle_sheet : 384 x 64 px  — 6 frames × 64×64 px
 *   projectile     : 32  x 32 px  — single frame or 4-frame strip
 */

export const AssetConfig = {
  /* ── Sprites ───────────────────────────────────────────── */
  runner: {
    key:       'runner_sheet',
    url:       null,               // null → procedural placeholder
    frameW:    64,
    frameH:    64,
    totalFrames: 8,
    anims: {
      run:   { start: 0, end: 3, fps: 12 },
      jump:  { start: 4, end: 5, fps: 8  },
      slide: { start: 6, end: 7, fps: 8  },
      die:   { start: 7, end: 7, fps: 4  },
    },
  },

  fighter: {
    key:       'fighter_sheet',
    url:       null,
    frameW:    64,
    frameH:    64,
    totalFrames: 4,
    anims: {
      idle:  { start: 0, end: 1, fps: 6 },
      fire:  { start: 2, end: 3, fps: 12 },
    },
  },

  projectile: {
    key:   'projectile',
    url:   null,               // null → neon bullet graphic
    frameW: 32,
    frameH: 32,
  },

  /* ── Obstacles ─────────────────────────────────────────── */
  obstacles: {
    barrier:  { key: 'obs_barrier',  url: null, w: 64, h: 64 },
    drone:    { key: 'obs_drone',    url: null, w: 64, h: 48 },
    train:    { key: 'obs_train',    url: null, w: 192, h: 64 },
    lowBar:   { key: 'obs_lowbar',   url: null, w: 64, h: 32 },
  },

  /* ── Backgrounds ───────────────────────────────────────── */
  backgrounds: {
    tunnel:   { key: 'bg_tunnel',   url: null },  // null → procedural
    cityscape: { key: 'bg_city',    url: null },
  },

  /* ── Audio ─────────────────────────────────────────────── */
  audio: {
    bgm:       { key: 'bgm',       url: null },
    shoot:     { key: 'sfx_shoot', url: null },
    explosion: { key: 'sfx_exp',   url: null },
    jump:      { key: 'sfx_jump',  url: null },
    gameover:  { key: 'sfx_go',    url: null },
  },

  /* ── Meta ───────────────────────────────────────────────── */
  version: '1.0.0',
};

/* ── Runtime override helpers ──────────────────────────── */

/** Persist a single asset override to localStorage */
export function setAssetOverride(category, key, value) {
  const store = JSON.parse(localStorage.getItem('assetOverrides') || '{}');
  if (!store[category]) store[category] = {};
  store[category][key] = value;
  localStorage.setItem('assetOverrides', JSON.stringify(store));
}

/** Load all persisted overrides into AssetConfig */
export function loadAssetOverrides() {
  const store = JSON.parse(localStorage.getItem('assetOverrides') || '{}');
  for (const [category, keys] of Object.entries(store)) {
    for (const [key, value] of Object.entries(keys)) {
      if (AssetConfig[category] && key in AssetConfig[category]) {
        AssetConfig[category][key] = value;
      }
    }
  }
}

/** Remove a single override */
export function clearAssetOverride(category, key) {
  const store = JSON.parse(localStorage.getItem('assetOverrides') || '{}');
  if (store[category]) delete store[category][key];
  localStorage.setItem('assetOverrides', JSON.stringify(store));
}
