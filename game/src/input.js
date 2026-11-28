// Keyboard and mouse for Gobble Dash. Edge-triggered actions (jump,
// pause, mute) fire once per press; held keys are readable every frame.

export class Input {
  constructor(canvas, onFirstGesture) {
    this.canvas = canvas;
    this.onFirstGesture = onFirstGesture;
    this.keys = new Set();
    this.pressed = new Set();
    this.clicks = [];
    this._gestured = false;
    this._onKeyDown = (e) => this.keyDown(e);
    this._onKeyUp = (e) => this.keyUp(e);
    this._onPointer = (e) => this.pointer(e);
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    canvas.addEventListener('pointerdown', this._onPointer);
  }

  gesture() {
    if (!this._gestured) {
      this._gestured = true;
      if (this.onFirstGesture) this.onFirstGesture();
    }
  }

  keyDown(e) {
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
      e.preventDefault();
    }
    this.gesture();
    if (!e.repeat) this.pressed.add(e.code);
    this.keys.add(e.code);
  }

  keyUp(e) {
    this.keys.delete(e.code);
  }

  pointer(e) {
    this.gesture();
    const rect = this.canvas.getBoundingClientRect();
    this.clicks.push({
      x: (e.clientX - rect.left) * (this.canvas.width / rect.width),
      y: (e.clientY - rect.top) * (this.canvas.height / rect.height),
    });
    // A click also counts as a jump press.
    this.pressed.add('PointerJump');
  }

  down(code) {
    return this.keys.has(code);
  }

  // True once, on the frame the key went down.
  hit(code) {
    return this.pressed.has(code);
  }

  jumpHit() {
    return this.pressed.has('Space') || this.pressed.has('ArrowUp') || this.pressed.has('KeyW') || this.pressed.has('PointerJump');
  }

  slideHeld() {
    return this.keys.has('ArrowDown') || this.keys.has('KeyS');
  }

  consumeClicks() {
    const out = this.clicks;
    this.clicks = [];
    return out;
  }

  endFrame() {
    this.pressed.clear();
  }
}
