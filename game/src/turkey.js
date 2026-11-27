// The turkey: physics + state. Drawing lives in render.js.
import { GROUND_Y } from './config.js';

export const GRAVITY = 2400;
export const JUMP_V = 840;

export class Turkey {
  constructor() { this.reset(); }
  reset() {
    this.x = 220;
    this.y = GROUND_Y;      // feet on the ground
    this.vy = 0;
    this.w = 56;
    this.h = 66;
    this.ducking = false;
    this.jumping = false;
    this.onGround = true;
    this.runPhase = 0;      // leg cycle
    this.squash = 0;        // 1 = squashed, -1 = stretched; decays to 0
    this.invuln = 0;        // seconds of post-stumble flashing
    this.slowT = 0;         // seconds of mud slow
    this.dead = false;
  }
  get height() { return this.ducking && this.onGround ? 38 : this.h; }
  // Collision box, a little tighter than the drawing so near-misses feel fair.
  box() {
    return { x: this.x + 10, y: this.y - this.height + 4, w: this.w - 20, h: this.height - 4 };
  }
  startJump() {
    if (!this.onGround || this.dead) return false;
    this.vy = -JUMP_V;
    this.onGround = false;
    this.jumping = true;
    this.ducking = false;
    this.squash = -0.35;    // stretch on takeoff
    return true;
  }
  update(dt, jumpHeld) {
    if (this.invuln > 0) this.invuln -= dt;
    if (this.slowT > 0) this.slowT -= dt;
    if (this.squash > 0) this.squash = Math.max(0, this.squash - dt * 4);
    if (this.squash < 0) this.squash = Math.min(0, this.squash + dt * 4);
    if (!this.onGround) {
      // Hold for a slightly higher jump: weaker gravity while rising + held.
      const g = (jumpHeld && this.vy < 0) ? GRAVITY * 0.45 : GRAVITY;
      this.vy += g * dt;
      this.y += this.vy * dt;
      if (this.y >= GROUND_Y) {
        this.y = GROUND_Y;
        this.vy = 0;
        this.onGround = true;
        this.jumping = false;
        this.squash = 0.45; // squash on landing
      }
    } else {
      this.runPhase += dt * 14;
    }
  }
}
