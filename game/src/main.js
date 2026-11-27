// Gobble Run: The Great Thanksgiving Escape.
// Boot + fixed-timestep loop + state machine. The turkey auto-runs right;
// the player jumps, ducks and collects. Three stumbles and the farmer
// catches Gobbles; 2000 m and Gobbles reaches the forest gate.
import { W, H, GROUND_Y, GOAL_M, PX_PER_M, BASE_SPEED, MAX_SPEED, START_LIVES } from './config.js';
import { Turkey } from './turkey.js';
import { Farmer } from './farmer.js';
import { World } from './world.js';
import { drawGame } from './render.js';
import { Input } from './input.js';
import { AudioSys } from './audio.js';
import { applyShot } from './shots.js';

const STEP = 1 / 60;
const BEST_KEY = 'gobble-run-best';

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.audio = new AudioSys();
    this.player = new Turkey();
    this.farmer = new Farmer();
    this.world = new World(this.seedFromUrl());
    this.state = 'title';
    this.paused = false;
    this.frozen = false;      // screenshot poses: render only, no updates
    this.muted = false;
    this.time = 0;
    this.dist = 0;
    this.distPx = 0;
    this.score = 0;
    this.bonus = 0;
    this.lives = START_LIVES;
    this.field = 1;
    this.best = Number(localStorage.getItem(BEST_KEY) || 0) || 0;
    this.speed = BASE_SPEED;
    this.shake = 0;
    this.hitStop = 0;
    this.dustT = 0;
    this.buttons = [{ id: 'restart', x: 360, y: 330, w: 240, h: 52 }];
    this.input = new Input(canvas, {
      onJumpPress: () => this.pressJump(),
      onJumpRelease: () => {},
      onDuck: (down) => { if (this.state === 'play') this.player.ducking = down && this.player.onGround; },
      onAction: () => this.pressAction(),
      onPause: () => this.togglePause(),
      onMute: () => this.toggleMute(),
      onRestart: () => this.pressRestart(),
      onPointer: (cx, cy) => this.pressPointer(cx, cy),
    });
    this.fitCanvas();
    window.addEventListener('resize', () => this.fitCanvas());
    const params = new URLSearchParams(location.search);
    const shot = params.get('shot');
    if (shot) applyShot(this, shot);
  }
  seedFromUrl() {
    const s = Number(new URLSearchParams(location.search).get('seed'));
    return Number.isFinite(s) && s > 0 ? Math.floor(s) : Math.floor(Math.random() * 1e9) + 1;
  }
  fitCanvas() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    this.canvas.width = Math.round(W * dpr);
    this.canvas.height = Math.round(H * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  startGame() {
    this.audio.ensure();
    this.player.reset();
    this.farmer.reset();
    this.world = new World(this.seedFromUrl());
    this.state = 'play';
    this.paused = false;
    this.frozen = false;
    this.dist = 0; this.distPx = 0;
    this.score = 0; this.bonus = 0;
    this.lives = START_LIVES;
    this.field = 1;
    this.speed = BASE_SPEED;
    this.shake = 0; this.hitStop = 0;
  }
  endGame(win) {
    this.state = win ? 'escaped' : 'caught';
    if (this.score > this.best) {
      this.best = this.score;
      try { localStorage.setItem(BEST_KEY, String(this.best)); } catch (e) { /* ignore */ }
    }
    if (win) { this.audio.fanfare(); this.world.confetti(); }
    else this.audio.caught();
  }
  pressJump() {
    this.audio.ensure();
    if (this.state === 'title') { this.startGame(); return; }
    if (this.state === 'caught' || this.state === 'escaped') { this.startGame(); return; }
    if (this.state === 'play' && !this.paused) {
      if (this.player.startJump()) this.audio.jump();
    }
  }
  pressAction() {
    if (this.state === 'title' || this.state === 'caught' || this.state === 'escaped') this.startGame();
  }
  pressRestart() {
    if (this.state !== 'title') this.startGame();
    else this.startGame();
  }
  pressPointer(cx, cy) {
    this.audio.ensure();
    const p = this.input.toGameXY(cx, cy);
    if (this.state === 'title') { this.startGame(); return; }
    if (this.state === 'caught' || this.state === 'escaped') {
      const b = this.buttons[0];
      if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) this.startGame();
      return;
    }
    if (this.state === 'play' && !this.paused) {
      if (this.player.startJump()) this.audio.jump();
    }
  }
  togglePause() {
    if (this.state === 'play') this.paused = !this.paused;
  }
  toggleMute() {
    this.muted = !this.muted;
    this.audio.muted = this.muted;
  }
  stumble(ob) {
    this.lives -= 1;
    this.player.invuln = 1.6;
    this.shake = 12;
    this.farmer.gain(0.34);
    this.world.sinceStumble = 0;
    this.world.burst(this.player.x + 28, this.player.y - 30, 22,
      ['#8a5a2b', '#e8a33d', '#f4e3c2', '#6b3f1d'], 200, 90);
    this.audio.thud();
    this.audio.grumble();
    if (this.lives <= 0) this.endGame(false);
  }
  update(dt) {
    this.time += dt;
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 30);
    if (this.state !== 'play' || this.paused) return;
    if (this.hitStop > 0) { this.hitStop -= dt; return; }

    // Speed rises with distance; mud slows the turkey briefly.
    const prog = Math.min(1, this.dist / GOAL_M);
    let speed = BASE_SPEED + (MAX_SPEED - BASE_SPEED) * prog;
    if (this.player.slowT > 0) speed *= 0.55;
    this.speed = speed;

    this.player.update(dt, this.input.jumpHeld);
    this.dist += (speed * dt) / PX_PER_M;
    this.distPx += speed * dt;
    this.field = Math.floor(this.dist / 500) + 1;
    this.score = Math.floor(this.dist) + this.bonus;

    if (this.farmer.update(dt, speed, this.world.sinceStumble > 1.5)) this.audio.grumble();

    const ev = this.world.update(dt, speed, this.player);
    if (ev.stumbled && this.player.invuln <= 0) this.stumble(ev.stumbled);
    if (ev.mud) {
      this.player.slowT = 1.0;
      this.farmer.gain(0.12);
    }
    if (ev.corns > 0) {
      this.bonus += 50 * ev.corns;
      this.audio.corn();
      this.world.burst(this.player.x + 28, this.player.y - 40, 8, ['#f2c230', '#ffe9a0'], 120, 60);
    }
    if (ev.feathers > 0) {
      this.bonus += 200 * ev.feathers;
      this.hitStop = 0.06;   // brief hit-stop on the rare pickup
      this.audio.feather();
      this.world.burst(this.player.x + 28, this.player.y - 40, 16, ['#ffd25a', '#fff3c0', '#e8a33d'], 160, 80);
    }
    if (ev.pies > 0) {
      this.lives = Math.min(START_LIVES, this.lives + ev.pies);
      this.audio.pie();
    }
    // Dust puffs while running on the ground.
    this.dustT -= dt;
    if (this.player.onGround && this.dustT <= 0) {
      this.dustT = 0.12;
      this.world.dust(this.player.x + 8, GROUND_Y);
    }
    if (this.dist >= GOAL_M) this.endGame(true);
  }
  draw() {
    drawGame(this.ctx, this);
  }
  loop(now) {
    requestAnimationFrame((t) => this.loop(t));
    if (this._last === undefined) this._last = now;
    let frame = (now - this._last) / 1000;
    this._last = now;
    if (frame > 0.25) frame = 0.25;
    if (!this.frozen) {
      this._acc = (this._acc || 0) + frame;
      let n = 0;
      while (this._acc >= STEP && n < 5) {
        this.update(STEP);
        this._acc -= STEP;
        n++;
      }
      if (n === 5) this._acc = 0;
    }
    this.draw();
  }
  run() {
    requestAnimationFrame((t) => this.loop(t));
  }
}

const canvas = document.getElementById('game');
const game = new Game(canvas);
window.__game = game;
game.run();
