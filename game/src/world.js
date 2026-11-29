// World: the sandbox state, spawn helpers, demo scenes, goals and scoring.
import { COLORS, FIELD, GAP, GOAL, GRAVITY, GROUND_Y } from './config.js';
import { Physics, makeLink, makeParticle, makeStatic } from './physics.js';
import { mulberry32 } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

export class World {
  constructor(seed = 1) {
    this.random = mulberry32(seed);
    this.seed = seed;
    this.physics = new Physics();
    this.time = 0;
    this.paused = false;
    this.score = 0;
    this.goals = 0;
    this.launches = 0;
    this.explosions = 0;
    this.goalFlash = 0;
    this.message = '';
    this.messageAt = 0;
    this.drive = 0;
    this.gravityDown = true;
    this.buildGround();
  }

  buildGround() {
    const p = this.physics;
    p.addStatic(makeStatic(-50, GROUND_Y, GAP.x0, GROUND_Y));
    p.addStatic(makeStatic(GAP.x1, GROUND_Y, FIELD.width + 50, GROUND_Y));
    p.addStatic(makeStatic(GAP.x0, GROUND_Y, GAP.x0, 700));
    p.addStatic(makeStatic(GAP.x1, GROUND_Y, GAP.x1, 700));
    p.addStatic(makeStatic(GAP.x0, 700, GAP.x1, 700));
    // Launch ramp on the left cliff.
    p.addStatic(makeStatic(380, GROUND_Y, 540, GROUND_Y - 72));
    p.addStatic(makeStatic(150, GROUND_Y - 150, 240, GROUND_Y - 150));
  }

  nearestParticle(x, y, maxDist = 26) {
    let best = null;
    let bestD = maxDist;
    for (const p of this.physics.particles) {
      if (p.dead || p.fixed) continue;
      const d = Math.hypot(p.x - x, p.y - y);
      if (d < bestD) { bestD = d; best = p; }
    }
    return best;
  }

  nearestLink(x, y, maxDist = 14) {
    let best = null;
    let bestD = maxDist;
    for (const l of this.physics.links) {
      if (l.broken) continue;
      const mx = (l.a.x + l.b.x) / 2;
      const my = (l.a.y + l.b.y) / 2;
      const d = Math.hypot(mx - x, my - y);
      if (d < bestD) { bestD = d; best = l; }
    }
    return best;
  }

  spawnBeam(x0, y0, x1, y1) {
    const p = this.physics;
    const a = p.addParticle(makeParticle(x0, y0, 7, { mass: 1.4, color: COLORS.beam, kind: 'beam' }));
    const b = p.addParticle(makeParticle(x1, y1, 7, { mass: 1.4, color: COLORS.beam, kind: 'beam' }));
    p.addLink(makeLink(a, b, { kind: 'beam', color: COLORS.beam, breakAt: 0.22 }));
    return [a, b];
  }

  spawnBox(cx, cy, size) {
    const p = this.physics;
    const s = Math.max(24, Math.min(110, size)) / 2;
    const pts = [
      p.addParticle(makeParticle(cx - s, cy - s, 7, { mass: 1.2, color: COLORS.crate, kind: 'crate' })),
      p.addParticle(makeParticle(cx + s, cy - s, 7, { mass: 1.2, color: COLORS.crate, kind: 'crate' })),
      p.addParticle(makeParticle(cx + s, cy + s, 7, { mass: 1.2, color: COLORS.crate, kind: 'crate' })),
      p.addParticle(makeParticle(cx - s, cy + s, 7, { mass: 1.2, color: COLORS.crate, kind: 'crate' })),
    ];
    const edge = { kind: 'beam', color: COLORS.crate, breakAt: 0.3 };
    p.addLink(makeLink(pts[0], pts[1], edge));
    p.addLink(makeLink(pts[1], pts[2], edge));
    p.addLink(makeLink(pts[2], pts[3], edge));
    p.addLink(makeLink(pts[3], pts[0], edge));
    p.addLink(makeLink(pts[0], pts[2], { ...edge, breakAt: 0.35 }));
    p.addLink(makeLink(pts[1], pts[3], { ...edge, breakAt: 0.35 }));
    return pts;
  }

  spawnBall(x, y) {
    return this.physics.addParticle(makeParticle(x, y, 16, { mass: 1.6, color: COLORS.ball, kind: 'ball' }));
  }

  spawnWheel(x, y) {
    return this.physics.addParticle(makeParticle(x, y, 17, { mass: 2.2, wheel: true, color: COLORS.wheel, kind: 'wheel' }));
  }

  spawnRope(x0, y0, x1, y1) {
    const p = this.physics;
    const a = this.nearestParticle(x0, y0, 40) ?? p.addParticle(makeParticle(x0, y0, 6, { fixed: true, color: COLORS.rope, kind: 'anchor' }));
    const b = this.nearestParticle(x1, y1, 40) ?? p.addParticle(makeParticle(x1, y1, 6, { mass: 1, color: COLORS.rope, kind: 'rope' }));
    p.addLink(makeLink(a, b, { kind: 'rope', color: COLORS.rope, breakAt: 0 }));
    return [a, b];
  }

  spawnBomb(x, y) {
    this.explosions++;
    const hit = this.physics.explode(x, y, 150, 26);
    this.flash(x, y);
    return hit;
  }

  spawnCar(x, y) {
    const p = this.physics;
    const chassisA = p.addParticle(makeParticle(x, y, 8, { mass: 1.6, color: '#3e7cb1', kind: 'car' }));
    const chassisB = p.addParticle(makeParticle(x + 64, y, 8, { mass: 1.6, color: '#3e7cb1', kind: 'car' }));
    const wheelA = this.spawnWheel(x + 12, y + 22);
    const wheelB = this.spawnWheel(x + 52, y + 22);
    p.addLink(makeLink(chassisA, chassisB, { kind: 'beam', color: '#3e7cb1', breakAt: 0.3 }));
    p.addLink(makeLink(chassisA, wheelA, { kind: 'beam', color: '#3e7cb1', breakAt: 0.3 }));
    p.addLink(makeLink(chassisB, wheelB, { kind: 'beam', color: '#3e7cb1', breakAt: 0.3 }));
    p.addLink(makeLink(chassisA, wheelB, { kind: 'rope', color: '#3e7cb1', breakAt: 0 }));
    p.addLink(makeLink(chassisB, wheelA, { kind: 'rope', color: '#3e7cb1', breakAt: 0 }));
    return { chassisA, chassisB, wheelA, wheelB };
  }

  buildTower(cx, baseY, stories) {
    const p = this.physics;
    const w = 92;
    const h = 46;
    let prev = null;
    for (let s = 0; s < stories; s++) {
      const y = baseY - s * h;
      const row = [
        p.addParticle(makeParticle(cx - w / 2, y, 7, { mass: 1.3, color: COLORS.beam, kind: 'beam' })),
        p.addParticle(makeParticle(cx + w / 2, y, 7, { mass: 1.3, color: COLORS.beam, kind: 'beam' })),
      ];
      p.addLink(makeLink(row[0], row[1], { kind: 'beam', color: COLORS.beam, breakAt: 0.2 }));
      if (prev) {
        p.addLink(makeLink(prev[0], row[0], { kind: 'beam', color: COLORS.beam, breakAt: 0.2 }));
        p.addLink(makeLink(prev[1], row[1], { kind: 'beam', color: COLORS.beam, breakAt: 0.2 }));
        p.addLink(makeLink(prev[0], row[1], { kind: 'beam', color: COLORS.beam, breakAt: 0.2 }));
        p.addLink(makeLink(prev[1], row[0], { kind: 'beam', color: COLORS.beam, breakAt: 0.2 }));
      }
      prev = row;
    }
    return prev;
  }

  buildBridge(x0, x1, y) {
    const p = this.physics;
    const span = x1 - x0;
    const n = Math.max(3, Math.round(span / 52));
    let prev = null;
    for (let i = 0; i <= n; i++) {
      const x = x0 + (span * i) / n;
      const anchored = i === 0 || i === n;
      const top = p.addParticle(makeParticle(x, y, 7, { mass: 1.3, color: COLORS.beam, kind: 'beam', fixed: anchored }));
      const bot = p.addParticle(makeParticle(x, y + 26, 7, { mass: 1.3, color: COLORS.beam, kind: 'beam' }));
      p.addLink(makeLink(top, bot, { kind: 'beam', color: COLORS.beam, breakAt: 0.25 }));
      if (prev) {
        p.addLink(makeLink(prev.top, top, { kind: 'beam', color: COLORS.beam, breakAt: 0.25 }));
        p.addLink(makeLink(prev.bot, bot, { kind: 'beam', color: COLORS.beam, breakAt: 0.25 }));
        p.addLink(makeLink(prev.top, bot, { kind: 'beam', color: COLORS.beam, breakAt: 0.25 }));
        p.addLink(makeLink(prev.bot, top, { kind: 'beam', color: COLORS.beam, breakAt: 0.25 }));
      }
      prev = { top, bot };
    }
    return prev;
  }

  clear() {
    this.physics = new Physics();
    this.buildGround();
    this.score = 0;
    this.goals = 0;
    this.launches = 0;
    this.explosions = 0;
    this.goalFlash = 0;
    this.message = '';
  }

  reset(seed = 1) {
    this.random = mulberry32(seed);
    this.seed = seed;
    this.clear();
  }

  flash(x, y) {
    this.flashAt = { x, y, t: this.time };
  }

  say(text) {
    this.message = text;
    this.messageAt = this.time;
  }

  toggleGravity() {
    this.gravityDown = !this.gravityDown;
    this.physics.gravity = this.gravityDown ? GRAVITY : -GRAVITY;
    this.say(this.gravityDown ? 'Gravity: down' : 'Gravity: UP — everything floats!');
  }

  step(dt) {
    if (this.paused) return;
    this.time += dt;
    this.physics.step(dt, this.drive);
    if (this.goalFlash > 0) this.goalFlash -= dt;
    for (const p of this.physics.particles) {
      if (p.dead || p.scored) continue;
      if (Math.hypot(p.x - GOAL.x, p.y - GOAL.y) < GOAL.r + p.r) {
        p.scored = true;
        this.goals++;
        this.score += 100;
        this.goalFlash = 1.2;
        this.say('GOAL! +100 — your build reached the star!');
        p.px = p.x - 4;
        p.py = p.y - 14;
      }
    }
  }
}
