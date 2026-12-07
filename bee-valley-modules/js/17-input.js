// Bee Valley — ввод: клавиатура, мышь, сенсор
// ---------------- Ввод ----------------
function initInput(canvas) {
  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    keys[k] = true;
    if (k === ' ') e.preventDefault();
    if (k === 'b') togglePanel('shop-panel', 'tools');
    if (k === 'q') togglePanel('quests-panel');
    if (k === 'p') toggleSprinkler();
    if (k === 'm') toggleMacro();
    if (k === 'escape') { if (spaceMode) exitSpace(); if (bossRealm) exitBossRealm(); closePanels(); }
    if (k === 'n' && e.shiftKey) resetSave();
    checkQuests();
    checkPolarQuests();
  });
  window.addEventListener('keyup', (e) => { keys[e.key.toLowerCase()] = false; });
  canvas.addEventListener('mousedown', (e) => {
    if (e.button === 0) mouse.down = true;
  });
  window.addEventListener('mouseup', () => { mouse.down = false; });
  canvas.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    const sx = rect.width > 0 ? viewW / rect.width : 1;
    const sy = rect.height > 0 ? viewH / rect.height : 1;
    mouse.x = (e.clientX - rect.left) * sx;
    mouse.y = (e.clientY - rect.top) * sy;
    mouse.worldX = mouse.x + camera.x;
    mouse.worldY = mouse.y + camera.y;
  });
  initTouchUI(canvas);
  window.addEventListener('beforeunload', saveGame);
}

// ---------------- Сенсорное управление (телефон/планшет) ----------------
function enableTouchUI() {
  touchUI = true;
  document.body.classList.add('touch');
  if (typeof fitView === 'function') fitView();
}

function toggleMacro() {
  macro = !macro;
  macroTarget = null;
  msg(macro ? '🤖 Макро включено: бродит по полю и держит сбор' : 'Макро выключено');
}

function toggleFullscreen() {
  if (typeof document === 'undefined') return;
  const doc = document;
  const active = doc.fullscreenElement || doc.webkitFullscreenElement;
  if (!active) {
    const el = doc.documentElement;
    const req = el && (el.requestFullscreen || el.webkitRequestFullscreen || el.webkitRequestFullScreen);
    if (req) {
      try { req.call(el); } catch (e) { msg('Полноэкранный режим недоступен'); }
    } else {
      msg('Полноэкранный режим не поддерживается — добавь игру на главный экран');
    }
  } else {
    const ex = doc.exitFullscreen || doc.webkitExitFullscreen || doc.webkitCancelFullScreen;
    if (ex) ex.call(doc);
  }
}

function initTouchUI(canvas) {

  const joy = document.getElementById('joy');
  const knob = document.getElementById('joy-knob');
  if (joy && knob) {
    const DEAD = 0.25;
    let joyId = null;
    const place = (dx, dy) => {
      const r = joy.getBoundingClientRect();
      const kw = knob.offsetWidth || 50;
      knob.style.left = ((r.width - kw) / 2 + dx) + 'px';
      knob.style.top = ((r.height - kw) / 2 + dy) + 'px';
    };
    const applyTouch = (t) => {
      const r = joy.getBoundingClientRect();
      const R = Math.max(20, joy.clientWidth / 2 - 10);
      let dx = t.clientX - (r.left + r.width / 2);
      let dy = t.clientY - (r.top + r.height / 2);
      const d = Math.hypot(dx, dy);
      if (d > R) { dx = (dx / d) * R; dy = (dy / d) * R; }
      place(dx, dy);
      const nx = dx / R, ny = dy / R;
      if (Math.hypot(nx, ny) < DEAD) {
        touchMove.active = false; touchMove.x = 0; touchMove.y = 0;
      } else {
        touchMove.active = true; touchMove.x = nx; touchMove.y = ny;
      }
    };
    const resetJoy = () => {
      joyId = null;
      touchMove.active = false; touchMove.x = 0; touchMove.y = 0;
      place(0, 0);
    };
    joy.addEventListener('touchstart', (e) => { e.preventDefault(); joyId = e.changedTouches[0].identifier; applyTouch(e.changedTouches[0]); }, { passive: false });
    joy.addEventListener('touchmove', (e) => { e.preventDefault(); for (const t of e.changedTouches) if (t.identifier === joyId) applyTouch(t); }, { passive: false });
    joy.addEventListener('touchend', (e) => { for (const t of e.changedTouches) if (t.identifier === joyId) resetJoy(); });
    joy.addEventListener('touchcancel', (e) => { for (const t of e.changedTouches) if (t.identifier === joyId) resetJoy(); });
  }

  const bindHold = (el, on, off) => {
    if (!el) return;
    el.addEventListener('touchstart', (e) => { e.preventDefault(); on(); }, { passive: false });
    el.addEventListener('touchend', (e) => { e.preventDefault(); off && off(); }, { passive: false });
    el.addEventListener('touchcancel', () => { off && off(); });
  };

  bindHold(document.getElementById('tbtn-gather'), () => { touchGather = true; }, () => { touchGather = false; });
  bindHold(canvas, () => { mouse.down = true; }, () => { mouse.down = false; });

  const tap = (id, fn) => {
    const el = document.getElementById(id);
    if (el) el.addEventListener('touchstart', (e) => { e.preventDefault(); fn(); }, { passive: false });
  };
  tap('tbtn-fs', toggleFullscreen);
  tap('tbtn-m', toggleMacro);
  tap('tbtn-e', () => { keys['e'] = true; setTimeout(() => { keys['e'] = false; }, 200); });
  tap('tbtn-b', () => togglePanel('shop-panel', 'tools'));
  tap('tbtn-q', () => togglePanel('quests-panel'));
  tap('tbtn-p', () => toggleSprinkler());
  tap('tbtn-esc', () => { if (spaceMode) exitSpace(); if (bossRealm) exitBossRealm(); closePanels(); });

  window.addEventListener('resize', fitView);
  window.addEventListener('orientationchange', fitView);
  document.addEventListener('fullscreenchange', fitView);
  document.addEventListener('webkitfullscreenchange', fitView);

  let pref = null;
  try { pref = localStorage.getItem('beeValleyTouchUI'); } catch (e) {}
  if (pref === 'on') {
    enableTouchUI();
  } else if (pref !== 'off') {
    window.addEventListener('touchstart', () => { enableTouchUI(); }, { once: true, passive: true });
  }
  const tbtn = document.getElementById('btn-touch');
  if (tbtn) tbtn.addEventListener('click', () => {
    const on = !document.body.classList.contains('touch');
    if (on) enableTouchUI();
    else { touchUI = false; document.body.classList.remove('touch'); touchMove.active = false; touchGather = false; }
    fitView();
    try { localStorage.setItem('beeValleyTouchUI', on ? 'on' : 'off'); } catch (e) {}
    msg(on ? 'Сенсорное управление включено' : 'Сенсорное управление выключено');
  });

  const bfs = document.getElementById('btn-fs');
  if (bfs) bfs.addEventListener('click', toggleFullscreen);
  const bm = document.getElementById('btn-macro');
  if (bm) bm.addEventListener('click', toggleMacro);
}

