/**
 * GameConfig.js
 * All tunable game constants in one place.
 * Admin-editable values are flagged with @admin.
 */

export const GameConfig = {
  /* ── Canvas / Renderer ─────────────────────────────────── */
  width:  960,
  height: 540,
  pixelRatio: window.devicePixelRatio || 1,

  /* ── World / Lane Setup ────────────────────────────────── */
  lanes: {
    count:   3,
    /** X-centre of each lane in world units */
    centers: [220, 480, 740],
    /** Vertical Y position of the runner ground line */
    groundY: 390,
    laneWidth: 260,
    /** Tween duration (ms) for lane switch */
    switchDuration: 180,
  },

  /* ── Runner Physics ────────────────────────────────────── */
  runner: {
    jumpVelocity:  -820,
    gravity:        2200,
    slideHeight:    32,     // collider height when sliding
    normalHeight:   64,
    startLane:      1,      // 0-indexed centre lane
  },

  /* ── Fighter ────────────────────────────────────────────── */
  fighter: {
    offsetX: -110,          // relative to runner X
    offsetY:  -60,          // relative to runner Y
    bobAmplitude: 6,
    bobSpeed:     1.8,
  },

  /* ── Projectiles ── */
  projectile: {
    speed:        900,
    damage:         1,
    size:          10,
  },

  /* ── Difficulty / Progression @admin ────────────────────── */
  difficulty: {
    /** Initial scroll speed (px/s) */
    startSpeed:   320,
    /** Max speed cap (px/s) */
    maxSpeed:    1100,
    /** Speed added every second of survival */
    speedRampRate: 4.5,
    /** Obstacle spawn interval range (ms) [min, max] */
    spawnIntervalRange: [900, 2200],
    /** Above this speed the interval shrinks toward minInterval */
    spawnScaleThreshold: 600,
    minSpawnInterval: 550,
    /** Drone probability 0-1 @admin */
    droneProbability: 0.30,
    /** Double-obstacle probability */
    doubleObstacleProb: 0.18,
  },

  /* ── Scoring ────────────────────────────────────────────── */
  scoring: {
    distancePerTick: 1,        // score per 100px scrolled
    shootKillBonus:  50,
    nearMissBonus:    5,        // within 40px without collision
    comboMultiplierStep: 0.25,  // per consecutive kill
    maxComboMultiplier: 5.0,
    comboResetTime:  3000,      // ms without kill resets combo
  },

  /* ── Visual / FX ────────────────────────────────────────── */
  vfx: {
    neonGreen: 0x00ff99,
    neonCyan:  0x00e5ff,
    neonPink:  0xff00cc,
    neonYellow:0xfff000,
    dark:      0x0a0a1a,
    trackColor:0x1a1a3a,
    particleCount: 24,
    cameraShakeDuration: 120,
    cameraShakeIntensity: 0.005,
  },

  /* ── Mobile Controls ─────────────────────────────────────── */
  mobile: {
    swipeThreshold:  40,   // px min swipe distance
    tapZoneSplit:    0.5,  // left half = fighter tap, right = could be repurposed
  },

  /* ── Leaderboard ── */
  leaderboard: {
    maxEntries: 100,
    displayTop: 10,
  },

  /* ── Admin ──────────────────────────────────────────────── */
  admin: {
    passwordHash: 'admin2025',   // plain for demo; hash in production
  },
};
