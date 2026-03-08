/**
 * MenuScene.js
 * Main menu with animated background, title, play button, and leaderboard preview.
 * The HTML Character Lab overlay is triggered from here.
 */
import { GameConfig } from '../../config/GameConfig.js';
import { LeaderboardStore, ProfileStore } from '../../utils/StorageManager.js';

const VFX = GameConfig.vfx;

export class MenuScene extends Phaser.Scene {
  constructor() { super({ key: 'MenuScene' }); }

  create() {
    const W = this.scale.width, H = this.scale.height;
    this._W = W; this._H = H;
    this._time = 0;

    /* ── Background ── */
    this._bgGfx   = this.add.graphics().setDepth(0);
    this._gridGfx = this.add.graphics().setDepth(1);
    this._drawBackground();
    this._drawGrid(0);

    /* ── Logo ── */
    this.add.text(W / 2, 90, 'DUAL RUN', {
      fontFamily: "'Orbitron', monospace",
      fontSize: '64px',
      fontStyle: 'bold',
      color: '#00ff99',
      stroke: '#004433',
      strokeThickness: 6,
    }).setOrigin(0.5).setDepth(10);

    this.add.text(W / 2, 148, 'R U N  •  F I G H T  •  S U R V I V E', {
      fontFamily: "'Orbitron', monospace",
      fontSize: '13px',
      color: '#00e5ff',
      letterSpacing: 6,
    }).setOrigin(0.5).setDepth(10);

    /* ── Animated runner silhouette ── */
    this._runnerPreview = this.add.graphics().setDepth(5);
    this._figPreview    = this.add.graphics().setDepth(5);

    /* ── Buttons ── */
    this._makeButton(W / 2, 250, 'PLAY', 0x00ff99, () => this._startGame());
    this._makeButton(W / 2, 320, 'CHARACTER LAB', 0x00e5ff, () => this._openCharacterLab());
    this._makeButton(W / 2, 390, 'LEADERBOARD', 0xff00cc, () => this._showLeaderboard());
    this._makeButton(W / 2, 460, 'OPTIONS', 0xfff000, () => this._showOptions());

    /* ── High Score strip ── */
    const p = ProfileStore.get();
    this.add.text(W / 2, H - 30, `BEST: ${p.highScore.toLocaleString()}   RUNS: ${p.totalRuns}   KILLS: ${p.totalKills}`, {
      fontFamily: "'Orbitron', monospace",
      fontSize: '11px',
      color: '#ffffff',
      alpha: 0.5,
    }).setOrigin(0.5).setDepth(10);

    /* ── Version ── */
    this.add.text(W - 10, H - 12, `v${GameConfig.vfx ? '1.0.0' : ''}`, {
      fontFamily: 'monospace', fontSize: '10px', color: '#333366',
    }).setOrigin(1, 1).setDepth(10);

    /* ── Leaderboard panel (hidden) ── */
    this._lbPanel = this._buildLeaderboardPanel();
    this._lbPanel.setVisible(false);

    /* ── Options panel (hidden) ── */
    this._optPanel = this._buildOptionsPanel();
    this._optPanel.setVisible(false);

    /* ── Intro tween ── */
    this.cameras.main.fadeIn(600, 0, 0, 0);
  }

  _makeButton(x, y, label, color, cb) {
    const hexStr = '#' + color.toString(16).padStart(6, '0');
    const btn = this.add.text(x, y, label, {
      fontFamily: "'Orbitron', monospace",
      fontSize:   '18px',
      color:      hexStr,
      stroke:     '#000000',
      strokeThickness: 2,
      padding:    { x: 30, y: 12 },
    }).setOrigin(0.5).setDepth(10).setInteractive({ useHandCursor: true });

    const bg = this.add.graphics().setDepth(9);
    const draw = (hover) => {
      bg.clear();
      bg.lineStyle(hover ? 2 : 1, color, hover ? 1 : 0.6);
      bg.fillStyle(color, hover ? 0.15 : 0.07);
      const bw = btn.width + 24, bh = btn.height + 4;
      bg.fillRoundedRect(x - bw / 2, y - bh / 2, bw, bh, 6);
      bg.strokeRoundedRect(x - bw / 2, y - bh / 2, bw, bh, 6);
    };
    draw(false);

    btn.on('pointerover',  () => { draw(true);  this.tweens.add({ targets: btn, scaleX: 1.06, scaleY: 1.06, duration: 80 }); });
    btn.on('pointerout',   () => { draw(false); this.tweens.add({ targets: btn, scaleX: 1, scaleY: 1, duration: 80 }); });
    btn.on('pointerdown',  () => { this.tweens.add({ targets: btn, scaleX: 0.94, scaleY: 0.94, duration: 60, yoyo: true, onComplete: cb }); });
  }

  _drawBackground() {
    const g = this._bgGfx;
    const W = this._W, H = this._H;
    g.clear();
    /* Dark gradient-like fill */
    g.fillGradientStyle(0x0a0a1a, 0x0a0a1a, 0x000510, 0x000510, 1);
    g.fillRect(0, 0, W, H);
    /* Subtle horizon glow */
    for (let i = 5; i > 0; i--) {
      g.lineStyle(i * 4, VFX.neonGreen, 0.02);
      g.beginPath();
      g.moveTo(0, H * 0.72);
      g.lineTo(W, H * 0.72);
      g.strokePath();
    }
  }

  _drawGrid(scrollOffset) {
    const g = this._gridGfx;
    const W = this._W, H = this._H;
    const hy = H * 0.72;
    g.clear();
    g.lineStyle(1, VFX.neonCyan, 0.1);

    /* Horizontal lines with perspective */
    for (let i = 0; i <= 12; i++) {
      const t  = i / 12;
      const y  = hy + (H - hy) * t;
      const xL = W / 2 - (W / 2) * t;
      const xR = W / 2 + (W / 2) * t;
      g.beginPath(); g.moveTo(xL, y); g.lineTo(xR, y); g.strokePath();
    }
    /* Vertical lines */
    const spacing = 80;
    const offset  = scrollOffset % spacing;
    for (let i = -2; i <= W / spacing + 2; i++) {
      const bx = i * spacing + offset;
      const t0 = 0, t1 = 1;
      g.beginPath();
      g.moveTo(W / 2 + (bx - W / 2) * t0, hy + (H - hy) * t0);
      g.lineTo(W / 2 + (bx - W / 2) * t1, hy + (H - hy) * t1);
      g.strokePath();
    }
  }

  _buildLeaderboardPanel() {
    const W = this._W, H = this._H;
    const container = this.add.container(W / 2, H / 2).setDepth(50);

    const bg = this.add.graphics();
    bg.fillStyle(0x000510, 0.97);
    bg.fillRoundedRect(-300, -220, 600, 440, 12);
    bg.lineStyle(2, VFX.neonPink, 1);
    bg.strokeRoundedRect(-300, -220, 600, 440, 12);
    container.add(bg);

    const title = this.add.text(0, -190, 'GLOBAL LEADERBOARD', {
      fontFamily: "'Orbitron', monospace", fontSize: '18px', color: '#ff00cc',
    }).setOrigin(0.5);
    container.add(title);

    const entries = LeaderboardStore.getTop(10);
    entries.forEach((e, i) => {
      const rowY = -140 + i * 34;
      const rankColors = ['#ffd700', '#c0c0c0', '#cd7f32'];
      const color = i < 3 ? rankColors[i] : '#aaaacc';
      const row = this.add.text(-270, rowY,
        `${String(i + 1).padStart(2, '0')}.  ${e.name.padEnd(18, ' ')}  ${e.score.toLocaleString()}`,
        { fontFamily: 'monospace', fontSize: '14px', color },
      );
      container.add(row);
    });
    if (!entries.length) {
      container.add(this.add.text(0, 0, 'No scores yet — be the first!', {
        fontFamily: 'monospace', fontSize: '14px', color: '#555577',
      }).setOrigin(0.5));
    }

    const close = this.add.text(0, 180, '[ CLOSE ]', {
      fontFamily: "'Orbitron', monospace", fontSize: '14px', color: '#ff00cc',
      padding: { x: 20, y: 10 },
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    close.on('pointerdown', () => container.setVisible(false));
    container.add(close);

    return container;
  }

  _buildOptionsPanel() {
    const W = this._W, H = this._H;
    const container = this.add.container(W / 2, H / 2).setDepth(50);

    const bg = this.add.graphics();
    bg.fillStyle(0x000510, 0.97);
    bg.fillRoundedRect(-250, -180, 500, 360, 12);
    bg.lineStyle(2, VFX.neonYellow, 1);
    bg.strokeRoundedRect(-250, -180, 500, 360, 12);
    container.add(bg);

    container.add(this.add.text(0, -150, 'OPTIONS', {
      fontFamily: "'Orbitron', monospace", fontSize: '18px', color: '#fff000',
    }).setOrigin(0.5));

    const opts = [
      { label: 'SCREEN SHAKE', key: 'screenShake', y: -80 },
      { label: 'PARTICLES',    key: 'particles',   y: -20 },
    ];
    opts.forEach(opt => {
      const row = this.add.text(-200, opt.y, opt.label, {
        fontFamily: 'monospace', fontSize: '14px', color: '#aaaacc',
      });

      const { OptionsStore } = window._stores || {};
      let val = true;
      const toggle = this.add.text(150, opt.y, val ? '[  ON  ]' : '[ OFF ]', {
        fontFamily: 'monospace', fontSize: '14px', color: '#00ff99',
      }).setInteractive({ useHandCursor: true });

      toggle.on('pointerdown', () => {
        val = !val;
        toggle.setText(val ? '[  ON  ]' : '[ OFF ]');
        toggle.setColor(val ? '#00ff99' : '#ff0055');
      });
      container.add([row, toggle]);
    });

    const close = this.add.text(0, 130, '[ CLOSE ]', {
      fontFamily: "'Orbitron', monospace", fontSize: '14px', color: '#fff000',
      padding: { x: 20, y: 10 },
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    close.on('pointerdown', () => container.setVisible(false));
    container.add(close);

    return container;
  }

  _startGame() {
    this.cameras.main.fadeOut(400, 0, 0, 0);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      this.scene.start('GameScene');
    });
  }

  _openCharacterLab() {
    document.dispatchEvent(new CustomEvent('openCharacterLab'));
  }

  _showLeaderboard() {
    /* Rebuild to show latest scores */
    this._lbPanel.destroy();
    this._lbPanel = this._buildLeaderboardPanel();
    this._lbPanel.setVisible(true);
  }

  _showOptions() {
    this._optPanel.setVisible(true);
  }

  update(time, delta) {
    this._time += delta;
    this._drawGrid((this._time * 0.08) % 80);
    /* Floating preview silhouette */
    this._animPreview(this._time);
  }

  _animPreview(t) {
    const g = this._runnerPreview;
    const fg = this._figPreview;
    g.clear(); fg.clear();
    const W = this._W;
    const x = W * 0.78, y = 360 + Math.sin(t / 900) * 4;
    const neon = VFX.neonGreen;
    /* Mirrored runner silhouette */
    g.lineStyle(1, neon, 0.35);
    g.fillStyle(neon, 0.12);
    g.fillRoundedRect(x - 14, y - 56, 28, 38, 4);
    g.strokeRoundedRect(x - 14, y - 56, 28, 38, 4);
    g.strokeCircle(x, y - 68, 12);
    /* Fighter above */
    const fx = x - 42 + Math.sin(t / 1200) * 6;
    const fy = y - 90 + Math.cos(t / 900) * 5;
    fg.lineStyle(1, VFX.neonCyan, 0.35);
    fg.fillStyle(VFX.neonCyan, 0.12);
    fg.fillTriangle(fx - 20, fy, fx + 20, fy, fx, fy - 14);
    fg.strokeTriangle(fx - 20, fy, fx + 20, fy, fx, fy - 14);
  }
}
