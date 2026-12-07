// Bee Valley — помощники и бафы (стакающиеся)
// ---------------- Помощники ----------------

function playerField() {
  for (const f of FIELDS) {
    if (!state.fields[f.id]) continue;
    if (player.x >= f.x && player.x <= f.x + FW(f) && player.y >= f.y && player.y <= f.y + FH(f)) return f;
  }
  return null;
}

function getTool() { return TOOLS.find(t => t.id === state.tool); }
function getBag()  { const b = BAGS.find(b => b.id === state.bag); return Object.assign({}, b, { cap: Math.round(b.cap * amuletMult('capacity')) + guardsCap() }); }
function getBoots(){ return BOOTS.find(b => b.id === state.boots); }

// ---------------- Наплечники (два слота: левое и правое плечо) ----------------
function getGuard(side) { return GUARDS.find(g => g.id === (state.guards && state.guards[side])) || null; }

function guardsCap() { return (getGuard('left') ? getGuard('left').cap : 0) + (getGuard('right') ? getGuard('right').cap : 0); }

// +X% пыльцы своего цвета (белые/красные/синие наплечники)
function guardPollenMult(color) {
  let m = 1;
  for (const side of ['left', 'right']) {
    const g = getGuard(side);
    if (!g) continue;
    if (color === 'white' && g.white) m += g.white / 100;
    if (color === 'red' && g.red) m += g.red / 100;
    if (color === 'blue' && g.blue) m += g.blue / 100;
  }
  return m;
}

// пыльца с бомб: Bomber +15% (все), Багровый/Кобальтовый +20% своего цвета
function guardBombMult(color) {
  let m = 1;
  for (const side of ['left', 'right']) {
    const g = getGuard(side);
    if (!g) continue;
    if (g.bomb) m += g.bomb / 100;
    if (color === 'red' && g.bombRed) m += g.bombRed / 100;
    if (color === 'blue' && g.bombBlue) m += g.bombBlue / 100;
  }
  return m;
}

function guardCrit() { return ((getGuard('left') || {}).crit || 0) + ((getGuard('right') || {}).crit || 0); }
function guardCritPower() { return ((getGuard('left') || {}).critPower || 0) + ((getGuard('right') || {}).critPower || 0); }

// атака пчёл: обычная + красная + синяя (плечи складываются)
function beeAtkBonus() {
  let a = 0;
  for (const side of ['left', 'right']) {
    const g = getGuard(side);
    if (!g) continue;
    a += (g.atk || 0) + (g.atkRed || 0) + (g.atkBlue || 0);
  }
  return a;
}

function guardPlayerSpeed() {
  let m = 1;
  for (const side of ['left', 'right']) {
    const g = getGuard(side);
    if (g && g.pSpeed) m *= g.pSpeed;
  }
  return m;
}

function guardBeeSpeed() { return ((getGuard('left') || {}).beeSpeed || 0) + ((getGuard('right') || {}).beeSpeed || 0); }

// ---------------- Фрукты и предметы из блендера ----------------
function giveFruit(fruitId) {
  state.fruits[fruitId] = (state.fruits[fruitId] || 0) + 1;
  msg('+1 ' + FRUITS[fruitId].name);
}

// ×1.25 пыльцы своего цвета от Красного/Синего экстракта
function itemPollenMult(color) {
  if (color === 'red' && buffStacks('red_extract')) return 1.25;
  if (color === 'blue' && buffStacks('blue_extract')) return 1.25;
  return 1;
}

// Масло: ×1.2 к скорости игрока и пчёл
function oilSpeedMult() { return buffStacks('oil') ? 1.2 : 1; }

// Энзимы: ×1.25 к мёду за пыльцу
function enzymeHoneyMult() { return buffStacks('enzymes') ? 1.25 : 1; }

function msg(text) {
  messages.push({ text, ttl: 3.5 });
  if (messages.length > 5) messages.shift();
}

function fmt(n) {
  n = Math.floor(n);
  if (n >= 1e9) return (n / 1e9).toFixed(2) + 'B';
  if (n >= 1e6) return (n / 1e6).toFixed(2) + 'M';
  if (n >= 1e4) return (n / 1e3).toFixed(1) + 'K';
  return String(n);
}

// ---------------- Бафы (стакаются) ----------------
// повторный токен: +1 стак (до cap) и обновление длительности
const BUFFS = {
  haste:       { dur: 12, cap: 5 },
  focus:       { dur: 10, cap: 8 },
  red_boost:   { dur: 15, cap: 10 },
  blue_boost:  { dur: 15, cap: 10 },
  white_boost: { dur: 15, cap: 10 },
  melody:      { dur: 15, cap: 5 },
  love:        { dur: 20, cap: 10 },
  rage:        { dur: 15, cap: 6 },
  precision:   { dur: 60, cap: 10 },
  precise_mark:{ dur: 60, cap: 3 },
  balloon_aura:{ dur: 10, cap: 10 },
  bomb_combo:  { dur: 5, cap: 5 },
  // предметы из блендера — не стакаются (cap 1), повторное использование сбрасывает таймер
  oil:          { dur: 600, cap: 1 },
  red_extract:  { dur: 600, cap: 1 },
  blue_extract: { dur: 600, cap: 1 },
  enzymes:      { dur: 600, cap: 1 },
};

function addBuff(name) {
  const def = BUFFS[name];
  const b = state.buffs[name];
  if (b) {
    b.s = Math.min(def.cap, b.s + 1);
    b.t = def.dur;
  } else {
    state.buffs[name] = { t: def.dur, s: 1 };
  }
}

function buffStacks(name) {
  const b = state.buffs[name];
  return b ? b.s : 0;
}

function flowerBoost(color) {
  const s = buffStacks(color + '_boost');
  return s ? 1 + s : 1;
}

