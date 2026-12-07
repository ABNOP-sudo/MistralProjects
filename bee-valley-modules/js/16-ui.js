// Bee Valley — UI: панели, магазин, квесты, сейвы, HUD
// ---------------- UI ----------------
// меню сравнения амулетов (как в оригинале: статы старого и нового + заменить/оставить)
function openAmuletCompare(kind, amulet) {
  if (pendingAmulet) { msg('Сначала решите судьбу предыдущего амулета!'); return false; }
  pendingAmulet = { kind, amulet };
  renderAmuletCompare();
  return true;
}

function renderAmuletCompare() {
  if (typeof document === 'undefined' || !pendingAmulet) return;
  const panel = document.getElementById('amulet-body');
  if (!panel) return;
  const { kind, amulet } = pendingAmulet;
  const old = state.amulets[kind];
  const isNewBeetle = kind === 'beetle';
  const newColor = amuletColor(amulet);
  const newTitle = isNewBeetle ? 'Новый: Амулет Королевского жука' : 'Новый: ' + amuletName(amulet);
  let html = '<h3 style="color:' + newColor + '">' + newTitle + '</h3>';
  html += '<table class="amulet-table"><tr><th>Стат</th><th>Старый</th><th>Новый</th></tr>';
  const keys = Array.from(new Set([...Object.keys(old ? old.stats : {}), ...Object.keys(amulet.stats)]));
  for (const k of keys) {
    const ov = old && old.stats[k] ? '+' + old.stats[k] + '%' : '—';
    const nv = amulet.stats[k] ? '+' + amulet.stats[k] + '%' : '—';
    const better = (amulet.stats[k] || 0) > ((old && old.stats[k]) || 0);
    const worse = (amulet.stats[k] || 0) < ((old && old.stats[k]) || 0);
    html += '<tr><td>' + AMULET_STATS[k].name + '</td><td>' + ov + '</td><td style="color:' + (better ? '#7ee87e' : worse ? '#ff8a8a' : '#fff') + '">' + nv + '</td></tr>';
  }
  if (!old) html += '<tr><td colspan="3" class="muted">Старого амулета этого типа нет</td></tr>';
  html += '</table>';
  html += '<div style="margin-top:10px;display:flex;gap:8px">' +
    '<button onclick="replaceAmulet()">✔ Заменить</button>' +
    '<button class="alt" onclick="keepAmulet()">✖ Оставить старый</button></div>';
  if (kind === 'beetle') html += '<div class="muted" style="margin-top:6px">Амулет жука: шанс выпадения 1/7, качество растёт с каждой победой (сейчас ' + (state.beetleKills || 0) + ')</div>';
  panel.innerHTML = html;
  const wrap = document.getElementById('amulet-panel');
  if (wrap && wrap.dataset.hidden === '1') {
    wrap.dataset.hidden = '0';
    wrap.style.display = 'block';
  }
}

function replaceAmulet() {
  if (!pendingAmulet) return;
  state.amulets[pendingAmulet.kind] = pendingAmulet.amulet;
  msg('Надет ' + amuletName(pendingAmulet.amulet) + '!');
  pendingAmulet = null;
  if (typeof document !== 'undefined') closePanels();
  saveGame();
  renderShop();
}

function keepAmulet() {
  if (!pendingAmulet) return;
  msg('Старый амулет оставлен, новый выброшен');
  pendingAmulet = null;
  if (typeof document !== 'undefined') closePanels();
}

function renderShop() {
  if (typeof document === 'undefined') return;
  const panel = document.getElementById('shop-body');
  if (!panel || panel.dataset.hidden === '1') return;
  const tab = panel.dataset.tab || 'tools';
  let html = '';

  if (tab === 'tools') {
    html += '<h3>Инструменты</h3>';
    for (const t of TOOLS) {
      const owned = TOOLS.findIndex(x => x.id === t.id) <= TOOLS.findIndex(x => x.id === state.tool);
      html += shopRow(t.name, t.rate + ' пыльцы/удар', t.price, owned, 'buyTool(\'' + t.id + '\')');
    }
    html += '<h3>Сумки</h3>';
    for (const b of BAGS) {
      const owned = BAGS.findIndex(x => x.id === b.id) <= BAGS.findIndex(x => x.id === state.bag);
      html += shopRow(b.name, 'вместимость ' + fmt(b.cap), b.price, owned, 'buyBag(\'' + b.id + '\')');
    }
  } else if (tab === 'gear') {
    html += '<h3>Обувь</h3>';
    for (const b of BOOTS) {
      const owned = BOOTS.findIndex(x => x.id === b.id) <= BOOTS.findIndex(x => x.id === state.boots);
      html += shopRow(b.name, 'скорость +' + Math.round((b.speed - 1) * 100) + '%', b.price, owned, 'buyBoots(\'' + b.id + '\')');
    }
    html += '<h3>Шляпы (кулдаун способностей)</h3>';
    for (const h of HATS.filter(x => !x.shop)) {
      html += hatRow(h, '-' + Math.round((1 - h.cdr) * 100) + '% кулдаун');
    }
    html += '<div class="muted">Цветные шляпы продаются в цветных магазинах на карте, наплечники — в Pro Shop и цветных магазинах.</div>';
    html += '<h3>Амулеты (по одному каждого типа, как в оригинале)</h3>';
    for (const kind of Object.keys(AMULET_KINDS)) {
      const a = state.amulets[kind];
      if (a) {
        html += '<div class="shop-row"><div><b style="color:' + amuletColor(a) + '">' + amuletName(a) + '</b><div class="muted">' + amuletStatsText(a) + '</div></div></div>';
      } else {
        html += '<div class="shop-row"><div><b>' + AMULET_KINDS[kind].name + '</b><div class="muted">не надет' + (kind === 'beetle' ? ' — шанс 1/7 с Королевского жука' : ' — купите в космосе (Лунный генератор / Звёздный алтарь)') + '</div></div></div>';
      }
    }
  } else if (tab === 'guards' || tab === 'red' || tab === 'blue') {
    const titles = { guards: 'Pro Shop — наплечники', red: 'Красный магазин — сила красных пчёл', blue: 'Синий магазин — сила синих пчёл' };
    const shopId = tab === 'guards' ? 'pro' : tab;
    html += '<h3>' + titles[tab] + '</h3>';
    if (tab !== 'guards') {
      html += '<div class="muted">Наплечники носятся на левом и правом плече — можно два сразу (как в оригинале). Покупка надевает наплечник на его плечо, заменяя прежний.</div>';
    }
    for (const g of GUARDS.filter(x => x.shop === shopId)) {
      const worn = state.guards[g.shoulder] === g.id;
      html += shopRow(g.name + ' [' + (g.shoulder === 'left' ? 'левое плечо' : 'правое плечо') + ']', guardStatsText(g), g.price, worn, 'buyGuard(\'' + g.id + '\')');
    }
    if (tab === 'red') {
      const dm = HATS.find(x => x.id === 'demonmask');
      html += '<h3>Шляпы</h3>';
      html += hatRow(dm, '-' + Math.round((1 - dm.cdr) * 100) + '% кулдаун, +' + Math.round((dm.icRed || 0) * 100) + '% мгновенной красной конвертации');
    }
    if (tab === 'blue') {
      const dm = HATS.find(x => x.id === 'diamondmask');
      html += '<h3>Шляпы</h3>';
      html += hatRow(dm, '-' + Math.round((1 - dm.cdr) * 100) + '% кулдаун, +' + Math.round((dm.icBlue || 0) * 100) + '% мгновенной синей конвертации');
    }
  } else if (tab === 'blender') {
    html += '<h3>Блендер</h3>';
    html += '<div class="muted">Фрукты падают с маленьким шансом при копании родного поля (семечки — подсолнухи, земляника — земляничное поле, черника — поле синих цветов, ананас — ананасовая плантация) и с мобов.</div>';
    html += '<div class="muted">Фрукты в сумке:</div>';
    let anyFruit = false;
    for (const f of Object.values(FRUITS)) {
      const n = state.fruits[f.id] || 0;
      if (n > 0) anyFruit = true;
      html += '<div class="shop-row"><div><b style="color:' + f.color + '">' + f.name + '</b></div><div><span class="owned">' + n + ' шт.</span></div></div>';
    }
    if (!anyFruit) html += '<div class="muted">Пока пусто — копайте поля и побеждайте мобов!</div>';
    if (state.crafting) {
      const c = CRAFTS.find(x => x.id === state.crafting.id);
      const pct = Math.round((1 - state.crafting.left / CRAFT_TIME) * 100);
      html += '<h3>Блендер работает</h3>';
      html += '<div class="shop-row"><div><b>' + c.name + '</b><div class="muted">Готовность: ' + pct + '% (ещё ' + Math.ceil(state.crafting.left) + 'с) — таймер идёт в игре</div></div></div>';
    }
    html += '<h3>Рецепты (по одному за раз)</h3>';
    for (const c of CRAFTS) {
      const have = state.fruits[c.fruit] || 0;
      const enough = have >= c.need && state.honey >= c.honeyCost;
      const has = (state.items[c.id] || 0) > 0;
      html += '<div class="shop-row"><div><b>' + c.name + '</b><div class="muted">' + c.need + ' × ' + FRUITS[c.fruit].name + ' (' + Math.min(have, c.need) + '/' + c.need + ') + ' + fmt(c.honeyCost) + ' мёда — ' + c.desc + '</div></div>' +
        '<div>' + (has ? '<button class="alt" onclick="useItem(\'' + c.id + '\')">Использовать (' + state.items[c.id] + ')</button> ' : '') +
        (!state.crafting ? '<button onclick="craftItem(\'' + c.id + '\')"' + (enough ? '' : ' disabled') + '>Сварить</button>' : '') + '</div></div>';
    }
  } else if (tab === 'eggs') {
    html += '<h3>Яйца</h3>';
    for (const e of EGGS) {
      const odds = Object.keys(e.odds).map(r => RARITIES[r].name.split(' ')[0].toLowerCase() + ' ' + Math.round(e.odds[r] * 100) + '%').join(', ');
      html += '<div class="shop-row"><div><b>' + e.name + '</b><div class="muted">' + odds + '</div></div>' +
        '<div><button onclick="hatchEgg(\'' + e.id + '\',false)">' + fmt(e.price) + ' мёда</button>' +
        (state.eggs[e.id] ? ' <button class="alt" onclick="hatchEgg(\'' + e.id + '\',true)">Открыть (' + state.eggs[e.id] + ')</button>' : '') +
        '</div></div>';
    }
    html += '<h3>Поля</h3>';
    for (const f of FIELDS) {
      if (state.fields[f.id]) {
        html += '<div class="shop-row"><div><b>' + f.name + '</b> <span class="muted">открыто</span></div></div>';
      } else {
        html += '<div class="shop-row"><div><b>' + f.name + '</b><div class="muted">до ' + fmt(f.pollenMax) + ' пыльцы на цветке</div></div>' +
          '<div><button onclick="buyField(\'' + f.id + '\')">' + fmt(f.cost) + ' мёда</button></div></div>';
      }
    }
  } else if (tab === 'sprinklers') {
    html += '<h3>Поливалки</h3>';
    html += '<div class="muted">Клавиша P — поставить поливалку там, где стоите (в поле). При достижении лимита самая старая поливалка убирается автоматически. Поливалка периодически «пшикает» и восстанавливает цветы в радиусе. Пузыри от Пузырчатой пчелы и Головастика при лопании тоже восстанавливают цветы вокруг.</div>';
    for (const s of SPRINKLERS) {
      const owned = state.sprinkler !== 'none' && SPRINKLERS.findIndex(x => x.id === s.id) <= SPRINKLERS.findIndex(x => x.id === state.sprinkler);
      html += shopRow(s.name, s.count + ' шт. одновременно, радиус ' + s.radius + ', +' + Math.round(s.power * 100) + '% цветка каждые ' + s.rate + 'с', s.price, owned, 'buySprinkler(\'' + s.id + '\')');
    }
  } else if (tab === 'bees') {
    const slots = state.hiveSlots || 25;
    html += '<h3>Улей (' + state.bees.length + '/' + slots + ')</h3>';
    if (slots < HIVE_SLOT_MAX) {
      const cost = HIVE_SLOT_COST(slots + 1);
      html += '<div class="shop-row"><div><b>Слот улья №' + (slots + 1) + '</b><div class="muted">Расширение улья до ' + (slots + 1) + ' пчёл. Цена сильно растёт с каждым слотом!</div></div>' +
        '<div><button onclick="buyHiveSlot()">' + fmt(cost) + ' мёда</button></div></div>';
    } else {
      html += '<div class="muted">Улей расширен до максимума — 50 слотов!</div>';
    }
    html += '<div class="muted">Мёд за пыльцу: ' + Math.round(honeyPerPollen() * 100) + '% · Мгновенно: красная ' + Math.round(icRed() * 100) + '%, синяя ' + Math.round(icBlue() * 100) + '%</div>';

    // 2D-улей: соты, фон ячейки = цвет редкости пчелы; клик по пчеле — меню
    html += '<div class="hive-grid">';
    for (let i = 0; i < slots; i++) {
      const bee = state.bees[i];
      if (bee) {
        const def = BEES[bee.id];
        const hue = RARITIES[def.rarity].hue;
        const sel = i === hiveSel ? ' sel' : '';
        html += '<div class="hive-cell' + sel + '" style="background:' + hue + '33;border-color:' + hue + '" title="' + def.name + (bee.gifted ? ' ★' : '') + ' — ' + RARITIES[def.rarity].name + '\n' + def.ability.label + ' (кд ' + Math.round(beeCd(bee)) + 'с), сбор ' + beeGather(bee).toFixed(1) + '" onclick="selectBee(' + i + ')">' +
          '<div class="bemoji">🐝' + (bee.gifted ? '★' : '') + '</div><div class="bname">' + def.name.replace(' пчела', '').replace(' пчёлы', '') + '</div></div>';
      } else {
        html += '<div class="hive-cell empty" title="Пустая ячейка"><div class="bemoji">·</div><div class="bname">пусто</div></div>';
      }
    }
    html += '</div>';

    // меню выбранной пчелы
    if (hiveSel >= 0 && state.bees[hiveSel]) {
      const bee = state.bees[hiveSel];
      const def = BEES[bee.id];
      const r = RARITIES[def.rarity];
      const refund = { common: 200, rare: 2000, epic: 15000, legendary: 100000, mythic: 600000 }[def.rarity];
      html += '<div class="hive-menu">';
      html += '<b style="color:' + r.hue + '">' + def.name + (bee.gifted ? ' ★ (одарённая)' : '') + '</b> <span class="muted">' + r.name + '</span>';
      html += '<div class="muted">' + def.ability.label + ' · кд ' + Math.round(beeCd(bee)) + 'с · сбор ' + beeGather(bee).toFixed(1) + '</div>';
      const mem = state.hatchEgg ? EGGS.find(e => e.id === state.hatchEgg) : null;
      if (mem) {
        const have = state.eggs[mem.id] || 0;
        html += '<div style="margin-top:6px"><button onclick="rollBeeInSlot(' + hiveSel + ',\'' + mem.id + '\')">🐝 Заролить (' + mem.name + (have > 0 ? ', ' + have + ' шт.' : ', ' + fmt(mem.price) + ' мёда') + ')</button>' +
          ' <button class="alt" onclick="releaseBee(' + hiveSel + ')">Убрать (+' + fmt(refund) + ')</button>' +
          ' <button onclick="forgetHatchEgg()">Сменить яйцо</button>' +
          ' <button onclick="hiveCancel()">Отмена</button></div>';
      } else {
        html += '<div class="muted" style="margin-top:6px">Выберите яйцо для переролла — выбор запомнится для следующих разов:</div>';
        html += '<div class="hive-eggs">';
        for (const e of EGGS) {
          const have = state.eggs[e.id] || 0;
          html += '<button onclick="rollBeeInSlot(' + hiveSel + ',\'' + e.id + '\')">' + e.name + (have > 0 ? ' ×' + have : ' (' + fmt(e.price) + ' мёда)') + '</button>';
        }
        html += '</div>';
        html += '<div style="margin-top:6px"><button class="alt" onclick="releaseBee(' + hiveSel + ')">Убрать (+' + fmt(refund) + ')</button>' +
          ' <button onclick="hiveCancel()">Отмена</button></div>';
      }
      html += '</div>';
    } else {
      html += '<div class="muted">Нажмите на пчелу, чтобы убрать её или перероллить яйцом</div>';
    }
  }
  panel.innerHTML = html;
}

function guardStatsText(g) {
  const parts = ['+' + fmt(g.cap) + ' вместимости'];
  if (g.white) parts.push('+' + g.white + '% белой пыльцы');
  if (g.red) parts.push('+' + g.red + '% красной пыльцы');
  if (g.blue) parts.push('+' + g.blue + '% синей пыльцы');
  if (g.bomb) parts.push('+' + g.bomb + '% пыльцы с бомб');
  if (g.bombRed) parts.push('+' + g.bombRed + '% красной пыльцы с бомб');
  if (g.bombBlue) parts.push('+' + g.bombBlue + '% синей пыльцы с бомб');
  if (g.crit) parts.push('+' + g.crit + '% шанс крита');
  if (g.critPower) parts.push('+' + g.critPower + '% сила крита');
  if (g.atk) parts.push('+' + g.atk + ' атака пчёл');
  if (g.atkRed) parts.push('+' + g.atkRed + ' атака красных пчёл');
  if (g.atkBlue) parts.push('+' + g.atkBlue + ' атака синих пчёл');
  if (g.beeSpeed) parts.push('+' + g.beeSpeed + '% скорость пчёл');
  if (g.pSpeed) parts.push('×' + g.pSpeed + ' скорость игрока');
  return parts.join(', ');
}

function buyGuard(id) {
  const g = GUARDS.find(x => x.id === id);
  if (!g) return;
  if (state.guards[g.shoulder] === g.id) { msg('Уже надет: ' + g.name); return; }
  if (state.honey < g.price) { msg('Не хватает мёда!'); return; }
  state.honey -= g.price;
  const replaced = state.guards[g.shoulder];
  state.guards[g.shoulder] = g.id;
  msg('Надет ' + g.name + ' (' + (g.shoulder === 'left' ? 'левое' : 'правое') + ' плечо)' + (replaced ? ', прежний: ' + (GUARDS.find(x => x.id === replaced) || {}).name : ''));
  saveGame();
  renderShop();
}

function shopRow(name, desc, price, owned, onclick) {
  return '<div class="shop-row"><div><b>' + name + '</b><div class="muted">' + desc + '</div></div>' +
    '<div>' + (owned ? '<span class="owned">куплено</span>' : '<button onclick="' + onclick + '">' + fmt(price) + ' мёда</button>') + '</div></div>';
}

let hiveSel = -1;

function selectBee(i) {
  hiveSel = (i >= 0 && i < state.bees.length) ? i : -1;
  renderShop();
}

function hiveCancel() {
  hiveSel = -1;
  renderShop();
}

function forgetHatchEgg() {
  state.hatchEgg = null;
  msg('Запомненное яйцо забыто — при следующем ролле спросят заново');
  renderShop();
}

function craftItem(id) {
  const c = CRAFTS.find(x => x.id === id);
  if (!c) return;
  if (state.crafting) { msg('Блендер занят — сварите сначала ' + CRAFTS.find(x => x.id === state.crafting.id).name); return; }
  if ((state.fruits[c.fruit] || 0) < c.need) { msg('Не хватает ' + FRUITS[c.fruit].name + ': ' + (state.fruits[c.fruit] || 0) + '/' + c.need); return; }
  if (state.honey < c.honeyCost) { msg('Не хватает мёда: ' + fmt(c.honeyCost) + ' нужно'); return; }
  state.fruits[c.fruit] -= c.need;
  state.honey -= c.honeyCost;
  state.crafting = { id: c.id, left: CRAFT_TIME };
  msg('Блендер: варим ' + c.name + ' — ' + Math.round(CRAFT_TIME / 60) + ' минут');
  saveGame();
  renderShop();
}

function useItem(id) {
  const c = CRAFTS.find(x => x.id === id);
  if (!c || !(state.items[id] > 0)) return;
  state.items[id]--;
  addBuff(c.buff);
  msg(c.name + ': ' + c.desc);
  saveGame();
  renderShop();
}

function buyTool(id) {
  const t = TOOLS.find(x => x.id === id);
  if (state.honey < t.price) { msg('Не хватает мёда!'); return; }
  state.honey -= t.price;
  state.tool = id;
  msg('Куплено: ' + t.name);
  saveGame();
  renderShop();
}

function buyBag(id) {
  const b = BAGS.find(x => x.id === id);
  if (state.honey < b.price) { msg('Не хватает мёда!'); return; }
  state.honey -= b.price;
  state.bag = id;
  msg('Куплено: ' + b.name);
  saveGame();
  renderShop();
}

function buyBoots(id) {
  const b = BOOTS.find(x => x.id === id);
  if (state.honey < b.price) { msg('Не хватает мёда!'); return; }
  state.honey -= b.price;
  state.boots = id;
  msg('Куплено: ' + b.name);
  saveGame();
  renderShop();
}

function hatOwned(id) { return Array.isArray(state.hatsOwned) && state.hatsOwned.includes(id); }

// строка шляпы: надета / куплена (надеть бесплатно) / купить
function hatRow(h, desc) {
  const worn = state.hat === h.id;
  const owned = hatOwned(h.id);
  let action;
  if (worn) action = '<span class="owned">надето</span>';
  else if (owned) action = '<button onclick="wearHat(\'' + h.id + '\')">Надеть</button>';
  else action = '<button onclick="buyHat(\'' + h.id + '\')">' + fmt(h.price) + ' мёда</button>';
  return '<div class="shop-row"><div><b>' + h.name + '</b><div class="muted">' + desc + '</div></div><div>' + action + '</div></div>';
}

function buyHat(id) {
  const h = HATS.find(x => x.id === id);
  if (state.hat === id) { msg('Уже надета: ' + h.name); return; }
  if (hatOwned(id)) { wearHat(id); return; }
  if (state.honey < h.price) { msg('Не хватает мёда!'); return; }
  state.honey -= h.price;
  state.hatsOwned.push(id);
  state.hat = id;
  msg('Куплено: ' + h.name);
  saveGame();
  renderShop();
}

function wearHat(id) {
  const h = HATS.find(x => x.id === id);
  if (!hatOwned(id)) { msg('Сначала купите: ' + h.name); return; }
  state.hat = id;
  msg('Надета: ' + h.name);
  saveGame();
  renderShop();
}

function buySprinkler(id) {
  const s = SPRINKLERS.find(x => x.id === id);
  if (state.honey < s.price) { msg('Не хватает мёда!'); return; }
  state.honey -= s.price;
  state.sprinkler = id;
  msg('Куплено: ' + s.name + ' — клавиша P, чтобы поставить');
  saveGame();
  renderShop();
}

function renderQuests() {
  if (typeof document === 'undefined') return;
  const panel = document.getElementById('quests-body');
  if (!panel || panel.dataset.hidden === '1') return;
  let html = '<h3>Квесты Чёрного Медведя</h3>';
  QUESTS.forEach((q, i) => {
    const done = i < state.quest;
    const active = i === state.quest;
    if (done) {
      html += '<div class="quest done"><b>✓ ' + q.name + '</b></div>';
    } else if (active) {
      const prog = questProgress(q).map(p => '<div>' + fmt(p.have) + ' / ' + fmt(p.need) + '</div>').join('');
      const rw = [];
      if (q.reward.honey) rw.push(fmt(q.reward.honey) + ' мёда');
      if (q.reward.egg) rw.push(EGGS.find(e => e.id === q.reward.egg).name);
      html += '<div class="quest active"><b>' + q.name + '</b>' + prog + '<div class="muted">Награда: ' + rw.join(', ') + '</div></div>';
    }
  });
  html += '<h3>Полярный медведь</h3>';
  html += '<div class="muted">НПС у пруда (E рядом с ним). Квесты повторяемые, сложность фиксированная — считается прогресс с момента выдачи.</div>';
  if (state.polarQuest) {
    const pq = state.polarQuest;
    const pprog = '<div>' + fmt(polarQuestProgress()) + ' / ' + fmt(pq.need) + '</div>';
    html += '<div class="quest active"><b>' + pq.name + ' (повторяемый №' + ((state.polarQuestsDone || 0) + 1) + ')</b>' + pprog +
      '<div class="muted">Награда: ' + fmt(pq.reward) + ' мёда + Полярная мощь +5% энергии пчёл (навсегда)</div></div>';
  } else {
    html += '<div class="muted">Найдите Полярного медведя у пруда и поговорите (E)</div>';
  }
  html += '<div class="muted">Полярная мощь: +' + ((state.polarPower || 0) * 5) + '% к энергии пчёл (постоянный бафф, задания бесконечны)</div>';
  panel.innerHTML = html;
}

function togglePanel(id, tab) {
  const panel = document.getElementById(id);
  const wasHidden = panel.dataset.hidden === '1';
  closePanels();
  if (wasHidden) {
    panel.dataset.hidden = '0';
    panel.style.display = 'block';
    if (tab) document.getElementById('shop-body').dataset.tab = tab;
    renderShop();
    renderQuests();
    if (id === 'saves-panel') renderSaves();
  }
}

function closePanels() {
  if (typeof document === 'undefined') return;
  for (const pid of ['shop-panel', 'quests-panel', 'saves-panel', 'amulet-panel']) {
    const p = document.getElementById(pid);
    if (!p) continue;
    p.dataset.hidden = '1';
    p.style.display = 'none';
  }
}

// ---------------- Панель слотов сохранений ----------------
// код переноса сейва между устройствами: 'BVS1.' + base64(JSON)
function exportSaveCode() {
  const data = snapshotData();
  data.meta = { savedAt: Date.now(), desc: describeSave(data) };
  return 'BVS1.' + btoa(unescape(encodeURIComponent(JSON.stringify(data))));
}

function importSaveCode(code, slot) {
  try {
    const s = String(code || '').trim();
    if (!s.startsWith('BVS1.')) return false;
    const data = JSON.parse(decodeURIComponent(escape(atob(s.slice(5)))));
    if (typeof data.honey !== 'number' || !Array.isArray(data.bees)) return false;
    data.meta = { savedAt: Date.now(), desc: describeSave(data) };
    localStorage.setItem(slotKey(slot), JSON.stringify(data));
    return true;
  } catch (e) { return false; }
}

function renderSaves() {
  const body = document.getElementById('saves-body');
  let html = '<h3>💾 Слоты сохранений</h3>';
  html += '<div class="muted">Автосохранение каждые 5с идёт в активный слот. Переключение слота сначала сохраняет текущую игру.</div>';
  for (let i = 1; i <= SLOT_COUNT; i++) {
    const s = readSlot(i);
    const active = i === activeSlot;
    html += '<div class="quest' + (active ? ' active' : '') + '">';
    html += '<b>Слот ' + i + (active ? ' — активный' : '') + '</b>';
    if (s) {
      html += '<div class="muted">' + describeSave(s) + '</div>';
    } else {
      html += '<div class="muted">Пустой слот — начните здесь новую игру</div>';
    }
    html += '<div style="margin-top:6px;display:flex;gap:6px;flex-wrap:wrap">';
    if (!active) html += '<button data-slot="' + i + '" data-act="play">▶ Играть</button>';
    html += '<button data-slot="' + i + '" data-act="save">💾 Сохранить сюда</button>';
    if (s) html += '<button class="alt" data-slot="' + i + '" data-act="delete">🗑 Удалить</button>';
    html += '</div></div>';
  }
  html += '<h3>🔁 Перенос между устройствами</h3>';
  html += '<div class="muted">Экспорт создаёт код активного слота — скопируйте его и вставьте на другом устройстве, затем нажмите «Импорт» (сейв запишется в активный слот).</div>';
  html += '<textarea id="save-io" style="width:95%;min-height:64px;margin-top:6px;background:#141a24;color:#dfe7f2;border:1px solid #3a4a61;border-radius:6px;font-size:11px;word-break:break-all" placeholder="Код сейва BVS1..."></textarea>';
  html += '<div style="margin-top:6px;display:flex;gap:6px">' +
    '<button data-slot="' + activeSlot + '" data-act="export">📤 Экспорт активного слота</button>' +
    '<button class="alt" data-slot="' + activeSlot + '" data-act="import">📥 Импорт в активный слот</button></div>';
  body.innerHTML = html;
  body.querySelectorAll('button[data-slot]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const n = parseInt(btn.dataset.slot, 10);
      const act = btn.dataset.act;
      if (act === 'play') switchSlot(n);
      else if (act === 'save') {
        activeSlot = n;
        saveGame();
        try { localStorage.setItem('beeValleyActiveSlot', String(n)); } catch (e) {}
        msg('Игра сохранена в слот ' + n + ' — теперь он активный');
        renderSaves();
      } else if (act === 'delete') {
        if (confirm('Удалить слот ' + n + '?')) { deleteSlot(n); renderSaves(); }
      } else if (act === 'export') {
        const ta = document.getElementById('save-io');
        ta.value = exportSaveCode();
        ta.focus();
        ta.select();
        msg('Код сейва готов — скопируйте его (Ctrl+C)');
      } else if (act === 'import') {
        const ta = document.getElementById('save-io');
        if (importSaveCode(ta.value, activeSlot)) {
          loadSlot(activeSlot);
          if (state.bees.length === 0) state.bees.push(newBee('basic', false));
          msg('Сейв импортирован в слот ' + activeSlot + '!');
          renderSaves();
        } else {
          msg('Неверный код сейва! Ожидается строка вида BVS1...');
        }
      }
    });
  });
}

