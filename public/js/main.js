/**
 * main.js
 * Application entry point.
 * Initialises Phaser 3, registers all scenes, and bootstraps overlay UI.
 */
import { GameConfig }       from './config/GameConfig.js';
import { BootScene }        from './game/scenes/BootScene.js';
import { MenuScene }        from './game/scenes/MenuScene.js';
import { GameScene }        from './game/scenes/GameScene.js';
import { GameOverScene }    from './game/scenes/GameOverScene.js';
import { CharacterLab }     from './ui/CharacterLab.js';

/* ── Responsive canvas sizing ──────────────────────────── */
function getCanvasSize() {
  const maxW  = Math.min(window.innerWidth,  GameConfig.width);
  const maxH  = Math.min(window.innerHeight * 0.88, GameConfig.height);
  const ratio = GameConfig.width / GameConfig.height;

  let w = maxW;
  let h = w / ratio;
  if (h > maxH) { h = maxH; w = h * ratio; }

  return { width: Math.floor(w), height: Math.floor(h) };
}

const size = getCanvasSize();

/* ── Phaser Game Configuration ─────────────────────────── */
const phaserConfig = {
  type:            Phaser.AUTO,
  width:           GameConfig.width,
  height:          GameConfig.height,
  backgroundColor: '#0a0a1a',
  parent:          'gameContainer',
  scale: {
    mode:          Phaser.Scale.FIT,
    autoCenter:    Phaser.Scale.CENTER_BOTH,
  },
  render: {
    antialias:       true,
    roundPixels:     false,
    powerPreference: 'high-performance',
  },
  input: {
    smoothFactor: 0,
  },
  scene: [BootScene, MenuScene, GameScene, GameOverScene],
};

/* ── Boot Phaser ─────────────────────────────────────────── */
window.game = new Phaser.Game(phaserConfig);

/* ── Overlay UI ──────────────────────────────────────────── */
const lab = new CharacterLab();
lab.mount();

/* ── Window resize handler ─────────────────────────────── */
window.addEventListener('resize', () => {
  // Phaser Scale handles resizing automatically via FIT mode
});

/* ── Prevent context menu on right-click during game ────── */
document.getElementById('gameContainer')?.addEventListener('contextmenu', e => e.preventDefault());

/* ── PWA / Service Worker (optional) ────────────────────── */
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('/sw.js').catch(() => {/* optional */});
}

console.log('%c DUAL RUN v1.0.0 ', 'background:#0a0a1a;color:#00ff99;font-family:monospace;font-size:16px;padding:4px 12px;border:1px solid #00ff99;');
