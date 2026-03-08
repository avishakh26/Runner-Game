/**
 * GameScene.js
 * Core infinite-runner gameplay scene.
 * Orchestrates Runner, Fighter, ObstacleManager, ProjectileManager, and HUD.
 */
import { GameConfig }                           from '../../config/GameConfig.js';
import { Runner }                               from '../entities/Runner.js';
import { Fighter }                              from '../entities/Fighter.js';
import { ObstacleManager }                      from '../managers/ObstacleManager.js';
import { ProjectileManager }                    from '../managers/ProjectileManager.js';
import { inputManager }                         from '../managers/InputManager.js';
import { LeaderboardStore, ProfileStore }       from '../../utils/StorageManager.js';

const GC   = GameConfig;
const DC   = GameConfig.difficulty;
const SC   = GameConfig.scoring;
const VFX  = GameConfig.vfx;
const LANE = GameConfig.lanes;

export class GameScene extends Phaser.Scene {
  constructor() { super({ key: 'GameScene' }); }

  /* ── Lifecycle ─────────────────────────────────────────── */
  create() {
    const W = this.scale.width, H = this.scale.height;
    this._W = W; this._H = H;

    /* State */
    this.scrollSpeed    = DC.startSpeed;
    this._score         = 0;
    this._kills         = 0;
    this._distancePx    = 0;
    this._combo         = 0;
    this._comboMult     = 1;
    this._comboTimer    = 0;
    this._alive         = true;
    this._survivalTime  = 0;
    this._paused        = false;

    /* Graphics layers */
    this._bgGfx      = this.add.graphics().setDepth(0);
    this._trackGfx   = this.add.graphics().setDepth(2);
    this._trackScroll = 0;

    this._drawSkyBg();
    this._drawTrack(0);

    /* Entities */
    this.runner  = new Runner(this, LANE.centers[GC.runner.startLane], LANE.groundY);
    this.fighter = new Fighter(this, this.runner);

    /* Apply custom sprites if saved */
    const runnerSprite  = localStorage.getItem('dualrun_runner_sprite');
    const fighterSprite = localStorage.getItem('dualrun_fighter_sprite');
    if (runnerSprite)  this.runner.setCustomSprite(runnerSprite);
    if (fighterSprite) this.fighter.setCustomSprite(fighterSprite);

    /* Managers */
    this.obstacles   = new ObstacleManager(this);
    this.projectiles = new ProjectileManager(this);

    /* HUD */
    this._buildHUD();

    /* Crosshair */
    this._crosshairGfx = this.add.graphics().setDepth(100);
    this.input.on('pointermove', p => this._moveCrosshair(p.x, p.y));
    this.input.on('pointerdown', p => this._handleClick(p.x, p.y));
    this.input.setDefaultCursor('none');

    /* Input bus */
    inputManager.enable();
    this._inputHandler = e => this._handleInput(e.detail);
    inputManager.addEventListener('input', this._inputHandler);

    /* Score events */
    this.events.on('projectileKill', obs => this._onKill(obs));
    this.events.on('obstacleDestroyed', () => {});

    /* Start spawning */
    this.obstacles.start();

    /* Countdown */
    this._showCountdown();

    /* Camera */
    this.cameras.main.fadeIn(400, 0, 0, 0);
  }

  /* ── Background ─────────────────────────────────────────── */
  _drawSkyBg() {
    const g = this._bgGfx;
    const W = this._W, H = this._H;
    g.fillGradientStyle(0x000510, 0x000510, 0x050520, 0x050520, 1);
    g.fillRect(0, 0, W, H);

    /* Stars */
    Phaser.Math.RND.sow(['dualrun']);
    for (let i = 0; i < 120; i++) {
      const sx = Phaser.Math.RND.integerInRange(0, W);
      const sy = Phaser.Math.RND.integerInRange(0, LANE.groundY - 80);
      const a  = Phaser.Math.RND.realInRange(0.15, 0.7);
      g.fillStyle(0xffffff, a);
      g.fillCircle(sx, sy, Phaser.Math.RND.realInRange(0.5, 1.5));
    }

    /* Distant city silhouette */
    const buildingColor = 0x0d0d2a;
    const accentColor   = VFX.neonCyan;
    const ground = LANE.groundY - 10;
    g.fillStyle(buildingColor, 1);
    [[60,120],[160,90],[260,150],[380,80],[460,110],[540,180],[640,60],[720,130],[820,100],[900,140]].forEach(([bx, bh]) => {
      g.fillRect(bx, ground - bh, 80, bh);
      g.lineStyle(1, accentColor, 0.15);
      g.strokeRect(bx, ground - bh, 80, bh);
      /* Windows */
      for (let row = 0; row < Math.floor(bh / 18); row++) {
        for (let col = 0; col < 3; col++) {
          if (Math.random() > 0.4) {
            g.fillStyle(accentColor, 0.12 + Math.random() * 0.15);
            g.fillRect(bx + 8 + col * 22, ground - bh + 8 + row * 18, 14, 10);
          }
        }
      }
    });
  }

  _drawTrack(scrollOffset) {
    const g     = this._trackGfx;
    const W     = this._W;
    const gy    = LANE.groundY;
    const trackH= 160;
    g.clear();

    /* Ground plane */
    g.fillStyle(VFX.trackColor, 1);
    g.fillRect(0, gy, W, trackH);
    g.lineStyle(1, VFX.neonCyan, 0.15);
    g.strokeRect(0, gy, W, trackH);

    /* Lane dividers */
    g.lineStyle(1, VFX.neonGreen, 0.25);
    LANE.centers.forEach(cx => {
      const dashLen = 28, gap = 18, total = dashLen + gap;
      const count   = Math.ceil(W / total) + 2;
      const offset  = scrollOffset % total;
      for (let i = -1; i <= count; i++) {
        const x = i * total + offset;
        g.beginPath(); g.moveTo(cx + x, gy + 4); g.lineTo(cx + x + dashLen, gy + 4); g.strokePath();
      }
    });

    /* Outer edge rails */
    g.lineStyle(3, VFX.neonGreen, 0.8);
    g.beginPath(); g.moveTo(0, gy); g.lineTo(W, gy); g.strokePath();
    g.lineStyle(1, VFX.neonCyan, 0.4);
    g.beginPath(); g.moveTo(0, gy + 2); g.lineTo(W, gy + 2); g.strokePath();

    /* Side edges */
    const lx = LANE.centers[0] - LANE.laneWidth / 2;
    const rx = LANE.centers[2] + LANE.laneWidth / 2;
    g.lineStyle(2, VFX.neonGreen, 0.5);
    g.beginPath(); g.moveTo(lx, gy); g.lineTo(lx, gy + trackH); g.strokePath();
    g.beginPath(); g.moveTo(rx, gy); g.lineTo(rx, gy + trackH); g.strokePath();

    /* Perspective lines */
    g.lineStyle(1, VFX.neonCyan, 0.08);
    for (let i = 0; i < 6; i++) {
      const t = i / 6;
      const y = gy + trackH * t;
      g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.strokePath();
    }
  }

  /* ── HUD ─────────────────────────────────────────────────── */
  _buildHUD() {
    const W = this._W;
    const style = (size, color = '#00ff99') => ({
      fontFamily: "'Orbitron', monospace",
      fontSize: `${size}px`,
      color,
      stroke: '#000000',
      strokeThickness: 3,
    });

    this._scoreTxt   = this.add.text(W / 2, 18, '0', style(26)).setOrigin(0.5, 0).setDepth(90);
    this._comboTxt   = this.add.text(W / 2, 50, '', style(14, '#fff000')).setOrigin(0.5, 0).setDepth(90);
    this._distTxt    = this.add.text(20, 18, '0 m', style(13, '#00e5ff')).setOrigin(0, 0).setDepth(90);
    this._speedTxt   = this.add.text(20, 38, '320 px/s', style(11, '#555588')).setOrigin(0, 0).setDepth(90);
    this._killsTxt   = this.add.text(W - 20, 18, 'KILLS: 0', style(13, '#ff00cc')).setOrigin(1, 0).setDepth(90);

    /* Pause button */
    this._pauseBtn = this.add.text(W - 20, 50, 'II', style(18, '#aaaacc'))
      .setOrigin(1, 0).setDepth(90).setInteractive({ useHandCursor: true });
    this._pauseBtn.on('pointerdown', () => this._togglePause());

    /* Speed bar */
    this._speedBarBg = this.add.graphics().setDepth(89);
    this._speedBarFg = this.add.graphics().setDepth(89);
    this._drawSpeedBar();
  }

  _drawSpeedBar() {
    const W = this._W;
    const t = Phaser.Math.Clamp((this.scrollSpeed - DC.startSpeed) / (DC.maxSpeed - DC.startSpeed), 0, 1);
    const bw = 160;

    this._speedBarBg.clear();
    this._speedBarBg.lineStyle(1, 0x222244, 1);
    this._speedBarBg.fillStyle(0x111133, 1);
    this._speedBarBg.fillRoundedRect(W - 20 - bw, 62, bw, 6, 3);
    this._speedBarBg.strokeRoundedRect(W - 20 - bw, 62, bw, 6, 3);

    const col = t < 0.5 ? VFX.neonGreen : (t < 0.8 ? VFX.neonYellow : VFX.neonPink);
    this._speedBarFg.clear();
    this._speedBarFg.fillStyle(col, 1);
    this._speedBarFg.fillRoundedRect(W - 20 - bw, 62, bw * t, 6, 3);
  }

  _updateHUD() {
    this._scoreTxt.setText(this._score.toLocaleString());
    this._distTxt.setText(`${Math.floor(this._distancePx / 100)} m`);
    this._speedTxt.setText(`${Math.floor(this.scrollSpeed)} px/s`);
    this._killsTxt.setText(`KILLS: ${this._kills}`);

    if (this._combo >= 2) {
      this._comboTxt.setText(`x${this._comboMult.toFixed(1)} COMBO — ${this._combo} kills`);
      this._comboTxt.setAlpha(1);
    } else {
      this._comboTxt.setAlpha(0);
    }
    this._drawSpeedBar();
  }

  /* ── Crosshair ─────────────────────────────────────────── */
  _moveCrosshair(x, y) {
    const g = this._crosshairGfx;
    g.clear();
    const col = VFX.neonGreen;
    const r = 14;
    g.lineStyle(1.5, col, 0.9);
    g.strokeCircle(x, y, r);
    g.lineStyle(1, col, 0.5);
    g.beginPath(); g.moveTo(x - r - 8, y); g.lineTo(x - r + 4, y); g.strokePath();
    g.beginPath(); g.moveTo(x + r - 4, y); g.lineTo(x + r + 8, y); g.strokePath();
    g.beginPath(); g.moveTo(x, y - r - 8); g.lineTo(x, y - r + 4); g.strokePath();
    g.beginPath(); g.moveTo(x, y + r - 4); g.lineTo(x, y + r + 8); g.strokePath();
    g.fillStyle(col, 0.4);
    g.fillCircle(x, y, 2);
  }

  /* ── Input ─────────────────────────────────────────────── */
  _handleInput(detail) {
    if (!this._alive || this._paused || this._countdown) return;
    const { target, action } = detail;

    if (target === 'runner') {
      switch (action) {
        case 'laneLeft':  this.runner.switchLane(-1); break;
        case 'laneRight': this.runner.switchLane(+1); break;
        case 'jump':      this.runner.jump();         break;
        case 'slide':     this.runner.slide();        break;
        case 'slideRelease': this.runner.slideRelease(); break;
      }
    }

    if (target === 'fighter' && action === 'shoot') {
      // Touch shoot uses screen coords; convert to game coords
      const cam = this.cameras.main;
      const wx = (detail.x - cam.x) / cam.zoom;
      const wy = (detail.y - cam.y) / cam.zoom;
      this._fireFighter(wx, wy);
    }
  }

  _handleClick(x, y) {
    if (!this._alive || this._paused || this._countdown) return;
    this._fireFighter(x, y);
  }

  _fireFighter(x, y) {
    const proj = this.fighter.fire(x, y);
    if (proj) this.projectiles.add(proj);
  }

  /* ── Countdown ─────────────────────────────────────────── */
  _showCountdown() {
    this._countdown = true;
    this.obstacles.stop();

    const W = this._W, H = this._H;
    const txt = this.add.text(W / 2, H / 2 - 40, '3', {
      fontFamily: "'Orbitron', monospace",
      fontSize: '90px', fontStyle: 'bold',
      color: '#00ff99', stroke: '#003322', strokeThickness: 6,
    }).setOrigin(0.5).setDepth(200);

    let count = 3;
    const tick = () => {
      count--;
      if (count > 0) {
        txt.setText(String(count));
        this.tweens.add({ targets: txt, scaleX: 1.4, scaleY: 1.4, duration: 120, yoyo: true });
        this.time.delayedCall(1000, tick);
      } else {
        txt.setText('GO!');
        txt.setColor('#fff000');
        this.tweens.add({
          targets: txt, scaleX: 1.5, scaleY: 1.5, alpha: 0, duration: 600,
          onComplete: () => {
            txt.destroy();
            this._countdown = false;
            this.obstacles.start();
          },
        });
      }
    };
    this.time.delayedCall(1000, tick);
  }

  /* ── Pause ─────────────────────────────────────────────── */
  _togglePause() {
    this._paused = !this._paused;
    this._pauseBtn.setText(this._paused ? '▶' : 'II');

    if (this._paused) {
      this.physics.pause();
      this._pauseOverlay = this.add.rectangle(this._W / 2, this._H / 2, this._W, this._H, 0x000000, 0.55).setDepth(150);
      this._pauseLabel   = this.add.text(this._W / 2, this._H / 2, 'PAUSED', {
        fontFamily: "'Orbitron', monospace", fontSize: '48px', color: '#00ff99',
      }).setOrigin(0.5).setDepth(151);
    } else {
      this.physics.resume();
      if (this._pauseOverlay) this._pauseOverlay.destroy();
      if (this._pauseLabel)   this._pauseLabel.destroy();
    }
  }

  /* ── Collision ─────────────────────────────────────────── */
  _checkCollisions() {
    const rb = this.runner.bounds;
    for (const obs of this.obstacles.getActive()) {
      if (Phaser.Geom.Rectangle.Overlaps(rb, obs.bounds)) {
        this._die();
        return;
      }
    }
  }

  /* ── Kill / Combo ─────────────────────────────────────── */
  _onKill(obs) {
    this._kills++;
    this._combo++;
    this._comboTimer = SC.comboResetTime;
    this._comboMult  = Math.min(SC.maxComboMultiplier, 1 + (this._combo - 1) * SC.comboMultiplierStep);

    const bonus = Math.round(SC.shootKillBonus * this._comboMult);
    this._score += bonus;

    /* Floating score text */
    const txt = this.add.text(obs.x || this._W / 2, (obs.y || 300) - 20, `+${bonus}`, {
      fontFamily: "'Orbitron', monospace", fontSize: '16px',
      color: this._comboMult > 2 ? '#fff000' : '#00ff99',
      stroke: '#000000', strokeThickness: 3,
    }).setDepth(80);
    this.tweens.add({
      targets: txt, y: txt.y - 60, alpha: 0, duration: 900,
      onComplete: () => txt.destroy(),
    });

    if (GC.vfx.cameraShakeDuration && GC.vfx.cameraShakeIntensity) {
      this.cameras.main.shake(GC.vfx.cameraShakeDuration / 2, GC.vfx.cameraShakeIntensity / 2);
    }
  }

  /* ── Game Over ─────────────────────────────────────────── */
  _die() {
    if (!this._alive) return;
    this._alive = false;

    this.runner.die();
    this.fighter.die();
    this.obstacles.stop();
    this.cameras.main.shake(GC.vfx.cameraShakeDuration, GC.vfx.cameraShakeIntensity);
    inputManager.disable();
    inputManager.removeEventListener('input', this._inputHandler);

    /* Flash */
    const flash = this.add.rectangle(this._W / 2, this._H / 2, this._W, this._H, 0xff0033, 0.5).setDepth(300);
    this.tweens.add({ targets: flash, alpha: 0, duration: 500, onComplete: () => flash.destroy() });

    /* Record */
    ProfileStore.recordRun(this._score, this._kills);

    this.time.delayedCall(1200, () => {
      this.cameras.main.fadeOut(400, 0, 0, 0);
      this.cameras.main.once('camerafadeoutcomplete', () => {
        this.scene.start('GameOverScene', {
          score: this._score,
          kills: this._kills,
          distance: Math.floor(this._distancePx / 100),
          survivalTime: Math.floor(this._survivalTime / 1000),
        });
      });
    });
  }

  /* ── Update Loop ─────────────────────────────────────────── */
  update(time, delta) {
    if (!this._alive || this._paused || this._countdown) return;

    const dt = delta / 1000;
    this._survivalTime += delta;

    /* Ramp speed */
    this.scrollSpeed = Math.min(DC.maxSpeed, this.scrollSpeed + DC.speedRampRate * dt);

    /* Scroll track */
    this._trackScroll += this.scrollSpeed * dt;
    this._drawTrack(this._trackScroll);

    /* Distance & score */
    this._distancePx += this.scrollSpeed * dt;
    this._score      += Math.floor(this.scrollSpeed * dt * SC.distancePerTick * 0.1);

    /* Combo decay */
    if (this._combo > 0) {
      this._comboTimer -= delta;
      if (this._comboTimer <= 0) {
        this._combo    = 0;
        this._comboMult= 1;
      }
    }

    /* Entity updates */
    this.runner.update(delta);
    this.fighter.update(delta);
    this.obstacles.update(delta, this.scrollSpeed);
    this.projectiles.update(delta, this.obstacles);

    /* Collisions */
    this._checkCollisions();

    /* HUD */
    this._updateHUD();
  }

  /* ── Cleanup ─────────────────────────────────────────────── */
  shutdown() {
    inputManager.disable();
    inputManager.removeEventListener('input', this._inputHandler);
    this.obstacles.destroy();
    this.projectiles.destroy();
    this.input.setDefaultCursor('default');
  }
}
