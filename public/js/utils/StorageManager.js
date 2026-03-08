/**
 * StorageManager.js
 * Thin wrapper around localStorage for typed, versioned persistence.
 * Handles leaderboard, player profile, and game options.
 */

const KEYS = {
  leaderboard:  'dualrun_leaderboard',
  profile:      'dualrun_profile',
  options:      'dualrun_options',
  runnerSprite: 'dualrun_runner_sprite',
  fighterSprite:'dualrun_fighter_sprite',
};

/* ── Helpers ─────────────────────────────────────────────── */
function read(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}
function write(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch {}
}

/* ── Leaderboard ─────────────────────────────────────────── */
export const LeaderboardStore = {
  /** @returns {Array<{name:string, score:number, date:string}>} */
  getAll() {
    return read(KEYS.leaderboard, []);
  },

  getTop(n = 10) {
    return this.getAll()
      .sort((a, b) => b.score - a.score)
      .slice(0, n);
  },

  submit(name, score) {
    const board = this.getAll();
    board.push({ name: name.trim().slice(0, 20) || 'ANONYMOUS', score, date: new Date().toISOString() });
    board.sort((a, b) => b.score - a.score);
    // keep top 100
    write(KEYS.leaderboard, board.slice(0, 100));
    return this.getRank(score);
  },

  /** Returns 1-based rank for a score */
  getRank(score) {
    const board = this.getAll().sort((a, b) => b.score - a.score);
    const idx = board.findIndex(e => e.score <= score);
    return idx === -1 ? board.length + 1 : idx + 1;
  },

  clear() { write(KEYS.leaderboard, []); },
};

/* ── Player Profile ─────────────────────────────────────── */
export const ProfileStore = {
  get() {
    return read(KEYS.profile, { name: 'PLAYER', highScore: 0, totalRuns: 0, totalKills: 0 });
  },

  update(partial) {
    const current = this.get();
    write(KEYS.profile, { ...current, ...partial });
  },

  recordRun(score, kills) {
    const p = this.get();
    write(KEYS.profile, {
      ...p,
      highScore:  Math.max(p.highScore, score),
      totalRuns:  p.totalRuns + 1,
      totalKills: p.totalKills + kills,
    });
  },
};

/* ── Options ────────────────────────────────────────────── */
export const OptionsStore = {
  get() {
    return read(KEYS.options, { sfxVolume: 0.7, musicVolume: 0.4, particles: true, screenShake: true });
  },
  set(partial) {
    write(KEYS.options, { ...this.get(), ...partial });
  },
};

/* ── Custom Sprites ─────────────────────────────────────── */
export const SpriteStore = {
  getRunner()  { return localStorage.getItem(KEYS.runnerSprite)  || null; },
  getFighter() { return localStorage.getItem(KEYS.fighterSprite) || null; },
  setRunner(base64OrUrl)  { localStorage.setItem(KEYS.runnerSprite,  base64OrUrl); },
  setFighter(base64OrUrl) { localStorage.setItem(KEYS.fighterSprite, base64OrUrl); },
  clearRunner()  { localStorage.removeItem(KEYS.runnerSprite);  },
  clearFighter() { localStorage.removeItem(KEYS.fighterSprite); },
};
