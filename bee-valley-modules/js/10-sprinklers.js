// Bee Valley — поливалки и пузыри
// ---------------- Поливалки и пузыри: логика ----------------

function updateSprinklers(dt) {
  if (state.sprinkler === 'none' || state.placedSprinklers.length === 0) return;
  const def = SPRINKLERS.find(s => s.id === state.sprinkler);
  for (const sp of state.placedSprinklers) {
    sp.timer -= dt;
    if (sp.timer > 0) continue;
    sp.timer = def.rate;
    for (const fl of flowers) {
      if (fl.field !== sp.field) continue;
      const dx = fl.x - sp.x, dy = fl.y - sp.y;
      if (dx * dx + dy * dy > def.radius * def.radius) continue;
      if (fl.pollen < fl.max) {
        fl.pollen = Math.min(fl.max, fl.pollen + fl.max * def.power);
        if (Math.random() < 0.3) spawnParticles(fl.x, fl.y, '#8ecfff', 1);
      }
    }
  }
}

function toggleSprinkler() {
  if (state.sprinkler === 'none') { msg('У вас нет поливалки — купите в магазине (B)'); return; }
  const def = SPRINKLERS.find(s => s.id === state.sprinkler);
  const pf = playerField();
  if (!pf) { msg('Встаньте на поле, чтобы поставить поливалку'); return; }
  // лимит: самая старая поливалка автоматически убирается, новую ставить можно всегда
  let replaced = false;
  while (state.placedSprinklers.length >= def.count) { state.placedSprinklers.shift(); replaced = true; }
  state.placedSprinklers.push({ field: pf.id, x: player.x, y: player.y, timer: 0 });
  msg(replaced ? 'Поливалка установлена: ' + pf.name + ' (старая убрана)' : 'Поливалка установлена: ' + pf.name);
}

