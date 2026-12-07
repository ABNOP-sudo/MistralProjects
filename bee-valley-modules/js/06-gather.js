// Bee Valley — сбор инструментом и токены способностей
// ---------------- Сбор инструментом ----------------
function toolHit() {
  const tool = getTool();
  let crit = Math.random() < (0.05 + 0.1 * buffStacks('focus') + 0.07 * buffStacks('precise_mark') + amuletStat('crit') / 100 + guardCrit() / 100);
  const superCrit = crit && Math.random() < 0.02 * buffStacks('precision');
  const critMult = 5 * (1 + guardCritPower() / 100);
  let hits = 0;
  const r = tool.radius;
  for (const fl of flowers) {
    const dx = fl.x - player.x, dy = fl.y - player.y;
    if (dx * dx + dy * dy > r * r) continue;
    if (fl.pollen <= 0) continue;
    const f = FIELDS.find(ff => ff.id === fl.field);
    if (!state.fields[f.id]) continue;
    let amount = tool.rate * flowerBoost(fl.color) * (1 + 0.01 * buffStacks('balloon_aura')) * (1 + 0.5 * pollenMarkStacks()) * amuletMult('pollen') * guardPollenMult(fl.color) * itemPollenMult(fl.color);
    if (superCrit) amount *= critMult * 2;
    else if (crit) amount *= critMult;
    const got = addPollen(Math.min(amount, fl.pollen), fl.color, fl.x, fl.y);
    fl.pollen -= got;
    hits++;
    if (hits >= 12) break;
  }
  if (superCrit && hits > 0) spawnParticles(player.x, player.y - 20, '#c86bff', 10);
  else if (crit && hits > 0) spawnParticles(player.x, player.y - 20, '#9ff0c4', 6);

  // фрукты: маленький шанс при копании родного поля фрукта
  if (hits > 0) {
    const pf = playerField();
    if (pf) {
      const fruit = Object.values(FRUITS).find(fr => fr.field === pf.id);
      if (fruit && Math.random() < FRUIT_DROP_CHANCE) giveFruit(fruit.id);
    }
  }

  // урон мобам (пассивка Точной пчелы «Снайпер»: урон ×2; атака пчёл с наплечников +20% за единицу)
  const sniper = state.bees.some(b => b.id === 'precise');
  const atkMult = 1 + beeAtkBonus() * 0.2;
  for (const m of mobs) {
    if (m.dead) continue;
    const dx = m.x - player.x, dy = m.y - player.y;
    if (dx * dx + dy * dy < (r + 10) * (r + 10)) {
      m.hp -= (tool.rate * 2 + 2) * atkMult * (sniper ? 2 : 1);
      m.hitFlash = 0.15;
      if (m.hp <= 0) killMob(m);
    }
  }

  // урон Королевскому жуку — только в его реалме, по координатам реалма
  if (bossRealm && boss && !boss.dead) {
    const bx = bossRealm ? realmPlayer.x : player.x;
    const by = bossRealm ? realmPlayer.y : player.y;
    const dx = boss.x - bx, dy = boss.y - by;
    if (dx * dx + dy * dy < (r + 16) * (r + 16)) {
      boss.hp -= (tool.rate * 2 + 2) * atkMult * (sniper ? 2 : 1);
      boss.hitFlash = 0.15;
      if (boss.hp <= 0) killBoss();
    }
  }
}

function killMob(m) {
  const k = MOB_KINDS[m.kind];
  m.dead = true;
  m.respawn = 45 + Math.random() * 30;
  addHoney(k.reward);
  spawnParticles(m.x, m.y, k.color, 12);
  msg(k.name + ' побеждён! +' + fmt(k.reward) + ' мёда');
  state.stats.mobsSlain++;
  if (Math.random() < FRUIT_MOB_CHANCE) {
    const pool = Object.keys(FRUITS);
    giveFruit(pool[Math.floor(Math.random() * pool.length)]);
  }
  if (Math.random() < k.egg) {
    state.eggs.basic = (state.eggs.basic || 0) + 1;
    msg('Моб оставил Обычное яйцо! Откройте его в магазине');
  }
}

// ---------------- Токены ----------------
function spawnToken(type, x, y, ttl, src, gifted) {
  tokens.push({ type, x, y, ttl: ttl || 25, t: 0, src: src || null, gifted: !!gifted });
}

function applyToken(tk) {
  const def = TOKENS[tk.type];
  const S = state;
  switch (tk.type) {
    case 'haste': addBuff('haste'); break;
    case 'focus': addBuff('focus'); break;
    case 'pollen': addPollen(60 + S.stats.pollenTotal * 0.0002, 'white', tk.x, tk.y); break;
    case 'pollen_big': addPollen(300 + S.stats.pollenTotal * 0.0008, 'white', tk.x, tk.y); break;
    case 'honey': { const h = (100 + S.stats.honeyEarned * 0.0002) * (1 + 0.01 * buffStacks('balloon_aura')); addHoney(h); spawnParticles(tk.x, tk.y, '#ffb84d', 8); break; }
    case 'gift': { const h = 200 + S.stats.honeyEarned * 0.0004; addHoney(h); addBuff('love'); spawnParticles(tk.x, tk.y, '#ff9ecb', 10); break; }
    case 'red_boost': addBuff('red_boost'); break;
    case 'blue_boost': addBuff('blue_boost'); break;
    case 'white_boost': addBuff('white_boost'); break;
    case 'bomb': bomb(tk.x, tk.y, 130, null); break;
    case 'big_bomb': bomb(tk.x, tk.y, 190, null); break;
    case 'red_bomb': bomb(tk.x, tk.y, 170, 'red'); break;
    case 'blue_bomb': bomb(tk.x, tk.y, 170, 'blue'); break;
    case 'link': {
      for (const other of tokens) {
        if (other !== tk) { other.pull = { x: player.x, y: player.y }; }
      }
      break;
    }
    case 'melody': addBuff('melody'); break;
    case 'love': addBuff('love'); break;
    case 'rage': addBuff('rage'); break;
    case 'target_practice': {
      const pf = playerField();
      const cx = pf ? pf.x + FW(pf) / 2 : player.x;
      const cy = pf ? pf.y + FH(pf) / 2 : player.y;
      const rw = pf ? FW(pf) / 2 - 40 : 220;
      const rh = pf ? FH(pf) / 2 - 30 : 150;
      targets = [];
      for (let i = 0; i < 3; i++) {
        targets.push({ x: cx + (Math.random() * 2 - 1) * rw, y: cy + (Math.random() * 2 - 1) * rh, t: 0, ttl: 12, hit: false, far: false });
      }
      let far = targets[0], fd = -1;
      for (const m of targets) {
        const d = Math.hypot(m.x - player.x, m.y - player.y);
        if (d > fd) { fd = d; far = m; }
      }
      far.far = true;
      break;
    }
    case 'summon_frog': {
      const giftedChance = tk.gifted ? 0.3 : 0.1;
      frogs.push({ x: tk.x, y: tk.y, t: 0, ttl: 20, hopT: 0, hopDur: 1.6, fx: tk.x, fy: tk.y, tx: tk.x, ty: tk.y, gifted: Math.random() < giftedChance, tongue: 0, tongueTarget: null, actT: 0 });
      break;
    }
    case 'pollen_mark':
    case 'honey_mark': {
      const plus = tk.src === 'carpenter' || tk.src === 'vector';
      const pf = playerField();
      let mx = tk.x, my = tk.y;
      if (pf) {
        mx = Math.max(pf.x + 30, Math.min(pf.x + FW(pf) - 30, player.x + (Math.random() * 2 - 1) * 200));
        my = Math.max(pf.y + 30, Math.min(pf.y + FH(pf) - 30, player.y + (Math.random() * 2 - 1) * 150));
      }
      marks.push({ kind: tk.type === 'pollen_mark' ? 'pollen' : 'honey', x: mx, y: my, r: plus ? 110 : 80, t: 0, ttl: plus ? 8 : 7 });
      break;
    }
    case 'mark_surge': {
      let total = 0;
      for (const m of marks) {
        m.ttl += 1;
        for (const fl of flowers) {
          const dx = fl.x - m.x, dy = fl.y - m.y;
          if (dx * dx + dy * dy > m.r * m.r) continue;
          const f = FIELDS.find(ff => ff.id === fl.field);
          if (!state.fields[f.id]) continue;
          if (fl.pollen <= 0) continue;
          const amount = 7 * flowerBoost(fl.color);
          const got = addPollen(Math.min(amount, fl.pollen), fl.color, fl.x, fl.y);
          fl.pollen -= got;
          total += got;
        }
      }
      spawnParticles(tk.x, tk.y, '#c86bff', 12);
      if (total > 0) msg('Волна меток: +' + fmt(total) + ' пыльцы, метки продлены');
      break;
    }
    case 'fuzz_bombs': {
      const n = 2;
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2;
        fuzzBombs.push({
          x: tk.x + Math.cos(a) * 30, y: tk.y + Math.sin(a) * 30,
          vx: Math.cos(a) * 60, vy: Math.sin(a) * 60,
          t: 0, ttl: 8, phase: Math.random() * 10,
        });
      }
      break;
    }
    case 'pollen_haze': {
      const pf = playerField();
      hazes.push({ x: pf ? pf.x + FW(pf) / 2 : player.x, y: pf ? pf.y + FH(pf) / 2 : player.y, r: 160, t: 0, ttl: 30, tick: 0 });
      break;
    }
    case 'triangulate': {
      const bee = state.bees.find(b2 => b2.id === tk.src) || state.bees[0];
      if (bee) {
        triangles.push({
          x1: tk.x, y1: tk.y,
          x2: player.x, y2: player.y,
          x3: bee.x, y3: bee.y,
          t: 0, ttl: 3,
        });
      }
      break;
    }
    case 'inflate_balloons': {
      const gold = Math.random() < (tk.gifted ? 0.25 : 0.05);
      const cap = getBag().cap * (gold ? 0.75 : 0.5);
      balloons.push({ x: tk.x, y: tk.y, t: 0, ttl: 30, cap, pollen: 0, gatherT: 0, auraT: 0, state: 'float', gold });
      if (gold) msg('Пловчиха надула ЗОЛОТОЙ шарик!');
      break;
    }
  }
  const stk = state.buffs[tk.type];
  msg('Токен: ' + def.name + (stk && stk.s > 1 ? ' ×' + stk.s : ''));
  spawnParticles(tk.x, tk.y, def.color, 8);
}

function bomb(cx, cy, radius, colorFilter) {
  for (const fl of flowers) {
    const dx = fl.x - cx, dy = fl.y - cy;
    if (dx * dx + dy * dy > radius * radius) continue;
    if (fl.pollen <= 0) continue;
    const f = FIELDS.find(ff => ff.id === fl.field);
    if (!state.fields[f.id]) continue;
    if (colorFilter && fl.color !== colorFilter) continue;
    let amount = Math.max(1, Math.floor(fl.pollen * 0.5)) * flowerBoost(fl.color) * guardBombMult(colorFilter) * itemPollenMult(colorFilter);
    amount *= 1 + 0.1 * buffStacks('bomb_combo');
    const got = addPollen(Math.min(amount, fl.pollen), fl.color, fl.x, fl.y);
    fl.pollen -= got;
  }
  spawnParticles(cx, cy, colorFilter === 'red' ? '#ff5c5c' : colorFilter === 'blue' ? '#5ca8ff' : '#ff9d5c', 16);
}

