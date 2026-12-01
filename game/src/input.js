// Keyboard and mouse input. One job: turn presses and clicks into game intents
// (move, gather, build, eat, swing, pause, mute, restart) with no repeats.
export class Input {
  constructor(canvas) {
    this.gatherQueued = false;
    this.buildQueued = false;
    this.eatQueued = false;
    this.swingQueued = false;
    this.anyQueued = false;
    this.pauseQueued = false;
    this.muteQueued = false;
    this.restartQueued = false;
    this.clickX = 0;
    this.clickY = 0;
    this.clickQueued = false;
    this.keys = new Set();

    window.addEventListener('keydown', (event) => {
      if (event.repeat) return;
      this.keys.add(event.code);
      if (event.code === 'KeyE') {
        this.gatherQueued = true;
        this.anyQueued = true;
      } else if (event.code === 'KeyB') {
        this.buildQueued = true;
        this.anyQueued = true;
      } else if (event.code === 'KeyQ') {
        this.eatQueued = true;
        this.anyQueued = true;
      } else if (event.code === 'Space') {
        this.swingQueued = true;
        this.anyQueued = true;
        event.preventDefault();
      } else if (event.code === 'KeyP' || event.code === 'Escape') {
        this.pauseQueued = true;
      } else if (event.code === 'KeyM') {
        this.muteQueued = true;
      } else if (event.code === 'KeyR' || event.code === 'Enter') {
        this.restartQueued = true;
        this.anyQueued = true;
      }
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
        event.preventDefault();
      }
    });

    window.addEventListener('keyup', (event) => {
      this.keys.delete(event.code);
    });

    canvas.addEventListener('pointerdown', (event) => {
      const rect = canvas.getBoundingClientRect();
      this.clickX = ((event.clientX - rect.left) / rect.width) * canvas.width;
      this.clickY = ((event.clientY - rect.top) / rect.height) * canvas.height;
      this.clickQueued = true;
      this.swingQueued = true;
      this.anyQueued = true;
    });
  }

  // Held movement direction, normalised. WASD or arrows.
  moveVector() {
    let x = 0;
    let y = 0;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) x -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) x += 1;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) y -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) y += 1;
    if (x === 0 && y === 0) return null;
    const len = Math.hypot(x, y);
    return { x: x / len, y: y / len };
  }

  consumeGather() {
    const value = this.gatherQueued;
    this.gatherQueued = false;
    return value;
  }

  consumeBuild() {
    const value = this.buildQueued;
    this.buildQueued = false;
    return value;
  }

  consumeEat() {
    const value = this.eatQueued;
    this.eatQueued = false;
    return value;
  }

  consumeSwing() {
    const value = this.swingQueued;
    this.swingQueued = false;
    return value;
  }

  consumeAny() {
    const value = this.anyQueued;
    this.anyQueued = false;
    return value;
  }

  consumePause() {
    const value = this.pauseQueued;
    this.pauseQueued = false;
    return value;
  }

  consumeMute() {
    const value = this.muteQueued;
    this.muteQueued = false;
    return value;
  }

  consumeRestart() {
    const value = this.restartQueued;
    this.restartQueued = false;
    return value;
  }

  consumeClick() {
    if (!this.clickQueued) return null;
    this.clickQueued = false;
    return { x: this.clickX, y: this.clickY };
  }

  clearAll() {
    this.gatherQueued = false;
    this.buildQueued = false;
    this.eatQueued = false;
    this.swingQueued = false;
    this.anyQueued = false;
    this.pauseQueued = false;
    this.muteQueued = false;
    this.restartQueued = false;
    this.clickQueued = false;
  }
}
