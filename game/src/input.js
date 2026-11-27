// Input: keyboard + mouse/touch, translated into game actions. The game
// never reads keys directly; it reads these callbacks and held states.
export class Input {
  constructor(canvas, hooks) {
    this.hooks = hooks;         // { onJumpPress, onJumpRelease, onDuck, onAction, onPause, onMute, onRestart }
    this.jumpHeld = false;
    this.duckHeld = false;
    this.pointerHeld = false;
    this.canvas = canvas;

    window.addEventListener('keydown', (e) => {
      if (e.repeat) { if (this.isJump(e.code)) e.preventDefault(); return; }
      if (this.isJump(e.code)) {
        e.preventDefault();
        this.jumpHeld = true;
        hooks.onJumpPress();
      } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        e.preventDefault();
        this.duckHeld = true;
        hooks.onDuck(true);
      } else if (e.code === 'Enter') {
        hooks.onAction();
      } else if (e.code === 'KeyP') {
        hooks.onPause();
      } else if (e.code === 'KeyM') {
        hooks.onMute();
      } else if (e.code === 'KeyR') {
        hooks.onRestart();
      }
    });
    window.addEventListener('keyup', (e) => {
      if (this.isJump(e.code)) {
        this.jumpHeld = false;
        hooks.onJumpRelease();
      } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        this.duckHeld = false;
        hooks.onDuck(false);
      }
    });
    canvas.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      this.pointerHeld = true;
      this.jumpHeld = true;
      hooks.onPointer(e.clientX, e.clientY);
    });
    window.addEventListener('pointerup', () => {
      this.pointerHeld = false;
      this.jumpHeld = false;
      hooks.onJumpRelease();
    });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  isJump(code) {
    return code === 'Space' || code === 'ArrowUp' || code === 'KeyW';
  }
  // Canvas coords (960x540 space) for a client pointer event.
  toGameXY(clientX, clientY) {
    const r = this.canvas.getBoundingClientRect();
    return {
      x: (clientX - r.left) * (960 / r.width),
      y: (clientY - r.top) * (540 / r.height),
    };
  }
}
