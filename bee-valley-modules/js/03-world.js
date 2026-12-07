// Bee Valley — мир: цветы, поля, декор, камера
// ---------------- Мир ----------------
let state = newState();
let flowers = [];
let tokens = [];
let mobs = [];
let particles = [];
let messages = [];
let keys = {};
let mouse = { x: 0, y: 0, down: false, worldX: 0, worldY: 0 };
let touchMove = { active: false, x: 0, y: 0 };
let touchGather = false;
let touchUI = false;
let macro = false, macroTarget = null, macroTimer = 0;
let questCheckTimer = 0;
let camera = { x: 0, y: 0 };
let viewW = 960, viewH = 600;
let player = { x: HIVE.x + 60, y: HIVE.y + 120, vx: 0, vy: 0, dir: 1, anim: 0 };
let time = 0;
let saveTimer = 0;
let decor = [];
let grassPattern = null;
let bubbles = [];
let targets = [];
let frogs = [];
let balloons = [];
let marks = [];
let markLinkIdx = 0;
let markLinkTimer = 0;
let fuzzBombs = [];
let hazes = [];
let triangles = [];
let boss = null;
let spaceMode = null; // null | 'moon' | 'star'
let spacePlayer = { x: 480, y: 480 };
let bossRealm = false; // игрок внутри логова Королевского жука
let realmPlayer = { x: 480, y: 480 };
let spaceStars = [];
let pendingAmulet = null; // { kind, amulet } — ждёт решения в меню сравнения

function fieldCenter(f) { return { x: f.x + FW(f) / 2, y: f.y + FH(f) / 2 }; }

function initFlowers() {
  flowers = [];
  for (const f of FIELDS) {
    for (let c = 0; c < f.cols; c++) {
      for (let r = 0; r < f.rows; r++) {
        const roll = Math.random();
        let color = 'white', acc = 0;
        for (const col of ['white', 'red', 'blue']) {
          acc += f.mix[col];
          if (roll <= acc) { color = col; break; }
        }
        flowers.push({
          field: f.id,
          x: f.x + 12 + c * TILE + TILE / 2 + (Math.random() * 10 - 5),
          y: f.y + 12 + r * TILE + TILE / 2 + (Math.random() * 10 - 5),
          color,
          pollen: f.pollenMax,
          max: f.pollenMax,
          regen: f.pollenMax / 90,
          sway: Math.random() * Math.PI * 2,
        });
      }
    }
  }
}

function initMobs() {
  mobs = [];
  const spawns = [
    { kind: 'ladybug', field: 'dandelion', n: 2 },
    { kind: 'ladybug', field: 'mushroom',  n: 2 },
    { kind: 'beetle',  field: 'blueflower',n: 1 },
    { kind: 'beetle',  field: 'clover',    n: 2 },
    { kind: 'spider',  field: 'spider',    n: 2 },
    { kind: 'ladybug', field: 'strawberry',n: 2 },
    { kind: 'mantis',  field: 'pineapple', n: 1 },
    { kind: 'beetle',  field: 'bamboo',    n: 2 },
    { kind: 'mantis',  field: 'rose',      n: 2 },
    { kind: 'spider',  field: 'pinetree',  n: 2 },
    { kind: 'wolf',    field: 'mountain',  n: 1 },
  ];
  for (const s of spawns) {
    const f = FIELDS.find(ff => ff.id === s.field);
    for (let i = 0; i < s.n; i++) {
      mobs.push(makeMob(s.kind, f));
    }
  }
}

function makeMob(kind, f) {
  const k = MOB_KINDS[kind];
  return {
    kind, field: f.id,
    x: f.x + 20 + Math.random() * (FW(f) - 40),
    y: f.y + 20 + Math.random() * (FH(f) - 40),
    vx: 0, vy: 0, dir: 1,
    hp: k.hp, max: k.hp, dead: false, respawn: 0,
    wander: Math.random() * Math.PI * 2,
    hitFlash: 0,
  };
}

