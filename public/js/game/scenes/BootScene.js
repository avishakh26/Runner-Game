/**
 * BootScene.js
 * Preloads assets (or generates placeholders) then transitions to MenuScene.
 */
import { AssetConfig, loadAssetOverrides } from '../../config/AssetConfig.js';

export class BootScene extends Phaser.Scene {
  constructor() { super({ key: 'BootScene' }); }

  preload() {
    /* ── Apply any saved admin overrides ── */
    loadAssetOverrides();

    /* ── Progress bar ── */
    const { width, height } = this.scale;
    const cx = width / 2, cy = height / 2;

    const bg = this.add.rectangle(cx, cy, width, height, 0x0a0a1a);
    const barBg = this.add.rectangle(cx, cy + 20, 360, 8, 0x111133);
    const bar   = this.add.rectangle(cx - 180, cy + 20, 0, 8, 0x00ff99).setOrigin(0, 0.5);
    const label = this.add.text(cx, cy - 20, 'LOADING…', {
      fontFamily: "'Orbitron', monospace",
      fontSize: '16px',
      color: '#00ff99',
      alpha: 0.8,
    }).setOrigin(0.5);

    this.load.on('progress', v => { bar.width = 360 * v; });

    /* ── Load real assets if URLs are set, or skip (procedural) ── */
    const loadIfSet = (key, url) => {
      if (url) this.load.image(key, url);
    };

    loadIfSet(AssetConfig.runner.key,  AssetConfig.runner.url);
    loadIfSet(AssetConfig.fighter.key, AssetConfig.fighter.url);
    loadIfSet(AssetConfig.projectile.key, AssetConfig.projectile.url);

    Object.values(AssetConfig.obstacles).forEach(o => loadIfSet(o.key, o.url));

    /* Custom user sprites from localStorage */
    const runnerCustom  = localStorage.getItem('dualrun_runner_sprite');
    const fighterCustom = localStorage.getItem('dualrun_fighter_sprite');
    if (runnerCustom)  this.load.image('runner_custom',  runnerCustom);
    if (fighterCustom) this.load.image('fighter_custom', fighterCustom);

    /* ── Audio ── */
    Object.values(AssetConfig.audio).forEach(a => {
      if (a.url) this.load.audio(a.key, a.url);
    });
  }

  create() {
    this.scene.start('MenuScene');
  }
}
