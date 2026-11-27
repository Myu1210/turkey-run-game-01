// Deterministic screenshot poses: ?shot=start|play|end with ?seed=N.
// Each pose builds the exact same scene every time so the screenshots are
// reproducible. Poses freeze the game (no updates, just rendering).
import { GROUND_Y } from './config.js';

export function applyShot(g, shot) {
  if (shot === 'start') {
    g.state = 'title';
    g.frozen = true;
    g.player.reset();
    g.world.reset();
    return;
  }
  if (shot === 'play') {
    g.state = 'play';
    g.frozen = true;
    g.dist = 742;
    g.distPx = 742 * 12;
    g.score = 1250;
    g.lives = 3;
    g.field = 2;
    g.player.reset();
    // Turkey mid-jump over a fence.
    g.player.y = GROUND_Y - 96;
    g.player.vy = -220;
    g.player.onGround = false;
    g.player.jumping = true;
    g.player.squash = -0.3;
    g.world.reset();
    g.world.spawnObstacle(235, 'fence');
    g.world.spawnObstacle(700, 'oven');
    g.world.spawnObstacle(880, 'clothesline');
    g.world.spawnPickup(430, 'corn', GROUND_Y - 130);
    g.world.spawnPickup(480, 'corn', GROUND_Y - 160);
    g.world.spawnPickup(530, 'corn', GROUND_Y - 130);
    g.world.spawnPickup(600, 'feather', GROUND_Y - 150);
    g.farmer.reset();
    g.farmer.gap = 0.35;
    g.farmer.x = 95;
    return;
  }
  if (shot === 'end') {
    g.state = 'escaped';
    g.frozen = true;
    g.dist = 2000;
    g.distPx = 2000 * 12;
    g.score = 2450;
    g.best = 2450;   // posed run is a new best, so best == score
    g.lives = 2;
    g.field = 5;
    g.player.reset();
    g.world.reset();
    g.world.confetti();
    // Confetti falls a little so the shot is not all at the top edge.
    for (const pt of g.world.particles) { pt.y += 260; pt.life = 2; }
    g.farmer.reset();
    g.farmer.gap = 0.1;
    return;
  }
}
