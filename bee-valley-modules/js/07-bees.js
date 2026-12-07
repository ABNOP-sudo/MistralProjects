// Bee Valley — обновление пчёл
// ---------------- Обновление пчёл ----------------
function updateBee(bee, dt) {
  const def = BEES[bee.id];
  const speed = def.speed * (1 + guardBeeSpeed() / 100) * oilSpeedMult() * (0.85 + 0.3 * Math.sin(bee.wobble + time * 3));
  bee.abilityTimer -= dt;

  if (bee.state === 'idle') {
    bee.state = 'gather';
    bee.target = null;
  }

  if (bee.state === 'gather') {
    const pf = playerField();
    if (!pf) {
      // игрок вне поля — пчёлы следуют за ним роящимся облаком
      bee.target = null;
      const emax = beeMaxEnergy(def);
      bee.energy = Math.min(emax, bee.energy + emax * dt / 12);
      const ang = bee.wobble + time * 0.6;
      const tx = player.x + Math.cos(ang) * 64;
      const ty = player.y + Math.sin(ang) * 46 - 20;
      const dx = tx - bee.x, dy = ty - bee.y;
      const d = Math.hypot(dx, dy);
      if (d > 6) {
        const step = Math.min(speed * 1.15, d * 3);
        bee.x += (dx / d) * step * dt;
        bee.y += (dy / d) * step * dt;
      }
      if (bee.abilityTimer <= 0) {
        bee.abilityTimer = beeCd(bee);
        spawnAbilityTokens(bee, def, bee.x + (Math.random() - 0.5) * 40, bee.y + (Math.random() - 0.5) * 40);
      }
      return;
    }
    bee.energy -= dt * 3.5;
    if (bee.energy <= 0) {
      bee.state = 'home';
      bee.target = null;
      return;
    }
    if (!bee.target || bee.target.field !== pf.id || bee.target.pollen <= 0) {
      let best = null, bestD = Infinity;
      for (const fl of flowers) {
        if (fl.field !== pf.id || fl.pollen <= 0) continue;
        const d = (fl.x - bee.x) ** 2 + (fl.y - bee.y) ** 2;
        if (d < bestD) { bestD = d; best = fl; }
      }
      bee.target = best;
    }
    if (bee.target) {
      const t = bee.target;
      const dx = t.x - bee.x, dy = t.y - bee.y;
      const d = Math.hypot(dx, dy);
      if (d > 10) {
        bee.x += (dx / d) * speed * dt;
        bee.y += (dy / d) * speed * dt;
      } else {
        bee.gatherTimer -= dt;
        if (bee.gatherTimer <= 0) {
          bee.gatherTimer = 0.4;
          let amount = beeGather(bee) * flowerBoost(t.color);
          const got = addPollen(Math.min(amount, t.pollen), t.color, t.x, t.y);
          t.pollen -= got;
          if (def.passive && def.passive.kind === 'bubble' && Math.random() < def.passive.chance * (bee.gifted ? 1.5 : 1)) {
            bubbles.push({ x: t.x, y: t.y, ttl: 8, t: 0 });
          }
          if (def.passive && def.passive.kind === 'fuzzy_coat' && Math.random() < def.passive.chance) {
            pollinateFlowers(bee.x, bee.y, bee.gifted ? 9 : 5);
          }
          if (bee.abilityTimer <= 0) {
            bee.abilityTimer = beeCd(bee);
            spawnAbilityTokens(bee, def, bee.x + (Math.random() - 0.5) * 40, bee.y + (Math.random() - 0.5) * 40);
          }
        }
      }
    } else {
      // в поле нет пыльцы — держимся рядом с игроком
      const dx = player.x - bee.x, dy = player.y - bee.y;
      const d = Math.hypot(dx, dy) || 1;
      if (d > 90) { bee.x += (dx / d) * speed * dt; bee.y += (dy / d) * speed * dt; }
    }
  } else if (bee.state === 'link') {
    // ссылка конвертации из медовой метки: пчела конвертирует пыльцу ПРЯМО НА ПОЛЕ, не летя в улей
    bee.linkT = (bee.linkT || 1.2) - dt;
    const pdx = player.x - bee.x, pdy = player.y - bee.y;
    const pd = Math.hypot(pdx, pdy);
    if (pd > 110) { bee.x += (pdx / pd) * speed * 1.2 * dt; bee.y += (pdy / pd) * speed * 1.2 * dt; }
    if (bee.linkT <= 0) {
      const hs = honeyMarkStacks();
      const chunk = Math.min(state.pollen, Math.max(20, state.pollen * 0.3));
      if (chunk > 0) {
        state.pollen -= chunk;
        addHoney(chunk * honeyPerPollen() * (1 + 0.25 * hs));
        spawnParticles(bee.x, bee.y, '#ffb84d', 6);
        spawnParticles(player.x, player.y - 20, '#ffb84d', 3);
      }
      bee.state = 'gather';
      bee.target = null;
    }
  } else if (bee.state === 'home') {
    const dx = HIVE.x - bee.x, dy = HIVE.y - bee.y;
    const d = Math.hypot(dx, dy);
    if (d > 14) {
      bee.x += (dx / d) * speed * 1.4 * dt;
      bee.y += (dy / d) * speed * 1.4 * dt;
    } else {
      const emax = beeMaxEnergy(def);
      bee.energy = Math.min(emax, bee.energy + emax * dt / 1.5);
      if (bee.energy >= emax) { bee.state = 'gather'; bee.target = null; }
    }
  }
}

