// Bee Valley — отрисовка (canvas)
// ---------------- Графика: тени, трава, декорации ----------------

function drawShadow(x, y, rx, ry, alpha) {
  ctx.fillStyle = 'rgba(15, 40, 15, ' + alpha + ')';
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function makeGrassPattern() {
  const c = document.createElement('canvas');
  c.width = 220; c.height = 220;
  const g = c.getContext('2d');
  g.fillStyle = '#7fb75f';
  g.fillRect(0, 0, 220, 220);
  for (let i = 0; i < 26; i++) {
    g.fillStyle = Math.random() < 0.5 ? 'rgba(96,150,70,0.14)' : 'rgba(140,190,105,0.16)';
    g.beginPath();
    g.ellipse(Math.random() * 220, Math.random() * 220, 14 + Math.random() * 26, 10 + Math.random() * 18, Math.random() * 3, 0, Math.PI * 2);
    g.fill();
  }
  for (let i = 0; i < 240; i++) {
    const x = Math.random() * 220, y = Math.random() * 220;
    const h = 3 + Math.random() * 5;
    const lean = (Math.random() - 0.5) * 3;
    g.strokeStyle = Math.random() < 0.5 ? 'rgba(70,120,50,0.5)' : 'rgba(160,205,120,0.45)';
    g.lineWidth = 1.2;
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(x + lean, y - h * 0.6, x + lean * 2, y - h);
    g.stroke();
  }
  grassPattern = ctx.createPattern(c, 'repeat');
}

function nearPath(x, y, margin) {
  for (const path of PATHS) {
    for (let i = 0; i < path.length - 1; i++) {
      const [ax, ay] = path[i], [bx, by] = path[i + 1];
      const dx = bx - ax, dy = by - ay;
      const len2 = dx * dx + dy * dy;
      let t = len2 ? ((x - ax) * dx + (y - ay) * dy) / len2 : 0;
      t = Math.max(0, Math.min(1, t));
      if (Math.hypot(x - (ax + dx * t), y - (ay + dy * t)) < margin) return true;
    }
  }
  return false;
}

function zoneAt(x, y) {
  for (const z of ZONES) {
    if (x >= z.x && x <= z.x + z.w && y >= z.y && y <= z.y + z.h) return z;
  }
  return null;
}

function initDecor() {
  decor = [];
  for (let i = 0; i < 620; i++) {
    const x = 30 + Math.random() * (WORLD.w - 60);
    const y = 30 + Math.random() * (WORLD.h - 60);
    let bad = false;
    for (const f of FIELDS) {
      if (x > f.x - 18 && x < f.x + FW(f) + 18 && y > f.y - 18 && y < f.y + FH(f) + 18) { bad = true; break; }
    }
    if (x > HIVE.x - 130 && x < HIVE.x + 130 && y > HIVE.y - 130 && y < HIVE.y + 130) bad = true;
    if (nearPath(x, y, 26)) bad = true;
    if (Math.hypot(x - POND.x, y - POND.y) < POND.rx + 30) bad = true;
    if (Math.hypot(x - POLAR_BEAR.x, y - POLAR_BEAR.y) < 70) bad = true;
    if (Math.hypot(x - MOON_GEN.x, y - MOON_GEN.y) < 70) bad = true;
    if (Math.hypot(x - STAR_ALTAR.x, y - STAR_ALTAR.y) < 70) bad = true;
    if (Math.hypot(x - KING_BEETLE.x, y - KING_BEETLE.y) < 110) bad = true;
    for (const sh of MAP_SHOPS) if (Math.hypot(x - sh.x, y - sh.y) < 80) bad = true;
    if (Math.hypot(x - BLENDER.x, y - BLENDER.y) < 80) bad = true;
    if (bad) continue;
    const z = zoneAt(x, y);
    const zid = z ? z.id : 'grass';
    const roll = Math.random();
    let type;
    if (zid === 'forest' || zid === 'grove') type = roll < 0.45 ? 'tree' : roll < 0.7 ? 'bush' : roll < 0.9 ? 'tuft' : 'dflower';
    else if (zid === 'peak') type = roll < 0.55 ? 'stone' : roll < 0.8 ? 'tuft' : 'bush';
    else if (zid === 'sand') type = roll < 0.5 ? 'tuft' : roll < 0.75 ? 'stone' : 'dflower';
    else if (zid === 'glade') type = roll < 0.35 ? 'mushroom' : roll < 0.65 ? 'tuft' : roll < 0.85 ? 'dflower' : 'stone';
    else type = roll < 0.42 ? 'tuft' : roll < 0.66 ? 'dflower' : roll < 0.86 ? 'stone' : roll < 0.95 ? 'bush' : 'tree';
    decor.push({ x, y, type, r: 0.7 + Math.random() * 0.7, seed: Math.random() * Math.PI * 2 });
  }
}

function drawDecor(d) {
  const r = d.r;
  if (d.type === 'tuft') {
    ctx.strokeStyle = 'rgba(52,105,45,0.85)';
    ctx.lineWidth = 2;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(d.x + i * 3 * r, d.y);
      ctx.quadraticCurveTo(d.x + i * 5 * r, d.y - 6 * r, d.x + i * 6 * r, d.y - 10 * r);
      ctx.stroke();
    }
  } else if (d.type === 'dflower') {
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(d.x + Math.cos(d.seed + i * 2.1) * 6 * r, d.y + Math.sin(d.seed + i * 2.1) * 4 * r, 2.2 * r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,214,90,0.95)';
    ctx.beginPath();
    ctx.arc(d.x, d.y, 1.6 * r, 0, Math.PI * 2);
    ctx.fill();
  } else if (d.type === 'stone') {
    drawShadow(d.x, d.y + 3 * r, 8 * r, 3 * r, 0.18);
    ctx.fillStyle = '#9aa3a8';
    ctx.beginPath();
    ctx.ellipse(d.x, d.y, 7 * r, 5 * r, d.seed, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath();
    ctx.ellipse(d.x - 2 * r, d.y - 2 * r, 3.5 * r, 2 * r, d.seed, 0, Math.PI * 2);
    ctx.fill();
  } else if (d.type === 'mushroom') {
    drawShadow(d.x, d.y + 5 * r, 8 * r, 3 * r, 0.18);
    ctx.fillStyle = '#e8dfc8';
    ctx.fillRect(d.x - 2 * r, d.y - 6 * r, 4 * r, 7 * r);
    ctx.fillStyle = d.seed % 2 < 1 ? '#b57edc' : '#d06ae0';
    ctx.beginPath();
    ctx.ellipse(d.x, d.y - 8 * r, 7 * r, 4.5 * r, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(d.x + Math.cos(d.seed + i * 2.1) * 4 * r, d.y - 9 * r + Math.sin(d.seed + i * 2.1) * 2 * r, 1.2 * r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (d.type === 'tree') {
    drawShadow(d.x + 4, d.y + 26 * r, 20 * r, 7 * r, 0.22);
    ctx.strokeStyle = '#7a5230';
    ctx.lineWidth = 5 * r;
    ctx.beginPath();
    ctx.moveTo(d.x, d.y + 12 * r);
    ctx.quadraticCurveTo(d.x + 2, d.y - 4 * r, d.x + Math.sin(d.seed) * 3, d.y - 16 * r);
    ctx.stroke();
    const canopy = ['#4e8f3c', '#5da347', '#3f7c33'];
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = canopy[i % canopy.length];
      ctx.beginPath();
      ctx.arc(d.x + Math.cos(d.seed + i * 1.7) * 9 * r, d.y - 20 * r + Math.sin(d.seed + i * 1.7) * 6 * r, 9 * r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(190,235,150,0.4)';
    ctx.beginPath();
    ctx.arc(d.x - 4 * r, d.y - 24 * r, 5 * r, 0, Math.PI * 2);
    ctx.fill();
  } else {
    drawShadow(d.x, d.y + 7 * r, 13 * r, 4.5 * r, 0.2);
    ctx.fillStyle = '#4f8a3d';
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(d.x + Math.cos(d.seed + i * 2.1) * 7 * r, d.y + Math.sin(d.seed + i * 2.1) * 3 * r - 3 * r, 6.5 * r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(150,205,110,0.5)';
    ctx.beginPath();
    ctx.arc(d.x - 2 * r, d.y - 6 * r, 3 * r, 0, Math.PI * 2);
    ctx.fill();
  }
}

// ---------------- Отрисовка ----------------
let ctx = null;
let canvasEl = null;

// подгонка логического вида под фактический размер канваса (телефон: вид занимает весь экран без искажений)
function fitView() {
  if (typeof document === 'undefined' || !canvasEl) return;
  if (!touchUI) {
    viewW = 960; viewH = 600;
    if (canvasEl.width !== 960) { canvasEl.width = 960; canvasEl.height = 600; }
    return;
  }
  const r = canvasEl.getBoundingClientRect();
  if (r.width < 10 || r.height < 10) return;
  const aspect = r.width / r.height;
  if (aspect >= 1) { viewH = 600; viewW = Math.round(Math.min(1500, 600 * aspect)); }
  else { viewW = 600; viewH = Math.round(Math.min(1500, 600 / aspect)); }
  const dpr = (typeof window !== 'undefined' && window.devicePixelRatio) || 1;
  const k = Math.max(1, Math.min(2.5, (r.width / viewW) * dpr));
  const w = Math.round(viewW * k), h = Math.round(viewH * k);
  if (canvasEl.width !== w || canvasEl.height !== h) { canvasEl.width = w; canvasEl.height = h; }
}

function drawBeeSprite(x, y, bee, scale) {
  const def = BEES[bee.id];
  const bodyColor = def.color === 'red' ? '#ff7a6b' : def.color === 'blue' ? '#7ab5ff' : '#ffd94d';
  const s = scale || 1;
  const bob = Math.sin(time * 6 + bee.wobble) * 2 * s;
  drawShadow(x, y + 10 * s, 6 * s, 2.5 * s, 0.13);
  ctx.save();
  ctx.translate(x, y + bob);
  // крылья
  const wing = Math.sin(time * 40 + bee.wobble) * 0.6;
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.beginPath();
  ctx.ellipse(-4 * s, -6 * s, 6 * s, 3.5 * s, -0.6 + wing, 0, Math.PI * 2);
  ctx.ellipse(4 * s, -6 * s, 6 * s, 3.5 * s, 0.6 - wing, 0, Math.PI * 2);
  ctx.fill();
  // тело
  ctx.fillStyle = bodyColor;
  ctx.beginPath();
  ctx.ellipse(0, 0, 8 * s, 6 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  // полоски
  ctx.fillStyle = 'rgba(60,40,10,0.75)';
  ctx.fillRect(-5 * s, -4 * s, 2 * s, 8 * s);
  ctx.fillRect(0, -5 * s, 2 * s, 10 * s);
  ctx.fillRect(4.5 * s, -3.5 * s, 1.5 * s, 7 * s);
  // gifted — золотой ореол
  if (bee.gifted) {
    ctx.strokeStyle = '#ffcf4d';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, 11 * s, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

// космос: локация покупки Лунных и Звёздных амулетов
function drawSpace() {
  const W = viewW, H = viewH;
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#0a0e2a');
  g.addColorStop(0.6, '#181243');
  g.addColorStop(1, '#241452');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // сцена рассчитана на 960x600 — центрируем в актуальный вид
  const ox = (W - 960) / 2, oy = (H - 600) / 2;
  ctx.save();
  ctx.translate(ox, oy);
  // туманности
  for (const [nx, ny, nr, col] of [[220, 150, 130, 'rgba(120,80,220,0.14)'], [700, 220, 160, 'rgba(60,140,220,0.12)'], [480, 90, 100, 'rgba(220,80,180,0.10)']]) {
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.ellipse(nx, ny, nr, nr * 0.55, 0.5, 0, Math.PI * 2); ctx.fill();
  }
  // звёзды
  for (const s of spaceStars) {
    ctx.globalAlpha = 0.5 + 0.5 * Math.abs(Math.sin(s.tw + time * 1.5));
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;

  // планета-земля далеко снизу
  ctx.fillStyle = '#2d5a9e';
  ctx.beginPath(); ctx.arc(480, 760, 220, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#4d8f4f';
  ctx.beginPath(); ctx.ellipse(420, 640, 60, 24, 0.4, 0, Math.PI * 2); ctx.ellipse(560, 660, 40, 16, -0.3, 0, Math.PI * 2); ctx.fill();

  // заголовок
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 18px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(AMULET_KINDS[spaceMode].spaceName + ' — выбери амулет (E)', 480, 42);
  ctx.font = '12px sans-serif';
  ctx.fillStyle = '#a9b8e8';
  ctx.fillText('Статы случайные. Тиры есть только у Звёздного амулета. Можно носить Лунный, Звёздный и Амулет жука одновременно', 480, 62);

  // пьедесталы с амулетами
  spacePedestals().forEach((t, i) => {
    const pp = spacePedestalPos(i);
    const price = t.price;
    const afford = state.honey >= price;
    const near = Math.hypot(spacePlayer.x - pp.x, spacePlayer.y - pp.y) < 80;
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    ctx.fillRect(pp.x - 34, pp.y + 16, 68, 60);
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.fillRect(pp.x - 34, pp.y + 16, 68, 8);
    // амулет
    const bob = Math.sin(time * 2 + i) * 5;
    ctx.fillStyle = t.color;
    ctx.beginPath();
    ctx.arc(pp.x, pp.y - 24 + bob, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.beginPath(); ctx.ellipse(pp.x - 7, pp.y - 31 + bob, 6, 9, -0.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(pp.x, pp.y - 24 + bob, 20, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText(t.name, pp.x, pp.y + 100);
    ctx.font = '12px sans-serif';
    ctx.fillStyle = afford ? '#7ee87e' : '#ff8a8a';
    ctx.fillText(fmt(price) + ' мёда', pp.x, pp.y + 116);
    ctx.font = '11px sans-serif';
    ctx.fillStyle = '#cdd6ff';
    ctx.fillText(t.stats + ' стата · +' + t.min + '…' + t.max + '%', pp.x, pp.y + 130);
    if (near) {
      ctx.fillStyle = '#ffd94d';
      ctx.font = 'bold 12px sans-serif';
      ctx.fillText('E — получить', pp.x, pp.y - 56 + bob);
    }
  });

  // портал возврата
  const nearExit = Math.hypot(spacePlayer.x - 480, spacePlayer.y - 545) < 75;
  ctx.strokeStyle = nearExit ? '#ffd94d' : '#8fb0ff';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(480, 545, 60, 22, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(143,176,255,0.4)';
  ctx.beginPath(); ctx.ellipse(480, 545, 44, 15 + Math.sin(time * 3) * 3, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 12px sans-serif';
  ctx.fillText('ВЕРНУТЬСЯ НА ЗЕМЛЮ (E)', 480, 585);

  // астронавт (игрок)
  const bob2 = Math.sin(player.anim) * 2;
  drawShadow(spacePlayer.x, spacePlayer.y + 14, 12, 5, 0.3);
  ctx.save();
  ctx.translate(spacePlayer.x, spacePlayer.y + bob2);
  ctx.fillStyle = '#e8ecf4';
  ctx.beginPath(); ctx.arc(0, -6, 13, 0, Math.PI * 2); ctx.fill();
  ctx.fillRect(-10, 4, 20, 12);
  ctx.fillStyle = '#22304a';
  ctx.beginPath(); ctx.ellipse(player.dir * 4, -8, 7, 5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#c9d2e2';
  ctx.fillRect(-16, -4, 5, 12);
  ctx.fillRect(11, -4, 5, 12);
  ctx.restore();

  ctx.restore();

  // HUD: мёд и пыльца
  const bag = getBag();
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(8, 8, 260, 50);
  ctx.fillStyle = '#ffcf4d';
  ctx.font = 'bold 14px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('Мёд: ' + fmt(state.honey), 16, 30);
  ctx.fillStyle = '#fff';
  ctx.font = '12px sans-serif';
  ctx.fillText('Пыльца: ' + fmt(state.pollen) + ' / ' + fmt(bag.cap), 16, 48);
}

// ---------------- Реалм Королевского жука (арена 960×600, масштабируется под экран) ----------------
function drawBossRealm(W, H) {
  ctx.fillStyle = '#191022';
  ctx.fillRect(0, 0, W, H);
  const k = Math.min(W / BOSS_REALM.w, H / BOSS_REALM.h);
  ctx.save();
  ctx.translate((W - BOSS_REALM.w * k) / 2, (H - BOSS_REALM.h * k) / 2);
  ctx.scale(k, k);

  // пещера: пол-арена
  ctx.fillStyle = '#2b1e3c';
  ctx.beginPath(); ctx.ellipse(480, 320, 440, 260, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#33244a';
  ctx.beginPath(); ctx.ellipse(480, 310, 400, 230, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(200,107,255,0.25)';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(480, 310, 400, 230, 0, 0, Math.PI * 2); ctx.stroke();
  // трещины и камни
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.lineWidth = 2;
  for (const [cx, cy, len, a] of [[300, 380, 70, 0.5], [640, 300, 90, -0.4], [480, 430, 60, 0.2], [220, 260, 80, 1.1], [740, 420, 55, 0.9]]) {
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(a) * len, cy + Math.sin(a) * len * 0.5);
    ctx.stroke();
  }
  // сталагмиты
  for (const [sx, sy, s] of [[90, 120, 1.2], [870, 140, 1], [150, 520, 0.9], [820, 540, 1.3], [480, 70, 1.1]]) {
    ctx.fillStyle = '#241a30';
    ctx.beginPath();
    ctx.moveTo(sx - 24 * s, sy);
    ctx.lineTo(sx, sy - 60 * s);
    ctx.lineTo(sx + 24 * s, sy);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(200,107,255,0.12)';
    ctx.beginPath(); ctx.arc(sx, sy - 52 * s, 5 * s, 0, Math.PI * 2); ctx.fill();
  }

  // телеграф удара — красная зона на запомненной позиции игрока
  if (boss && !boss.dead && boss.aiState === 'aim' && boss.slamTarget) {
    const t = boss.slamTarget;
    const prog = 1 - Math.max(0, boss.aimTimer) / (boss.aimTotal || 1);
    ctx.fillStyle = 'rgba(255,80,80,' + (0.14 + prog * 0.22) + ')';
    ctx.beginPath(); ctx.arc(t.x, t.y, BOSS_AI.slamRadius, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,110,110,0.8)';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([10, 8]);
    ctx.beginPath(); ctx.arc(t.x, t.y, BOSS_AI.slamRadius, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(255,140,140,0.9)';
    ctx.beginPath(); ctx.arc(t.x, t.y, 10 + prog * 26, 0, Math.PI * 2); ctx.fill();
  }
  // вспышка удара
  if (boss && boss.slamFx) {
    const f = boss.slamFx;
    const p = 1 - f.t / 0.6;
    ctx.strokeStyle = 'rgba(255,120,120,' + (f.t / 0.6) + ')';
    ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(f.x, f.y, BOSS_AI.slamRadius * (0.3 + p * 1.2), 0, Math.PI * 2); ctx.stroke();
  }

  // портал выхода
  const nearExit = Math.hypot(realmPlayer.x - BOSS_REALM.exit.x, realmPlayer.y - BOSS_REALM.exit.y) < 80;
  ctx.strokeStyle = nearExit ? '#ffd94d' : '#c86bff';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(BOSS_REALM.exit.x, BOSS_REALM.exit.y, 60, 22, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(200,107,255,0.4)';
  ctx.beginPath(); ctx.ellipse(BOSS_REALM.exit.x, BOSS_REALM.exit.y, 44, 15 + Math.sin(time * 3) * 3, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 12px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('ВЫЙТИ ИЗ ЛОГОВА (E)', BOSS_REALM.exit.x, BOSS_REALM.exit.y + 42);

  // босс
  if (boss) {
    const b = boss;
    if (b.dead) {
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.font = 'bold 12px sans-serif';
      ctx.fillText('Жук повержен! Возродится через ' + Math.ceil(b.respawn) + 'с', BOSS_REALM.home.x, BOSS_REALM.home.y - 40);
    } else {
      const bob = Math.sin(time * 2.4) * 3;
      const shiver = b.aiState === 'aim' ? Math.sin(time * 40) * 2 : 0;
      drawShadow(b.x, b.y + 26, 34, 10, 0.35);
      ctx.save();
      ctx.translate(b.x + shiver, b.y + bob);
      ctx.fillStyle = b.hitFlash > 0 ? '#ffd0ff' : '#5e2f86';
      ctx.beginPath(); ctx.ellipse(0, 0, 32, 22, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#3a1d55';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, -22); ctx.lineTo(0, 22); ctx.stroke();
      ctx.fillStyle = b.hitFlash > 0 ? '#ffe6ff' : '#7a3fb0';
      ctx.beginPath(); ctx.arc(b.dir * 26, -14, 13, 0, Math.PI * 2); ctx.fill();
      // глаза: светятся красным при прицеливании
      ctx.fillStyle = b.aiState === 'aim' ? '#ff5050' : '#fff';
      ctx.beginPath(); ctx.arc(b.dir * 30, -16, 2.4, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#d9c7ee';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(b.dir * 30, -22); ctx.quadraticCurveTo(b.dir * 44, -34, b.dir * 38, -42); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(b.dir * 32, -20); ctx.quadraticCurveTo(b.dir * 50, -26, b.dir * 54, -36); ctx.stroke();
      ctx.fillStyle = '#ffcf4d';
      ctx.fillRect(b.dir * 20, -32, 12, 5);
      ctx.beginPath();
      ctx.moveTo(b.dir * 20, -32); ctx.lineTo(b.dir * 22, -38); ctx.lineTo(b.dir * 25, -32);
      ctx.moveTo(b.dir * 25, -32); ctx.lineTo(b.dir * 28, -38); ctx.lineTo(b.dir * 31, -32);
      ctx.fill();
      ctx.restore();
      // HP-бар
      const frac = Math.max(0, b.hp / bossMaxHp());
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.fillRect(b.x - 40, b.y - 46, 80, 7);
      ctx.fillStyle = '#c86bff';
      ctx.fillRect(b.x - 40, b.y - 46, 80 * frac, 7);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 11px sans-serif';
      ctx.fillText('КОРОЛЕВСКИЙ ЖУК', b.x, b.y - 52);
      if (b.aiState === 'chase') {
        ctx.fillStyle = '#ffb0b0';
        ctx.font = '10px sans-serif';
        ctx.fillText('жук приближается...', b.x, b.y - 64);
      } else if (b.aiState === 'aim') {
        ctx.fillStyle = '#ff7070';
        ctx.font = 'bold 10px sans-serif';
        ctx.fillText('БЕГИ ИЗ КРАСНОЙ ЗОНЫ!', b.x, b.y - 64);
      }
    }
  }

  // игрок
  const bob2 = Math.sin(player.anim) * 2;
  drawShadow(realmPlayer.x, realmPlayer.y + 14, 12, 5, 0.35);
  ctx.save();
  ctx.translate(realmPlayer.x, realmPlayer.y + bob2);
  ctx.fillStyle = '#3b6fd4';
  ctx.fillRect(-9, -14, 18, 22);
  ctx.fillStyle = '#f2c9a0';
  ctx.beginPath(); ctx.arc(0, -20, 9, 0, Math.PI * 2); ctx.fill();
  if (state.hat !== 'none') {
    ctx.fillStyle = state.hat === 'crown' ? '#ffcf4d' : '#e8e8e8';
    ctx.beginPath(); ctx.ellipse(0, -27, 10, 4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(-6, -33, 12, 7);
  }
  ctx.restore();

  // заголовок
  ctx.fillStyle = '#e8d5ff';
  ctx.font = 'bold 16px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Логово Королевского жука', 480, 26);
  ctx.font = '11px sans-serif';
  ctx.fillStyle = '#b49ad4';
  ctx.fillText('Бей инструментом вплотную и уворачивайся от ударов по красной зоне', 480, 44);
  ctx.textAlign = 'left';

  ctx.restore();

  // HUD: мёд и пыльца
  const bag = getBag();
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(8, 8, 260, 50);
  ctx.fillStyle = '#ffcf4d';
  ctx.font = 'bold 14px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('Мёд: ' + fmt(state.honey), 16, 30);
  ctx.fillStyle = '#fff';
  ctx.font = '12px sans-serif';
  ctx.fillText('Пыльца: ' + fmt(state.pollen) + ' / ' + fmt(bag.cap), 16, 48);

  // сообщения (в реалме карта не рисуется — дублируем ленту)
  let my = H - 24;
  ctx.textAlign = 'left';
  for (let i = messages.length - 1; i >= 0; i--) {
    ctx.globalAlpha = Math.min(1, messages[i].ttl);
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    const mw = ctx.measureText(messages[i].text).width + 12;
    ctx.fillRect(8, my - 13, mw, 18);
    ctx.fillStyle = '#fff';
    ctx.font = '12px sans-serif';
    ctx.fillText(messages[i].text, 14, my);
    my -= 22;
  }
  ctx.globalAlpha = 1;
}

function render() {
  const W = viewW, H = viewH;
  if (canvasEl && canvasEl.width > 0) {
    const k = canvasEl.width / W;
    ctx.setTransform(k, 0, 0, k, 0, 0);
  }
  if (spaceMode) { drawSpace(); return; }
  if (bossRealm) { drawBossRealm(W, H); return; }
  ctx.fillStyle = '#6da24f';
  ctx.fillRect(0, 0, W, H);

  ctx.save();
  ctx.translate(-camera.x, -camera.y);

  // трава с текстурой
  ctx.fillStyle = grassPattern || '#8fce6e';
  ctx.fillRect(camera.x - 20, camera.y - 20, W + 40, H + 40);

  // граница мира
  ctx.strokeStyle = 'rgba(40,70,30,0.55)';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, WORLD.w - 10, WORLD.h - 10);

  // зоны местности
  for (const z of ZONES) {
    if (z.x > camera.x + W || z.x + z.w < camera.x || z.y > camera.y + H || z.y + z.h < camera.y) continue;
    ctx.fillStyle = z.tint;
    ctx.globalAlpha = 0.55;
    // рваные края вместо строгих прямоугольников
    ctx.beginPath();
    const steps = 14;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const wob = Math.sin(t * 9 + z.x * 0.01) * 26;
      const px = z.x + z.w * t, py = z.y + wob * 0.6;
      i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
    }
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const wob = Math.sin(t * 7 + z.y * 0.013) * 26;
      ctx.lineTo(z.x + z.w + wob * 0.6, z.y + z.h * t);
    }
    for (let i = steps; i >= 0; i--) {
      const t = i / steps;
      const wob = Math.sin(t * 8 + z.x * 0.017) * 26;
      ctx.lineTo(z.x + z.w * t, z.y + z.h + wob * 0.6);
    }
    for (let i = steps; i >= 0; i--) {
      const t = i / steps;
      const wob = Math.sin(t * 6 + z.y * 0.019) * 26;
      ctx.lineTo(z.x + wob * 0.6, z.y + z.h * t);
    }
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  // пруд
  {
    const bob = Math.sin(time * 1.2) * 2;
    ctx.fillStyle = 'rgba(90,150,200,0.25)';
    ctx.beginPath();
    ctx.ellipse(POND.x + 4, POND.y + 6, POND.rx + 8, POND.ry + 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5f9ec4';
    ctx.beginPath();
    ctx.ellipse(POND.x, POND.y + bob, POND.rx, POND.ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.beginPath();
    ctx.ellipse(POND.x - 22, POND.y - 14 + bob, 30, 12, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      const ph = time * 1.5 + i * 2.1;
      ctx.beginPath();
      ctx.ellipse(POND.x + Math.sin(ph) * 20, POND.y + Math.cos(ph * 0.8) * 12 + bob, 12 + (ph % 2) * 8, 5 + (ph % 2) * 3, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = '#7fbf6a';
    ctx.beginPath();
    ctx.ellipse(POND.x + POND.rx - 12, POND.y + 18, 9, 5, 0.4, 0, Math.PI * 2);
    ctx.fill();
  }

  // грунтовые дорожки (извилистые)
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const pass of [0, 1]) {
    ctx.strokeStyle = pass === 0 ? '#cdb887' : '#e0cfa4';
    ctx.lineWidth = pass === 0 ? 26 : 18;
    for (const path of PATHS) {
      ctx.beginPath();
      for (let i = 0; i < path.length; i++) {
        const [px, py] = path[i];
        const wob = pass === 0 ? 0 : Math.sin(i * 2.7 + px * 0.01) * 4;
        i === 0 ? ctx.moveTo(px, py + wob) : ctx.lineTo(px, py + wob);
      }
      ctx.stroke();
    }
  }
  // крапинки на дорожках
  ctx.fillStyle = 'rgba(120,100,70,0.35)';
  for (const path of PATHS) {
    for (let i = 0; i < path.length - 1; i++) {
      const [ax, ay] = path[i], [bx, by] = path[i + 1];
      const seg = Math.hypot(bx - ax, by - ay);
      for (let s = 0; s < seg / 22; s++) {
        const t = Math.random();
        ctx.beginPath();
        ctx.arc(ax + (bx - ax) * t + (Math.random() - 0.5) * 16, ay + (by - ay) * t + (Math.random() - 0.5) * 16, 1.6 + Math.random() * 1.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  ctx.lineCap = 'butt';

  // заборчик вокруг улья
  {
    const fx = HIVE.x - 120, fy = HIVE.y - 110, fw = 260, fh = 240;
    ctx.strokeStyle = '#8a6a3f';
    ctx.lineWidth = 5;
    const post = (px, py) => {
      ctx.fillStyle = '#9c7845';
      ctx.fillRect(px - 3, py - 14, 6, 20);
      ctx.fillStyle = 'rgba(0,0,0,0.15)';
      ctx.fillRect(px - 3, py + 2, 6, 4);
    };
    for (let px = fx; px <= fx + fw; px += 32) { post(px, fy); post(px, fy + fh); }
    for (let py = fy + 16; py < fy + fh; py += 32) { post(fx, py); post(fx + fw, py); }
    ctx.lineWidth = 4;
    for (let py = fy + 16; py < fy + fh; py += 32) {
      ctx.beginPath(); ctx.moveTo(fx, py); ctx.lineTo(fx + fw, py); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(fx, py); ctx.lineTo(fx, py + 16); ctx.stroke();
    }
    ctx.beginPath(); ctx.moveTo(fx, fy + fh - 8); ctx.lineTo(fx + 52, fy + fh - 8); ctx.stroke();
  }

  // декорации (только видимые)
  for (const d of decor) {
    if (d.x < camera.x - 60 || d.x > camera.x + W + 60 || d.y < camera.y - 60 || d.y > camera.y + H + 60) continue;
    drawDecor(d);
  }

  // поля
  for (const f of FIELDS) {
    const unlocked = !!state.fields[f.id];
    ctx.fillStyle = unlocked ? f.hue : '#7a9c62';
    ctx.globalAlpha = unlocked ? 1 : 0.55;
    ctx.fillRect(f.x, f.y, FW(f), FH(f));
    ctx.globalAlpha = 1;
    ctx.strokeStyle = unlocked ? 'rgba(255,255,255,0.5)' : 'rgba(0,0,0,0.35)';
    ctx.lineWidth = 3;
    ctx.strokeRect(f.x, f.y, FW(f), FH(f));
    ctx.fillStyle = unlocked ? 'rgba(0,0,0,0.55)' : 'rgba(0,0,0,0.6)';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(f.name + (unlocked ? '' : ' — ' + fmt(f.cost) + ' мёда'), f.x + FW(f) / 2, f.y - 6);
  }

  // цветы
  for (const fl of flowers) {
    const f = FIELDS.find(ff => ff.id === fl.field);
    if (!state.fields[f.id]) continue;
    const fullness = fl.pollen / fl.max;
    const size = 5 + fullness * 5;
    const swayX = Math.sin(fl.sway) * 1.5;
    const col = fl.color === 'red' ? '#ff6b6b' : fl.color === 'blue' ? '#5c9dff' : '#f5f5f5';
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(fl.x + swayX, fl.y, size, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath();
    ctx.arc(fl.x + swayX, fl.y, size * 0.35, 0, Math.PI * 2);
    ctx.fill();
    if (fullness < 0.99) {
      ctx.fillStyle = 'rgba(0,0,0,0.4)';
      ctx.fillRect(fl.x - 8, fl.y + size + 3, 16, 3);
      ctx.fillStyle = '#ffe066';
      ctx.fillRect(fl.x - 8, fl.y + size + 3, 16 * fullness, 3);
    }
  }

  // улей
  drawShadow(HIVE.x, HIVE.y + 36, 54, 14, 0.25);
  ctx.fillStyle = '#d9a441';
  ctx.beginPath();
  ctx.ellipse(HIVE.x, HIVE.y, 46, 40, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#b9852e';
  ctx.fillRect(HIVE.x - 46, HIVE.y - 8, 92, 6);
  ctx.fillRect(HIVE.x - 40, HIVE.y + 8, 80, 6);
  ctx.fillRect(HIVE.x - 30, HIVE.y - 24, 60, 6);
  ctx.fillStyle = '#5b3a12';
  ctx.beginPath();
  ctx.ellipse(HIVE.x, HIVE.y + 18, 12, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('УЛЕЙ (E)', HIVE.x, HIVE.y + 60);

  // Полярный медведь
  {
    const b = POLAR_BEAR;
    const bob = Math.sin(time * 1.6) * 2;
    drawShadow(b.x, b.y + 22, 26, 8, 0.25);
    ctx.save();
    ctx.translate(b.x, b.y + bob);
    ctx.fillStyle = '#f0f4f8';
    ctx.beginPath(); ctx.ellipse(0, 0, 24, 17, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(0, -23, 14, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(-10, -34, 5, 0, Math.PI * 2); ctx.arc(10, -34, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#dce6ee';
    ctx.beginPath(); ctx.ellipse(0, -18, 7, 5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#2a2f38';
    ctx.beginPath(); ctx.arc(0, -20, 2.2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(-5, -26, 1.8, 0, Math.PI * 2); ctx.arc(5, -26, 1.8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e2e9f0';
    ctx.fillRect(-18, 12, 10, 10);
    ctx.fillRect(8, 12, 10, 10);
    ctx.restore();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('ПОЛЯРНЫЙ МЕДВЕДЬ (E)', b.x, b.y + 42);
    if (state.polarQuest) {
      const q = state.polarQuest;
      const txt = q.name + ': ' + fmt(Math.min(state.stats[q.key] || 0, q.need)) + '/' + fmt(q.need);
      const w = ctx.measureText(txt).width + 14;
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.fillRect(b.x - w / 2, b.y - 60, w, 18);
      ctx.fillStyle = '#cfe6ff';
      ctx.fillText(txt, b.x, b.y - 47);
    }
  }

  /* [IC] отрисовка конвертеров временно отключена
  // мгновенные конвертеры
  for (const c of INSTANT_CONVERTERS) {
    const locked = state.bees.length < c.bees;
    const cd = state.ic[c.id] || 0;
    drawShadow(c.x, c.y + 24, 30, 9, 0.25);
    ctx.fillStyle = locked ? '#8a8a95' : cd > 0 ? '#9a7a55' : '#d0604f';
    ctx.fillRect(c.x - 17, c.y - 14, 34, 36);
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.fillRect(c.x - 17, c.y + 8, 34, 14);
    ctx.fillStyle = locked ? '#6a6a75' : cd > 0 ? '#7a5c40' : '#a8453a';
    ctx.beginPath();
    ctx.moveTo(c.x - 22, c.y - 14);
    ctx.lineTo(c.x + 22, c.y - 14);
    ctx.lineTo(c.x + 9, c.y - 26);
    ctx.lineTo(c.x - 9, c.y - 26);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = locked ? '#555' : cd > 0 ? '#ffd06a' : '#7dffa8';
    ctx.beginPath();
    ctx.arc(c.x, c.y - 2, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(c.name.toUpperCase(), c.x, c.y + 38);
    ctx.font = '9px sans-serif';
    ctx.fillStyle = locked ? '#ffd6d6' : cd > 0 ? '#ffe9c9' : '#c9ffd9';
    ctx.fillText(locked ? 'нужно ' + c.bees + ' пчёл' : cd > 0 ? '⏳ ' + Math.ceil(cd) + 'с' : 'E — конвертировать', c.x, c.y + 50);
  }
  */

  // поливалки
  if (state.placedSprinklers.length > 0) {
    const spDef = SPRINKLERS.find(s => s.id === state.sprinkler);
    for (const sp of state.placedSprinklers) {
      ctx.fillStyle = 'rgba(110,180,255,0.07)';
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, spDef.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(110,180,255,0.25)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      drawShadow(sp.x, sp.y + 10, 12, 4, 0.2);
      ctx.fillStyle = '#4a90d9';
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#dfe9f5';
      ctx.fillRect(sp.x - 2, sp.y - 16, 4, 10);
      const a0 = time * 4;
      ctx.strokeStyle = 'rgba(140,200,255,0.8)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 3; i++) {
        const a = a0 + i * (Math.PI * 2 / 3);
        ctx.beginPath();
        ctx.moveTo(sp.x, sp.y - 16);
        ctx.quadraticCurveTo(sp.x + Math.cos(a) * 14, sp.y - 24, sp.x + Math.cos(a) * 24, sp.y - 14);
        ctx.stroke();
      }
    }
  }

  // мобы
  for (const m of mobs) {
    if (m.dead) continue;
    const k = MOB_KINDS[m.kind];
    drawShadow(m.x, m.y + k.size * 0.55, k.size * 0.85, k.size * 0.3, 0.18);
    ctx.save();
    ctx.translate(m.x, m.y);
    if (m.hitFlash > 0) { ctx.globalAlpha = 0.6; }
    ctx.fillStyle = k.color;
    ctx.beginPath();
    ctx.ellipse(0, 0, k.size, k.size * 0.7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#111';
    ctx.beginPath();
    ctx.arc(m.dir * k.size * 0.5, -2, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    // хп-бар
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(-16, -k.size - 10, 32, 4);
    ctx.fillStyle = '#ff5252';
    ctx.fillRect(-16, -k.size - 10, 32 * (m.hp / m.max), 4);
    ctx.restore();
  }

  // токены
  for (const tk of tokens) {
    const def = TOKENS[tk.type];
    const pop = 1 + Math.sin(tk.t * 5) * 0.12;
    drawShadow(tk.x, tk.y + 12, 8, 3, 0.15);
    ctx.save();
    ctx.translate(tk.x, tk.y);
    ctx.scale(pop, pop);
    ctx.fillStyle = def.color;
    ctx.beginPath();
    ctx.arc(0, 0, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#333';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(def.icon, 0, 1);
    ctx.textBaseline = 'alphabetic';
    ctx.restore();
  }

  // метки (зоны на поле)
  for (const m of marks) {
    const blink = m.ttl < 2 && Math.floor(m.t * 4) % 2 === 0;
    if (blink) continue;
    const col = m.kind === 'pollen' ? '182,255,126' : '255,217,77';
    ctx.fillStyle = 'rgba(' + col + ',0.13)';
    ctx.beginPath();
    ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.setLineDash([6, 5]);
    ctx.strokeStyle = 'rgba(' + col + ',0.75)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = 'rgba(' + col + ',0.35)';
    ctx.lineWidth = 1.5;
    for (let k = 0; k < 3; k++) {
      const a = m.t * 0.8 + k * Math.PI * 2 / 3;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r - 8, a, a + 0.9);
      ctx.stroke();
    }
  }

  // ссылки конвертации из медовых меток
  if (honeyMarkStacks() > 0) {
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = 'rgba(255,217,77,0.65)';
    ctx.lineWidth = 2;
    for (const b of state.bees) {
      if (b.state !== 'link') continue;
      ctx.beginPath();
      ctx.moveTo(b.x, b.y);
      ctx.lineTo(player.x, player.y);
      ctx.stroke();
    }
    ctx.setLineDash([]);
  }

  // треугольники Вектора
  for (const t of triangles) {
    const blink = t.ttl - t.t < 1 && Math.floor(t.t * 5) % 2 === 0;
    if (blink) continue;
    ctx.beginPath();
    ctx.moveTo(t.x1, t.y1);
    ctx.lineTo(t.x2, t.y2);
    ctx.lineTo(t.x3, t.y3);
    ctx.closePath();
    ctx.fillStyle = 'rgba(200,180,255,0.10)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(200,180,255,0.85)';
    ctx.lineWidth = 2;
    ctx.stroke();
    const cx3 = (t.x1 + t.x2 + t.x3) / 3, cy3 = (t.y1 + t.y2 + t.y3) / 3;
    ctx.fillStyle = 'rgba(200,180,255,0.9)';
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(Math.max(0, t.ttl - t.t).toFixed(1) + 'с', cx3, cy3);
  }

  // пыльцевая дымка
  for (const h of hazes) {
    const pulse = 1 + 0.05 * Math.sin(h.t * 2);
    ctx.fillStyle = 'rgba(255,246,168,0.10)';
    ctx.beginPath();
    ctx.arc(h.x, h.y, h.r * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,246,168,0.55)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,246,168,0.5)';
    for (let k = 0; k < 6; k++) {
      const a = h.t * 0.7 + k * Math.PI / 3;
      const rr = h.r * (0.55 + 0.25 * Math.sin(h.t * 1.3 + k));
      ctx.beginPath();
      ctx.arc(h.x + Math.cos(a) * rr, h.y + Math.sin(a) * rr * 0.6, 6 + 2 * Math.sin(h.t + k), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // пуховые бомбочки
  for (const b of fuzzBombs) {
    const blink = b.ttl < 2 && Math.floor(b.t * 5) % 2 === 0;
    if (blink) continue;
    drawShadow(b.x, b.y + 10, 9, 3, 0.14);
    ctx.fillStyle = 'rgba(244,244,244,0.95)';
    ctx.beginPath();
    ctx.arc(b.x, b.y, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    for (let k = 0; k < 5; k++) {
      const a = b.t * 2.4 + k * Math.PI * 2 / 5;
      ctx.beginPath();
      ctx.arc(b.x + Math.cos(a) * 12, b.y + Math.sin(a) * 12, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(200,200,190,0.7)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(b.x, b.y, 10, 0, Math.PI * 2);
    ctx.stroke();
  }

  // пузыри
  for (const b of bubbles) {
    const bob2 = Math.sin(b.t * 3) * 3;
    drawShadow(b.x, b.y + 16, 20, 7, 0.12);
    ctx.fillStyle = 'rgba(170,220,255,0.45)';
    ctx.beginPath();
    ctx.arc(b.x, b.y + bob2, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.8)';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath();
    ctx.arc(b.x - 10, b.y + bob2 - 10, 7.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // мишени Точной пчелы
  for (const m of targets) {
    const blink = m.ttl - m.t < 3 && Math.floor(m.t * 4) % 2 === 0;
    if (!blink) {
      ctx.strokeStyle = m.hit ? '#7dffa8' : '#c86bff';
      ctx.fillStyle = m.hit ? 'rgba(125,255,168,0.25)' : 'rgba(198,107,255,0.15)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.far ? 20 : 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(m.x, m.y, 4, 0, Math.PI * 2);
      ctx.fillStyle = m.hit ? '#7dffa8' : '#c86bff';
      ctx.fill();
    }
  }

  // лягушки Головастика
  for (const f of frogs) {
    const hop = Math.abs(Math.sin(f.hopT / f.hopDur * Math.PI)) * 18;
    if (f.tongue > 0 && f.tongueTarget) {
      ctx.strokeStyle = '#ff9ecb';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(f.x, f.y - hop - 8);
      ctx.lineTo(f.tongueTarget.x, f.tongueTarget.y);
      ctx.stroke();
    }
    drawShadow(f.x, f.y + 10, 21, 6, 0.2);
    // задние лапы
    ctx.fillStyle = f.gifted ? '#d4b23c' : '#5ab84a';
    ctx.beginPath();
    ctx.ellipse(f.x - 16, f.y - hop + 6, 9, 5, 0.6, 0, Math.PI * 2);
    ctx.ellipse(f.x + 16, f.y - hop + 6, 9, 5, -0.6, 0, Math.PI * 2);
    ctx.fill();
    // ступни
    ctx.beginPath();
    ctx.ellipse(f.x - 22, f.y - hop + 11, 6, 3, 0.3, 0, Math.PI * 2);
    ctx.ellipse(f.x + 22, f.y - hop + 11, 6, 3, -0.3, 0, Math.PI * 2);
    ctx.fill();
    // тело
    ctx.fillStyle = f.gifted ? '#e8c84a' : '#6ecf5c';
    ctx.beginPath();
    ctx.ellipse(f.x, f.y - hop, 19, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    // передние лапы
    ctx.fillStyle = f.gifted ? '#d4b23c' : '#5ab84a';
    ctx.beginPath();
    ctx.ellipse(f.x - 12, f.y - hop + 9, 4.5, 6, 0.4, 0, Math.PI * 2);
    ctx.ellipse(f.x + 12, f.y - hop + 9, 4.5, 6, -0.4, 0, Math.PI * 2);
    ctx.fill();
    // глаза
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(f.x - 7.5, f.y - hop - 12, 6, 0, Math.PI * 2);
    ctx.arc(f.x + 7.5, f.y - hop - 12, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#222';
    ctx.beginPath();
    ctx.arc(f.x - 7.5, f.y - hop - 12, 2.7, 0, Math.PI * 2);
    ctx.arc(f.x + 7.5, f.y - hop - 12, 2.7, 0, Math.PI * 2);
    ctx.fill();
    if (f.gifted) {
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('★', f.x, f.y - hop - 24);
    }
  }

  // шарики Пловчихи
  for (const b of balloons) {
    const bob = Math.sin(b.t * 2.2) * 4;
    const col = b.gold ? '#ffd94d' : '#8ac6ff';
    if (b.state === 'float') {
      // аура на земле под шариком
      const aura = buffStacks('balloon_aura');
      ctx.fillStyle = b.gold ? 'rgba(255,217,77,0.12)' : 'rgba(138,198,255,0.12)';
      ctx.beginPath();
      ctx.ellipse(b.x, b.y + 26, 60, 24, 0, 0, Math.PI * 2);
      ctx.fill();
      if (aura > 0) {
        ctx.strokeStyle = b.gold ? 'rgba(255,217,77,0.5)' : 'rgba(138,198,255,0.5)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    }
    // верёвочка
    ctx.strokeStyle = 'rgba(255,255,255,0.6)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(b.x, b.y + bob + 12);
    ctx.quadraticCurveTo(b.x + 4, b.y + bob + 20, b.x, b.y + bob + 26);
    ctx.stroke();
    drawShadow(b.x, b.y + bob + 28, 8, 3, 0.1);
    // сам шар
    ctx.fillStyle = b.state === 'return' ? col : col;
    ctx.beginPath();
    ctx.ellipse(b.x, b.y + bob, 13, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = b.gold ? '#b8912a' : '#5a90cc';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    // блик
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.beginPath();
    ctx.ellipse(b.x - 4, b.y + bob - 6, 3, 5, -0.5, 0, Math.PI * 2);
    ctx.fill();
    // индикатор заполнения
    if (b.state === 'float') {
      const frac = Math.min(1, b.pollen / b.cap);
      ctx.fillStyle = 'rgba(0,0,0,0.4)';
      ctx.fillRect(b.x - 12, b.y + bob + 22, 24, 4);
      ctx.fillStyle = b.gold ? '#ffd94d' : '#7ee87e';
      ctx.fillRect(b.x - 12, b.y + bob + 22, 24 * frac, 4);
    }
    if (b.gold) {
      ctx.fillStyle = '#ffd94d';
      ctx.font = 'bold 10px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('★', b.x, b.y + bob - 22);
    }
  }

  // Лунный генератор
  {
    const m = MOON_GEN;
    drawShadow(m.x, m.y + 24, 30, 9, 0.25);
    ctx.fillStyle = '#8ea3b8';
    ctx.fillRect(m.x - 22, m.y - 20, 44, 44);
    ctx.fillStyle = '#6f8399';
    ctx.fillRect(m.x - 22, m.y - 20, 44, 8);
    ctx.fillStyle = '#cfe6ff';
    ctx.beginPath(); ctx.arc(m.x, m.y + 2, 12, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#9db4cc';
    ctx.beginPath(); ctx.arc(m.x - 4, m.y - 2, 4, 0, Math.PI * 2); ctx.arc(m.x + 5, m.y + 6, 3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('ЛУННЫЙ ГЕНЕРАТОР (E)', m.x, m.y + 44);
  }

  // Звёздный алтарь
  {
    const s = STAR_ALTAR;
    drawShadow(s.x, s.y + 26, 30, 9, 0.25);
    ctx.fillStyle = '#cfd8e6';
    ctx.fillRect(s.x - 10, s.y - 14, 20, 40);
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + i * Math.PI * 2 / 5;
      const a2 = a + Math.PI / 5;
      ctx.lineTo(s.x + Math.cos(a) * 16, s.y - 26 + Math.sin(a) * 16);
      ctx.lineTo(s.x + Math.cos(a2) * 7, s.y - 26 + Math.sin(a2) * 7);
    }
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('ЗВЁЗДНЫЙ АЛТАРЬ (E)', s.x, s.y + 46);
  }

  // магазины на карте (палатки)
  for (const sh of MAP_SHOPS) {
    drawShadow(sh.x, sh.y + 26, 34, 10, 0.25);
    ctx.fillStyle = sh.hue;
    ctx.fillRect(sh.x - 26, sh.y - 10, 52, 36);
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.fillRect(sh.x - 26, sh.y + 12, 52, 14);
    ctx.fillStyle = sh.roof;
    ctx.beginPath();
    ctx.moveTo(sh.x - 32, sh.y - 10);
    ctx.lineTo(sh.x + 32, sh.y - 10);
    ctx.lineTo(sh.x + 14, sh.y - 28);
    ctx.lineTo(sh.x - 14, sh.y - 28);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.fillRect(sh.x - 8, sh.y + 2, 16, 24);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(sh.name + ' (E)', sh.x, sh.y + 46);
    if (Math.hypot(player.x - sh.x, player.y - sh.y) < 90) {
      const txt = 'E — открыть магазин';
      const w = ctx.measureText(txt).width + 14;
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      ctx.fillRect(sh.x - w / 2, sh.y - 52, w, 18);
      ctx.fillStyle = '#ffe9a8';
      ctx.fillText(txt, sh.x, sh.y - 39);
    }
  }

  // Блендер — станция крафта (как в оригинале: стоит у соснового леса)
  {
    const b = BLENDER;
    drawShadow(b.x, b.y + 24, 40, 12, 0.25);
    ctx.fillStyle = '#8a94a6';
    ctx.fillRect(b.x - 16, b.y - 6, 32, 30);
    ctx.fillStyle = '#6f7889';
    ctx.fillRect(b.x - 20, b.y + 18, 40, 8);
    ctx.fillStyle = '#b8f0ff';
    ctx.fillRect(b.x - 10, b.y + 2, 20, 16);
    const fill = Math.min(1, state.crafting ? (1 - state.crafting.left / CRAFT_TIME) : 0);
    if (fill > 0) {
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.fillRect(b.x - 10, b.y + 18 - 16 * fill, 20, 16 * fill);
    }
    ctx.fillStyle = '#c8556a';
    ctx.fillRect(b.x - 12, b.y - 16, 24, 12);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('БЛЕНДЕР (E)', b.x, b.y + 44);
    if (state.crafting) {
      const c = CRAFTS.find(x => x.id === state.crafting.id);
      ctx.fillStyle = '#ffe9a8';
      ctx.fillText(c.name + ': ' + Math.ceil(state.crafting.left) + 'с', b.x, b.y - 26);
    }
    ctx.textAlign = 'left';
  }

  // логово Королевского жука — вход в реалм (портал)
  {
    const l = KING_BEETLE;
    drawShadow(l.x, l.y + 26, 90, 20, 0.3);
    ctx.fillStyle = 'rgba(60,30,80,0.45)';
    ctx.beginPath(); ctx.ellipse(l.x, l.y + 6, 90, 46, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#4a2f5e';
    ctx.beginPath(); ctx.ellipse(l.x, l.y, 60, 28, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#33203f';
    ctx.beginPath(); ctx.ellipse(l.x, l.y + 6, 30, 14, 0, 0, Math.PI * 2); ctx.fill();
    // фиолетовый портал в глубину
    const pulse = 6 + Math.sin(time * 3) * 3;
    ctx.fillStyle = 'rgba(200,107,255,0.35)';
    ctx.beginPath(); ctx.ellipse(l.x, l.y + 6, 26 + pulse, 11 + pulse * 0.4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath(); ctx.ellipse(l.x, l.y + 6, 12, 5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('ЛОГОВО ЖУКА (E)', l.x, l.y + 62);
    if (Math.hypot(player.x - l.x, player.y - l.y) < 90) {
      const txt = 'E — спуститься в логово';
      const w = ctx.measureText(txt).width + 14;
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      ctx.fillRect(l.x - w / 2, l.y - 48, w, 18);
      ctx.fillStyle = '#ffe9a8';
      ctx.fillText(txt, l.x, l.y - 35);
    }
    ctx.textAlign = 'left';
  }

  // частицы
  for (const p of particles) {
    ctx.globalAlpha = Math.min(1, p.ttl * 2);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // пчёлы
  for (const bee of state.bees) drawBeeSprite(bee.x, bee.y, bee, 1);

  // игрок
  const bob = Math.sin(player.anim) * 2;
  drawShadow(player.x, player.y + 13, 13, 5, 0.25);
  ctx.save();
  ctx.translate(player.x, player.y + bob);
  ctx.fillStyle = '#3b6fd4';
  ctx.fillRect(-9, -14, 18, 22);
  ctx.fillStyle = '#f2c9a0';
  ctx.beginPath();
  ctx.arc(0, -20, 9, 0, Math.PI * 2);
  ctx.fill();
  if (state.hat !== 'none') {
    ctx.fillStyle = state.hat === 'crown' ? '#ffcf4d' : '#e8e8e8';
    ctx.beginPath();
    ctx.ellipse(0, -27, 10, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-6, -33, 12, 7);
  }
  ctx.fillStyle = '#2c3e50';
  ctx.fillRect(-9, 8, 5, 8);
  ctx.fillRect(4, 8, 5, 8);
  // инструмент
  ctx.strokeStyle = '#8a6b3a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(player.dir * 10, 0);
  ctx.lineTo(player.dir * 22, -10);
  ctx.stroke();
  ctx.restore();

  // радиус инструмента при сборе
  if (keys[' '] || mouse.down) {
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(player.x, player.y, getTool().radius, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();

  // виньетка
  const vg = ctx.createRadialGradient(W / 2, H / 2, 260, W / 2, H / 2, 560);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(10,20,10,0.24)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, W, H);

  // ---- HUD ----
  const bag = getBag();
  const slotsHud = state.hiveSlots || 25;
  const hasPolar = state.polarPower > 0 || state.polarQuest;
  const equipped = Object.values(state.amulets).filter(Boolean);
  const wornGuards = [getGuard('left'), getGuard('right')].filter(Boolean);
  const hudH = 104 + (hasPolar ? 22 : 0) + (equipped.length ? 22 : 0) + (wornGuards.length ? 22 : 0);
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(8, 8, 330, hudH);
  ctx.fillStyle = '#ffcf4d';
  ctx.font = 'bold 16px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('Мёд: ' + fmt(state.honey), 16, 30);
  ctx.fillStyle = '#fff';
  ctx.font = '13px sans-serif';
  ctx.fillText('Пыльца: ' + fmt(state.pollen) + ' / ' + fmt(bag.cap), 16, 50);
  ctx.fillText('Пчёл: ' + state.bees.length + '/' + slotsHud + '  Инструмент: ' + getTool().name, 16, 68);
  const pfHud = playerField();
  ctx.fillText('Поле: ' + (pfHud ? pfHud.name : 'вне поля'), 16, 86);
  const q = QUESTS[state.quest];
  if (q) {
    ctx.fillStyle = '#a8e6a1';
    ctx.fillText('Квест «' + q.name + '»: ' + questProgress(q).map(p => fmt(p.have) + '/' + fmt(p.need)).join(', '), 16, 104);
  }
  if (hasPolar) {
    ctx.fillStyle = '#cfe6ff';
    ctx.fillText(state.polarQuest
      ? 'Полярный медведь: ' + state.polarQuest.name + ' ' + fmt(polarQuestProgress()) + '/' + fmt(state.polarQuest.need)
      : 'Полярная мощь: +' + (state.polarPower * 5) + '% энергии пчёл', 16, 122);
  }
  if (equipped.length) {
    ctx.fillStyle = '#e8d9ff';
    ctx.fillText('Амулеты: ' + equipped.map(a => amuletName(a)).join(', '), 16, hasPolar ? 140 : 122);
  }
  if (wornGuards.length) {
    const gy = 104 + (hasPolar ? 22 : 0) + (equipped.length ? 22 : 0);
    ctx.fillStyle = '#ffe1c4';
    ctx.fillText('Наплечники: ' + wornGuards.map(g => g.name).join(', '), 16, gy + 18);
  }

  // бафы
  let by = 128;
  const buffNames = {
    haste: 'Ускорение', focus: 'Фокус', red_boost: 'Красный импульс',
    blue_boost: 'Синий импульс', white_boost: 'Белый импульс',
    melody: 'Мелодия', love: 'Любовь', rage: 'Ярость',
    oil: 'Масло', red_extract: 'Красный экстракт', blue_extract: 'Синий экстракт', enzymes: 'Энзимы',
  };
  for (const k of Object.keys(state.buffs)) {
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(8, by, 150, 20);
    ctx.fillStyle = '#fff';
    ctx.font = '12px sans-serif';
    ctx.fillText((buffNames[k] || k) + ' ×' + state.buffs[k].s + '  ' + Math.ceil(state.buffs[k].t) + 'с', 14, by + 14);
    by += 24;
  }

  // индикатор макро
  if (macro) {
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(W - 92, 8, 84, 22);
    ctx.fillStyle = '#7ee87e';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('🤖 МАКРО', W - 50, 24);
    ctx.textAlign = 'left';
  }

  // сообщения
  let my = H - 24;
  ctx.textAlign = 'left';
  for (let i = messages.length - 1; i >= 0; i--) {
    const m = messages[i];
    ctx.globalAlpha = Math.min(1, m.ttl);
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(8, my - 14, ctx.measureText(m.text).width + 16, 20);
    ctx.fillStyle = '#fff';
    ctx.font = '13px sans-serif';
    ctx.fillText(m.text, 16, my);
    my -= 24;
  }
  ctx.globalAlpha = 1;
}

