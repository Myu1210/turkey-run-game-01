// The world: seeded RNG, obstacle/pickup spawning, movement, collisions
// and particles. Everything the run throws at the turkey lives here.
import { W, GROUND_Y, PX_PER_M } from './config.js';

// Small seeded RNG (mulberry32) so ?seed=N lays out the same run every time.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Obstacle kinds: what they are, how big, and how to beat them.
export const KINDS = {
  fence:       { w: 30, h: 48, beat: 'jump' },
  hay:         { w: 58, h: 66, beat: 'jump' },
  oven:        { w: 98, h: 78, beat: 'jump' },
  clothesline: { w: 70, h: 62, beat: 'duck' },   // bar at head height
  knife:       { w: 34, h: 14, beat: 'duck' },   // flies at head height
  mud:         { w: 90, h: 10, beat: 'slow' },   // slows you, no damage
};

export class World {
  constructor(seed) {
    this.rng = mulberry32(seed || 1);
    this.reset();
  }
  reset() {
    this.obstacles = [];
    this.pickups = [];
    this.particles = [];
    this.clouds = [];
    for (let i = 0; i < 6; i++) {
      this.clouds.push({ x: this.rng() * W, y: 40 + this.rng() * 120, s: 0.6 + this.rng() * 0.9, v: 6 + this.rng() * 10 });
    }
    this.grassSeed = Math.floor(this.rng() * 100000);
    this.spawnPx = 0;      // px travelled since the last spawn
    this.nextGap = 520;    // px to the next spawn
    this.knifeT = 0;       // timer for the next thrown knife
    this.sinceStumble = 0; // clean-run seconds (farmer falls back)
  }
  rand(a, b) { return a + this.rng() * (b - a); }
  pick(arr) { return arr[Math.floor(this.rng() * arr.length)]; }

  spawnObstacle(x, kind) {
    const k = KINDS[kind];
    const ob = { kind, x, y: GROUND_Y, w: k.w, h: k.h, hit: false, scored: false };
    if (kind === 'knife') { ob.y = GROUND_Y - 58; ob.vx = -140; ob.stuck = false; }
    if (kind === 'mud') { ob.y = GROUND_Y - 4; }
    this.obstacles.push(ob);
    return ob;
  }
  spawnPickup(x, kind, y) {
    this.pickups.push({ kind, x, y: y ?? GROUND_Y - 46, taken: false, phase: this.rng() * 6 });
  }
  // A little arc of corn over an obstacle, or a line of corn on the ground.
  spawnCorn(x, over) {
    if (over) {
      this.spawnPickup(x - 34, 'corn', GROUND_Y - 120);
      this.spawnPickup(x, 'corn', GROUND_Y - 150);
      this.spawnPickup(x + 34, 'corn', GROUND_Y - 120);
    } else {
      this.spawnPickup(x, 'corn', GROUND_Y - 46);
      this.spawnPickup(x + 44, 'corn', GROUND_Y - 46);
      this.spawnPickup(x + 88, 'corn', GROUND_Y - 46);
    }
  }
  spawnPattern(speed) {
    const x = W + 60;
    const roll = this.rng();
    let kind;
    if (roll < 0.26) kind = 'fence';
    else if (roll < 0.46) kind = 'hay';
    else if (roll < 0.58) kind = 'oven';
    else if (roll < 0.74) kind = 'clothesline';
    else if (roll < 0.88) kind = 'mud';
    else kind = 'fence';
    this.spawnObstacle(x, kind);
    if (kind === 'fence' || kind === 'hay' || kind === 'oven') {
      if (this.rng() < 0.65) this.spawnCorn(x, true);
    } else if (this.rng() < 0.5) {
      this.spawnCorn(x + 130, false);
    }
    // Rare treats, never stacked on an obstacle.
    const treat = this.rng();
    if (treat < 0.05) this.spawnPickup(x + 220, 'feather', GROUND_Y - 150);
    else if (treat < 0.09) this.spawnPickup(x + 220, 'pie', GROUND_Y - 46);
    // Gap to the next spawn: wide enough to always be fair, tighter as
    // the run gets faster, never below a full jump's landing room.
    const tight = Math.max(0, (speed - 250) / 270);
    this.nextGap = this.rand(430, 640) - tight * 110;
  }

  burst(x, y, n, colors, speed, up) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = (speed || 140) * (0.4 + Math.random() * 0.8);
      this.particles.push({
        x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - (up || 60),
        life: 0.5 + Math.random() * 0.5, max: 1,
        color: colors[Math.floor(Math.random() * colors.length)],
        size: 2 + Math.random() * 4, grav: 320,
      });
    }
  }
  dust(x, y) {
    this.particles.push({
      x, y: y - 2, vx: -30 - Math.random() * 40, vy: -12 - Math.random() * 22,
      life: 0.4, max: 0.4, color: '#cbb59a', size: 3 + Math.random() * 3, grav: -40,
    });
  }
  confetti() {
    for (let i = 0; i < 90; i++) {
      this.particles.push({
        x: Math.random() * W, y: -20 - Math.random() * 200,
        vx: -20 + Math.random() * 40, vy: 40 + Math.random() * 90,
        life: 2.5 + Math.random(), max: 3,
        color: ['#e8a33d', '#c65a2e', '#f4e3c2', '#7a4a21', '#e2574c'][i % 5],
        size: 3 + Math.random() * 4, grav: 30,
      });
    }
  }

  boxOf(ob) {
    if (ob.kind === 'clothesline') {
      // Only the bar itself hurts: the posts are thin and at the edges.
      return { x: ob.x + 4, y: GROUND_Y - 62, w: ob.w - 8, h: 8 };
    }
    if (ob.kind === 'knife') {
      return { x: ob.x, y: ob.y, w: ob.w, h: ob.h };
    }
    if (ob.kind === 'mud') return null; // mud never collides, it slows
    return { x: ob.x + 3, y: GROUND_Y - ob.h, w: ob.w - 6, h: ob.h };
  }
  static overlap(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  // Move everything left at `speed` px/s. Returns events for main.js:
  // { stumbled, mud, corns, feathers, pies, passed }.
  update(dt, speed, player) {
    const ev = { stumbled: null, mud: false, corns: 0, feathers: 0, pies: 0, passed: 0 };
    const dx = speed * dt;
    this.sinceStumble += dt;

    for (const c of this.clouds) {
      c.x -= c.v * dt;
      if (c.x < -90) { c.x = W + 80; c.y = 40 + this.rng() * 120; }
    }
    // Spawning is distance-based so speed never makes a wall.
    this.spawnPx += dx;
    if (this.spawnPx >= this.nextGap) {
      this.spawnPx = 0;
      this.spawnPattern(speed);
    }
    // The farmer throws a knife now and then (only while running).
    this.knifeT -= dt;
    if (this.knifeT <= 0) {
      this.knifeT = this.rand(5, 9);
      const k = this.spawnObstacle(W + 40, 'knife');
      k.vx = -(speed + 260);
    }
    for (const ob of this.obstacles) {
      ob.x -= dx;
      if (ob.kind === 'knife' && !ob.stuck) {
        ob.y += 40 * dt;        // it flies almost flat, then arcs down
        if (ob.y >= GROUND_Y - 16) { ob.y = GROUND_Y - 16; ob.stuck = true; ob.hit = true; }
      }
    }
    for (const p of this.pickups) { p.x -= dx; p.phase += dt * 4; }
    this.obstacles = this.obstacles.filter((o) => o.x + o.w > -80);
    this.pickups = this.pickups.filter((p) => p.x > -40);

    // Collisions.
    const pb = player.box();
    for (const ob of this.obstacles) {
      if (ob.hit) continue;
      if (ob.kind === 'mud') {
        if (player.onGround && pb.x + pb.w > ob.x && pb.x < ob.x + ob.w) {
          if (!ob.slowed) { ob.slowed = true; ev.mud = true; }
        }
        continue;
      }
      const b = this.boxOf(ob);
      if (b && World.overlap(pb, b)) {
        ob.hit = true;
        ev.stumbled = ob;
      }
    }
    for (const p of this.pickups) {
      if (p.taken) continue;
      const r = p.kind === 'feather' ? 30 : 26;
      const cx = p.x, cy = p.y + Math.sin(p.phase) * 3;
      if (pb.x < cx + r && pb.x + pb.w > cx - r && pb.y < cy + r && pb.y + pb.h > cy - r) {
        p.taken = true;
        if (p.kind === 'corn') ev.corns++;
        else if (p.kind === 'feather') ev.feathers++;
        else if (p.kind === 'pie') ev.pies++;
      }
    }
    this.pickups = this.pickups.filter((p) => !p.taken);

    // Particles.
    for (const pt of this.particles) {
      pt.life -= dt;
      pt.vy += pt.grav * dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
    }
    this.particles = this.particles.filter((pt) => pt.life > 0);
    return ev;
  }
}
