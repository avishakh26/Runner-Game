/**
 * Runner.js
 * Controls the player's runner character.
 * Handles lane switching, jumping, sliding, and procedural drawing.
 */
import { GameConfig } from '../../config/GameConfig.js';

const C = GameConfig;
const LC = GameConfig.lanes;
const RC = GameConfig.runner;

export class Runner {
  /**
   * @param {Phaser.Scene} scene
   * @param {number} x
   * @param {number} y
   */
  constructor(scene, x, y) {
    this.scene   = scene;
    this.lane    = RC.startLane;
    this.isDead  = false;
    this.isJumping  = false;
    this.isSliding  = false;
    this._targetX   = LC.centers[this.lane];
    this._velY      = 0;
    this._groundY   = LC.groundY;
    this._switchTween = null;

    /* Build the visual container */
    this.container = scene.add.container(x, y);
    this._buildGraphics();

    /* Collider rectangle used for overlap tests */
    this.bounds = new Phaser.Geom.Rectangle(
      x - RC.normalHeight / 2,
      y - RC.normalHeight,
      RC.normalHeight,
      RC.normalHeight,
    );
  }

  /* ── Graphics (procedural placeholder) ─────────────────── */
  _buildGraphics() {
    const g = this.scene.add.graphics();
    this._gfx = g;
    this.container.add(g);
    this._drawIdle();
  }

  _drawIdle() {
    const g = this._gfx;
    g.clear();
    const neon = C.vfx.neonGreen;
    const glow = C.vfx.neonCyan;

    /* Shadow */
    g.fillStyle(0x000000, 0.4);
    g.fillEllipse(0, 2, 44, 10);

    /* Body */
    g.lineStyle(2, neon, 1);
    g.fillStyle(0x0a2a1a, 1);
    g.fillRoundedRect(-14, -48, 28, 36, 4);
    g.strokeRoundedRect(-14, -48, 28, 36, 4);

    /* Head */
    g.fillStyle(0x0a2a1a, 1);
    g.fillCircle(0, -58, 12);
    g.lineStyle(2, neon, 1);
    g.strokeCircle(0, -58, 12);

    /* Visor */
    g.fillStyle(glow, 0.9);
    g.fillRect(-8, -62, 16, 6);

    /* Legs placeholder */
    g.lineStyle(3, neon, 1);
    g.beginPath(); g.moveTo(-7, -12); g.lineTo(-9, 2); g.strokePath();
    g.beginPath(); g.moveTo(7, -12);  g.lineTo(9,  2); g.strokePath();

    /* Arms */
    g.beginPath(); g.moveTo(-14, -40); g.lineTo(-22, -28); g.strokePath();
    g.beginPath(); g.moveTo(14, -40);  g.lineTo(22,  -28); g.strokePath();
  }

  _drawSlide() {
    const g = this._gfx;
    g.clear();
    const neon = C.vfx.neonGreen;
    const glow = C.vfx.neonCyan;

    g.lineStyle(2, neon, 1);
    g.fillStyle(0x0a2a1a, 1);
    /* Crouched body */
    g.fillRoundedRect(-20, -22, 40, 20, 4);
    g.strokeRoundedRect(-20, -22, 40, 20, 4);
    /* Head beside */
    g.fillCircle(18, -26, 10);
    g.strokeCircle(18, -26, 10);
    g.fillStyle(glow, 0.9);
    g.fillRect(10, -29, 12, 5);
  }

  _drawJump() {
    const g = this._gfx;
    g.clear();
    const neon = C.vfx.neonGreen;
    const glow = C.vfx.neonCyan;

    g.lineStyle(2, neon, 1);
    g.fillStyle(0x0a2a1a, 1);
    g.fillRoundedRect(-14, -52, 28, 36, 4);
    g.strokeRoundedRect(-14, -52, 28, 36, 4);
    g.fillCircle(0, -62, 12);
    g.strokeCircle(0, -62, 12);
    g.fillStyle(glow, 0.9);
    g.fillRect(-8, -66, 16, 6);
    /* Legs tucked */
    g.lineStyle(3, neon, 1);
    g.beginPath(); g.moveTo(-7, -16); g.lineTo(-14, -6); g.lineTo(-8, 0); g.strokePath();
    g.beginPath(); g.moveTo(7,  -16); g.lineTo(14,  -6); g.lineTo(8,  0); g.strokePath();
    /* Jump trail */
    g.lineStyle(1, neon, 0.3);
    for (let i = 1; i <= 4; i++) {
      g.strokeCircle(0, i * 14, 6 + i * 2);
    }
  }

  /* ── Actions ─────────────────────────────────────────── */
  switchLane(dir) {
    if (this.isDead) return;
    const nextLane = Phaser.Math.Clamp(this.lane + dir, 0, LC.count - 1);
    if (nextLane === this.lane) return;

    this.lane = nextLane;
    this._targetX = LC.centers[this.lane];

    if (this._switchTween) this._switchTween.stop();
    this._switchTween = this.scene.tweens.add({
      targets:  this.container,
      x:        this._targetX,
      duration: LC.switchDuration,
      ease:     'Quad.easeOut',
    });
  }

  jump() {
    if (this.isDead || this.isJumping || this.isSliding) return;
    this.isJumping = true;
    this._velY = RC.jumpVelocity;
    this._drawJump();
    this.scene.events.emit('runnerJump');
  }

  slide() {
    if (this.isDead || this.isJumping || this.isSliding) return;
    this.isSliding = true;
    this._slideTimer = this.scene.time.delayedCall(700, () => this.slideRelease());
    this._drawSlide();
  }

  slideRelease() {
    if (!this.isSliding) return;
    this.isSliding = false;
    if (this._slideTimer) { this._slideTimer.remove(); this._slideTimer = null; }
    this._drawIdle();
  }

  die() {
    this.isDead = true;
    this.scene.tweens.add({
      targets:  this.container,
      angle:    90,
      alpha:    0,
      y:        this.container.y + 40,
      duration: 600,
      ease:     'Power2',
    });
  }

  /* ── Update ─────────────────────────────────────────── */
  update(delta) {
    if (this.isDead) return;

    const dt = delta / 1000;

    if (this.isJumping) {
      this._velY += RC.gravity * dt;
      this.container.y += this._velY * dt;

      if (this.container.y >= this._groundY) {
        this.container.y = this._groundY;
        this._velY = 0;
        this.isJumping = false;
        this._drawIdle();
      }
    }

    /* Sync bounds */
    const h = this.isSliding ? RC.slideHeight : RC.normalHeight;
    this.bounds.setTo(
      this.container.x - 20,
      this.container.y - h,
      40,
      h,
    );
  }

  /* ── Sprite Override ─────────────────────────────────── */
  setCustomSprite(url) {
    // Replace procedural graphics with an image if provided
    if (!url) return;
    const scene = this.scene;
    if (scene.textures.exists('runner_custom')) scene.textures.remove('runner_custom');
    const img = new Image();
    img.onload = () => {
      scene.textures.addImage('runner_custom', img);
      this._gfx.setVisible(false);
      if (!this._sprite) {
        this._sprite = scene.add.image(0, -32, 'runner_custom');
        this._sprite.setDisplaySize(64, 64);
        this.container.add(this._sprite);
      } else {
        this._sprite.setTexture('runner_custom');
      }
    };
    img.src = url;
  }
}
