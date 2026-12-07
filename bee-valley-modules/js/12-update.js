// Bee Valley — главный апдейт
// ---------------- Главный апдейт ----------------
function update(dt) {
  time += dt;

  // проверка квестов по таймеру (не только по нажатию клавиш — иначе на телефоне не сдаётся)
  questCheckTimer -= dt;
  if (questCheckTimer <= 0) {
    questCheckTimer = 0.5;
    checkQuests();
    checkPolarQuests();
  }

  // таймер блендера — идёт в игре (как в оригинале), крафт по одному предмету за раз
  if (state.crafting) {
    state.crafting.left -= dt;
    if (state.crafting.left <= 0) {
      const c = CRAFTS.find(x => x.id === state.crafting.id);
      state.items[c.id] = (state.items[c.id] || 0) + 1;
      state.crafting = null;
      msg('Блендер: готово — ' + c.name + '!');
      spawnParticles(BLENDER.x, BLENDER.y - 20, '#b8f0ff', 10);
      renderShop();
    }
  }

  // игрок
  let ix = 0, iy = 0;
  if (keys['w'] || keys['arrowup']) iy -= 1;
  if (keys['s'] || keys['arrowdown']) iy += 1;
  if (keys['a'] || keys['arrowleft']) ix -= 1;
  if (keys['d'] || keys['arrowright']) ix += 1;
  if (touchMove.active) { ix = touchMove.x; iy = touchMove.y; }

  // макро: тупо бродит по текущему полю и держит сбор (в реалме босса не работает)
  if (macro && !spaceMode && !bossRealm) {
    macroTimer -= dt;
    if (!macroTarget || macroTimer <= 0 || Math.hypot(player.x - macroTarget.x, player.y - macroTarget.y) < 24) {
      macroTimer = 2.5 + Math.random() * 2.5;
      const pf = playerField();
      const pool = pf ? flowers.filter(fl => fl.field === pf.id) : [];
      if (pool.length) {
        const full = pool.filter(fl => fl.pollen > 0);
        const src = full.length ? full : pool;
        const fl = src[Math.floor(Math.random() * src.length)];
        macroTarget = { x: fl.x + (Math.random() * 40 - 20), y: fl.y + (Math.random() * 40 - 20) };
      } else {
        const owned = FIELDS.filter(f => state.fields[f.id]);
        if (owned.length) {
          const f = owned[Math.floor(Math.random() * owned.length)];
          const c = fieldCenter(f);
          macroTarget = { x: c.x + (Math.random() * 120 - 60), y: c.y + (Math.random() * 120 - 60) };
        }
      }
    }
    if (macroTarget) {
      const dx = macroTarget.x - player.x, dy = macroTarget.y - player.y;
      const d = Math.hypot(dx, dy);
      if (d > 8) { ix = dx / d; iy = dy / d; }
    }
  }

  const hs = buffStacks('haste');
  const sp = 190 * getBoots().speed * guardPlayerSpeed() * oilSpeedMult() * (hs ? 1.3 + 0.1 * hs : 1) * amuletMult('speed');
  if (spaceMode) {
    // космос: движение и покупка амулетов
    if (ix || iy) {
      const l = Math.hypot(ix, iy);
      spacePlayer.x += (ix / l) * 150 * dt;
      spacePlayer.y += (iy / l) * 150 * dt;
      player.dir = ix !== 0 ? Math.sign(ix) : player.dir;
      player.anim += dt * 10;
    }
    spacePlayer.x = Math.max(40, Math.min(920, spacePlayer.x));
    spacePlayer.y = Math.max(120, Math.min(570, spacePlayer.y));
    if (keys['e'] && !pendingAmulet) {
      if (Math.hypot(spacePlayer.x - 480, spacePlayer.y - 545) < 75) {
        exitSpace();
        keys['e'] = false;
      } else {
        const peds = spacePedestals();
        for (let i = 0; i < peds.length; i++) {
          const pp = spacePedestalPos(i);
          if (Math.hypot(spacePlayer.x - pp.x, spacePlayer.y - pp.y) < 80) {
            buyAmulet(spaceMode, peds[i].id);
            keys['e'] = false;
            break;
          }
        }
      }
    }
  } else if (bossRealm) {
    // реалм босса: движение в арене, бой инструментом, выход по E у портала
    if (ix || iy) {
      const l = Math.hypot(ix, iy);
      realmPlayer.x += (ix / l) * sp * dt;
      realmPlayer.y += (iy / l) * sp * dt;
      player.dir = ix !== 0 ? Math.sign(ix) : player.dir;
      player.anim += dt * 10;
    }
    realmPlayer.x = Math.max(40, Math.min(BOSS_REALM.w - 40, realmPlayer.x));
    realmPlayer.y = Math.max(60, Math.min(BOSS_REALM.h - 40, realmPlayer.y));
    if (keys['e'] && Math.hypot(realmPlayer.x - BOSS_REALM.exit.x, realmPlayer.y - BOSS_REALM.exit.y) < 80) {
      exitBossRealm();
      keys['e'] = false;
    }
  } else if (ix || iy) {
    const l = Math.hypot(ix, iy);
    player.x += (ix / l) * sp * dt;
    player.y += (iy / l) * sp * dt;
    player.dir = ix !== 0 ? Math.sign(ix) : player.dir;
    player.anim += dt * 10;
  }
  if (!spaceMode && !bossRealm) {
    player.x = Math.max(10, Math.min(WORLD.w - 10, player.x));
    player.y = Math.max(10, Math.min(WORLD.h - 10, player.y));
  }

  // бафы
  for (const k of Object.keys(state.buffs)) {
    const b = state.buffs[k];
    b.t -= dt;
    if (b.t <= 0) delete state.buffs[k];
  }

  // сбор
  state.cdTimer -= dt;
  const gathering = (keys[' '] || mouse.down || touchGather || macro) && !spaceMode;
  if (gathering && state.cdTimer <= 0) {
    state.cdTimer = getTool().cd;
    toolHit();
  }

  // конвертация
  // [IC] for (const id in state.ic) state.ic[id] = Math.max(0, state.ic[id] - dt);
  const dHive = Math.hypot(player.x - HIVE.x, player.y - HIVE.y);
  if (!spaceMode && !bossRealm && dHive < 80 && state.pollen > 0 && keys['e']) {
    const converted = Math.floor(state.pollen * honeyPerPollen());
    addHoney(converted);
    state.pollen = 0;
    msg('Конвертировано: +' + fmt(converted) + ' мёда' + (honeyPerPollen() > 1 ? ' (×' + honeyPerPollen().toFixed(2) + ')' : ''));
    spawnParticles(HIVE.x, HIVE.y - 20, '#ffb84d', 12);
    keys['e'] = false;
  }
  /* [IC]
  if (keys['e'] && dHive >= 80) {
    const conv = INSTANT_CONVERTERS.find(c => Math.hypot(player.x - c.x, player.y - c.y) < 70);
    if (conv && useInstantConverter(conv)) keys['e'] = false;
  }
  */

  // магазины на карте — открыть по E рядом с палаткой
  if (!spaceMode && !bossRealm && keys['e'] && !pendingAmulet) {
    const shop = MAP_SHOPS.find(s => Math.hypot(player.x - s.x, player.y - s.y) < 90);
    if (shop) {
      togglePanel('shop-panel', shop.tab);
      msg(shop.name + ': ' + shop.sub + ' — добро пожаловать!');
      keys['e'] = false;
    }
  }

  // Блендер — крафт по E
  if (!spaceMode && !bossRealm && keys['e'] && Math.hypot(player.x - BLENDER.x, player.y - BLENDER.y) < 90) {
    togglePanel('shop-panel', 'blender');
    keys['e'] = false;
  }

  // Полярный медведь — разговор по E
  const dBear = Math.hypot(player.x - POLAR_BEAR.x, player.y - POLAR_BEAR.y);
  if (!spaceMode && !bossRealm && dBear < 90 && keys['e']) {
    togglePanel('quests-panel');
    msg('Полярный медведь: ' + (state.polarQuest
      ? '«' + state.polarQuest.name + '» — ' + fmt(Math.min(state.stats[state.polarQuest.key] || 0, state.polarQuest.need)) + '/' + fmt(state.polarQuest.need)
      : 'Приходи ещё — задания бесконечны!'));
    keys['e'] = false;
  }

  // пчёлы
  for (const bee of state.bees) updateBee(bee, dt);

  // мобы
  for (const m of mobs) updateMob(m, dt);

  // босс
  updateBoss(dt);

  // порталы в космос и логово жука (E рядом)
  if (!spaceMode && !bossRealm && keys['e']) {
    if (Math.hypot(player.x - MOON_GEN.x, player.y - MOON_GEN.y) < 80) { enterSpace('moon'); keys['e'] = false; }
    else if (Math.hypot(player.x - STAR_ALTAR.x, player.y - STAR_ALTAR.y) < 80) { enterSpace('star'); keys['e'] = false; }
    else if (Math.hypot(player.x - KING_BEETLE.x, player.y - KING_BEETLE.y) < 90) { enterBossRealm(); keys['e'] = false; }
  }

  // цветочный реген
  for (const fl of flowers) {
    fl.sway += dt * 2;
    if (fl.pollen < fl.max) fl.pollen = Math.min(fl.max, fl.pollen + fl.regen * dt);
  }

  // поливалки
  updateSprinklers(dt);

  // пузыри
  for (let i = bubbles.length - 1; i >= 0; i--) {
    const b = bubbles[i];
    b.ttl -= dt;
    b.t += dt;
    const dxp = player.x - b.x, dyp = player.y - b.y;
    if (dxp * dxp + dyp * dyp < 45 * 45) {
      popBubble(b);
      bubbles.splice(i, 1);
      continue;
    }
    if (b.ttl <= 0) bubbles.splice(i, 1);
  }

  // мишени Точной пчелы
  updateTargets(dt);

  // лягушки Головастика
  updateFrogs(dt);

  // шарики Пловчихи
  updateBalloons(dt);

  // метки (пыльцевые и медовые зоны)
  updateMarks(dt);

  // пуховые бомбочки, дымка, триангуляция
  updateFuzzBombs(dt);
  updateHazes(dt);
  updateTriangles(dt);

  // токены
  for (let i = tokens.length - 1; i >= 0; i--) {
    const tk = tokens[i];
    tk.ttl -= dt;
    tk.t += dt;
    if (tk.pull) {
      const dx = player.x - tk.x, dy = player.y - tk.y;
      const d = Math.hypot(dx, dy) || 1;
      tk.x += (dx / d) * 600 * dt;
      tk.y += (dy / d) * 600 * dt;
    }
    const dx = player.x - tk.x, dy = player.y - tk.y;
    if (dx * dx + dy * dy < 34 * 34) {
      applyToken(tk);
      tokens.splice(i, 1);
      continue;
    }
    if (tk.ttl <= 0) tokens.splice(i, 1);
  }

  // частицы
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.ttl -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 200 * dt;
    if (p.ttl <= 0) particles.splice(i, 1);
  }

  for (let i = messages.length - 1; i >= 0; i--) {
    messages[i].ttl -= dt;
    if (messages[i].ttl <= 0) messages.splice(i, 1);
  }

  // камера
  camera.x += (player.x - 480 - camera.x) * Math.min(1, dt * 5);
  camera.y += (player.y - 300 - camera.y) * Math.min(1, dt * 5);
  camera.x = Math.max(0, Math.min(WORLD.w - viewW, camera.x));
  camera.y = Math.max(0, Math.min(WORLD.h - viewH, camera.y));

  // автосейв
  saveTimer += dt;
  if (saveTimer > 5) { saveTimer = 0; saveGame(); }
}

