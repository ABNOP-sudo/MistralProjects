// Bee Valley — состояние игрока (state, player, camera)
// ---------------- Состояние ----------------
function newBee(defId, gifted) {
  const def = BEES[defId];
  const m = gifted ? 1.5 : 1;
  return {
    id: defId,
    gifted: !!gifted,
    x: HIVE.x, y: HIVE.y,
    vx: 0, vy: 0,
    energy: beeMaxEnergy(def),
    state: 'idle',
    target: null,
    gatherTimer: 0,
    abilityTimer: 0,
    wobble: Math.random() * Math.PI * 2,
  };
}

function newState() {
  return {
    honey: 100,
    pollen: 0,
    tool: 'scooper',
    bag: 'pouch',
    boots: 'none',
    hat: 'none',
    hatsOwned: ['none'],
    guards: { left: null, right: null },
    eggs: {},
    sprinkler: 'none',
    placedSprinklers: [],
    // [IC] ic: { starter: 0, gate: 0, mountain: 0 },
    bees: [],
    fields: { sunflower: true, dandelion: true },
    quest: 0,
    stats: { pollenTotal: 0, pollenRed: 0, pollenBlue: 0, pollenWhite: 0, honeyEarned: 0, beesHatched: 0, mobsSlain: 0 },
    buffs: {},
    cdTimer: 0,
    spawnedBees: false,
    hiveSlots: 25,
    polarPower: 0,
    polarQuestsDone: 0,
    polarQuest: null,
    amulets: { moon: null, star: null, beetle: null },
    beetleKills: 0,
    fruits: {},
    items: {},
    crafting: null,
  };
}

// максимум энергии пчелы с учётом постоянной Полярной мощи (+3% за уровень)
function beeMaxEnergy(def) {
  return Math.round(def.energy * (1 + POLAR_POWER_STEP * (state.polarPower || 0)) * amuletMult('energy'));
}

function beeGather(bee) {
  const def = BEES[bee.id];
  let g = def.gather;
  if (bee.gifted) g *= 1.5;
  g *= 1 + 0.5 * buffStacks('rage');
  g *= 1 + 0.5 * buffStacks('love');
  g *= 1 + 1.0 * buffStacks('melody');
  g *= 1 + 0.5 * pollenMarkStacks();
  g *= amuletMult('pollen');
  return g;
}

function spawnAbilityTokens(bee, def, x, y) {
  spawnToken(def.ability.token, x, y, undefined, bee.id, bee.gifted);
  for (const a of [def.ability2, def.ability3]) {
    if (a && (!a.giftedOnly || bee.gifted)) {
      spawnToken(a.token, x + (Math.random() - 0.5) * 30, y + (Math.random() - 0.5) * 30, undefined, bee.id, bee.gifted);
    }
  }
}

function beeCd(bee) {
  const def = BEES[bee.id];
  let cd = def.ability.cd;
  if (bee.gifted) cd *= 0.7;
  cd *= HATS.find(h => h.id === state.hat).cdr;
  return cd;
}

