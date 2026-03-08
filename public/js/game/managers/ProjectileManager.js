/**
 * ProjectileManager.js
 * Manages all bullets fired by the Fighter.
 * Provides update loop and collision detection against obstacles.
 */
import { GameConfig } from '../../config/GameConfig.js';
import { ObstacleManager } from './ObstacleManager.js';

const VFX = GameConfig.vfx;
const PC  = GameConfig.projectile;

export class ProjectileManager {
  /** @param {Phaser.Scene} scene */
  constructor(scene) {
    this.scene       = scene;
    this.projectiles = [];
    this._pool       = [];
  }

  /** @param {{x,y,vx,vy}} data */
  add(data) {
    let p = this._pool.pop();
    if (!p) {
      p = { gfx: this.scene.add.graphics(), trail: [], active: false, x: 0, y: 0, vx: 0, vy: 0 };
    }
    p.active = true;
    p.x  = data.x;
    p.y  = data.y;
    p.vx = data.vx;
    p.vy = data.vy;
    p.trail = [];
    p.gfx.setDepth(20);
    this.projectiles.push(p);
    this._drawProjectile(p);
  }

  _drawProjectile(p) {
    const g = p.gfx;
    g.clear();

    /* Trail */
    const trailLen = Math.min(p.trail.length, 8);
    for (let i = 0; i < trailLen; i++) {
      const t = p.trail[p.trail.length - 1 - i];
      const alpha = (1 - i / trailLen) * 0.4;
      const radius = PC.size * 0.4 * (1 - i / trailLen);
      g.fillStyle(VFX.neonGreen, alpha);
      g.fillCircle(t.x, t.y, radius);
    }

    /* Core bullet */
    g.fillStyle(0xffffff, 1);
    g.fillCircle(p.x, p.y, PC.size * 0.4);

    /* Glow ring */
    g.lineStyle(2, VFX.neonGreen, 0.9);
    g.strokeCircle(p.x, p.y, PC.size * 0.7);

    /* Outer glow */
    g.lineStyle(1, VFX.neonCyan, 0.4);
    g.strokeCircle(p.x, p.y, PC.size * 1.1);
  }

  /** @param {ObstacleManager} obstacleManager */
  update(delta, obstacleManager) {
    const dt = delta / 1000;

    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.trail.push({ x: p.x, y: p.y });
      if (p.trail.length > 10) p.trail.shift();

      p.x += p.vx * dt;
      p.y += p.vy * dt;

      /* Hit test */
      let hit = false;
      for (const obs of obstacleManager.getActive()) {
        if (obs.shootable && Phaser.Geom.Rectangle.Contains(obs.bounds, p.x, p.y)) {
          const destroyed = obstacleManager.hit(obs);
          if (destroyed) this.scene.events.emit('projectileKill', obs);
          this._impact(p.x, p.y, destroyed);
          hit = true;
          break;
        }
      }

      /* Out of bounds */
      if (hit || p.x < -50 || p.x > GameConfig.width + 50 || p.y < -50 || p.y > GameConfig.height + 50) {
        this._recycle(p);
        this.projectiles.splice(i, 1);
        continue;
      }

      this._drawProjectile(p);
    }
  }

  _impact(x, y, big) {
    const col = big ? VFX.neonYellow : VFX.neonGreen;
    const g = this.scene.add.graphics();
    g.setDepth(25);
    let r = 4;
    const tween = this.scene.tweens.addCounter({
      from: 1,
      to: 0,
      duration: big ? 350 : 180,
      onUpdate: (t) => {
        const v = t.getValue();
        g.clear();
        g.lineStyle(2, col, v);
        g.strokeCircle(x, y, r + (big ? 30 : 15) * (1 - v));
        g.fillStyle(col, v * 0.5);
        g.fillCircle(x, y, (big ? 12 : 6) * v);
      },
      onComplete: () => g.destroy(),
    });
  }

  _recycle(p) {
    p.active = false;
    p.gfx.clear();
    p.trail = [];
    this._pool.push(p);
  }

  destroy() {
    this.projectiles.forEach(p => p.gfx.destroy());
    this._pool.forEach(p => p.gfx.destroy());
    this.projectiles = [];
    this._pool = [];
  }
}
