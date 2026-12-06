// Bee Valley — мобы и Король Жуков (босс)
// ---------------- Обновление мобов ----------------
function updateMob(m, dt) {
  const k = MOB_KINDS[m.kind];
  if (m.dead) {
    m.respawn -= dt;
    if (m.respawn <= 0) {
      const f = FIELDS.find(ff => ff.id === m.field);
      const fresh = makeMob(m.kind, f);
      Object.assign(m, fresh);
    }
    return;
  }
  m.hitFlash = Math.max(0, m.hitFlash - dt);
  m.wander += (Math.random() - 0.5) * dt * 4;
  const f = FIELDS.find(ff => ff.id === m.field);
  let tx = m.x + Math.cos(m.wander) * 60;
  let ty = m.y + Math.sin(m.wander) * 60;
  // агр на игрока в поле
  const dxp = player.x - m.x, dyp = player.y - m.y;
  const dp = Math.hypot(dxp, dyp);
  if (dp < 160 && state.fields[f.id]) { tx = player.x; ty = player.y; }
  const dx = tx - m.x, dy = ty - m.y;
  const d = Math.hypot(dx, dy) || 1;
  m.x += (dx / d) * k.speed * dt;
  m.y += (dy / d) * k.speed * dt;
  m.dir = dx > 0 ? 1 : -1;
  m.x = Math.max(f.x + 10, Math.min(f.x + FW(f) - 10, m.x));
  m.y = Math.max(f.y + 10, Math.min(f.y + FH(f) - 10, m.y));
}

// ---------------- Королевский жук (босс с амулетом) ----------------
function bossMaxHp() { return 25000 + 7500 * (state.beetleKills || 0); }

function initBoss() {
  boss = { x: KING_BEETLE.x, y: KING_BEETLE.y, hp: bossMaxHp(), dead: false, respawn: 0, hitFlash: 0, wander: Math.random() * 6, dir: 1 };
}

function updateBoss(dt) {
  if (!boss) return;
  boss.hitFlash = Math.max(0, boss.hitFlash - dt);
  if (boss.dead) {
    boss.respawn -= dt;
    if (boss.respawn <= 0) {
      Object.assign(boss, { hp: bossMaxHp(), dead: false, x: KING_BEETLE.x, y: KING_BEETLE.y });
      msg('Королевский жук вернулся в логово!');
    }
    return;
  }
  boss.wander += (Math.random() - 0.5) * dt * 3;
  let tx = boss.x + Math.cos(boss.wander) * 40;
  let ty = boss.y + Math.sin(boss.wander) * 40;
  const dxp = player.x - boss.x, dyp = player.y - boss.y;
  const dp = Math.hypot(dxp, dyp);
  if (dp < 220) { tx = player.x; ty = player.y; }
  const dx = tx - boss.x, dy = ty - boss.y;
  const d = Math.hypot(dx, dy) || 1;
  const sp = dp < 220 ? 55 : 20;
  boss.x += (dx / d) * sp * dt;
  boss.y += (dy / d) * sp * dt;
  boss.dir = dx > 0 ? 1 : -1;
  boss.x = Math.max(KING_BEETLE.x - 200, Math.min(KING_BEETLE.x + 200, boss.x));
  boss.y = Math.max(KING_BEETLE.y - 200, Math.min(KING_BEETLE.y + 200, boss.y));
}

function killBoss() {
  boss.dead = true;
  boss.respawn = 240;
  const reward = 2000000 + 500000 * (state.beetleKills || 0);
  addHoney(reward);
  state.beetleKills = (state.beetleKills || 0) + 1;
  state.stats.mobsSlain++;
  spawnParticles(boss.x, boss.y, '#7a3fb0', 26);
  msg('Королевский жук повержен! +' + fmt(reward) + ' мёда');
  // шанс амулета 1/7 (≈14%), как в оригинале; качество растёт с числом побед
  if (Math.random() < 1 / 7) {
    const a = rollAmulet('beetle');
    if (openAmuletCompare('beetle', a)) {
      msg('Жук оставил амулет! Сравните его со старым');
    }
  } else {
    msg('Жук не оставил амулета (шанс 1/7). Побед больше — амулет лучше!');
  }
  saveGame();
  renderShop();
}

