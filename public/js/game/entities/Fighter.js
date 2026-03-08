/**
 * Fighter.js
 * The cover-fire character that hovers behind the runner.
 * Shoots at clicked/tapped world coordinates.
 */
import { GameConfig } from '../../config/GameConfig.js';

const C   = GameConfig;
const FC  = GameConfig.fighter;
const VFX = GameConfig.vfx;

export class Fighter {
  /**
   * @param {Phaser.Scene} scene
   * @param {Runner} runner  - reference for position anchoring
   */
  constructor(scene, runner) {
    this.scene   = scene;
    this.runner  = runner;
    this.isDead  = false;
    this._bob    = 0;
    this._fireCooldown = 0;
    this._fireFlash    = 0;

    this.container = scene.add.container(0, 0);
    this._buildGraphics();
  }

  /* ── Graphics ─────────────────────────────────────────── */
  _buildGraphics() {
    this._gfx = this.scene.add.graphics();
    this._thruster = this.scene.add.graphics();
    this.container.add([this._thruster, this._gfx]);
    this._drawFighter();
    this._drawThruster(0.8);
  }

  _drawFighter(firing = false) {
    const g   = this._gfx;
    const neon = VFX.neonCyan;
    const acc  = VFX.neonGreen;
    g.clear();

    /* Hull */
    g.fillStyle(0x0a1a2a, 1);
    g.lineStyle(2, neon, 1);
    /* Main body — diamond / drone shape */
    g.fillTriangle(-24, 0, 24, 0, 0, -14);
    g.strokeTriangle(-24, 0, 24, 0, 0, -14);
    g.fillTriangle(-24, 0, 24, 0, 0, 10);
    g.strokeTriangle(-24, 0, 24, 0, 0, 10);

    /* Cockpit */
    g.fillStyle(firing ? VFX.neonYellow : neon, 0.85);
    g.fillCircle(0, -4, 6);

    /* Wing accents */
    g.lineStyle(1, acc, 0.7);
    g.beginPath(); g.moveTo(-24, 0); g.lineTo(-32, -8); g.strokePath();
    g.beginPath(); g.moveTo(24, 0);  g.lineTo(32,  -8); g.strokePath();

    /* Barrel */
    g.lineStyle(2, neon, 1);
    g.beginPath(); g.moveTo(0, -14); g.lineTo(0, -28); g.strokePath();
    if (firing) {
      g.fillStyle(VFX.neonYellow, 1);
      g.fillCircle(0, -30, 4);
    }
  }

  _drawThruster(alpha) {
    const g = this._thruster;
    g.clear();
    g.fillStyle(VFX.neonCyan, alpha * 0.5);
    g.fillTriangle(-8, 10, 8, 10, 0, 22 + Math.random() * 8);
    g.fillStyle(0xffffff, alpha * 0.3);
    g.fillTriangle(-4, 10, 4, 10, 0, 16);
  }

  /* ── Fire ─────────────────────────────────────────────── */
  /**
   * @param {number} worldX target world X
   * @param {number} worldY target world Y
   * @returns {object|null} projectile data {x,y,vx,vy}
   */
  fire(worldX, worldY) {
    if (this._fireCooldown > 0 || this.isDead) return null;
    this._fireCooldown = 120; // ms
    this._fireFlash    = 80;

    this._drawFighter(true);
    this.scene.time.delayedCall(80, () => this._drawFighter(false));

    const ox = this.container.x;
    const oy = this.container.y - 28; // barrel tip

    const dx = worldX - ox;
    const dy = worldY - oy;
    const len = Math.sqrt(dx * dx + dy * dy) || 1;
    const speed = GameConfig.projectile.speed;

    this.scene.events.emit('fighterFire');
    return { x: ox, y: oy, vx: (dx / len) * speed, vy: (dy / len) * speed };
  }

  /* ── Update ─────────────────────────────────────────── */
  update(delta) {
    if (this.isDead) return;
    const dt = delta / 1000;

    this._fireCooldown = Math.max(0, this._fireCooldown - delta);
    this._bob += FC.bobSpeed * dt;

    const tx = this.runner.container.x + FC.offsetX;
    const ty = this.runner.container.y + FC.offsetY + Math.sin(this._bob) * FC.bobAmplitude;

    /* Smooth follow */
    this.container.x += (tx - this.container.x) * Math.min(1, 10 * dt);
    this.container.y += (ty - this.container.y) * Math.min(1, 10 * dt);

    this._drawThruster(0.6 + Math.random() * 0.4);
  }

  die() {
    this.isDead = true;
    this.scene.tweens.add({ targets: this.container, alpha: 0, y: this.container.y - 60, duration: 600 });
  }

  setCustomSprite(url) {
    if (!url) return;
    const scene = this.scene;
    const img = new Image();
    img.onload = () => {
      scene.textures.addImage('fighter_custom', img);
      this._gfx.setVisible(false);
      if (!this._sprite) {
        this._sprite = scene.add.image(0, -16, 'fighter_custom');
        this._sprite.setDisplaySize(64, 64);
        this.container.add(this._sprite);
      } else {
        this._sprite.setTexture('fighter_custom');
      }
    };
    img.src = url;
  }
}
