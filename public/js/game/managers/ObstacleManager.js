/**
 * ObstacleManager.js
 * Procedurally spawns, pools, and recycles obstacles.
 * Each obstacle has a type (barrier | drone | train | lowBar) and lane.
 */
import { GameConfig } from '../../config/GameConfig.js';

const GC = GameConfig;
const DC = GameConfig.difficulty;
const VFX = GameConfig.vfx;

const TYPES = ['barrier', 'drone', 'train', 'lowBar'];

export class ObstacleManager {
  /** @param {Phaser.Scene} scene */
  constructor(scene) {
    this.scene = scene;
    this.obstacles = []; // active
    this._pool     = []; // recycled
    this._timer    = null;
    this._spawnDelay = DC.spawnIntervalRange[1];
    this._enabled  = false;
  }

  start() {
    this._enabled = true;
    this._scheduleNext();
  }

  stop() {
    this._enabled = false;
    if (this._timer) { this._timer.remove(); this._timer = null; }
  }

  _scheduleNext() {
    if (!this._enabled) return;
    this._timer = this.scene.time.delayedCall(this._spawnDelay, () => {
      this._spawn();
      this._scheduleNext();
    });
  }

  _spawn() {
    const currentSpeed = this.scene.scrollSpeed || DC.startSpeed;
    // Adjust delay based on speed
    const t = Phaser.Math.Clamp(
      (currentSpeed - DC.spawnScaleThreshold) / (DC.maxSpeed - DC.spawnScaleThreshold),
      0, 1,
    );
    this._spawnDelay = Phaser.Math.Linear(
      DC.spawnIntervalRange[1],
      DC.minSpawnInterval,
      t,
    );

    const double = Math.random() < DC.doubleObstacleProb;
    const lanes  = this._pickLanes(double);

    lanes.forEach(lane => {
      const isDrone = Math.random() < DC.droneProbability;
      const type    = isDrone ? 'drone' : this._weightedType();
      this._spawnOne(lane, type);
    });
  }

  _pickLanes(double) {
    const all = [0, 1, 2];
    const first = Phaser.Math.RND.pick(all);
    if (!double) return [first];
    const rest = all.filter(l => l !== first);
    return [first, Phaser.Math.RND.pick(rest)];
  }

  _weightedType() {
    const r = Math.random();
    if (r < 0.45) return 'barrier';
    if (r < 0.75) return 'lowBar';
    return 'train';
  }

  _spawnOne(lane, type) {
    const laneX = GC.lanes.centers[lane];
    const spawnX = GC.width + 120;
    const config = GC.vfx;

    let obs = this._pool.pop();
    if (!obs) {
      obs = {
        gfx:       this.scene.add.graphics(),
        glowGfx:   this.scene.add.graphics(),
        active:    false,
        type:      '',
        lane:      0,
        x: 0, y: 0, w: 0, h: 0,
        hp:        1,
        shootable: false,
        bounds:    new Phaser.Geom.Rectangle(),
        hitFlash:  0,
      };
    }

    obs.active    = true;
    obs.type      = type;
    obs.lane      = lane;
    obs.x         = spawnX;
    obs.hp        = type === 'drone' ? 1 : 0; // 0 = indestructible
    obs.shootable = type === 'drone';
    obs.hitFlash  = 0;

    /* Set dimensions */
    const dims = GC.vfx; // just reusing config scope
    switch (type) {
      case 'barrier': obs.w = 52; obs.h = 64; obs.y = GC.lanes.groundY - 32; break;
      case 'lowBar':  obs.w = 64; obs.h = 26; obs.y = GC.lanes.groundY - 13; break;
      case 'train':   obs.w = 180; obs.h = 68; obs.y = GC.lanes.groundY - 34; break;
      case 'drone':   obs.w = 52; obs.h = 40;
                      obs.y = GC.lanes.groundY - 80 - Math.random() * 60; break;
    }

    obs.gfx.setDepth(10);
    obs.glowGfx.setDepth(9);
    this._drawObs(obs);
    this.obstacles.push(obs);
  }

  _drawObs(obs) {
    const g   = obs.gfx;
    const gl  = obs.glowGfx;
    g.clear(); gl.clear();

    const flash = obs.hitFlash > 0;
    const col   = flash ? 0xffffff : this._typeColor(obs.type);
    const dark  = flash ? 0xffffff : this._typeDark(obs.type);

    /* Glow halo */
    gl.lineStyle(4, col, 0.15);
    gl.strokeRect(obs.x - obs.w / 2 - 4, obs.y - obs.h / 2 - 4, obs.w + 8, obs.h + 8);

    g.fillStyle(dark, 1);
    g.fillRect(obs.x - obs.w / 2, obs.y - obs.h / 2, obs.w, obs.h);

    g.lineStyle(2, col, 1);
    g.strokeRect(obs.x - obs.w / 2, obs.y - obs.h / 2, obs.w, obs.h);

    /* Interior detail */
    g.lineStyle(1, col, 0.4);
    if (obs.type === 'drone') {
      /* Rotor circles */
      g.strokeCircle(obs.x - 14, obs.y, 10);
      g.strokeCircle(obs.x + 14, obs.y, 10);
      g.fillStyle(col, 0.6);
      g.fillCircle(obs.x, obs.y, 5);
    } else if (obs.type === 'train') {
      /* Window row */
      for (let i = -2; i <= 2; i++) {
        g.fillStyle(col, 0.3);
        g.fillRect(obs.x + i * 30 - 8, obs.y - 14, 16, 12);
        g.strokeRect(obs.x + i * 30 - 8, obs.y - 14, 16, 12);
      }
    } else if (obs.type === 'barrier') {
      /* Warning stripes */
      for (let i = 0; i < 4; i++) {
        g.fillStyle(i % 2 === 0 ? col : VFX.neonYellow, 0.3);
        g.fillRect(obs.x - obs.w / 2, obs.y - obs.h / 2 + i * 16, obs.w, 16);
      }
    }

    /* Sync bounds */
    obs.bounds.setTo(obs.x - obs.w / 2 + 6, obs.y - obs.h / 2 + 6, obs.w - 12, obs.h - 12);
  }

  _typeColor(type) {
    switch (type) {
      case 'drone':   return VFX.neonPink;
      case 'train':   return 0xff6600;
      case 'barrier': return VFX.neonCyan;
      case 'lowBar':  return VFX.neonYellow;
      default:        return 0xffffff;
    }
  }

  _typeDark(type) {
    switch (type) {
      case 'drone':   return 0x1a001a;
      case 'train':   return 0x1a0a00;
      case 'barrier': return 0x001a1a;
      case 'lowBar':  return 0x1a1a00;
      default:        return 0x111111;
    }
  }

  /* ── Update ─────────────────────────────────────────── */
  update(delta, scrollSpeed) {
    const dt = delta / 1000;
    for (let i = this.obstacles.length - 1; i >= 0; i--) {
      const obs = this.obstacles[i];
      obs.x -= scrollSpeed * dt;

      if (obs.hitFlash > 0) obs.hitFlash -= delta;

      // Drone bobs up/down
      if (obs.type === 'drone') {
        obs.y += Math.sin(Date.now() / 400 + obs.lane) * 0.6;
      }

      this._drawObs(obs);

      if (obs.x < -200) {
        this._recycle(obs);
        this.obstacles.splice(i, 1);
      }
    }
  }

  /** Hit an obstacle — returns true if destroyed */
  hit(obs) {
    obs.hitFlash = 150;
    if (obs.shootable) {
      obs.hp--;
      if (obs.hp <= 0) {
        this._explode(obs);
        this._recycle(obs);
        const idx = this.obstacles.indexOf(obs);
        if (idx !== -1) this.obstacles.splice(idx, 1);
        return true;
      }
    }
    return false;
  }

  _explode(obs) {
    const scene = this.scene;
    const col   = this._typeColor(obs.type);
    /* Particle burst */
    for (let i = 0; i < GC.vfx.particleCount; i++) {
      const px = scene.add.graphics();
      const angle = (i / GC.vfx.particleCount) * Math.PI * 2;
      const speed = 80 + Math.random() * 180;
      px.fillStyle(col, 1);
      px.fillCircle(obs.x, obs.y, 3 + Math.random() * 4);
      scene.tweens.add({
        targets: (() => { const t = { x: obs.x, y: obs.y, a: 1 }; return t; })(),
        x: obs.x + Math.cos(angle) * speed,
        y: obs.y + Math.sin(angle) * speed,
        a: 0,
        duration: 400 + Math.random() * 200,
        onUpdate: (_, t) => { px.clear(); px.fillStyle(col, t.a); px.fillCircle(t.x, t.y, 3); },
        onComplete: () => px.destroy(),
      });
    }
    scene.events.emit('obstacleDestroyed', obs);
  }

  _recycle(obs) {
    obs.active = false;
    obs.gfx.clear();
    obs.glowGfx.clear();
    this._pool.push(obs);
  }

  getActive() { return this.obstacles; }

  destroy() {
    this.stop();
    this.obstacles.forEach(o => { o.gfx.destroy(); o.glowGfx.destroy(); });
    this._pool.forEach(o => { o.gfx.destroy(); o.glowGfx.destroy(); });
    this.obstacles = [];
    this._pool = [];
  }
}
