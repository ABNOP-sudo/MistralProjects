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

// ---------------- Королевский жук (босс с амулетом, живёт в своём реалме) ----------------
function bossMaxHp() { return 25000 + 7500 * (state.beetleKills || 0); }

function initBoss() {
  boss = {
    x: BOSS_REALM.home.x, y: BOSS_REALM.home.y,
    hp: bossMaxHp(), dead: false, respawn: 0, hitFlash: 0, wander: Math.random() * 6, dir: 1,
    aiState: 'idle', aimTimer: 0, slamTarget: null, slamFx: null,
  };
}

function enterBossRealm() {
  bossRealm = true;
  realmPlayer = { x: BOSS_REALM.exit.x, y: BOSS_REALM.exit.y - 50 };
  closePanels();
  msg('Ты спускаешься в логово Королевского жука...');
}

function exitBossRealm() {
  bossRealm = false;
  msg('Ты выбрался из логова');
}

function bossMoveToward(tx, ty, speed, dt) {
  const dx = tx - boss.x, dy = ty - boss.y;
  const d = Math.hypot(dx, dy);
  if (d > 1) {
    boss.x += (dx / d) * Math.min(speed * dt, d);
    boss.y += (dy / d) * Math.min(speed * dt, d);
    boss.dir = dx > 0 ? 1 : -1;
  }
  return d;
}

// удар по запомненной точке: отбрасывает игрока, если он не успел уйти
function bossSlam() {
  const t = boss.slamTarget || { x: boss.x, y: boss.y };
  boss.slamFx = { x: t.x, y: t.y, t: 0.6 };
  if (!bossRealm) return;
  let dx = realmPlayer.x - t.x, dy = realmPlayer.y - t.y;
  const d = Math.hypot(dx, dy);
  if (d < BOSS_AI.slamRadius) {
    if (d < 1) { const a = Math.random() * Math.PI * 2; dx = Math.cos(a); dy = Math.sin(a); }
    const l = Math.hypot(dx, dy) || 1;
    realmPlayer.x = Math.max(40, Math.min(BOSS_REALM.w - 40, realmPlayer.x + (dx / l) * 200));
    realmPlayer.y = Math.max(60, Math.min(BOSS_REALM.h - 40, realmPlayer.y + (dy / l) * 200));
    msg('Удар Королевского жука — тебя отбросило!');
  } else {
    msg('Ты увернулся от удара жука!');
  }
}

function updateBoss(dt) {
  if (!boss) return;
  boss.hitFlash = Math.max(0, boss.hitFlash - dt);
  if (boss.slamFx) { boss.slamFx.t -= dt; if (boss.slamFx.t <= 0) boss.slamFx = null; }
  if (boss.dead) {
    boss.respawn -= dt;
    if (boss.respawn <= 0) {
      Object.assign(boss, {
        hp: bossMaxHp(), dead: false,
        x: BOSS_REALM.home.x, y: BOSS_REALM.home.y,
        aiState: 'idle', aimTimer: 0, slamTarget: null, slamFx: null,
      });
      msg('Королевский жук вернулся в логово!');
    }
    return;
  }

  const home = BOSS_REALM.home;
  const px = bossRealm ? realmPlayer.x : home.x;
  const py = bossRealm ? realmPlayer.y : home.y;
  const dp = Math.hypot(px - boss.x, py - boss.y);
  if (!boss.aiState) boss.aiState = 'idle';

  if (boss.aiState === 'idle') {
    boss.wander += (Math.random() - 0.5) * dt * 3;
    bossMoveToward(home.x + Math.cos(boss.wander) * 40, home.y + Math.sin(boss.wander) * 30, 20, dt);
    if (bossRealm && dp < BOSS_AI.aggroRange) boss.aiState = 'chase';
  } else if (boss.aiState === 'chase') {
    if (!bossRealm) { boss.aiState = 'return'; }
    else if (dp <= BOSS_AI.stopRange) {
      // близко, но не вплотную — запоминаем последнюю позицию игрока и целимся
      boss.aiState = 'aim';
      boss.slamTarget = { x: px, y: py };
      boss.aimTimer = BOSS_AI.aimMin + Math.random() * (BOSS_AI.aimMax - BOSS_AI.aimMin);
      boss.aimTotal = boss.aimTimer;
    }
    else if (dp > BOSS_AI.aggroRange) { boss.aiState = 'return'; }
    else bossMoveToward(px, py, BOSS_AI.chaseSpeed, dt);
  } else if (boss.aiState === 'aim') {
    if (!bossRealm) { boss.aiState = 'return'; boss.slamTarget = null; }
    else {
      boss.aimTimer -= dt;
      if (boss.aimTimer <= 0) {
        bossSlam();
        boss.aiState = 'return';
        boss.slamTarget = null;
      }
    }
  } else { // return
    const d = bossMoveToward(home.x, home.y, BOSS_AI.returnSpeed, dt);
    if (d < 12) boss.aiState = 'idle';
  }

  boss.x = Math.max(60, Math.min(BOSS_REALM.w - 60, boss.x));
  boss.y = Math.max(60, Math.min(BOSS_REALM.h - 120, boss.y));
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

