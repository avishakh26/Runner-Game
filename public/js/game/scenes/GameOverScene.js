/**
 * GameOverScene.js
 * Post-run screen: score summary, name entry, leaderboard, and replay.
 */
import { GameConfig }                        from '../../config/GameConfig.js';
import { LeaderboardStore, ProfileStore }    from '../../utils/StorageManager.js';

const VFX = GameConfig.vfx;

export class GameOverScene extends Phaser.Scene {
  constructor() { super({ key: 'GameOverScene' }); }

  init(data) {
    this._score    = data.score    || 0;
    this._kills    = data.kills    || 0;
    this._distance = data.distance || 0;
    this._time     = data.survivalTime || 0;
    this._playerName = ProfileStore.get().name || 'PLAYER';
  }

  create() {
    const W = this.scale.width, H = this.scale.height;
    this._W = W; this._H = H;

    /* ── Dark overlay ── */
    this.add.rectangle(W / 2, H / 2, W, H, 0x000000, 0.88).setDepth(0);

    /* ── Scanlines ── */
    const scanG = this.add.graphics().setDepth(1);
    for (let y = 0; y < H; y += 4) {
      scanG.lineStyle(1, 0x000000, 0.25);
      scanG.beginPath(); scanG.moveTo(0, y); scanG.lineTo(W, y); scanG.strokePath();
    }

    /* ── Title ── */
    this.add.text(W / 2, 60, 'GAME OVER', {
      fontFamily: "'Orbitron', monospace",
      fontSize: '56px', fontStyle: 'bold',
      color: '#ff0055',
      stroke: '#440011', strokeThickness: 6,
    }).setOrigin(0.5).setDepth(10);

    /* ── Stats Panel ── */
    this._buildStats();

    /* ── New high score notification ── */
    const prev = ProfileStore.get().highScore;
    if (this._score >= prev) this._showNewRecord();

    /* ── Name Entry ── */
    this._buildNameEntry();

    /* ── Leaderboard ── */
    this._buildLeaderboard();

    /* ── Buttons ── */
    this._makeButton(W / 2 - 110, H - 60, 'PLAY AGAIN', VFX.neonGreen, () => {
      this.cameras.main.fadeOut(300, 0, 0, 0);
      this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('GameScene'));
    });
    this._makeButton(W / 2 + 110, H - 60, 'MAIN MENU', VFX.neonCyan, () => {
      this.cameras.main.fadeOut(300, 0, 0, 0);
      this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('MenuScene'));
    });

    this.cameras.main.fadeIn(400, 0, 0, 0);
  }

  _buildStats() {
    const W = this._W;
    const panel = this.add.container(W / 2, 210).setDepth(10);
    const bg = this.add.graphics();
    bg.fillStyle(0x050520, 0.9); bg.lineStyle(1, VFX.neonGreen, 0.4);
    bg.fillRoundedRect(-240, -70, 480, 140, 8);
    bg.strokeRoundedRect(-240, -70, 480, 140, 8);
    panel.add(bg);

    const stats = [
      { label: 'SCORE',    value: this._score.toLocaleString(),  color: '#00ff99' },
      { label: 'DISTANCE', value: `${this._distance} m`,         color: '#00e5ff' },
      { label: 'KILLS',    value: String(this._kills),           color: '#ff00cc' },
      { label: 'TIME',     value: `${this._time}s`,              color: '#fff000' },
    ];

    stats.forEach((s, i) => {
      const col = i % 2 === 0 ? -120 : 120;
      const row = i < 2 ? -38 : 18;
      panel.add(this.add.text(col, row - 14, s.label, {
        fontFamily: 'monospace', fontSize: '10px', color: '#555577',
      }).setOrigin(0.5));
      panel.add(this.add.text(col, row + 4, s.value, {
        fontFamily: "'Orbitron', monospace", fontSize: '22px', color: s.color,
        stroke: '#000000', strokeThickness: 3,
      }).setOrigin(0.5));
    });
  }

  _showNewRecord() {
    const W = this._W;
    const txt = this.add.text(W / 2, 290, '✦ NEW PERSONAL BEST ✦', {
      fontFamily: "'Orbitron', monospace", fontSize: '16px', color: '#fff000',
      stroke: '#332200', strokeThickness: 4,
    }).setOrigin(0.5).setDepth(20);
    this.tweens.add({ targets: txt, alpha: 0.2, yoyo: true, repeat: -1, duration: 600 });
  }

  /* ── Name Entry (HTML input overlay) ─────────────────── */
  _buildNameEntry() {
    const W = this._W, H = this._H;
    const y = 320;

    this.add.text(W / 2, y, 'ENTER YOUR NAME:', {
      fontFamily: "'Orbitron', monospace", fontSize: '13px', color: '#aaaacc',
    }).setOrigin(0.5).setDepth(10);

    // We use an HTML element overlaid on the canvas
    const inputEl = document.getElementById('nameInput');
    if (!inputEl) return;
    inputEl.value = this._playerName;
    inputEl.style.display = 'block';

    const canvas = this.sys.game.canvas;
    const rect   = canvas.getBoundingClientRect();
    const scaleX = rect.width  / W;
    const scaleY = rect.height / H;
    inputEl.style.left   = `${rect.left + (W / 2 - 120) * scaleX}px`;
    inputEl.style.top    = `${rect.top  + (y + 26) * scaleY}px`;
    inputEl.style.width  = `${240 * scaleX}px`;

    inputEl.onchange = () => {
      this._playerName = inputEl.value.trim().slice(0, 20) || 'PLAYER';
      ProfileStore.update({ name: this._playerName });
      LeaderboardStore.submit(this._playerName, this._score);
      this._refreshLeaderboard();
    };

    // Auto-submit current name
    LeaderboardStore.submit(this._playerName, this._score);
  }

  /* ── Leaderboard ─────────────────────────────────────── */
  _buildLeaderboard() {
    const W = this._W;
    this._lbContainer = this.add.container(W / 2, 470).setDepth(10);
    this._renderLeaderboard();
  }

  _renderLeaderboard() {
    const c = this._lbContainer;
    c.removeAll(true);

    const bg = this.add.graphics();
    bg.fillStyle(0x050520, 0.8); bg.lineStyle(1, VFX.neonPink, 0.3);
    bg.fillRoundedRect(-280, -95, 560, 190, 8);
    bg.strokeRoundedRect(-280, -95, 560, 190, 8);
    c.add(bg);

    c.add(this.add.text(0, -80, 'TOP 5 LEADERBOARD', {
      fontFamily: "'Orbitron', monospace", fontSize: '12px', color: '#ff00cc',
    }).setOrigin(0.5));

    const top = LeaderboardStore.getTop(5);
    const rank1 = ['#ffd700', '#c0c0c0', '#cd7f32', '#aaaacc', '#aaaacc'];
    top.forEach((e, i) => {
      const isPlayer = e.name === this._playerName && e.score === this._score;
      const row = this.add.text(0, -52 + i * 30,
        `${String(i + 1).padStart(2, '0')}.  ${e.name.padEnd(16, ' ')}  ${e.score.toLocaleString()}`,
        {
          fontFamily: 'monospace', fontSize: '14px',
          color: isPlayer ? '#00ff99' : rank1[i],
          backgroundColor: isPlayer ? '#001a0a' : undefined,
          padding: isPlayer ? { x: 4, y: 2 } : undefined,
        },
      ).setOrigin(0.5);
      c.add(row);
    });
  }

  _refreshLeaderboard() {
    this._renderLeaderboard();
  }

  /* ── Button helper ─────────────────────────────────────── */
  _makeButton(x, y, label, color, cb) {
    const hexStr = '#' + color.toString(16).padStart(6, '0');
    const btn = this.add.text(x, y, label, {
      fontFamily: "'Orbitron', monospace", fontSize: '16px', color: hexStr,
      stroke: '#000000', strokeThickness: 2, padding: { x: 24, y: 12 },
    }).setOrigin(0.5).setDepth(20).setInteractive({ useHandCursor: true });

    const bg = this.add.graphics().setDepth(19);
    const draw = (h) => {
      bg.clear();
      bg.lineStyle(h ? 2 : 1, color, h ? 1 : 0.5);
      bg.fillStyle(color, h ? 0.25 : 0.1);
      bg.fillRoundedRect(x - btn.width / 2 - 12, y - btn.height / 2 - 2, btn.width + 24, btn.height + 4, 6);
      bg.strokeRoundedRect(x - btn.width / 2 - 12, y - btn.height / 2 - 2, btn.width + 24, btn.height + 4, 6);
    };
    draw(false);
    btn.on('pointerover', () => { draw(true);  this.tweens.add({ targets: btn, scaleX: 1.05, scaleY: 1.05, duration: 70 }); });
    btn.on('pointerout',  () => { draw(false); this.tweens.add({ targets: btn, scaleX: 1, scaleY: 1, duration: 70 }); });
    btn.on('pointerdown', () => {
      this.tweens.add({ targets: btn, scaleX: 0.95, scaleY: 0.95, duration: 60, yoyo: true, onComplete: () => {
        document.getElementById('nameInput').style.display = 'none';
        cb();
      }});
    });
  }
}
