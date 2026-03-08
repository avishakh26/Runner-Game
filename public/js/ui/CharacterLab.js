/**
 * CharacterLab.js
 * HTML overlay panel for uploading custom Runner / Fighter sprites.
 * Persists selections to localStorage via SpriteStore.
 */
import { SpriteStore } from '../utils/StorageManager.js';

export class CharacterLab {
  constructor() {
    this._panel = null;
    this._runnerPreview  = null;
    this._fighterPreview = null;
    this._open  = false;

    /* Listen for trigger from Phaser MenuScene */
    document.addEventListener('openCharacterLab', () => this.show());
  }

  mount() {
    if (this._panel) return;
    this._panel = document.createElement('div');
    this._panel.id = 'characterLab';
    this._panel.innerHTML = this._template();
    document.body.appendChild(this._panel);
    this._bindEvents();
    this._loadSaved();
  }

  _template() {
    return `
<div class="lab-backdrop" id="labBackdrop"></div>
<div class="lab-modal">
  <div class="lab-header">
    <span class="lab-title">CHARACTER LAB</span>
    <button class="lab-close" id="labClose">✕</button>
  </div>

  <div class="lab-body">
    <!-- Runner Column -->
    <div class="lab-col">
      <h3 class="lab-col-title neon-green">RUNNER</h3>
      <div class="lab-preview-wrap">
        <canvas id="runnerPreviewCanvas" width="120" height="120" class="lab-preview-canvas"></canvas>
        <div class="lab-preview-label">RUNNER SPRITE</div>
      </div>
      <div class="lab-spec">64 × 64 px · PNG · Spritesheet 8 frames (512px wide)</div>

      <div class="lab-upload-btn-wrap">
        <label class="lab-upload-btn neon-green-border" for="runnerFile">
          📁 UPLOAD FILE
        </label>
        <input type="file" id="runnerFile" accept="image/*" class="hidden-input">
      </div>
      <div class="lab-url-row">
        <input type="text" id="runnerUrl" placeholder="Paste image URL…" class="lab-url-input">
        <button class="lab-url-btn neon-green-border" id="runnerUrlBtn">LOAD</button>
      </div>
      <button class="lab-reset-btn" id="runnerReset">RESET TO DEFAULT</button>
    </div>

    <!-- Divider -->
    <div class="lab-divider"></div>

    <!-- Fighter Column -->
    <div class="lab-col">
      <h3 class="lab-col-title neon-cyan">FIGHTER</h3>
      <div class="lab-preview-wrap">
        <canvas id="fighterPreviewCanvas" width="120" height="120" class="lab-preview-canvas"></canvas>
        <div class="lab-preview-label">FIGHTER SPRITE</div>
      </div>
      <div class="lab-spec">64 × 64 px · PNG · Spritesheet 4 frames (256px wide)</div>

      <div class="lab-upload-btn-wrap">
        <label class="lab-upload-btn neon-cyan-border" for="fighterFile">
          📁 UPLOAD FILE
        </label>
        <input type="file" id="fighterFile" accept="image/*" class="hidden-input">
      </div>
      <div class="lab-url-row">
        <input type="text" id="fighterUrl" placeholder="Paste image URL…" class="lab-url-input">
        <button class="lab-url-btn neon-cyan-border" id="fighterUrlBtn">LOAD</button>
      </div>
      <button class="lab-reset-btn" id="fighterReset">RESET TO DEFAULT</button>
    </div>
  </div>

  <div class="lab-footer">
    <div class="lab-notice">Changes apply on the next game session.</div>
    <button class="lab-save-btn" id="labSave">SAVE &amp; CLOSE</button>
  </div>
</div>`;
  }

  _bindEvents() {
    this._panel.querySelector('#labBackdrop').addEventListener('click', () => this.hide());
    this._panel.querySelector('#labClose').addEventListener('click',   () => this.hide());
    this._panel.querySelector('#labSave').addEventListener('click',    () => this.hide());

    /* Runner file */
    this._panel.querySelector('#runnerFile').addEventListener('change', e => {
      this._handleFileUpload(e, 'runner');
    });
    /* Fighter file */
    this._panel.querySelector('#fighterFile').addEventListener('change', e => {
      this._handleFileUpload(e, 'fighter');
    });
    /* Runner URL */
    this._panel.querySelector('#runnerUrlBtn').addEventListener('click', () => {
      const url = this._panel.querySelector('#runnerUrl').value.trim();
      if (url) this._applyAndPreview('runner', url);
    });
    /* Fighter URL */
    this._panel.querySelector('#fighterUrlBtn').addEventListener('click', () => {
      const url = this._panel.querySelector('#fighterUrl').value.trim();
      if (url) this._applyAndPreview('fighter', url);
    });
    /* Resets */
    this._panel.querySelector('#runnerReset').addEventListener('click', () => {
      SpriteStore.clearRunner();
      this._clearPreview('runner');
      this._panel.querySelector('#runnerUrl').value = '';
      this._showFeedback('runner', 'Reset to procedural default.');
    });
    this._panel.querySelector('#fighterReset').addEventListener('click', () => {
      SpriteStore.clearFighter();
      this._clearPreview('fighter');
      this._panel.querySelector('#fighterUrl').value = '';
      this._showFeedback('fighter', 'Reset to procedural default.');
    });
  }

  _handleFileUpload(event, charType) {
    const file = event.target.files[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      this._showError(charType, 'Please upload a valid image file.');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      this._showError(charType, 'File too large (max 2 MB).');
      return;
    }
    const reader = new FileReader();
    reader.onload = e => this._applyAndPreview(charType, e.target.result);
    reader.readAsDataURL(file);
  }

  _applyAndPreview(charType, srcOrBase64) {
    const img = new Image();
    img.onload = () => {
      /* Save */
      if (charType === 'runner')  SpriteStore.setRunner(srcOrBase64);
      else                        SpriteStore.setFighter(srcOrBase64);

      /* Render preview */
      const canvasId = charType === 'runner' ? 'runnerPreviewCanvas' : 'fighterPreviewCanvas';
      const canvas   = this._panel.querySelector(`#${canvasId}`);
      const ctx      = canvas.getContext('2d');
      ctx.clearRect(0, 0, 120, 120);
      ctx.drawImage(img, 0, 0, 120, 120);
      this._showFeedback(charType, '✓ Sprite saved!');
    };
    img.onerror = () => this._showError(charType, 'Could not load image. Check the URL/CORS.');
    img.src = srcOrBase64;
  }

  _clearPreview(charType) {
    const canvasId = charType === 'runner' ? 'runnerPreviewCanvas' : 'fighterPreviewCanvas';
    const canvas   = this._panel.querySelector(`#${canvasId}`);
    const ctx      = canvas.getContext('2d');
    ctx.clearRect(0, 0, 120, 120);
    /* Draw placeholder */
    ctx.fillStyle = '#0a1a1a';
    ctx.fillRect(0, 0, 120, 120);
    ctx.strokeStyle = '#00ff99';
    ctx.strokeRect(2, 2, 116, 116);
    ctx.fillStyle = '#333355';
    ctx.font = '11px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('DEFAULT', 60, 64);
  }

  _loadSaved() {
    const r = SpriteStore.getRunner();
    const f = SpriteStore.getFighter();
    if (r) this._applyAndPreview('runner',  r);
    else   this._clearPreview('runner');
    if (f) this._applyAndPreview('fighter', f);
    else   this._clearPreview('fighter');
  }

  _showFeedback(charType, msg) {
    const colClass = charType === 'runner' ? 'neon-green' : 'neon-cyan';
    this._showToast(msg, colClass);
  }

  _showError(charType, msg) {
    this._showToast('⚠ ' + msg, 'neon-red');
  }

  _showToast(msg, colorClass) {
    const t = document.createElement('div');
    t.className = `lab-toast ${colorClass}`;
    t.textContent = msg;
    this._panel.querySelector('.lab-modal').appendChild(t);
    setTimeout(() => { t.classList.add('fade-out'); setTimeout(() => t.remove(), 500); }, 2000);
  }

  show() {
    if (!this._panel) this.mount();
    this._panel.style.display = 'flex';
    this._open = true;
    this._loadSaved();
  }

  hide() {
    if (this._panel) this._panel.style.display = 'none';
    this._open = false;
  }
}
