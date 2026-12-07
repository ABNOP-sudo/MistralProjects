import { TILE } from './config.js';

const STICK_RADIUS = 56;
const DEADZONE = 10;

const storage = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { } },
};

export class TouchControls {
  constructor(game) {
    this.game = game;
    this.shown = false;
    this.moveTouchId = null;
    this.aimTouchId = null;
    this.moveOrigin = { x: 0, y: 0 };
    this.aimOrigin = { x: 0, y: 0 };

    this.root = this.buildDom();
    document.body.appendChild(this.root);

    const canvas = document.getElementById('game');
    const opts = { passive: false };
    canvas.addEventListener('touchstart', (e) => { e.preventDefault(); this.onTouchStart(e); }, opts);
    canvas.addEventListener('touchmove', (e) => { e.preventDefault(); this.onTouchMove(e); }, opts);
    canvas.addEventListener('touchend', (e) => { e.preventDefault(); this.onTouchEnd(e); }, opts);
    canvas.addEventListener('touchcancel', (e) => { e.preventDefault(); this.onTouchEnd(e); }, opts);

    document.addEventListener('touchstart', () => {
      if (storage.get('zombie-touch') !== 'off') this.enable(true);
    }, { once: true, passive: true });

    if (storage.get('zombie-touch') === 'on') this.enable(true);
  }

  buildDom() {
    const root = document.createElement('div');
    root.className = 'touch-ui hidden';

    this.moveBase = document.createElement('div');
    this.moveBase.className = 'touch-stick';
    this.moveKnob = document.createElement('div');
    this.moveKnob.className = 'touch-knob';
    this.aimBase = document.createElement('div');
    this.aimBase.className = 'touch-stick';
    this.aimKnob = document.createElement('div');
    this.aimKnob.className = 'touch-knob';

    const actions = document.createElement('div');
    actions.className = 'touch-actions';
    this.mkBtn(actions, '📦', 'Обыскать / позвать (E)', () => this.game.doInteract && this.game.doInteract());
    this.mkBtn(actions, '🔨', 'Стройка (B)', () => this.game.ui && this.game.ui.toggleBuild());
    this.mkBtn(actions, '💊', 'Аптечка (Q)', () => this.game.useMeds && this.game.useMeds());
    this.mkBtn(actions, '🍖', 'Поесть (F)', () => this.game.useFood && this.game.useFood());
    this.mkBtn(actions, '⛏', 'Рубить/ломать (X)', () => this.game.chop && this.game.chop());
    this.mkBtn(actions, '🔧', 'Починить постройку (R)', () => this.game.doRepair && this.game.doRepair());

    root.append(this.moveBase, this.moveKnob, this.aimBase, this.aimKnob, actions);
    document.body.appendChild(root);

    const top = document.createElement('div');
    top.className = 'touch-top';
    this.topBar = top;
    this.mkBtn(top, '👥', 'Колония: назначить жителей (C)', () => this.game.ui && this.game.ui.toggleColony());
    this.mkBtn(top, '💾', 'Сейв / перенос прогресса (K)', () => this.game.ui && this.game.ui.toggleSave());
    this.toggleBtn = this.mkBtn(top, '📱', 'Показать/скрыть сенсорное управление', () => this.enable(!this.shown));
    this.toggleBtn.classList.add('toggle');
    const fsSupported = document.documentElement.requestFullscreen ||
      document.documentElement.webkitRequestFullscreen;
    if (fsSupported) {
      this.mkBtn(top, '⛶', 'Полный экран', () => this.toggleFullscreen());
    }
    document.body.appendChild(top);

    return root;
  }

  mkBtn(parent, label, title, fn) {
    const b = document.createElement('button');
    b.className = 'touch-btn';
    b.textContent = label;
    b.title = title;
    b.addEventListener('touchstart', (e) => { e.preventDefault(); e.stopPropagation(); fn(); }, { passive: false });
    b.addEventListener('click', (e) => { e.preventDefault(); fn(); });
    parent.appendChild(b);
    return b;
  }

  enable(on) {
    this.shown = on;
    this.root.classList.toggle('hidden', !on);
    this.toggleBtn.classList.toggle('active', on);
    storage.set('zombie-touch', on ? 'on' : 'off');
    if (!on) this.resetSticks();
  }

  toggleFullscreen() {
    try {
      const el = document.documentElement;
      if (!document.fullscreenElement && !document.webkitFullscreenElement) {
        const req = el.requestFullscreen || el.webkitRequestFullscreen;
        if (req) req.call(el);
      } else {
        const exit = document.exitFullscreen || document.webkitExitFullscreen;
        if (exit) exit.call(document);
      }
    } catch { }
  }

  vector(origin, t) {
    const dx = t.clientX - origin.x;
    const dy = t.clientY - origin.y;
    const len = Math.hypot(dx, dy);
    const k = Math.min(1, len / STICK_RADIUS);
    const move = len > DEADZONE ? { x: (dx / len) * k, y: (dy / len) * k } : { x: 0, y: 0 };
    return { dx, dy, len, move };
  }

  showStick(base, knob, x, y) {
    base.style.left = `${x}px`;
    base.style.top = `${y}px`;
    base.style.display = 'block';
    knob.style.left = `${x}px`;
    knob.style.top = `${y}px`;
    knob.style.display = 'block';
  }

  moveKnobTo(knob, origin, dx, dy) {
    const len = Math.hypot(dx, dy);
    const k = len > STICK_RADIUS ? STICK_RADIUS / len : 1;
    knob.style.left = `${origin.x + dx * k}px`;
    knob.style.top = `${origin.y + dy * k}px`;
  }

  hideStick(base, knob) {
    base.style.display = 'none';
    knob.style.display = 'none';
  }

  resetSticks() {
    this.moveTouchId = null;
    this.aimTouchId = null;
    if (this.game.input) {
      this.game.input.touchMove.x = 0;
      this.game.input.touchMove.y = 0;
      this.game.input.touchAim.active = false;
      this.game.input.touchAim.firing = false;
    }
    this.hideStick(this.moveBase, this.moveKnob);
    this.hideStick(this.aimBase, this.aimKnob);
  }

  onTouchStart(e) {
    if (!this.shown) return;
    const input = this.game.input;
    if (!input) return;
    for (const t of e.changedTouches) {
      if (this.game.buildMode) {
        this.game.tryPlaceAt(t.clientX, t.clientY);
        continue;
      }
      if (t.clientX < window.innerWidth / 2 && this.moveTouchId === null) {
        this.moveTouchId = t.identifier;
        this.moveOrigin = { x: t.clientX, y: t.clientY };
        this.showStick(this.moveBase, this.moveKnob, t.clientX, t.clientY);
      } else if (t.clientX >= window.innerWidth / 2 && this.aimTouchId === null) {
        this.aimTouchId = t.identifier;
        this.aimOrigin = { x: t.clientX, y: t.clientY };
        this.showStick(this.aimBase, this.aimKnob, t.clientX, t.clientY);
      }
    }
  }

  onTouchMove(e) {
    if (!this.shown) return;
    for (const t of e.changedTouches) {
      if (t.identifier === this.moveTouchId) {
        const v = this.vector(this.moveOrigin, t);
        this.game.input.touchMove.x = v.move.x;
        this.game.input.touchMove.y = v.move.y;
        this.moveKnobTo(this.moveKnob, this.moveOrigin, v.dx, v.dy);
      } else if (t.identifier === this.aimTouchId) {
        const v = this.vector(this.aimOrigin, t);
        const aim = this.game.input.touchAim;
        if (v.len > DEADZONE) {
          aim.active = true;
          aim.firing = true;
          aim.angle = Math.atan2(v.dy, v.dx);
        } else {
          aim.firing = false;
        }
        this.moveKnobTo(this.aimKnob, this.aimOrigin, v.dx, v.dy);
      }
    }
  }

  onTouchEnd(e) {
    for (const t of e.changedTouches) {
      if (t.identifier === this.moveTouchId) {
        this.moveTouchId = null;
        this.game.input.touchMove.x = 0;
        this.game.input.touchMove.y = 0;
        this.hideStick(this.moveBase, this.moveKnob);
      } else if (t.identifier === this.aimTouchId) {
        this.aimTouchId = null;
        this.game.input.touchAim.active = false;
        this.game.input.touchAim.firing = false;
        this.hideStick(this.aimBase, this.aimKnob);
      }
    }
  }
}
