/**
 * InputManager.js
 * Unified keyboard + touch + mouse input bus.
 * Emits events via EventEmitter pattern so scenes subscribe cleanly.
 */

export class InputManager extends EventTarget {
  constructor() {
    super();
    this._keys     = {};
    this._touches  = {};
    this._active   = false;

    /* Touch-swipe state */
    this._touchStart = null;
    this._swipeThreshold = 40;

    /* Bound references for cleanup */
    this._onKeyDown   = this._handleKeyDown.bind(this);
    this._onKeyUp     = this._handleKeyUp.bind(this);
    this._onTouchStart= this._handleTouchStart.bind(this);
    this._onTouchEnd  = this._handleTouchEnd.bind(this);
    this._onMouseDown = this._handleMouseDown.bind(this);
  }

  enable() {
    if (this._active) return;
    this._active = true;
    window.addEventListener('keydown',    this._onKeyDown);
    window.addEventListener('keyup',      this._onKeyUp);
    window.addEventListener('touchstart', this._onTouchStart, { passive: false });
    window.addEventListener('touchend',   this._onTouchEnd,   { passive: false });
    // Mouse click is handled directly on the Phaser canvas via pointer events
  }

  disable() {
    this._active = false;
    window.removeEventListener('keydown',    this._onKeyDown);
    window.removeEventListener('keyup',      this._onKeyUp);
    window.removeEventListener('touchstart', this._onTouchStart);
    window.removeEventListener('touchend',   this._onTouchEnd);
  }

  /* ── Keyboard ─────────────────────────────────────────── */
  _handleKeyDown(e) {
    if (this._keys[e.code]) return; // already held
    this._keys[e.code] = true;

    const action = this._keyToAction(e.code);
    if (action) {
      e.preventDefault();
      this.dispatch('runner', action);
    }
  }

  _handleKeyUp(e) {
    this._keys[e.code] = false;
    const action = this._keyToAction(e.code, true);
    if (action) this.dispatch('runner', action);
  }

  _keyToAction(code, release = false) {
    const map = {
      'ArrowLeft':  release ? 'laneLeftRelease'  : 'laneLeft',
      'KeyA':       release ? 'laneLeftRelease'  : 'laneLeft',
      'ArrowRight': release ? 'laneRightRelease' : 'laneRight',
      'KeyD':       release ? 'laneRightRelease' : 'laneRight',
      'ArrowUp':    release ? null : 'jump',
      'KeyW':       release ? null : 'jump',
      'Space':      release ? null : 'jump',
      'ArrowDown':  release ? 'slideRelease' : 'slide',
      'KeyS':       release ? 'slideRelease' : 'slide',
    };
    return map[code] || null;
  }

  /* ── Touch ───────────────────────────────────────────── */
  _handleTouchStart(e) {
    const t = e.changedTouches[0];
    this._touchStart = { x: t.clientX, y: t.clientY, id: t.identifier, time: Date.now() };
  }

  _handleTouchEnd(e) {
    if (!this._touchStart) return;
    const t = Array.from(e.changedTouches).find(ct => ct.identifier === this._touchStart.id);
    if (!t) return;

    const dx = t.clientX - this._touchStart.x;
    const dy = t.clientY - this._touchStart.y;
    const dt = Date.now() - this._touchStart.time;
    const absDx = Math.abs(dx);
    const absDy = Math.abs(dy);

    if (absDx < 10 && absDy < 10 && dt < 200) {
      // Tap — forward to fighter shoot
      this.dispatch('fighter', 'shoot', { x: t.clientX, y: t.clientY });
    } else if (absDx >= this._swipeThreshold || absDy >= this._swipeThreshold) {
      // Swipe
      if (absDx > absDy) {
        this.dispatch('runner', dx > 0 ? 'laneRight' : 'laneLeft');
      } else {
        this.dispatch('runner', dy > 0 ? 'slide' : 'jump');
      }
    }

    this._touchStart = null;
  }

  _handleMouseDown(e) {
    this.dispatch('fighter', 'shoot', { x: e.clientX, y: e.clientY });
  }

  /* ── Public API ──────────────────────────────────────── */
  dispatch(target, action, data = {}) {
    this.dispatchEvent(new CustomEvent('input', {
      detail: { target, action, ...data },
    }));
  }

  isDown(code) { return !!this._keys[code]; }
}

export const inputManager = new InputManager();
