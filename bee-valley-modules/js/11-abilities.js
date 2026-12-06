// Bee Valley — способности: Точняк, лягушка, метки, Пушистая, Вектор, Пловчиха
// ---------------- Мишани Точной пчелы и лягушка Головастика ----------------

function updateTargets(dt) {
  const hasGiftedPrecise = state.bees.some(b => b.id === 'precise' && b.gifted);
  for (let i = targets.length - 1; i >= 0; i--) {
    const m = targets[i];
    m.t += dt;
    if (!m.hit && Math.hypot(player.x - m.x, player.y - m.y) < 28) {
      m.hit = true;
      let n = 0;
      for (const fl of flowers) {
        if (n >= 29) break;
        const dx = fl.x - m.x, dy = fl.y - m.y;
        if (dx * dx + dy * dy > 110 * 110) continue;
        const f = FIELDS.find(ff => ff.id === fl.field);
        if (!state.fields[f.id]) continue;
        if (fl.pollen <= 0) continue;
        n++;
        const amount = Math.max(1, Math.floor(fl.pollen * 0.5)) * flowerBoost(fl.color);
        const got = addPollen(Math.min(amount, fl.pollen), fl.color, fl.x, fl.y);
        fl.pollen -= got;
      }
      spawnParticles(m.x, m.y, '#c86bff', 10);
      spawnToken('focus', m.x, m.y);
      const allHit = targets.every(t2 => t2.hit);
      if (allHit) {
        addBuff('precision');
        msg('Точность! Все мишени поражены ×' + buffStacks('precision'));
      } else if (m.far && hasGiftedPrecise) {
        addBuff('precise_mark');
        msg('Точная метка ×' + buffStacks('precise_mark') + ' (+7% к шансу крита)');
      }
      continue;
    }
    if (m.t >= m.ttl) {
      if (!m.hit) spawnToken('red_boost', m.x, m.y);
      targets.splice(i, 1);
    }
  }
}

function updateFrogs(dt) {
  for (let i = frogs.length - 1; i >= 0; i--) {
    const f = frogs[i];
    f.t += dt;
    f.ttl -= dt;
    f.tongue = Math.max(0, f.tongue - dt);
    if (f.ttl <= 0) { frogs.splice(i, 1); continue; }

    f.hopT += dt;
    if (f.hopT >= f.hopDur) {
      f.hopT = 0;
      f.fx = f.tx; f.fy = f.ty;
      f.tx = f.x; f.ty = f.y;
      const pf = playerField();
      const pool = pf ? flowers.filter(fl => fl.field === pf.id) : flowers;
      if (pool.length && Math.random() < 0.5) {
        const fl = pool[Math.floor(Math.random() * pool.length)];
        f.tx = fl.x; f.ty = fl.y;
      } else {
        f.tx = f.x + (Math.random() * 2 - 1) * 120;
        f.ty = f.y + (Math.random() * 2 - 1) * 90;
      }
      const chance = f.gifted ? 0.35 : 0.25;
      if (Math.random() < chance) bubbles.push({ x: f.tx, y: f.ty, ttl: 8, t: 0 });
    }
    const k = Math.min(1, f.hopT / f.hopDur);
    f.x = f.fx + (f.tx - f.fx) * k;
    f.y = f.fy + (f.ty - f.fy) * k;

    f.actT -= dt;
    if (f.actT <= 0) {
      f.actT = 2.0;
      let best = null, bd = 100 * 100;
      for (const tk of tokens) {
        const d = (tk.x - f.x) * (tk.x - f.x) + (tk.y - f.y) * (tk.y - f.y);
        if (d < bd) { bd = d; best = tk; }
      }
      if (best) {
        f.tongue = 0.35;
        f.tongueTarget = { x: best.x, y: best.y };
        tokens.splice(tokens.indexOf(best), 1);
        applyToken(best);
      } else {
        for (const m of mobs) {
          if (m.dead) continue;
          const dx = m.x - f.x, dy = m.y - f.y;
          if (dx * dx + dy * dy < 90 * 90) {
            m.hp -= f.gifted ? 18 : 12;
            m.hitFlash = 0.15;
            f.tongue = 0.35;
            f.tongueTarget = { x: m.x, y: m.y };
            if (m.hp <= 0) killMob(m);
            break;
          }
        }
      }
    }
  }
}

// ---------------- Метки (пыльцевая и медовая) ----------------

function pollenMarkStacks() {
  let n = 0;
  for (const m of marks) {
    if (m.kind !== 'pollen') continue;
    if (Math.hypot(player.x - m.x, player.y - m.y) < m.r) n++;
  }
  return Math.min(3, n);
}

function honeyMarkStacks() {
  let n = 0;
  for (const m of marks) {
    if (m.kind !== 'honey') continue;
    if (Math.hypot(player.x - m.x, player.y - m.y) < m.r) n++;
  }
  return Math.min(3, n);
}

function updateMarks(dt) {
  for (let i = marks.length - 1; i >= 0; i--) {
    marks[i].ttl -= dt;
    marks[i].t += dt;
    if (marks[i].ttl <= 0) marks.splice(i, 1);
  }

  // стоя в медовой метке: 2 ссылки конвертации за стак (до 6) —
  // пчёлы улетают к улью и конвертируют пыльцу из сумки прямо в поле
  const hs = honeyMarkStacks();
  const links = Math.min(6, 2 * hs);
  if (links > 0 && state.pollen > 0 && state.bees.length > 0) {
    markLinkTimer -= dt;
    if (markLinkTimer <= 0) {
      markLinkTimer = 0.8;
      let linked = 0;
      for (const b of state.bees) if (b.state === 'link') linked++;
      let guard = 0;
      while (linked < links && guard++ < 24) {
        const bee = state.bees[markLinkIdx++ % state.bees.length];
        if (!bee) break;
        if (bee.state === 'gather' || bee.state === 'idle') { bee.state = 'link'; bee.target = null; bee.linkT = 1.2 + Math.random() * 0.6; linked++; }
      }
    }
  }
}

// ---------------- Пушистая пчела: пуховые бомбочки, дымка, Fuzzy Coat ----------------

function pollinateFlowers(x, y, count) {
  let n = 0;
  for (const fl of flowers) {
    if (n >= count) break;
    const dx = fl.x - x, dy = fl.y - y;
    if (dx * dx + dy * dy > 120 * 120) continue;
    if (fl.pollen >= fl.max) continue;
    fl.pollen = fl.max;
    n++;
    spawnParticles(fl.x, fl.y, '#fff6c9', 3);
  }
  return n;
}

function updateFuzzBombs(dt) {
  for (let i = fuzzBombs.length - 1; i >= 0; i--) {
    const b = fuzzBombs[i];
    b.t += dt;
    b.ttl -= dt;
    if (b.ttl <= 0) { fuzzBombs.splice(i, 1); continue; }
    // кружение: бомбочки плавно заворачивают к игроку, как в оригинале
    b.phase += dt * 3;
    const desired = Math.atan2(player.y - b.y, player.x - b.x) + Math.sin(b.phase) * 0.6;
    let a = Math.atan2(b.vy, b.vx);
    let diff = desired - a;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    a += Math.max(-3 * dt, Math.min(3 * dt, diff));
    const sp = Math.hypot(b.vx, b.vy);
    b.vx = Math.cos(a) * sp;
    b.vy = Math.sin(a) * sp;
    b.x += b.vx * dt;
    b.y += b.vy * dt;

    // пуховая бомбочка лопает пузыри
    for (let j = bubbles.length - 1; j >= 0; j--) {
      const bub = bubbles[j];
      if (Math.hypot(bub.x - b.x, bub.y - b.y) < 40) {
        popBubble(bub);
        bubbles.splice(j, 1);
      }
    }

    // касание игрока: сбор с 29 цветков + поллинация + Bomb Combo
    if (Math.hypot(player.x - b.x, player.y - b.y) < 26) {
      const combo = 1 + 0.1 * buffStacks('bomb_combo');
      let n = 0;
      for (const fl of flowers) {
        if (n >= 29) break;
        const dx = fl.x - b.x, dy = fl.y - b.y;
        if (dx * dx + dy * dy > 110 * 110) continue;
        const f = FIELDS.find(ff => ff.id === fl.field);
        if (!state.fields[f.id]) continue;
        if (fl.pollen <= 0) { continue; }
        n++;
        const amount = Math.max(1, Math.floor(fl.pollen * 0.5)) * flowerBoost(fl.color) * combo;
        const got = addPollen(Math.min(amount, fl.pollen), fl.color, fl.x, fl.y);
        fl.pollen -= got;
      }
      pollinateFlowers(b.x, b.y, 5);
      addBuff('bomb_combo');
      spawnParticles(b.x, b.y, '#f4f4f4', 10);
      msg('Пуховая бомбочка! Сбор + поллинация, Bomb Combo ×' + buffStacks('bomb_combo'));
      fuzzBombs.splice(i, 1);
    }
  }
}

function updateHazes(dt) {
  for (let i = hazes.length - 1; i >= 0; i--) {
    const h = hazes[i];
    h.t += dt;
    h.ttl -= dt;
    if (h.ttl <= 0) { hazes.splice(i, 1); continue; }
    h.tick -= dt;
    if (h.tick <= 0) {
      h.tick = 1;
      // дымка опыляет до 30 случайных цветков в радиусе
      const inHaze = flowers.filter(fl => {
        const dx = fl.x - h.x, dy = fl.y - h.y;
        return dx * dx + dy * dy <= h.r * h.r && fl.pollen < fl.max;
      });
      for (let k = 0; k < 30 && inHaze.length > 0; k++) {
        const fl = inHaze.splice(Math.floor(Math.random() * inHaze.length), 1)[0];
        fl.pollen = fl.max;
      }
      // бомбовые токены внутри дымки срабатывают автоматически
      for (let j = tokens.length - 1; j >= 0; j--) {
        const tk = tokens[j];
        if (tk.type !== 'bomb' && tk.type !== 'big_bomb' && tk.type !== 'red_bomb' && tk.type !== 'blue_bomb') continue;
        const dx = tk.x - h.x, dy = tk.y - h.y;
        if (dx * dx + dy * dy > h.r * h.r) continue;
        applyToken(tk);
        tokens.splice(j, 1);
      }
    }
  }
}

// ---------------- Вектор: триангуляция ----------------

function pointInTriangle(px, py, t) {
  const s1 = (t.x2 - t.x1) * (py - t.y1) - (t.y2 - t.y1) * (px - t.x1);
  const s2 = (t.x3 - t.x2) * (py - t.y2) - (t.y3 - t.y2) * (px - t.x2);
  const s3 = (t.x1 - t.x3) * (py - t.y3) - (t.y1 - t.y3) * (px - t.x3);
  const neg = (s1 < 0) || (s2 < 0) || (s3 < 0);
  const pos = (s1 > 0) || (s2 > 0) || (s3 > 0);
  return !(neg && pos);
}

function updateTriangles(dt) {
  for (let i = triangles.length - 1; i >= 0; i--) {
    const t = triangles[i];
    t.t += dt;
    if (t.t < t.ttl) continue;
    triangles.splice(i, 1);

    // собираем токены внутри треугольника
    for (let j = tokens.length - 1; j >= 0; j--) {
      const tk = tokens[j];
      if (pointInTriangle(tk.x, tk.y, t)) {
        applyToken(tk);
        tokens.splice(j, 1);
      }
    }

    // метки внутри усиливают сбор: +50% за метку; пыльцевая — ×2 белому; медовая — 50% мгновенной конвертации
    const marksIn = marks.filter(m => pointInTriangle(m.x, m.y, t));
    const markMult = 1 + 0.5 * marksIn.length;
    const hasPollenMark = marksIn.some(m => m.kind === 'pollen');
    const hasHoneyMark = marksIn.some(m => m.kind === 'honey');

    let total = 0, instant = 0;
    for (const fl of flowers) {
      if (fl.pollen <= 0) continue;
      if (!pointInTriangle(fl.x, fl.y, t)) continue;
      const f = FIELDS.find(ff => ff.id === fl.field);
      if (!state.fields[f.id]) continue;
      let amount = 10 * flowerBoost(fl.color) * markMult;
      if (hasPollenMark && fl.color === 'white') amount *= 2;
      const got = Math.min(amount, fl.pollen);
      fl.pollen -= got;
      if (hasHoneyMark) {
        const half = got * 0.5;
        addHoney(half * honeyPerPollen());
        instant += half;
        total += got - half;
        state.pollen = Math.min(getBag().cap, state.pollen + (got - half));
      } else {
        total += got;
        state.pollen = Math.min(getBag().cap, state.pollen + got);
      }
      spawnParticles(fl.x, fl.y, '#c8b4ff', 2);
    }
    state.stats.pollenTotal += total + instant;
    if (total + instant > 0) {
      msg('Триангуляция: +' + fmt(total) + ' пыльцы' + (instant > 0 ? ' (+' + fmt(instant) + ' мёда мгновенно)' : '') + (marksIn.length ? ' · метки ×' + marksIn.length : ''));
      spawnParticles((t.x1 + t.x2 + t.x3) / 3, (t.y1 + t.y2 + t.y3) / 3, '#c8b4ff', 14);
    }
  }
}

// ---------------- Шарики Пловчихи ----------------

function updateBalloons(dt) {
  for (let i = balloons.length - 1; i >= 0; i--) {
    const b = balloons[i];
    b.t += dt;
    if (b.state === 'float') {
      b.ttl -= dt;
      if (b.ttl <= 0) { b.state = 'return'; continue; }

      // плавное покачивание и дрейф над полем
      b.x += Math.sin(b.t * 0.7) * 14 * dt;
      b.y += Math.cos(b.t * 0.9) * 10 * dt;

      // сбор пыльцы с цветов под шариком — пыльца идёт в шар, а не в сумку
      b.gatherT -= dt;
      if (b.gatherT <= 0) {
        b.gatherT = 0.5;
        let n = 0;
        for (const fl of flowers) {
          if (n >= 12) break;
          const dx = fl.x - b.x, dy = fl.y - b.y;
          if (dx * dx + dy * dy > 90 * 90) continue;
          const f = FIELDS.find(ff => ff.id === fl.field);
          if (!state.fields[f.id]) continue;
          if (fl.pollen <= 0) continue;
          n++;
          let amount = 5 * flowerBoost(fl.color);
          if (fl.color === 'blue') amount *= 1.2;
          const got = Math.min(amount, fl.pollen, b.cap - b.pollen);
          fl.pollen -= got;
          b.pollen += got;
          spawnParticles(fl.x, fl.y, fl.color === 'red' ? '#ff8a8a' : fl.color === 'blue' ? '#8ac6ff' : '#fff6c9', 1);
        }
      }

      // аура шарика: стоя под ним игрок получает стаки (+1% пыльцы и +1% мёда с токенов за стак, до 10)
      b.auraT -= dt;
      if (b.auraT <= 0) {
        const d = Math.hypot(player.x - b.x, player.y - b.y);
        if (d < 60) {
          addBuff('balloon_aura');
          b.auraT = 0.6;
        }
      }

      if (b.pollen >= b.cap) { b.state = 'return'; msg(b.gold ? 'Золотой шар полон — летит в улей!' : 'Шар полон — летит в улей!'); }
    } else {
      // возврат в улей и конвертация
      const dx = HIVE.x - b.x, dy = HIVE.y - 30 - b.y;
      const d = Math.hypot(dx, dy);
      const sp = 240 * dt;
      if (d <= sp + 34) {
        // долетели (учитываем размер шага, чтобы не проскочить улей при большом dt)
        const honey = b.pollen * honeyPerPollen() * (b.gold ? 1.5 : 1);
        addHoney(honey);
        spawnParticles(HIVE.x, HIVE.y - 20, b.gold ? '#ffd94d' : '#8ac6ff', 12);
        msg((b.gold ? 'Золотой шар' : 'Шар') + ' конвертирован: +' + fmt(honey) + ' мёда');
        balloons.splice(i, 1);
        continue;
      }
      b.x += (dx / d) * sp;
      b.y += (dy / d) * sp;
    }
  }
}

function popBubble(b) {
  let n = 0;
  for (const fl of flowers) {
    if (n >= 29) break;
    const dx = fl.x - b.x, dy = fl.y - b.y;
    if (dx * dx + dy * dy > 150 * 150) continue;
    const f = FIELDS.find(ff => ff.id === fl.field);
    if (!state.fields[f.id]) continue;
    n++;
    addPollen(8 + state.stats.pollenTotal * 0.00002, fl.color, fl.x, fl.y);
    fl.pollen = fl.max;
  }
  spawnParticles(b.x, b.y, '#bfe8ff', 10);
  msg('Пузырь лопнул: цветы вокруг восстановлены!');
}

