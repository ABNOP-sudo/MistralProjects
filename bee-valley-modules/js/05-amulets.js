// Bee Valley — амулеты: статы, эффекты
// ---------------- Амулеты: эффекты ----------------
// сумма статов по всем надетым амулетам (по одному каждого типа)
function amuletStat(key) {
  let v = 0;
  for (const kind of Object.keys(AMULET_KINDS)) {
    const a = state.amulets[kind];
    if (a && a.stats && a.stats[key]) v += a.stats[key];
  }
  return v;
}

function amuletMult(key) { return 1 + amuletStat(key) / 100; }

function amuletName(a) {
  if (!a) return null;
  const k = AMULET_KINDS[a.kind];
  if (!a.tier) return k.name;
  return AMULET_TIERS.find(t => t.id === a.tier).name + ' ' + k.name.toLowerCase();
}

// цвет амулета: у Звёздного — цвет тира, у Лунного и Жучего тиров нет
function amuletColor(a) {
  if (a.kind === 'beetle') return '#7a3fb0';
  const t = AMULET_TIERS.find(x => x.id === a.tier);
  return t ? t.color : '#cfd8ea';
}

function amuletStatsText(a) {
  return Object.keys(a.stats).map(k => AMULET_STATS[k].name + ' +' + a.stats[k] + '%').join(', ');
}

function rollAmulet(kind, tierId) {
  const pool = Object.keys(AMULET_STATS);
  let count, min, max;
  if (kind === 'beetle') {
    const kills = Math.min(state.beetleKills || 0, 100);
    count = 3;
    min = 15 + Math.floor(kills / 4);
    max = 25 + Math.floor(kills / 2);
  } else if (kind === 'moon') {
    count = 3; min = 10; max = 20;
  } else {
    const t = AMULET_TIERS.find(x => x.id === tierId);
    count = t.stats; min = t.min; max = t.max;
  }
  const stats = {};
  let guard = 0;
  while (Object.keys(stats).length < count && guard++ < 100) {
    const k = pool[Math.floor(Math.random() * pool.length)];
    stats[k] = min + Math.floor(Math.random() * (max - min + 1));
  }
  return { kind, tier: kind === 'star' ? tierId : null, stats };
}

function icPercent() {
  // [IC] общая мгновенная конвертация временно отключена
  return 0;
  /*
  let ic = HATS.find(h => h.id === state.hat).ic || 0;
  if (state.bees.some(b => b.id === 'photon' && b.gifted)) ic += 0.05;
  return Math.min(ic, 0.9);
  */
}

function countGifted(id) {
  return state.bees.filter(b => b.id === id && b.gifted).length;
}

// мгновенная красная конвертация (как в оригинале: Маска демона +20%, Gifted Багровая +15% за пчелу)
function icRed() {
  return Math.min(0.9, (HATS.find(h => h.id === state.hat).icRed || 0) + 0.15 * countGifted('crimson'));
}

// мгновенная синяя конвертация (Алмазная маска +15%, Gifted Кобальтовая +15% за пчелу)
function icBlue() {
  return Math.min(0.9, (HATS.find(h => h.id === state.hat).icBlue || 0) + 0.15 * countGifted('cobalt'));
}

// мёд за пыльцу (Honey Per Pollen): Gifted Медовая пчела +25% за пчелу, Энзимы ×1.25
function honeyPerPollen() {
  return (1 + 0.25 * countGifted('honey')) * amuletMult('honey') * enzymeHoneyMult();
}

function addPollen(amount, color, x, y) {
  let rest = amount;
  let instant = 0;
  const ic = color === 'red' ? icRed() : color === 'blue' ? icBlue() : icPercent();
  if (ic > 0 && rest > 0) {
    instant = rest * ic;
    rest -= instant;
  }
  const cap = getBag().cap;
  const space = cap - state.pollen;
  const gain = Math.min(rest, space);
  if (instant > 0) {
    addHoney(instant * honeyPerPollen());
    if (x !== undefined) spawnParticles(x, y, '#ffb84d', 2);
  }
  if (gain <= 0) {
    if (instant <= 0 && Math.random() < 0.02) msg('Сумка полна! Идите к улью (E) — конвертировать пыльцу');
    return instant;
  }
  state.pollen += gain;
  const total = instant + gain;
  state.stats.pollenTotal += total;
  if (color === 'red') state.stats.pollenRed += total;
  else if (color === 'blue') state.stats.pollenBlue += total;
  else state.stats.pollenWhite += total;
  if (x !== undefined) spawnParticles(x, y, color === 'red' ? '#ff8a8a' : color === 'blue' ? '#8ac6ff' : '#fff6c9', 3);
  return total;
}

function addHoney(n) {
  state.honey += n;
  state.stats.honeyEarned += n;
}

function spawnParticles(x, y, color, n) {
  for (let i = 0; i < n; i++) {
    particles.push({
      x, y,
      vx: (Math.random() - 0.5) * 120,
      vy: (Math.random() - 0.5) * 120 - 40,
      ttl: 0.5 + Math.random() * 0.4,
      color,
    });
  }
}

