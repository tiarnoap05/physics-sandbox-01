// Verlet physics: particles, distance links (beams, ropes), static segments,
// circle collisions and breakable joints. Small, deterministic, no libraries.
import { FIELD, GRAVITY, ITERATIONS, SUBSTEPS } from './config.js';

let nextId = 1;

export function makeParticle(x, y, r, opts = {}) {
  return {
    id: nextId++,
    x, y, px: x, py: y,
    r,
    mass: opts.mass ?? 1,
    fixed: !!opts.fixed,
    wheel: !!opts.wheel,
    scored: false,
    angle: 0,
    color: opts.color ?? '#e4572e',
    kind: opts.kind ?? 'part',
    dead: false,
  };
}

export function makeLink(a, b, opts = {}) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const rest = Math.hypot(dx, dy);
  return {
    id: nextId++,
    a, b,
    rest,
    kind: opts.kind ?? 'beam',
    breakAt: opts.breakAt ?? 0.28,
    color: opts.color ?? '#b5793a',
    broken: false,
    strain: 0,
  };
}

export function makeStatic(x0, y0, x1, y1) {
  return { x0, y0, x1, y1 };
}

function collideParticleStatic(p, s) {
  const dx = s.x1 - s.x0;
  const dy = s.y1 - s.y0;
  const len2 = dx * dx + dy * dy || 1;
  let t = ((p.x - s.x0) * dx + (p.y - s.y0) * dy) / len2;
  t = Math.max(0, Math.min(1, t));
  const cx = s.x0 + dx * t;
  const cy = s.y0 + dy * t;
  let nx = p.x - cx;
  let ny = p.y - cy;
  const d = Math.hypot(nx, ny);
  if (d >= p.r || d === 0) return;
  nx /= d;
  ny /= d;
  p.x = cx + nx * p.r;
  p.y = cy + ny * p.r;
  // Friction along the surface: damp the tangential velocity a touch.
  const vx = p.x - p.px;
  const vy = p.y - p.py;
  const vn = vx * nx + vy * ny;
  const tx = vx - vn * nx;
  const ty = vy - vn * ny;
  const grip = p.wheel ? 0.985 : 0.94;
  p.px = p.x - tx * grip - vn * nx * 0.2;
  p.py = p.y - ty * grip - vn * ny * 0.2;
}

function collideParticles(a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const min = a.r + b.r;
  const d2 = dx * dx + dy * dy;
  if (d2 >= min * min || d2 === 0) return;
  const d = Math.sqrt(d2);
  const nx = dx / d;
  const ny = dy / d;
  const overlap = (min - d) / 2;
  const wa = a.fixed ? 0 : 1 / a.mass;
  const wb = b.fixed ? 0 : 1 / b.mass;
  const sum = wa + wb || 1;
  if (!a.fixed) { a.x -= nx * overlap * (wa / sum) * 2; a.y -= ny * overlap * (wa / sum) * 2; }
  if (!b.fixed) { b.x += nx * overlap * (wb / sum) * 2; b.y += ny * overlap * (wb / sum) * 2; }
}

export class Physics {
  constructor() {
    this.particles = [];
    this.links = [];
    this.statics = [];
    this.brokenCount = 0;
    this.gravity = GRAVITY;
  }

  addParticle(p) { this.particles.push(p); return p; }
  addLink(l) { this.links.push(l); return l; }
  addStatic(s) { this.statics.push(s); return s; }

  removeParticle(p) {
    p.dead = true;
    this.links = this.links.filter((l) => l.a !== p && l.b !== p);
    this.particles = this.particles.filter((q) => q !== p);
  }

  removeLink(l) {
    l.broken = true;
    this.links = this.links.filter((q) => q !== l);
  }

  explode(x, y, radius, power) {
    let hit = 0;
    for (const p of this.particles) {
      if (p.fixed || p.dead) continue;
      const dx = p.x - x;
      const dy = p.y - y;
      const d = Math.hypot(dx, dy);
      if (d > radius + p.r) continue;
      const f = (1 - d / (radius + p.r)) * power;
      const nx = d === 0 ? 0 : dx / d;
      const ny = d === 0 ? -1 : dy / d;
      p.px -= nx * f;
      p.py -= ny * f;
      hit++;
    }
    for (const l of [...this.links]) {
      const mx = (l.a.x + l.b.x) / 2;
      const my = (l.a.y + l.b.y) / 2;
      if (Math.hypot(mx - x, my - y) < radius) this.breakLink(l);
    }
    return hit;
  }

  breakLink(l) {
    if (l.broken) return;
    l.broken = true;
    this.links = this.links.filter((q) => q !== l);
    this.brokenCount++;
  }

  step(dt, drive) {
    const h = dt / SUBSTEPS;
    for (let s = 0; s < SUBSTEPS; s++) {
      const g = this.gravity * h * h;
      for (const p of this.particles) {
        if (p.fixed || p.dead) continue;
        const vx = (p.x - p.px) * 0.999;
        const vy = (p.y - p.py) * 0.999;
        p.px = p.x;
        p.py = p.y;
        p.x += vx;
        p.y += vy + g;
        if (p.wheel && drive !== 0) {
          // Ease the wheel toward a target rolling speed instead of adding a
          // fixed offset every substep (that accelerates without bound).
          const target = drive * 3.0;
          const vx = p.x - p.px;
          const nvx = vx + (target - vx) * 0.12;
          p.px = p.x - nvx;
          p.angle += nvx / Math.max(8, p.r);
        } else if (p.wheel) {
          p.angle += vx / Math.max(8, p.r);
        }
      }
      for (let i = 0; i < ITERATIONS; i++) {
        for (const l of this.links) {
          if (l.broken) continue;
          const dx = l.b.x - l.a.x;
          const dy = l.b.y - l.a.y;
          const d = Math.hypot(dx, dy) || 0.0001;
          const diff = (d - l.rest) / d;
          l.strain = Math.abs(d - l.rest) / l.rest;
          if (l.kind === 'rope' && d <= l.rest) continue;
          const wa = l.a.fixed ? 0 : 1 / l.a.mass;
          const wb = l.b.fixed ? 0 : 1 / l.b.mass;
          const sum = wa + wb || 1;
          const ox = dx * diff;
          const oy = dy * diff;
          if (!l.a.fixed) { l.a.x += ox * (wa / sum); l.a.y += oy * (wa / sum); }
          if (!l.b.fixed) { l.b.x -= ox * (wb / sum); l.b.y -= oy * (wb / sum); }
        }
        for (const p of this.particles) {
          if (p.dead) continue;
          for (const s of this.statics) collideParticleStatic(p, s);
          if (p.x < p.r) p.x = p.r;
          if (p.x > FIELD.width - p.r) p.x = FIELD.width - p.r;
          if (p.y > FIELD.height - p.r) { p.y = FIELD.height - p.r; p.py = p.y; }
        }
        for (let a = 0; a < this.particles.length; a++) {
          for (let b = a + 1; b < this.particles.length; b++) {
            collideParticles(this.particles[a], this.particles[b]);
          }
        }
      }
      for (const l of [...this.links]) {
        if (!l.broken && l.breakAt > 0 && l.strain > l.breakAt) this.breakLink(l);
      }
    }
  }
}
