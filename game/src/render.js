// Canvas rendering: sky, hills, ground, gap, ramp, star goal, parts, overlays.
import { COLORS, FIELD, GAP, GOAL, GROUND_Y } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

function drawStar(ctx, x, y, r, rot) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const ang = rot + (i * Math.PI) / 5 - Math.PI / 2;
    const rad = i % 2 === 0 ? r : r * 0.45;
    const px = x + Math.cos(ang) * rad;
    const py = y + Math.sin(ang) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

export function drawWorld(ctx, world, screen, stats) {
  const w = FIELD.width;
  const h = FIELD.height;
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, COLORS.skyTop);
  sky.addColorStop(0.55, COLORS.skyMid);
  sky.addColorStop(1, COLORS.skyBot);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // Sun and clouds.
  ctx.fillStyle = '#fff3b0';
  ctx.beginPath();
  ctx.arc(1120, 90, 42, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (const [cx, cy, s] of [[220, 110, 1], [520, 70, 0.8], [820, 140, 0.9]]) {
    ctx.beginPath();
    ctx.arc(cx, cy, 26 * s, 0, Math.PI * 2);
    ctx.arc(cx + 28 * s, cy + 4, 20 * s, 0, Math.PI * 2);
    ctx.arc(cx - 28 * s, cy + 5, 18 * s, 0, Math.PI * 2);
    ctx.fill();
  }

  // Hills.
  ctx.fillStyle = COLORS.hillFar;
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y);
  ctx.quadraticCurveTo(300, 480, 640, GROUND_Y);
  ctx.quadraticCurveTo(980, 500, 1280, GROUND_Y);
  ctx.lineTo(1280, h);
  ctx.lineTo(0, h);
  ctx.fill();

  // Ground: left cliff, right cliff, chasm floor.
  ctx.fillStyle = COLORS.ground;
  ctx.fillRect(0, GROUND_Y, GAP.x0, h - GROUND_Y);
  ctx.fillRect(GAP.x1, GROUND_Y, w - GAP.x1, h - GROUND_Y);
  ctx.fillRect(GAP.x0, 700, GAP.x1 - GAP.x0, h - 700);
  ctx.fillStyle = COLORS.grass;
  ctx.fillRect(0, GROUND_Y, GAP.x0, 12);
  ctx.fillRect(GAP.x1, GROUND_Y, w - GAP.x1, 12);
  // Ramp.
  ctx.strokeStyle = COLORS.ground;
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(380, GROUND_Y);
  ctx.lineTo(540, GROUND_Y - 72);
  ctx.stroke();
  ctx.strokeStyle = COLORS.grass;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(380, GROUND_Y - 4);
  ctx.lineTo(540, GROUND_Y - 76);
  ctx.stroke();
  // Chasm warning stripes.
  ctx.fillStyle = '#e8b93c';
  for (let x = GAP.x0 + 8; x < GAP.x1 - 8; x += 28) {
    ctx.fillRect(x, GROUND_Y + 4, 14, 6);
  }

  // Goal star.
  const pulse = 1 + Math.sin(world.time * 4) * 0.08;
  ctx.save();
  ctx.shadowColor = COLORS.star;
  ctx.shadowBlur = world.goalFlash > 0 ? 40 : 14;
  ctx.fillStyle = COLORS.star;
  ctx.strokeStyle = COLORS.starEdge;
  ctx.lineWidth = 3;
  drawStar(ctx, GOAL.x, GOAL.y, GOAL.r * pulse, world.time * 0.4);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  ctx.fillStyle = '#7a5b00';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('GOAL', GOAL.x, GOAL.y + GOAL.r + 18);

  // Links (beams, ropes).
  for (const l of world.physics.links) {
    if (l.broken) continue;
    ctx.strokeStyle = l.color;
    ctx.lineWidth = l.kind === 'rope' ? 2 : 9;
    if (l.kind === 'rope') ctx.setLineDash([6, 5]);
    ctx.beginPath();
    ctx.moveTo(l.a.x, l.a.y);
    ctx.lineTo(l.b.x, l.b.y);
    ctx.stroke();
    ctx.setLineDash([]);
    if (l.kind === 'beam') {
      ctx.strokeStyle = 'rgba(0,0,0,0.25)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(l.a.x, l.a.y + 3);
      ctx.lineTo(l.b.x, l.b.y + 3);
      ctx.stroke();
    }
  }

  // Particles.
  for (const p of world.physics.particles) {
    if (p.dead) continue;
    if (p.kind === 'wheel') {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(0, 0, p.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.rotate(p.angle);
      ctx.strokeStyle = '#9aa0aa';
      ctx.lineWidth = 3;
      for (let i = 0; i < 3; i++) {
        const a = (i * Math.PI * 2) / 3;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a) * (p.r - 2), Math.sin(a) * (p.r - 2));
        ctx.stroke();
      }
      ctx.restore();
      ctx.fillStyle = COLORS.wheelHub;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'anchor') {
      ctx.fillStyle = '#8a6d3b';
      ctx.beginPath();
      ctx.arc(p.x, p.y, 5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.3)';
      ctx.lineWidth = 2;
      ctx.stroke();
      if (p.kind === 'ball') {
        ctx.fillStyle = 'rgba(255,255,255,0.75)';
        ctx.beginPath();
        ctx.arc(p.x - 5, p.y - 6, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Bomb flash.
  if (world.flashAt && world.time - world.flashAt.t < 0.35) {
    const f = world.flashAt;
    const a = 1 - (world.time - f.t) / 0.35;
    ctx.fillStyle = `rgba(255,180,60,${0.55 * a})`;
    ctx.beginPath();
    ctx.arc(f.x, f.y, 150 * (1 - a * 0.4), 0, Math.PI * 2);
    ctx.fill();
  }

  drawHud(ctx, world, screen, stats);
}

function drawHud(ctx, world, screen, stats) {
  ctx.textAlign = 'left';
  // Score strip.
  ctx.fillStyle = 'rgba(17,24,39,0.72)';
  ctx.beginPath();
  ctx.roundRect(14, 64, 300, 58, 10);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText(`Score ${world.score}`, 28, 88);
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillStyle = '#d7e6f5';
  ctx.fillText(`Parts ${stats.parts}   Broken ${world.physics.brokenCount}   Goals ${world.goals}`, 28, 110);

  if (world.message && world.time - world.messageAt < 3) {
    ctx.fillStyle = 'rgba(17,24,39,0.8)';
    const tw = ctx.measureText(world.message).width + 36;
    ctx.beginPath();
    ctx.roundRect(FIELD.width / 2 - tw / 2, 70, tw, 36, 10);
    ctx.fill();
    ctx.fillStyle = '#ffe27a';
    ctx.font = 'bold 17px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(world.message, FIELD.width / 2, 94);
    ctx.textAlign = 'left';
  }

  if (screen === SCREEN_TITLE) {
    ctx.fillStyle = 'rgba(10,20,35,0.45)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 84px system-ui, sans-serif';
    ctx.fillText('WRECKWRIGHT', FIELD.width / 2, 250);
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.fillStyle = '#ffe27a';
    ctx.fillText('Build it. Break it. Launch it across the gap.', FIELD.width / 2, 300);
    ctx.fillStyle = '#eaf6ff';
    ctx.font = '18px system-ui, sans-serif';
    ctx.fillText('Pick a tool, drag parts together, then drive a car off the ramp', FIELD.width / 2, 340);
    ctx.fillText('or drop a bomb on your tower. Reach the star to score.', FIELD.width / 2, 368);
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillStyle = '#fff';
    ctx.fillText('Click anywhere to start  ·  Keys 1–8 tools  ·  Space pause', FIELD.width / 2, 430);
    ctx.textAlign = 'left';
  }

  if (world.paused && !world.frozen && screen !== SCREEN_TITLE) {
    ctx.fillStyle = 'rgba(10,20,35,0.5)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 56px system-ui, sans-serif';
    ctx.fillText('PAUSED', FIELD.width / 2, 360);
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillText('Space to resume', FIELD.width / 2, 400);
    ctx.textAlign = 'left';
  }

  if (screen === SCREEN_OVER) {
    ctx.fillStyle = 'rgba(10,20,35,0.55)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 56px system-ui, sans-serif';
    ctx.fillText('TOTAL WRECK!', FIELD.width / 2, 320);
    ctx.font = '22px system-ui, sans-serif';
    ctx.fillText(`Broken parts: ${world.physics.brokenCount}   Score: ${world.score}`, FIELD.width / 2, 365);
    ctx.fillText('Press R to rebuild', FIELD.width / 2, 400);
    ctx.textAlign = 'left';
  }
}
