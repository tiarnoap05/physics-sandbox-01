// Wreckwright boot: toolbar, game loop, staged screenshot scenes.
import { FIELD, STEP, TOOL_DEFS } from './config.js';
import { Input } from './input.js';
import { drawWorld, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';
import { World } from './world.js';

const canvas = document.getElementById('game');
const statusEl = document.getElementById('status');
const toolbarEl = document.getElementById('toolbar');
canvas.width = FIELD.width;
canvas.height = FIELD.height;
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') || 1);

const world = new World(seed);
let screen = SCREEN_TITLE;
let started = false;

if (shotName) {
  const staged = stageShot(shotName, world);
  screen = staged.screen;
  started = true;
  // Freeze the staged frame: the capture waits after load, and a live loop
  // would keep simulating past the staged moment. `frozen` keeps the pause
  // overlay off the screenshot.
  world.paused = true;
  world.frozen = true;
} else {
  // Free play opens on a ready-made playground so the first frame is alive.
  world.buildTower(240, 620, 4);
  world.spawnCar(300, 578);
  world.spawnBall(700, 260);
}

function announce(text) {
  statusEl.textContent = text;
}

function buildToolbar() {
  for (const tool of TOOL_DEFS) {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.tool = tool.id;
    button.textContent = `${tool.label} [${tool.key}]`;
    button.title = tool.hint;
    button.addEventListener('click', () => input.setTool(tool.id));
    toolbarEl.appendChild(button);
  }
  const actions = [
    { id: 'demo-tower', label: 'Demo: Tower', run: () => { world.buildTower(300, 620, 6); world.say('Tower built — bomb it!'); } },
    { id: 'demo-car', label: 'Demo: Car', run: () => { world.spawnCar(300, 578); world.say('Car ready — hold D to drive!'); } },
    { id: 'demo-bridge', label: 'Demo: Bridge', run: () => { world.buildBridge(520, 800, 560); world.say('Bridge up — drive across the gap!'); } },
    { id: 'pause', label: 'Pause', run: () => togglePause() },
    { id: 'gravity', label: 'Flip Gravity [G]', run: () => world.toggleGravity() },
    { id: 'clear', label: 'Clear [C]', run: () => { world.clear(); world.say('Sandbox cleared'); } },
  ];
  for (const action of actions) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'action';
    button.id = `btn-${action.id}`;
    button.textContent = action.label;
    button.addEventListener('click', action.run);
    toolbarEl.appendChild(button);
  }
}

function markTool(id) {
  for (const button of toolbarEl.querySelectorAll('[data-tool]')) {
    button.classList.toggle('active', button.dataset.tool === id);
  }
}

function togglePause() {
  world.paused = !world.paused;
  const button = document.getElementById('btn-pause');
  if (button) button.textContent = world.paused ? 'Resume' : 'Pause';
  announce(world.paused ? 'Paused' : 'Playing');
}

const input = new Input(canvas, world, {
  onTool: (id) => markTool(id),
  onFirstClick: () => {
    if (!started) {
      started = true;
      screen = SCREEN_PLAY;
      announce('Wreckwright: build with the toolbar, drive with A and D, Space pauses.');
    }
  },
  onPause: () => togglePause(),
  onClear: () => { world.clear(); world.say('Sandbox cleared'); },
  onReset: () => {
    world.reset(seed);
    world.buildTower(240, 620, 4);
    world.spawnCar(300, 578);
    screen = SCREEN_PLAY;
    started = true;
  },
});

buildToolbar();
markTool('beam');
announce('Wreckwright: a physics sandbox. Build, break, launch.');

let last = performance.now();
let acc = 0;
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (started && screen !== SCREEN_TITLE) {
    acc += dt;
    while (acc >= STEP) {
      world.step(STEP);
      acc -= STEP;
    }
  }
  const stats = {
    parts: world.physics.particles.length,
    links: world.physics.links.length,
  };
  drawWorld(ctx, world, screen, stats);
  // Drag preview.
  if (input.dragging) {
    const d = input.dragging;
    ctx.strokeStyle = d.tool === 'rope' ? '#e8dcc3' : '#ffd23f';
    ctx.lineWidth = d.tool === 'rope' ? 2 : 6;
    if (d.tool === 'rope') ctx.setLineDash([6, 5]);
    ctx.beginPath();
    ctx.moveTo(d.x0, d.y0);
    ctx.lineTo(d.x1, d.y1);
    ctx.stroke();
    ctx.setLineDash([]);
    if (d.tool === 'box') {
      ctx.strokeStyle = '#ffd23f';
      ctx.lineWidth = 2;
      ctx.strokeRect(Math.min(d.x0, d.x1), Math.min(d.y0, d.y1), Math.abs(d.x1 - d.x0), Math.abs(d.y1 - d.y0));
    }
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
