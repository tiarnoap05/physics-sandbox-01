// Mouse and keyboard input: tool selection, drag-to-build, grab, erase, drive.
import { TOOL_DEFS } from './config.js';

export class Input {
  constructor(canvas, world, hooks) {
    this.canvas = canvas;
    this.world = world;
    this.hooks = hooks;
    this.tool = 'beam';
    this.dragging = null;
    this.grabbed = null;
    this.mouse = { x: 0, y: 0, down: false };
    this.keys = new Set();
    this.bind();
  }

  setTool(id) {
    this.tool = id;
    this.dragging = null;
    this.grabbed = null;
    if (this.hooks.onTool) this.hooks.onTool(id);
  }

  toWorld(event) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * this.canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * this.canvas.height,
    };
  }

  bind() {
    this.canvas.addEventListener('mousedown', (event) => {
      const pos = this.toWorld(event);
      this.mouse = { ...pos, down: true };
      if (this.hooks.onFirstClick) this.hooks.onFirstClick();
      const w = this.world;
      if (this.tool === 'beam' || this.tool === 'rope') {
        this.dragging = { tool: this.tool, x0: pos.x, y0: pos.y, x1: pos.x, y1: pos.y };
      } else if (this.tool === 'box') {
        this.dragging = { tool: 'box', x0: pos.x, y0: pos.y, x1: pos.x, y1: pos.y };
      } else if (this.tool === 'ball') {
        w.spawnBall(pos.x, pos.y);
      } else if (this.tool === 'wheel') {
        w.spawnWheel(pos.x, pos.y);
      } else if (this.tool === 'bomb') {
        w.spawnBomb(pos.x, pos.y);
      } else if (this.tool === 'grab') {
        this.grabbed = w.nearestParticle(pos.x, pos.y, 40);
      } else if (this.tool === 'erase') {
        const p = w.nearestParticle(pos.x, pos.y, 26);
        if (p) w.physics.removeParticle(p);
        else {
          const l = w.nearestLink(pos.x, pos.y, 16);
          if (l) w.physics.removeLink(l);
        }
      }
    });

    this.canvas.addEventListener('mousemove', (event) => {
      const pos = this.toWorld(event);
      this.mouse = { ...pos, down: this.mouse.down };
      if (this.dragging) {
        this.dragging.x1 = pos.x;
        this.dragging.y1 = pos.y;
      }
      if (this.grabbed) {
        this.grabbed.x = pos.x;
        this.grabbed.y = pos.y;
        this.grabbed.px = pos.x;
        this.grabbed.py = pos.y;
      }
    });

    const finishDrag = () => {
      if (!this.dragging) return;
      const d = this.dragging;
      const w = this.world;
      const len = Math.hypot(d.x1 - d.x0, d.y1 - d.y0);
      if (d.tool === 'beam' && len > 24) w.spawnBeam(d.x0, d.y0, d.x1, d.y1);
      if (d.tool === 'rope' && len > 24) w.spawnRope(d.x0, d.y0, d.x1, d.y1);
      if (d.tool === 'box' && len > 20) {
        w.spawnBox((d.x0 + d.x1) / 2, (d.y0 + d.y1) / 2, Math.max(Math.abs(d.x1 - d.x0), Math.abs(d.y1 - d.y0)));
      }
      this.dragging = null;
    };
    this.canvas.addEventListener('mouseup', () => { this.mouse.down = false; finishDrag(); this.grabbed = null; });
    this.canvas.addEventListener('mouseleave', () => { this.mouse.down = false; finishDrag(); this.grabbed = null; });

    window.addEventListener('keydown', (event) => {
      if (event.repeat) return;
      const tool = TOOL_DEFS.find((t) => t.key === event.key);
      if (tool) { this.setTool(tool.id); return; }
      this.keys.add(event.key.toLowerCase());
      if (event.key === ' ') { event.preventDefault(); if (this.hooks.onPause) this.hooks.onPause(); }
      if (event.key.toLowerCase() === 'c') { if (this.hooks.onClear) this.hooks.onClear(); }
      if (event.key.toLowerCase() === 'g') { this.world.toggleGravity(); }
      if (event.key.toLowerCase() === 'r') { if (this.hooks.onReset) this.hooks.onReset(); }
    });
    window.addEventListener('keyup', (event) => this.keys.delete(event.key.toLowerCase()));

    // Drive: A / Left = reverse, D / Right = forward.
    setInterval(() => {
      const left = this.keys.has('a') || this.keys.has('arrowleft');
      const right = this.keys.has('d') || this.keys.has('arrowright');
      this.world.drive = right ? 1 : left ? -1 : 0;
    }, 50);
  }
}
