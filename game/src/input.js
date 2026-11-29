// Mouse, keyboard and the toolbar. Tools: hand (drag bodies), box, ball,
// wheel, plank, hinge (click two bodies to pin them), erase. R rotates the
// ghost preview, W blows wind, E runs the collapse test, G cycles gravity,
// Space pauses, H toggles the help card.
import { VIEW_W, GROUND_Y, PARTS } from './config.js';

const TOOL_KEYS = { '0': 'hand', '1': 'box', '2': 'ball', '3': 'wheel', '4': 'plank', '5': 'hinge', '6': 'erase' };

export class InputController {
  constructor(canvas, hooks) {
    this.canvas = canvas;
    this.hooks = hooks;
    this.tool = 'hand';
    this.ghostAngle = 0;
    this.mouse = { x: VIEW_W / 2, y: 300, down: false, inside: false };
    this.grabbed = null;
    this.hingeFirst = null;
    this.bindDom();
    this.bindCanvas();
    this.bindKeys();
    this.markToolButtons();
  }

  toGame(e) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * VIEW_W,
      y: ((e.clientY - rect.top) / rect.height) * 720,
    };
  }

  setTool(tool) {
    this.tool = tool;
    this.hingeFirst = null;
    this.markToolButtons();
  }

  markToolButtons() {
    for (const btn of document.querySelectorAll('[data-tool]')) {
      btn.classList.toggle('active', btn.dataset.tool === this.tool);
    }
  }

  bindDom() {
    for (const btn of document.querySelectorAll('[data-tool]')) {
      btn.addEventListener('click', () => {
        this.hooks.sound.ensure();
        this.setTool(btn.dataset.tool);
      });
    }
    const act = (id, fn) => {
      const el = document.getElementById(id);
      if (el) el.addEventListener('click', () => { this.hooks.sound.ensure(); fn(); });
    };
    act('btn-wind', () => this.hooks.wind());
    act('btn-quake', () => this.hooks.quake());
    act('btn-gravity', () => this.hooks.gravityCycle());
    act('btn-reset', () => this.hooks.reset());
    act('btn-clear', () => this.hooks.clear());
    act('btn-sound', () => {
      this.hooks.sound.enabled = !this.hooks.sound.enabled;
      document.getElementById('btn-sound').textContent = this.hooks.sound.enabled ? '🔊 Suara' : '🔇 Suara';
    });
    act('btn-pause', () => this.hooks.pauseToggle());
    act('btn-help', () => {
      document.getElementById('help-card').classList.toggle('hidden');
    });
  }

  bindCanvas() {
    const c = this.canvas;
    c.addEventListener('mousemove', (e) => {
      const p = this.toGame(e);
      this.mouse.x = p.x;
      this.mouse.y = p.y;
      this.mouse.inside = true;
    });
    c.addEventListener('mouseleave', () => { this.mouse.inside = false; });
    c.addEventListener('mousedown', (e) => {
      this.hooks.sound.ensure();
      const p = this.toGame(e);
      this.mouse.down = true;
      this.mouse.x = p.x;
      this.mouse.y = p.y;
      this.press(p.x, p.y);
    });
    window.addEventListener('mouseup', () => {
      this.mouse.down = false;
      this.grabbed = null;
    });
  }

  press(x, y) {
    const world = this.hooks.world;
    if (this.tool === 'hand') {
      const p = world.particleAt(x, y, 42);
      if (p) this.grabbed = p;
      return;
    }
    if (this.tool === 'erase') {
      const b = world.bodyAt(x, y, 48);
      if (b) this.hooks.remove(b);
      return;
    }
    if (this.tool === 'hinge') {
      const b = world.bodyAt(x, y, 48);
      if (!b) return;
      if (!this.hingeFirst) {
        this.hingeFirst = b;
        return;
      }
      if (b !== this.hingeFirst) this.hooks.link(this.hingeFirst, b, x, y);
      this.hingeFirst = null;
      return;
    }
    // Spawn tools: clamp the ghost inside the play area.
    const cx = Math.max(70, Math.min(VIEW_W - 70, x));
    const cy = Math.max(70, Math.min(GROUND_Y - 30, y));
    this.hooks.spawn(this.tool, cx, cy, this.ghostAngle);
  }

  applyGrab() {
    if (!this.grabbed || !this.mouse.down) return;
    const p = this.grabbed;
    p.fx += (this.mouse.x - p.x) * 60;
    p.fy += (this.mouse.y - p.y) * 60;
  }

  ghost() {
    if (!this.mouse.inside || this.tool === 'hand' || this.tool === 'hinge' || this.tool === 'erase') return null;
    const def = PARTS[this.tool];
    if (!def) return null;
    return {
      kind: this.tool,
      x: Math.max(70, Math.min(VIEW_W - 70, this.mouse.x)),
      y: Math.max(70, Math.min(GROUND_Y - 30, this.mouse.y)),
      angle: this.ghostAngle,
      w: def.w, h: def.h, r: def.r,
    };
  }

  bindKeys() {
    window.addEventListener('keydown', (e) => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      const k = e.key.toLowerCase();
      if (TOOL_KEYS[k]) { this.setTool(TOOL_KEYS[k]); return; }
      if (k === 'r') { this.ghostAngle += Math.PI / 12; return; }
      if (k === 'w') { this.hooks.wind(); return; }
      if (k === 'e') { this.hooks.quake(); return; }
      if (k === 'g') { this.hooks.gravityCycle(); return; }
      if (k === ' ') { e.preventDefault(); this.hooks.pauseToggle(); return; }
      if (k === 'h') { document.getElementById('help-card').classList.toggle('hidden'); return; }
      if (k === 'delete' || k === 'backspace') { this.setTool('erase'); return; }
    });
  }
}
