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
function getBag()  { const b = BAGS.find(b => b.id === state.bag); return Object.assign({}, b, { cap: Math.round(b.cap * amuletMult('capacity')) }); }
function getBoots(){ return BOOTS.find(b => b.id === state.boots); }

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

