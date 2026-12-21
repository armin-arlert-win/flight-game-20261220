// Keyboard and mouse input for Langit Fajar: arrows/WASD fly the plane,
// Space drops a crate, Enter confirms, P pauses, M mutes. The mouse steers
// by holding the button and pointing where the plane should climb or dive.
export class Input {
  constructor(canvas) {
    this.keys = new Set();
    this.mouseDown = false;
    this.mouseY = null;
    this.pressed = new Set();
    this.canvas = canvas;
    window.addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
      if (!e.repeat) this.pressed.add(e.key);
      this.keys.add(e.key);
    });
    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.key);
    });
    canvas.addEventListener('mousedown', (e) => {
      this.mouseDown = true;
      this.mouseY = this.toLogicalY(e);
    });
    window.addEventListener('mouseup', () => {
      this.mouseDown = false;
      this.mouseY = null;
    });
    canvas.addEventListener('mousemove', (e) => {
      if (this.mouseDown) this.mouseY = this.toLogicalY(e);
    });
    canvas.addEventListener('touchstart', (e) => {
      e.preventDefault();
      this.mouseDown = true;
      this.mouseY = this.toLogicalY(e.touches[0]);
    }, { passive: false });
    canvas.addEventListener('touchmove', (e) => {
      e.preventDefault();
      if (this.mouseDown) this.mouseY = this.toLogicalY(e.touches[0]);
    }, { passive: false });
    canvas.addEventListener('touchend', () => {
      this.mouseDown = false;
      this.mouseY = null;
    });
  }

  toLogicalY(e) {
    const rect = this.canvas.getBoundingClientRect();
    return ((e.clientY - rect.top) / rect.height) * 720;
  }

  /** -1 climb, 0 level, 1 descend from keys. */
  steer() {
    const up = this.keys.has('ArrowUp') || this.keys.has('w') || this.keys.has('W');
    const down = this.keys.has('ArrowDown') || this.keys.has('s') || this.keys.has('S');
    if (up && !down) return -1;
    if (down && !up) return 1;
    return 0;
  }

  /** -1 slower, 0 hold, 1 faster from keys. */
  throttleDelta() {
    const faster = this.keys.has('ArrowRight') || this.keys.has('d') || this.keys.has('D');
    const slower = this.keys.has('ArrowLeft') || this.keys.has('a') || this.keys.has('A');
    if (faster && !slower) return 1;
    if (slower && !faster) return -1;
    return 0;
  }

  dropPressed() {
    return this.pressed.has(' ');
  }

  confirmPressed() {
    return this.pressed.has('Enter') || this.pressed.has(' ');
  }

  pausePressed() {
    return this.pressed.has('p') || this.pressed.has('P');
  }

  mutePressed() {
    return this.pressed.has('m') || this.pressed.has('M');
  }

  /** Clear the one-shot presses after the frame has read them. */
  endFrame() {
    this.pressed.clear();
  }
}
