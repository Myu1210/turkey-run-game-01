// The farmer: he runs behind the turkey on the left edge, waving his
// pitchfork. `gap` 0..1 is how close he is: it grows on every stumble and
// shrinks while the turkey runs clean. He never catches the turkey on his
// own — the third stumble does that — but he shows the danger.
import { GROUND_Y } from './config.js';

export class Farmer {
  constructor() { this.reset(); }
  reset() {
    this.gap = 0.12;
    this.x = 60;
    this.y = GROUND_Y;
    this.runPhase = 0;
    this.grumbleT = 0;
  }
  gain(amount) { this.gap = Math.min(1, this.gap + amount); }
  update(dt, speed, clean) {
    this.runPhase += dt * 13;
    // Running clean pushes him back; stumbling lets him close in.
    if (clean) this.gap = Math.max(0.08, this.gap - dt * 0.02);
    // His screen x trails the turkey: close gap = close behind.
    const target = 30 + (1 - this.gap) * 70;
    this.x += (target - this.x) * Math.min(1, dt * 2);
    this.grumbleT -= dt;
    if (this.grumbleT <= 0) { this.grumbleT = 2.5 + Math.random() * 2; return true; }
    return false;
  }
}
