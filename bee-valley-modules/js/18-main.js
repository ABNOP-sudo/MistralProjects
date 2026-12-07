// Bee Valley — инициализация и игровой цикл
// ---------------- Инициализация ----------------
function init() {
  canvasEl = document.getElementById('gameCanvas');
  ctx = canvasEl.getContext('2d');
  migrateLegacySave();
  try { activeSlot = parseInt(localStorage.getItem('beeValleyActiveSlot') || '1', 10) || 1; } catch (e) {}
  if (activeSlot < 1 || activeSlot > SLOT_COUNT) activeSlot = 1;
  loadSlot(activeSlot);
  if (!state.polarQuest) newPolarQuest();
  initFlowers();
  initMobs();
  makeGrassPattern();
  initDecor();
  initSpaceStars();
  initBoss();
  if (state.bees.length === 0) {
    state.bees.push(newBee('basic', false));
  }
  initInput(canvasEl);

  // кнопки интерфейса
  document.getElementById('btn-shop').addEventListener('click', () => togglePanel('shop-panel', 'tools'));
  document.getElementById('btn-eggs').addEventListener('click', () => togglePanel('shop-panel', 'eggs'));
  document.getElementById('btn-bees').addEventListener('click', () => togglePanel('shop-panel', 'bees'));
  document.getElementById('btn-gear').addEventListener('click', () => togglePanel('shop-panel', 'gear'));
  document.getElementById('btn-sprinklers').addEventListener('click', () => togglePanel('shop-panel', 'sprinklers'));
  document.getElementById('btn-quests').addEventListener('click', () => togglePanel('quests-panel'));
  document.getElementById('btn-saves').addEventListener('click', () => togglePanel('saves-panel'));
  document.getElementById('btn-reset').addEventListener('click', () => {
    if (confirm('Начать заново? Весь прогресс будет удалён.')) resetSave();
  });
  document.querySelectorAll('.shop-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.getElementById('shop-body').dataset.tab = btn.dataset.tab;
      renderShop();
    });
  });

  msg('Добро пожаловать в Bee Valley! Собирайте пыльцу (Пробел), несите в улей (E)');
  checkQuests();
  checkPolarQuests();

  let last = performance.now();
  function loop(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    update(dt);
    render();
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
}

if (typeof document !== 'undefined' && typeof window !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
}

// тестовые хуки для Node (без DOM)
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    BEES, EGGS, TOOLS, BAGS, BOOTS, HATS, GUARDS, MAP_SHOPS, FIELDS, QUESTS, TOKENS, MOB_KINDS, SPRINKLERS, /* [IC] INSTANT_CONVERTERS, */
    FRUITS, CRAFTS, BLENDER, CRAFT_TIME, FRUIT_DROP_CHANCE, FRUIT_MOB_CHANCE, BUFFS,
    craftItem, useItem, giveFruit, itemPollenMult, oilSpeedMult, enzymeHoneyMult, buffStacks, addBuff,
    rollBeeFromEgg, questProgress, checkQuests, toolHit, update, spawnToken, applyToken,
    toggleSprinkler, popBubble, updateSprinklers, /* [IC] useInstantConverter, */ icPercent,
    updateTargets, updateFrogs, getTargets: () => targets, getFrogs: () => frogs,
    updateBalloons, getBalloons: () => balloons,
    updateMarks, getMarks: () => marks, pollenMarkStacks, honeyMarkStacks,
    updateFuzzBombs, updateHazes, updateTriangles, pollinateFlowers, pointInTriangle,
    getFuzzBombs: () => fuzzBombs, getHazes: () => hazes, getTriangles: () => triangles,
    icRed, icBlue, honeyPerPollen,
    saveGame, readSlot, loadSlot, switchSlot, deleteSlot, describeSave, migrateLegacySave, resetSave,
    HIVE_SLOT_COST, buyHiveSlot, beeMaxEnergy, newPolarQuest, checkPolarQuests, polarPowerBonus, POLAR_TYPES,
    getBag, buyAmulet, polarQuestProgress,
    buyGuard, guardStatsText, getGuard, guardsCap, guardPollenMult, guardBombMult, renderShop,
    guardCrit, guardCritPower, beeAtkBonus, guardPlayerSpeed, guardBeeSpeed,
    AMULET_STATS, AMULET_TIERS, AMULET_KINDS, amuletPrice, rollAmulet, amuletStat, amuletMult, amuletName, amuletColor,
    openAmuletCompare, replaceAmulet, keepAmulet,
    getPendingAmulet: () => pendingAmulet,
    initBoss, updateBoss, killBoss, bossMaxHp, getBoss: () => boss,
    enterBossRealm, exitBossRealm, bossSlam,
    getBossRealm: () => bossRealm, setBossRealm: (v) => { bossRealm = !!v; },
    getRealmPlayer: () => realmPlayer, setRealmPlayer: (p) => { realmPlayer = p; },
    BOSS_REALM, BOSS_AI,
    enterSpace, exitSpace, getSpaceMode: () => spaceMode,
    exportSaveCode, importSaveCode,
    getActiveSlot: () => activeSlot, setActiveSlot: (n) => { activeSlot = n; },
    bomb, addPollen, hatchEgg, newBee, initFlowers, initMobs, killMob, rollBeeInSlot, releaseBee, selectBee, hiveCancel, forgetHatchEgg,
    buyHat, wearHat, hatOwned,
    getState: () => state,
    setState: (s) => { state = s; },
    getPlayer: () => player,
    setPlayer: (p) => { Object.assign(player, p); },
    getMobs: () => mobs,
    getTouchMove: () => touchMove, setTouchMove: (x, y, active) => { touchMove.x = x; touchMove.y = y; touchMove.active = !!active; },
    setTouchGather: (v) => { touchGather = !!v; }, isTouchUI: () => touchUI,
    toggleFullscreen, fitView, toggleMacro, isMacro: () => macro,
    setMacro: (v) => { macro = !!v; macroTarget = null; },
    getView: () => ({ w: viewW, h: viewH }),
    setView: (w, h) => { viewW = w; viewH = h; },
    getCamera: () => camera,
    getTokens: () => tokens,
    getFlowers: () => flowers,
    msg,
  };
}
