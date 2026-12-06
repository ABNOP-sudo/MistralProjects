// Bee Valley — космос: покупка Лунных и Звёздных амулетов
// ---------------- Космос (локация покупки Лунных и Звёздных амулетов) ----------------
function initSpaceStars() {
  spaceStars = [];
  for (let i = 0; i < 300; i++) {
    spaceStars.push({ x: Math.random() * 1600, y: Math.random() * 860, r: 0.5 + Math.random() * 1.6, tw: Math.random() * Math.PI * 2 });
  }
}

function enterSpace(kind) {
  spaceMode = kind;
  spacePlayer = { x: 480, y: 490 };
  closePanels();
  msg(AMULET_KINDS[kind].spaceName + ' переносит тебя в космос...');
}

function exitSpace() {
  spaceMode = null;
  msg('Ты возвращаешься на землю');
}

function buyAmulet(kind, tierId) {
  const price = amuletPrice(tierId, kind);
  if (state.honey < price) { msg('Не хватает мёда на амулет (нужно ' + fmt(price) + ')!'); return false; }
  if (pendingAmulet) { msg('Сначала решите судьбу предыдущего амулета!'); return false; }
  state.honey -= price;
  const a = rollAmulet(kind, tierId);
  openAmuletCompare(kind, a);
  saveGame();
  return true;
}

function spacePedestalPos(i) { return { x: 130 + i * 175, y: 250 }; }
// пьедесталы зависят от типа: у Лунного один амулет без тиров, у Звёздного — 5 тиров
function spacePedestals() {
  if (spaceMode === 'moon') {
    return [{ id: null, name: AMULET_KINDS.moon.name, color: '#cfd8ea', price: amuletPrice(null, 'moon'), stats: 3, min: 10, max: 20 }];
  }
  return AMULET_TIERS.map(t => ({ id: t.id, name: t.name, color: t.color, price: amuletPrice(t.id, 'star'), stats: t.stats, min: t.min, max: t.max }));
}

/* [IC] функция временно отключена
function useInstantConverter(c) {
  if (state.pollen <= 0) return false;
  if (state.bees.length < c.bees) { msg('Нужно ' + c.bees + ' пчёл в улье'); return false; }
  if (state.ic[c.id] > 0) { msg('Конвертер перезаряжается: ' + Math.ceil(state.ic[c.id]) + 'с'); return false; }
  const converted = state.pollen;
  addHoney(converted);
  state.pollen = 0;
  state.ic[c.id] = IC_COOLDOWN;
  msg('Мгновенная конвертация: +' + fmt(converted) + ' мёда');
  spawnParticles(c.x, c.y - 20, '#ffb84d', 14);
  saveGame();
  return true;
}
*/

