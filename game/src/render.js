// All drawing: canvas primitives only, no images. One entry point,
// drawGame(ctx, game), plus the little helpers each thing needs.
import { W, H, GROUND_Y, GOAL_M } from './config.js';

function hash(n) {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

export function drawGame(ctx, g) {
  ctx.save();
  if (g.shake > 0.2) {
    ctx.translate((Math.random() - 0.5) * g.shake, (Math.random() - 0.5) * g.shake);
  }
  drawSky(ctx, g);
  drawDistant(ctx, g);
  drawGround(ctx, g);
  if (g.state === 'title') { drawTitle(ctx, g); ctx.restore(); return; }
  drawPickups(ctx, g);
  drawObstacles(ctx, g);
  drawFarmer(ctx, g);
  drawTurkey(ctx, g);
  drawParticles(ctx, g);
  drawHUD(ctx, g);
  if (g.state === 'caught') drawCaught(ctx, g);
  if (g.state === 'escaped') drawEscaped(ctx, g);
  if (g.paused && g.state === 'play') drawPaused(ctx, g);
  ctx.restore();
}

// ------------------------------------------------------------ background
function drawSky(ctx, g) {
  const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  sky.addColorStop(0, '#2c1445');
  sky.addColorStop(0.45, '#7a2e5d');
  sky.addColorStop(0.8, '#e2703a');
  sky.addColorStop(1, '#f7b267');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, GROUND_Y + 2);
  // Low sun.
  const sx = 740, sy = 330;
  const glow = ctx.createRadialGradient(sx, sy, 10, sx, sy, 150);
  glow.addColorStop(0, 'rgba(255, 214, 130, 0.9)');
  glow.addColorStop(1, 'rgba(255, 214, 130, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sx - 150, sy - 150, 300, 300);
  ctx.fillStyle = '#ffe3a1';
  ctx.beginPath(); ctx.arc(sx, sy, 42, 0, Math.PI * 2); ctx.fill();
  // Drifting clouds.
  ctx.fillStyle = 'rgba(255, 220, 200, 0.5)';
  for (const c of g.world.clouds) {
    ctx.beginPath();
    ctx.ellipse(c.x, c.y, 52 * c.s, 15 * c.s, 0, 0, Math.PI * 2);
    ctx.ellipse(c.x + 34 * c.s, c.y + 5, 36 * c.s, 12 * c.s, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawDistant(ctx, g) {
  const off = (g.distPx * 0.15) % 480;
  // Distant barn + windmill, slow parallax.
  ctx.fillStyle = '#4a2340';
  ctx.fillRect(120 - off, GROUND_Y - 92, 130, 92);           // barn
  ctx.beginPath();
  ctx.moveTo(110 - off, GROUND_Y - 92); ctx.lineTo(185 - off, GROUND_Y - 138);
  ctx.lineTo(260 - off, GROUND_Y - 92); ctx.closePath(); ctx.fill();
  ctx.fillRect(330 - off, GROUND_Y - 120, 16, 120);          // windmill tower
  const cx = 338 - off, cy = GROUND_Y - 132;
  const a = g.time * 0.7;
  ctx.strokeStyle = '#4a2340'; ctx.lineWidth = 7;
  for (let i = 0; i < 4; i++) {
    const ang = a + (i * Math.PI) / 2;
    ctx.beginPath(); ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(ang) * 44, cy + Math.sin(ang) * 44); ctx.stroke();
  }
  // Second copy so the scroll wraps.
  ctx.fillStyle = '#4a2340';
  ctx.fillRect(120 - off + 480, GROUND_Y - 92, 130, 92);
  // Mid fence posts.
  ctx.fillStyle = '#5d2f45';
  const foff = (g.distPx * 0.45) % 120;
  for (let x = -foff; x < W + 40; x += 120) {
    ctx.fillRect(x, GROUND_Y - 26, 7, 26);
    ctx.fillRect(x + 7, GROUND_Y - 22, 113, 4);
  }
}

function drawGround(ctx, g) {
  ctx.fillStyle = '#3d2417';
  ctx.fillRect(0, GROUND_Y, W, H - GROUND_Y);
  ctx.fillStyle = '#5a7a35';
  ctx.fillRect(0, GROUND_Y, W, 10);
  ctx.fillStyle = '#6d8f3f';
  ctx.fillRect(0, GROUND_Y, W, 4);
  // Grass tufts, deterministic by world x.
  ctx.strokeStyle = '#7fae4e'; ctx.lineWidth = 2;
  const start = Math.floor(g.distPx / 46);
  for (let i = 0; i < 24; i++) {
    const wx = (start + i) * 46;
    const x = wx - g.distPx;
    if (x < -10 || x > W + 10) continue;
    const h1 = hash(wx) * 10 + 5;
    ctx.beginPath();
    ctx.moveTo(x, GROUND_Y + 2); ctx.lineTo(x - 4, GROUND_Y - h1);
    ctx.moveTo(x + 4, GROUND_Y + 2); ctx.lineTo(x + 7, GROUND_Y - h1 * 0.8);
    ctx.stroke();
  }
}

// ------------------------------------------------------------ entities
function drawTurkey(ctx, g) {
  const t = g.player;
  if (t.invuln > 0 && Math.floor(g.time * 14) % 2 === 0) return; // flash
  const cx = t.x + t.w / 2;
  const feet = t.y;
  const squash = t.squash;
  const sy = 1 - squash * 0.28;
  const sx = 1 + squash * 0.22;
  ctx.save();
  ctx.translate(cx, feet);
  ctx.scale(sx, sy);
  const duck = t.ducking && t.onGround;
  const legSwing = t.onGround ? Math.sin(t.runPhase) * 10 : 6;
  // Legs.
  ctx.strokeStyle = '#e08a2e'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  if (t.onGround) {
    ctx.beginPath();
    ctx.moveTo(-6, -14); ctx.lineTo(-6 + legSwing, 0);
    ctx.moveTo(6, -14); ctx.lineTo(6 - legSwing, 0);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(-6, -14); ctx.lineTo(-12, -2);
    ctx.moveTo(6, -14); ctx.lineTo(10, -4);
    ctx.stroke();
  }
  // Fanned tail (behind, to the left).
  const tailLift = t.onGround ? 0 : -6;
  for (let i = -2; i <= 2; i++) {
    const ang = (-0.9 + (i + 2) * 0.45) + tailLift * 0.01;
    ctx.save();
    ctx.translate(-20, -34);
    ctx.rotate(ang);
    ctx.fillStyle = i % 2 === 0 ? '#6b3f1d' : '#8a5a2b';
    ctx.beginPath(); ctx.ellipse(-16, 0, 20, 8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e8a33d';
    ctx.beginPath(); ctx.ellipse(-30, 0, 5, 4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#2c6e8f';
    ctx.beginPath(); ctx.ellipse(-30, 0, 2.5, 2, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  // Body.
  ctx.fillStyle = '#8a5a2b';
  ctx.beginPath(); ctx.ellipse(0, duck ? -22 : -32, 26, duck ? 16 : 22, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#a9743c';
  ctx.beginPath(); ctx.ellipse(6, duck ? -18 : -28, 16, 12, 0, 0, Math.PI * 2); ctx.fill();
  // Wing, flapping.
  const flap = t.onGround ? Math.sin(t.runPhase * 2) * 0.25 : -0.5 + Math.sin(g.time * 18) * 0.3;
  ctx.save();
  ctx.translate(-2, duck ? -26 : -34);
  ctx.rotate(flap);
  ctx.fillStyle = '#6b3f1d';
  ctx.beginPath(); ctx.ellipse(-4, 0, 16, 8, -0.3, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // Head + beak + wattle.
  const hy = duck ? -34 : -56, hx = 18;
  ctx.fillStyle = '#8a5a2b';
  ctx.beginPath(); ctx.arc(hx, hy, 11, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8862e';
  ctx.beginPath(); ctx.moveTo(hx + 8, hy - 2); ctx.lineTo(hx + 20, hy + 2); ctx.lineTo(hx + 8, hy + 5); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#d63d2f';
  ctx.beginPath(); ctx.ellipse(hx + 9, hy + 9, 4, 6, 0.3, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#1c1026';
  ctx.beginPath(); ctx.arc(hx + 4, hy - 3, 2, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawFarmer(ctx, g) {
  const f = g.farmer;
  const cx = f.x, feet = GROUND_Y;
  const swing = Math.sin(f.runPhase) * 9;
  ctx.save();
  ctx.translate(cx, feet);
  // Legs.
  ctx.strokeStyle = '#3a5a8c'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-6, -34); ctx.lineTo(-6 + swing, 0);
  ctx.moveTo(6, -34); ctx.lineTo(6 - swing, 0);
  ctx.stroke();
  // Overalls + shirt.
  ctx.fillStyle = '#3a5a8c';
  ctx.fillRect(-14, -62, 28, 30);
  ctx.fillStyle = '#b03a2e';
  ctx.fillRect(-15, -84, 30, 24);
  // Head + straw hat.
  ctx.fillStyle = '#e8b98a';
  ctx.beginPath(); ctx.arc(2, -92, 11, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8c95a';
  ctx.beginPath(); ctx.ellipse(2, -100, 20, 5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(2, -104, 11, 7, 0, 0, Math.PI * 2); ctx.fill();
  // Waving pitchfork arm.
  const wave = Math.sin(g.time * 9) * 0.5;
  ctx.strokeStyle = '#7a4a21'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(12, -78); ctx.lineTo(30, -108 + wave * 12); ctx.stroke();
  ctx.strokeStyle = '#c8ccd4'; ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(30, -108 + wave * 12); ctx.lineTo(38, -126 + wave * 12);
  ctx.moveTo(30, -108 + wave * 12); ctx.lineTo(34, -128 + wave * 12);
  ctx.moveTo(30, -108 + wave * 12); ctx.lineTo(26, -126 + wave * 12);
  ctx.stroke();
  ctx.restore();
  // Shout when he is close.
  if (f.gap > 0.55) {
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('Come back here!', f.x + 14, GROUND_Y - 118);
  }
}

function drawObstacles(ctx, g) {
  for (const ob of g.world.obstacles) {
    const x = ob.x, gy = GROUND_Y;
    if (ob.kind === 'fence') {
      // Bright wood so it reads against the dark barn silhouette.
      ctx.fillStyle = '#c98f4a';
      ctx.fillRect(x, gy - 48, 7, 48); ctx.fillRect(x + 23, gy - 48, 7, 48);
      ctx.fillRect(x - 2, gy - 44, 34, 6); ctx.fillRect(x - 2, gy - 26, 34, 6);
      ctx.fillStyle = '#8a5a2b';
      ctx.fillRect(x, gy - 48, 7, 6); ctx.fillRect(x + 23, gy - 48, 7, 6);
    } else if (ob.kind === 'hay') {
      ctx.fillStyle = '#d9a441';
      ctx.beginPath(); ctx.ellipse(x + 29, gy - 26, 30, 26, 0, Math.PI, 0); ctx.closePath(); ctx.fill();
      ctx.fillRect(x, gy - 28, 58, 28);
      ctx.strokeStyle = '#a87c22'; ctx.lineWidth = 2;
      for (let i = 0; i < 4; i++) {
        ctx.beginPath(); ctx.moveTo(x + 8 + i * 13, gy - 46); ctx.lineTo(x + 8 + i * 13, gy - 8); ctx.stroke();
      }
    } else if (ob.kind === 'oven') {
      // Brick oven with animated fire glow.
      const flick = 0.75 + Math.sin(g.time * 9 + x) * 0.25;
      const glow = ctx.createRadialGradient(x + 49, gy - 30, 6, x + 49, gy - 30, 70);
      glow.addColorStop(0, `rgba(255, 140, 40, ${0.5 * flick})`);
      glow.addColorStop(1, 'rgba(255, 140, 40, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(x - 20, gy - 100, 140, 110);
      ctx.fillStyle = '#8c2f22';
      ctx.fillRect(x, gy - 78, 98, 78);
      ctx.strokeStyle = '#6e2418'; ctx.lineWidth = 2;
      for (let r = 0; r < 4; r++) { ctx.beginPath(); ctx.moveTo(x, gy - 60 + r * 19); ctx.lineTo(x + 98, gy - 60 + r * 19); ctx.stroke(); }
      ctx.fillStyle = '#3a1408';
      ctx.beginPath(); ctx.arc(x + 49, gy - 22, 20, Math.PI, 0); ctx.closePath(); ctx.fill();
      ctx.fillStyle = `rgba(255, ${Math.floor(120 + 80 * flick)}, 30, 1)`;
      ctx.beginPath(); ctx.arc(x + 49, gy - 20, 12 + 4 * flick, Math.PI, 0); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#8c2f22';
      ctx.fillRect(x + 38, gy - 96, 20, 20);
    } else if (ob.kind === 'clothesline') {
      ctx.fillStyle = '#5d3a1a';
      ctx.fillRect(x, gy - 62, 6, 62); ctx.fillRect(x + 64, gy - 62, 6, 62);
      ctx.strokeStyle = '#e8dcc8'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x, gy - 62);
      ctx.quadraticCurveTo(x + 35, gy - 50, x + 70, gy - 62); ctx.stroke();
      ctx.fillStyle = '#dfe8f2';
      ctx.fillRect(x + 18, gy - 56, 16, 20);
      ctx.fillStyle = '#e8a33d';
      ctx.fillRect(x + 40, gy - 56, 14, 18);
    } else if (ob.kind === 'knife') {
      ctx.save();
      ctx.translate(x + 17, ob.y + 7);
      ctx.rotate(ob.stuck ? 0.9 : -0.5);
      ctx.fillStyle = '#c8ccd4';
      ctx.beginPath(); ctx.moveTo(-17, -4); ctx.lineTo(10, -5); ctx.lineTo(17, 0); ctx.lineTo(10, 5); ctx.lineTo(-17, 4); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#4a2c14';
      ctx.fillRect(-24, -5, 9, 10);
      ctx.restore();
    } else if (ob.kind === 'mud') {
      ctx.fillStyle = '#5a3a22';
      ctx.beginPath(); ctx.ellipse(x + 45, gy - 3, 46, 7, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#7a5230';
      ctx.beginPath(); ctx.ellipse(x + 30, gy - 4, 18, 3, 0, 0, Math.PI * 2); ctx.fill();
    }
  }
}

function drawPickups(ctx, g) {
  for (const p of g.world.pickups) {
    const bob = Math.sin(p.phase) * 3;
    const x = p.x, y = p.y + bob;
    if (p.kind === 'corn') {
      ctx.fillStyle = '#f2c230';
      ctx.beginPath(); ctx.ellipse(x, y, 9, 14, 0.2, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#d9a41c'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(x - 5, y - 8); ctx.lineTo(x - 5, y + 8); ctx.moveTo(x, y - 10); ctx.lineTo(x, y + 10); ctx.moveTo(x + 5, y - 8); ctx.lineTo(x + 5, y + 8); ctx.stroke();
      ctx.fillStyle = '#5a8c3a';
      ctx.beginPath(); ctx.moveTo(x - 8, y + 8); ctx.lineTo(x - 14, y + 18); ctx.lineTo(x - 2, y + 12); ctx.closePath(); ctx.fill();
    } else if (p.kind === 'feather') {
      const tw = 0.6 + Math.sin(g.time * 6 + p.phase) * 0.4;
      ctx.save();
      ctx.translate(x, y); ctx.rotate(-0.5);
      ctx.fillStyle = `rgba(255, 210, 90, ${tw})`;
      ctx.beginPath(); ctx.ellipse(0, 0, 8, 20, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#a87c22'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, 22); ctx.lineTo(0, -22); ctx.stroke();
      ctx.restore();
      ctx.fillStyle = `rgba(255, 240, 180, ${tw})`;
      ctx.beginPath(); ctx.arc(x - 12, y - 12, 2, 0, Math.PI * 2); ctx.arc(x + 12, y + 10, 2, 0, Math.PI * 2); ctx.fill();
    } else if (p.kind === 'pie') {
      ctx.fillStyle = '#e8dcc8';
      ctx.beginPath(); ctx.ellipse(x, y + 8, 18, 5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#c65a2e';
      ctx.beginPath(); ctx.ellipse(x, y + 4, 15, 9, 0, Math.PI, 0); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#8c3a1a'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x - 10, y - 2); ctx.lineTo(x + 10, y + 2); ctx.moveTo(x - 10, y + 2); ctx.lineTo(x + 10, y - 2); ctx.stroke();
    }
  }
}

function drawParticles(ctx, g) {
  for (const pt of g.world.particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.max);
    ctx.fillStyle = pt.color;
    ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
  }
  ctx.globalAlpha = 1;
}

// ------------------------------------------------------------ HUD + screens
function bar(ctx, x, y, w, h, frac, fill, back) {
  ctx.fillStyle = back; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = fill; ctx.fillRect(x, y, Math.max(0, Math.min(1, frac)) * w, h);
  ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w, h);
}

function drawHUD(ctx, g) {
  ctx.fillStyle = 'rgba(20, 10, 30, 0.55)';
  ctx.fillRect(0, 0, W, 52);
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('SCORE ' + g.score, 16, 27);
  // Centre: distance + progress to the forest gate.
  const frac = g.dist / GOAL_M;
  ctx.textAlign = 'center';
  ctx.font = 'bold 18px sans-serif';
  ctx.fillText(Math.floor(g.dist) + ' m / ' + GOAL_M + ' m', W / 2, 16);
  bar(ctx, W / 2 - 130, 30, 260, 10, frac, '#e8a33d', 'rgba(255,255,255,0.25)');
  ctx.fillStyle = '#7fae4e';
  ctx.beginPath(); ctx.moveTo(W / 2 + 138, 24); ctx.lineTo(W / 2 + 138, 46); ctx.lineTo(W / 2 + 150, 35); ctx.closePath(); ctx.fill();
  // Right: lives as feathers + field.
  ctx.textAlign = 'right';
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText('FIELD ' + g.field, W - 16, 16);
  for (let i = 0; i < 3; i++) {
    const x = W - 96 + i * 26, y = 38;
    ctx.save(); ctx.translate(x, y); ctx.rotate(-0.5);
    ctx.fillStyle = i < g.lives ? '#f2c230' : 'rgba(255,255,255,0.25)';
    ctx.beginPath(); ctx.ellipse(0, 0, 5, 10, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  if (g.muted) {
    ctx.textAlign = 'left'; ctx.font = '14px sans-serif'; ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.fillText('MUTED (M)', 16, 66);
  }
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(20, 10, 30, 0.78)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#e8a33d'; ctx.lineWidth = 3;
  ctx.strokeRect(x + 1.5, y + 1.5, w - 3, h - 3);
}

function button(ctx, b, label) {
  ctx.fillStyle = '#e8a33d';
  ctx.fillRect(b.x, b.y, b.w, b.h);
  ctx.fillStyle = '#3a1408';
  ctx.font = 'bold 24px sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(label, b.x + b.w / 2, b.y + b.h / 2 + 1);
}

function drawTitle(ctx, g) {
  // Big turkey art on the title screen.
  ctx.save();
  ctx.translate(700, 400);
  ctx.scale(1.9, 1.9);
  ctx.translate(-220, -462);
  const old = g.player;
  drawTurkey(ctx, { player: old, time: g.time });
  ctx.restore();
  panel(ctx, 60, 70, 560, 330);
  ctx.fillStyle = '#f2c230';
  ctx.font = 'bold 64px sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('GOBBLE RUN', 340, 130);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText('The Great Thanksgiving Escape', 340, 178);
  ctx.font = '18px sans-serif';
  ctx.fillStyle = '#ffd9a0';
  ctx.fillText('Gobbles the turkey flees the farm at dusk.', 340, 216);
  ctx.fillText('Jump the fences. Duck the knives. Reach the forest!', 340, 242);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('Press SPACE or click to start', 340, 296);
  ctx.font = '16px sans-serif';
  ctx.fillStyle = '#cfc4d8';
  ctx.fillText('SPACE / W / tap: jump (hold = higher)    S / down: duck', 340, 330);
  ctx.fillText('P pause    M mute    R restart', 340, 354);
  if (g.best > 0) {
    ctx.fillStyle = '#f2c230'; ctx.font = 'bold 18px sans-serif';
    ctx.fillText('Best score: ' + g.best, 340, 384);
  }
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = '15px sans-serif';
  ctx.fillText('The farmer is right behind you. Do not become dinner.', 480, 520);
}

function drawCaught(ctx, g) {
  panel(ctx, 220, 110, 520, 300);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff7a5c';
  ctx.font = 'bold 56px sans-serif';
  ctx.fillText('CAUGHT!', 480, 170);
  ctx.fillStyle = '#fff';
  ctx.font = '20px sans-serif';
  ctx.fillText('The farmer got you... dinner is served.', 480, 216);
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('Score ' + g.score + '    Distance ' + Math.floor(g.dist) + ' m', 480, 262);
  ctx.font = '18px sans-serif';
  ctx.fillStyle = '#ffd9a0';
  ctx.fillText('Best score: ' + g.best, 480, 296);
  button(ctx, g.buttons[0], 'RESTART  (R)');
  ctx.fillStyle = '#cfc4d8'; ctx.font = '15px sans-serif';
  ctx.fillText('Press R or Enter, or click the button.', 480, 386);
}

function drawEscaped(ctx, g) {
  panel(ctx, 220, 100, 520, 320);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#8fe07a';
  ctx.font = 'bold 52px sans-serif';
  ctx.fillText('ESCAPED!', 480, 160);
  ctx.fillStyle = '#fff';
  ctx.font = '20px sans-serif';
  ctx.fillText('Gobbles made it to the forest!', 480, 206);
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('Score ' + g.score + '    Distance ' + Math.floor(g.dist) + ' m', 480, 252);
  ctx.font = '18px sans-serif';
  ctx.fillStyle = '#ffd9a0';
  ctx.fillText('Best score: ' + g.best, 480, 286);
  button(ctx, g.buttons[0], 'PLAY AGAIN  (R)');
  ctx.fillStyle = '#cfc4d8'; ctx.font = '15px sans-serif';
  ctx.fillText('Press R or Enter, or click the button.', 480, 396);
}

function drawPaused(ctx, g) {
  ctx.fillStyle = 'rgba(20, 10, 30, 0.6)';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 44px sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('PAUSED', W / 2, H / 2 - 10);
  ctx.font = '18px sans-serif';
  ctx.fillText('Press P to keep running', W / 2, H / 2 + 30);
}
