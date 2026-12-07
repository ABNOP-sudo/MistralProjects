// Bee Valley — сохранения: 3 слота, экспорт/импорт
// ---------------- Сохранение (3 слота) ----------------
const SLOT_COUNT = 3;
const LEGACY_SAVE_KEY = 'beeValleySaveV1';
let activeSlot = 1;

function slotKey(n) { return 'beeValleySaveV1_slot' + n; }

function snapshotData() {
  return {
    honey: state.honey, pollen: state.pollen,
    tool: state.tool, bag: state.bag, boots: state.boots, hat: state.hat,
    hatsOwned: state.hatsOwned,
    guards: state.guards,
    eggs: state.eggs,
    bees: state.bees.map(b => ({ id: b.id, gifted: b.gifted })),
    fields: state.fields,
    sprinkler: state.sprinkler,
    placedSprinklers: state.placedSprinklers,
    // [IC] ic: state.ic,
    quest: state.quest,
    stats: state.stats,
    hiveSlots: state.hiveSlots,
    polarPower: state.polarPower,
    polarQuestsDone: state.polarQuestsDone,
    polarQuest: state.polarQuest,
    amulets: state.amulets,
    beetleKills: state.beetleKills,
    fruits: state.fruits,
    items: state.items,
    crafting: state.crafting,
    hatchEgg: state.hatchEgg,
  };
}

function describeSave(s) {
  const bees = s.bees || [];
  const gifted = bees.filter(b => b.gifted).length;
  const fields = Object.values(s.fields || {}).filter(Boolean).length;
  const totalFields = FIELDS.length;
  const d = new Date(s.meta && s.meta.savedAt ? s.meta.savedAt : Date.now());
  const dd = String(d.getDate()).padStart(2, '0') + '.' + String(d.getMonth() + 1).padStart(2, '0') + ' ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  const amuletCount = Object.values(s.amulets || {}).filter(Boolean).length;
  return 'Мёд: ' + fmt(s.honey || 0) + ' · Пчёл: ' + bees.length + (gifted ? ' (' + gifted + '\u2605)' : '') + ' · Поля: ' + fields + '/' + totalFields + ' · Улей: ' + (s.hiveSlots || 25) + '/50' + ((s.polarPower || 0) > 0 ? ' · Поляр. мощь +' + (s.polarPower * 5) + '%' : '') + (amuletCount ? ' · Амулетов: ' + amuletCount : '') + ' · ' + dd;
}

function readSlot(n) {
  try {
    if (typeof localStorage === 'undefined') return null;
    const raw = localStorage.getItem(slotKey(n));
    if (!raw) return null;
    return JSON.parse(raw);
  } catch (e) { return null; }
}

function saveGame() {
  try {
    if (typeof localStorage === 'undefined') return;
    const data = snapshotData();
    data.meta = { savedAt: Date.now(), desc: describeSave(data) };
    localStorage.setItem(slotKey(activeSlot), JSON.stringify(data));
  } catch (e) { /* приватный режим — просто играем без сохранения */ }
}

function loadSlot(n) {
  const s = readSlot(n);
  activeSlot = n;
  if (!s) {
    state = newState();
    initFlowers();
    initMobs();
    return false;
  }
  const fresh = newState();
  state = Object.assign(fresh, s);
  state.stats = Object.assign(fresh.stats, s.stats || {});
  // наплечники: нормализация старых сейвов (нет поля / битые id — снимаем)
  if (!state.guards || typeof state.guards !== 'object') state.guards = { left: null, right: null };
  state.guards.left = GUARDS.some(g => g.id === state.guards.left) ? state.guards.left : null;
  state.guards.right = GUARDS.some(g => g.id === state.guards.right) ? state.guards.right : null;
  // фрукты/предметы: только числовые значения известных id
  state.fruits = {};
  for (const k of Object.keys(FRUITS)) state.fruits[k] = Math.max(0, Math.floor(Number((s.fruits || {})[k]) || 0));
  state.items = {};
  for (const c of CRAFTS) state.items[c.id] = Math.max(0, Math.floor(Number((s.items || {})[c.id]) || 0));
  state.crafting = s.crafting && CRAFTS.some(c => c.id === s.crafting.id)
    ? { id: s.crafting.id, left: Math.max(0, Number(s.crafting.left) || 0) }
    : null;
  state.hatchEgg = EGGS.some(e => e.id === s.hatchEgg) ? s.hatchEgg : null;
  // шляпы: владение отдельно от надетой; старые сейвы — прогрессия без цветных масок + надетая
  if (!Array.isArray(s.hatsOwned)) {
    const hi = HATS.findIndex(h => h.id === state.hat);
    state.hatsOwned = HATS.filter((h, i) => (!h.shop && i <= hi) || h.id === state.hat).map(h => h.id);
  } else {
    state.hatsOwned = s.hatsOwned.filter(id => HATS.some(h => h.id === id));
    if (!state.hatsOwned.includes(state.hat)) state.hatsOwned.push(state.hat);
  }
  if (!state.hatsOwned.includes('none')) state.hatsOwned.push('none');
  if (!state.polarQuest) newPolarQuest();
  else {
    // старые сейвы: квесты медведя больше не растут — нормализуем к базовой сложности,
    // отметку старта ставим на текущий накопленный стат (иначе старый прогресс сдастся мгновенно)
    const t = POLAR_TYPES.find(x => x.key === state.polarQuest.key);
    if (t) {
      state.polarQuest.need = Math.ceil(t.base);
      state.polarQuest.reward = Math.round(t.rewardBase);
      state.polarQuest.start = state.stats[t.key] || 0;
    }
    else newPolarQuest();
  }
  state.buffs = {};
  initBoss();
  state.bees = (s.bees || []).map(b => newBee(b.id, b.gifted));
  initFlowers();
  initMobs();
  return true;
}

function switchSlot(n) {
  if (n === activeSlot) { msg('Этот слот уже активен'); return; }
  saveGame();
  const loaded = loadSlot(n);
  try { localStorage.setItem('beeValleyActiveSlot', String(n)); } catch (e) {}
  msg(loaded ? 'Загружен слот ' + n : 'Слот ' + n + ' пуст — начата новая игра');
  if (typeof document !== 'undefined') closePanels();
}

function deleteSlot(n) {
  try { if (typeof localStorage !== 'undefined') localStorage.removeItem(slotKey(n)); } catch (e) {}
  if (n === activeSlot) {
    state = newState();
    state.bees.push(newBee('basic', false));
    initFlowers();
    initMobs();
    msg('Слот ' + n + ' удалён — начата новая игра');
  } else {
    msg('Слот ' + n + ' удалён');
  }
}

function migrateLegacySave() {
  try {
    if (typeof localStorage === 'undefined') return;
    for (let i = 1; i <= SLOT_COUNT; i++) {
      if (localStorage.getItem(slotKey(i))) return; // слоты уже есть — миграция не нужна
    }
    const raw = localStorage.getItem(LEGACY_SAVE_KEY);
    if (!raw) return;
    const s = JSON.parse(raw);
    s.meta = { savedAt: Date.now(), desc: describeSave(s) };
    localStorage.setItem(slotKey(1), JSON.stringify(s));
  } catch (e) {}
}

function resetSave() {
  try { if (typeof localStorage !== 'undefined') localStorage.removeItem(slotKey(activeSlot)); } catch (e) {}
  state = newState();
  initFlowers();
  initMobs();
  msg('Новая игра начата (слот ' + activeSlot + ')!');
}

