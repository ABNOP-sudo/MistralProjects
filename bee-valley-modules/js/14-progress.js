// Bee Valley — прогресс: вылупление, поля, слоты улья, квесты, Полярный медведь
// ---------------- Вылупление ----------------
function rollBeeFromEgg(eggId) {
  const egg = EGGS.find(e => e.id === eggId);
  let roll = Math.random();
  let rarity = 'common';
  for (const r of ['mythic', 'legendary', 'epic', 'rare', 'common']) {
    if (egg.odds[r] && roll < egg.odds[r]) { rarity = r; break; }
    roll -= egg.odds[r] || 0;
  }
  const pool = Object.keys(BEES).filter(id => BEES[id].rarity === rarity);
  const id = pool[Math.floor(Math.random() * pool.length)];
  const gifted = Math.random() < 0.01;
  return { id, gifted };
}

function hatchEgg(eggId, free) {
  const egg = EGGS.find(e => e.id === eggId);
  if (state.bees.length >= (state.hiveSlots || 25)) { msg('В улье нет места! Купите слот в магазине (сейчас ' + state.bees.length + '/' + (state.hiveSlots || 25) + ')'); return false; }
  if (!free) {
    if (state.honey < egg.price) { msg('Не хватает мёда!'); return false; }
    state.honey -= egg.price;
  } else {
    if (!state.eggs[eggId] || state.eggs[eggId] <= 0) { msg('Нет такого яйца!'); return false; }
    state.eggs[eggId]--;
  }
  const res = rollBeeFromEgg(eggId);
  const bee = newBee(res.id, res.gifted);
  state.bees.push(bee);
  state.stats.beesHatched++;
  const def = BEES[res.id];
  msg('Вылупилась ' + def.name + (res.gifted ? ' (одарённая!)' : '') + '!');
  spawnParticles(HIVE.x, HIVE.y, RARITIES[def.rarity].hue, 14);
  saveGame();
  renderShop();
  return true;
}

// переролл ячейки улья яйцом: съедает яйцо из инвентаря (иначе покупает за мёд),
// первый выбор яйца запоминается в state.hatchEgg — дальше роллы идут без вопроса
function rollBeeInSlot(index, eggId) {
  const egg = EGGS.find(e => e.id === eggId);
  if (!egg) return false;
  const cur = state.bees[index];
  if (!cur) { msg('Эта ячейка пуста'); return false; }
  if ((state.eggs[eggId] || 0) > 0) {
    state.eggs[eggId]--;
  } else {
    if (state.honey < egg.price) { msg('Нет яиц «' + egg.name + '» и не хватает мёда (' + fmt(egg.price) + ')!'); return false; }
    state.honey -= egg.price;
  }
  const res = rollBeeFromEgg(eggId);
  const def = BEES[res.id];
  const oldDef = BEES[cur.id];
  state.bees[index] = newBee(res.id, res.gifted);
  state.stats.beesHatched++;
  const remembered = state.hatchEgg === eggId;
  state.hatchEgg = eggId;
  msg('Ячейка: ' + oldDef.name + ' → ' + def.name + (res.gifted ? ' (одарённая!)' : '') + (remembered ? '' : ' — яйцо «' + egg.name + '» запомнено'));
  spawnParticles(HIVE.x, HIVE.y, RARITIES[def.rarity].hue, 14);
  saveGame();
  renderShop();
  return true;
}

function releaseBee(index) {
  if (state.bees.length <= 1) { msg('Нельзя отпустить последнюю пчелу!'); return; }
  const bee = state.bees[index];
  const def = BEES[bee.id];
  const refund = { common: 200, rare: 2000, epic: 15000, legendary: 100000, mythic: 600000 }[def.rarity];
  addHoney(refund);
  state.bees.splice(index, 1);
  hiveSel = -1;
  msg(def.name + ' улетела. +' + fmt(refund) + ' мёда');
  saveGame();
  renderShop();
}

// ---------------- Поля: покупка ----------------
function buyField(fieldId) {
  const f = FIELDS.find(ff => ff.id === fieldId);
  if (state.fields[fieldId]) return;
  if (state.honey < f.cost) { msg('Не хватает мёда на поле «' + f.name + '»!'); return; }
  state.honey -= f.cost;
  state.fields[fieldId] = true;
  msg('Открыто поле «' + f.name + '»!');
  saveGame();
  renderShop();
}

// ---------------- Слоты улья (26–50) ----------------
const HIVE_SLOT_MAX = 50;
// цена слота n: 200 000 за 26-й и рост ×1,85 за каждый следующий (50-й ≈ 500 млрд мёда)
function HIVE_SLOT_COST(n) { return Math.round(200000 * Math.pow(1.85, n - 26)); }

function buyHiveSlot() {
  const cur = state.hiveSlots || 25;
  if (cur >= HIVE_SLOT_MAX) { msg('Улей уже расширен до максимума (50 слотов)!'); return false; }
  const cost = HIVE_SLOT_COST(cur + 1);
  if (state.honey < cost) { msg('Не хватает мёда на слот улья №' + (cur + 1) + ' (нужно ' + fmt(cost) + ')!'); return false; }
  state.honey -= cost;
  state.hiveSlots = cur + 1;
  msg('Улей расширен: слот №' + state.hiveSlots + ' из 50!');
  spawnParticles(HIVE.x, HIVE.y, '#ffcf4d', 14);
  saveGame();
  renderShop();
  return true;
}

// ---------------- Квесты ----------------
function questProgress(q) {
  const out = [];
  for (const key of Object.keys(q.req)) {
    const need = q.req[key];
    const have = state.stats[key] || 0;
    out.push({ key, need, have: Math.min(have, need), done: have >= need });
  }
  return out;
}

function checkQuests() {
  while (state.quest < QUESTS.length) {
    const q = QUESTS[state.quest];
    const prog = questProgress(q);
    if (!prog.every(p => p.done)) break;
    const r = q.reward;
    if (r.honey) addHoney(r.honey);
    if (r.egg) state.eggs[r.egg] = (state.eggs[r.egg] || 0) + 1;
    state.quest++;
    msg('Квест «' + q.name + '» выполнен! Награда получена');
    saveGame();
    renderQuests();
  }
}

// ---------------- Квесты Полярного медведя (повторяемые) ----------------
function polarPowerBonus() { return POLAR_POWER_STEP * (state.polarPower || 0); }

function newPolarQuest() {
  const t = POLAR_TYPES[Math.floor(Math.random() * POLAR_TYPES.length)];
  state.polarQuest = {
    key: t.key,
    name: t.name,
    need: Math.ceil(t.base),
    reward: Math.round(t.rewardBase),
    start: state.stats[t.key] || 0,
  };
}

// прогресс квеста медведя: сколько накоплено С МОМЕНТА выдачи, а не за всю игру
function polarQuestProgress() {
  const q = state.polarQuest;
  if (!q) return 0;
  return Math.max(0, Math.min((state.stats[q.key] || 0) - (q.start || 0), q.need));
}

function checkPolarQuests() {
  const q = state.polarQuest;
  if (!q) return;
  if (polarQuestProgress() < q.need) return;
  addHoney(q.reward);
  state.polarQuestsDone = (state.polarQuestsDone || 0) + 1;
  state.polarPower = (state.polarPower || 0) + 1;
  msg('Полярный медведь: задание выполнено! Полярная мощь +' + (state.polarPower * 5) + '% к энергии пчёл (навсегда), +' + fmt(q.reward) + ' мёда');
  spawnParticles(POLAR_BEAR.x, POLAR_BEAR.y - 30, '#cfe6ff', 16);
  newPolarQuest();
  saveGame();
  renderQuests();
}

