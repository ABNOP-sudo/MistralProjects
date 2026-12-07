import { TILE, MAP_W, MAP_H, WORLD_PX, PLAYER, DAY_LENGTH, NIGHT_LENGTH, SPAWN, BULLET, FARM, CHOP, REPAIR, AUTOSAVE_EVERY } from './config.js';
import { dist, randInt } from './utils.js';
import { Input } from './input.js';
import { Camera } from './camera.js';
import { World, survivorNames } from './world.js';
import { Player, nearestOf } from './player.js';
import { Zombie, pickZombieSpawn } from './zombie.js';
import { Survivor } from './survivor.js';
import { Structures, STRUCTS, BUILD_ORDER } from './structures.js';
import { Colony } from './colony.js';
import { UI } from './ui.js';
import { TouchControls } from './touch.js';
import { encodeSave, decodeSave, serialize, applySave, autoSave, storageGet, storageSet, hasAutoSave } from './save.js';
import { T } from './world.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const darkness = document.createElement('canvas');
const dctx = darkness.getContext('2d');

class Game {
  constructor() {
    this.buildStatic = { STRUCTS, BUILD_ORDER };
    this.ui = new UI(this);
    this.camera = new Camera();
    this.touch = new TouchControls(this);
    this.running = false;
    this.lastTime = 0;
    this.showStartScreen();
  }

  init() {
    this.world = new World();
    this.input = new Input(canvas);
    this.structures = new Structures();
    this.colony = new Colony();
    this.zombies = [];
    this.bullets = [];
    this.survivors = [];
    this.res = { wood: 20, scrap: 10, food: 10, meds: 2, ammo: 60, seeds: 3, water: 3 };
    this.time = 0;
    this.day = 1;
    this.night = false;
    this.buildMode = false;
    this.spawnT = 0;
    this.chopT = 0;
    this.autosaveT = 0;
    this.gameOverFlag = false;
    this.pendingLoot = null;
    this.activeChest = null;
    this.ui.onLootAction = (ds) => this.lootAction(ds);
    this.ui.onLootClosed = () => { this.pendingLoot = null; this.activeChest = null; };

    const spawnTile = this.world.randomOpenTile();
    const p = this.world.tileCenter(spawnTile.tx, spawnTile.ty);
    this.player = new Player(p.x, p.y);

    const names = survivorNames(this.world.survivorSpawns.length);
    this.world.survivorSpawns.forEach((s, i) => {
      this.survivors.push(new Survivor(s.x, s.y, names[i]));
    });

    this.camera.resize(canvas.width, canvas.height);
  }

  showStartScreen() {
    this.ui.showScreen(
      `<h1>🧟 ПОСЛЕДНИЙ РАССВЕТ</h1>
       <p>2D выживание в зомби-апокалипсисе</p>
       <div class="controls">
         <p><b>WASD</b> — движение · <b>Мышь</b> — прицел · <b>ЛКМ</b> — стрелять</p>
         <p><b>E</b> — лутать ящики / позвать выжившего · <b>X</b> — рубить/ломать</p>
         <p><b>B</b> — стройка базы · <b>C</b> — колония · <b>K</b> — сейв · <b>Q</b> — аптечка · <b>F</b> — поесть</p>
         <p class="dim">Лутай дома, строй базу, находи выживших и селите их к себе.<br>
         Ночью зомби становятся быстрее и злее. Продержись как можно дольше!</p>
       </div>`,
      '▶ Начать игру',
      () => this.start(),
      hasAutoSave() ? { label: '💾 Продолжить', onClick: () => this.continueFromSave() } : null,
    );
  }

  start() {
    this.init();
    this.ui.hideScreen();
    this.ui.toast('Найди ящики с лутом в домах! 📦');
    this.running = true;
    this.lastTime = performance.now();
    requestAnimationFrame((t) => this.loop(t));
  }

  restart() {
    this.running = false;
    this.start();
  }

  continueFromSave() {
    this.init();
    try {
      applySave(this, decodeSave(storageGet()));
      this.ui.hideScreen();
      this.ui.toast('💾 Игра загружена');
      this.running = true;
      this.lastTime = performance.now();
      requestAnimationFrame((t) => this.loop(t));
    } catch (e) {
      this.ui.toast('❌ Сейв повреждён: ' + e.message + ' — начинаем заново');
      this.start();
    }
  }

  solid(x, y) {
    const tx = Math.floor(x / TILE);
    const ty = Math.floor(y / TILE);
    return this.world.isSolid(tx, ty) || this.world.hitObstacle(x, y) ||
      this.structures.isSolidTile(tx, ty);
  }

  solidForZombie(x, y) {
    const tx = Math.floor(x / TILE);
    const ty = Math.floor(y / TILE);
    return this.world.isSolid(tx, ty) || this.world.hitObstacle(x, y) ||
      this.structures.isSolidTile(tx, ty, true);
  }

  playerTile() {
    return { tx: Math.floor(this.player.x / TILE), ty: Math.floor(this.player.y / TILE) };
  }

  loop(t) {
    if (!this.running) return;
    const dt = Math.min(0.05, (t - this.lastTime) / 1000);
    this.lastTime = t;
    this.update(dt);
    this.draw();
    this.ui.update();
    this.input.endFrame();
    requestAnimationFrame((tt) => this.loop(tt));
  }

  update(dt) {
    if (this.gameOverFlag) return;

    this.time += dt;
    const cycle = DAY_LENGTH + NIGHT_LENGTH;
    const wasNight = this.night;
    this.night = this.time % cycle > DAY_LENGTH;
    if (wasNight && !this.night) {
      this.day++;
      this.ui.toast(`☀️ День ${this.day}. Колония просыпается.`);
      this.colony.newDay(this);
    } else if (!wasNight && this.night) {
      this.ui.toast('🌙 Наступает ночь... Зомби становятся агрессивнее!');
    }

    const mouseWorld = this.camera.toWorld(this.input.mouse.x, this.input.mouse.y);
    this.camera.follow(this.player, WORLD_PX);

    this.buildMode = this.ui.buildOpen;

    if (this.input.pressed('KeyB')) this.ui.toggleBuild();
    if (this.input.pressed('KeyC')) this.ui.toggleColony();
    if (this.input.pressed('Escape')) {
      this.ui.closeBuild();
      if (this.ui.el.colonyPanel && !this.ui.el.colonyPanel.classList.contains('hidden')) this.ui.toggleColony();
      if (this.ui.el.savePanel && !this.ui.el.savePanel.classList.contains('hidden')) this.ui.toggleSave();
      if (this.ui.el.lootPanel && !this.ui.el.lootPanel.classList.contains('hidden')) this.ui.closeLoot();
    }

    if (this.input.pressed('KeyQ')) this.useMeds();
    if (this.input.pressed('KeyF')) this.useFood();
    if (this.input.pressed('KeyK')) this.ui.toggleSave();
    if (this.input.pressed('KeyR')) this.doRepair();

    this.chopT -= dt;
    if ((this.input.down('KeyX') || this.input.down('Space')) && this.chopT <= 0) {
      this.chopT = CHOP.cd;
      this.chop();
    }

    this.player.update(dt, this.input, this.solid.bind(this), mouseWorld, this);

    this.handleInteractions();
    this.handleBuilding(mouseWorld);

    this.autosaveT += dt;
    if (this.autosaveT >= AUTOSAVE_EVERY) {
      this.autosaveT = 0;
      if (autoSave(this)) this.ui.toast('💾 Автосохранение');
    }

    for (const b of this.bullets) {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.life -= dt;
      const tx = Math.floor(b.x / TILE);
      const ty = Math.floor(b.y / TILE);
      if (b.life <= 0 || this.solidForZombie(b.x, b.y)) {
        b.dead = true;
        continue;
      }
      for (const z of this.zombies) {
        if (!z.dead && dist(b.x, b.y, z.x, z.y) < z.radius + 3) {
          z.hp -= BULLET.damage;
          z.x += (b.vx / BULLET.speed) * 6;
          z.y += (b.vy / BULLET.speed) * 6;
          b.dead = true;
          if (z.hp <= 0) {
            z.dead = true;
            z.dropLoot(this);
          }
          break;
        }
      }
    }
    this.bullets = this.bullets.filter((b) => !b.dead);
    this.zombies = this.zombies.filter((z) => !z.dead);

    for (const z of this.zombies) z.update(dt, this, this.night);
    for (const s of this.survivors) s.update(dt, this, this.night);

    if (!this.night) {
      for (const z of this.zombies) {
        if (dist(z.x, z.y, this.player.x, this.player.y) > SPAWN.despawnDist) z.dead = true;
      }
    }

    this.spawnZombies(dt);

    if (this.player.hp <= 0) {
      this.gameOverFlag = true;
      this.ui.gameOver(this.day);
    }
  }

  useMeds() {
    if (this.res.meds > 0 && this.player.hp < this.player.maxHp) {
      this.res.meds--;
      this.player.hp = Math.min(this.player.maxHp, this.player.hp + 40);
      this.ui.toast('💊 Аптечка использована (+40 HP)');
    }
  }

  useFood() {
    if (this.res.food > 0 && this.player.hp < this.player.maxHp) {
      this.res.food--;
      this.player.hp = Math.min(this.player.maxHp, this.player.hp + 15);
      this.ui.toast('🍖 Поел (+15 HP)');
    }
  }

  chopTarget() {
    const p = this.player;
    let best = null;
    const consider = (x, y, kind, obj) => {
      const d = dist(p.x, p.y, x, y);
      if (d <= CHOP.range && (!best || d < best.d)) best = { d, x, y, kind, obj };
    };
    const pt = this.playerTile();
    for (let dy = -2; dy <= 2; dy++) {
      for (let dx = -2; dx <= 2; dx++) {
        const tx = pt.tx + dx, ty = pt.ty + dy;
        const t = this.world.get(tx, ty);
        if (t !== T.TREE && t !== T.ROCK && t !== T.WALL) continue;
        const c = this.world.tileCenter(tx, ty);
        consider(c.x, c.y, t === T.TREE ? 'tree' : t === T.ROCK ? 'rock' : 'wall', { tx, ty });
      }
    }
    for (const st of this.structures.list) {
      consider(st.cx, st.cy, 'struct', st);
    }
    return best;
  }

  chop() {
    const target = this.chopTarget();
    if (!target) return;
    if (target.kind === 'struct') {
      const st = target.obj;
      const def = STRUCTS[st.type];
      const wasAlive = this.structures.list.includes(st);
      this.structures.damage(st.tx, st.ty, CHOP.dmg, this);
      if (wasAlive && !this.structures.list.includes(st)) {
        const refund = Object.entries(def.cost)
          .map(([res, n]) => `+${Math.floor(n / 2)} ${this.ui.resName(res)}`);
        for (const [res, n] of Object.entries(def.cost)) {
          this.res[res] = (this.res[res] ?? 0) + Math.floor(n / 2);
        }
        this.ui.toast(`🗂 ${def.name} разобрана: ${refund.join(', ')}`);
      }
    } else {
      const { tx, ty } = target.obj;
      const kind = target.kind;
      this.world.damageTile(tx, ty, CHOP.dmg, () => {
        if (kind === 'tree') {
          this.res.wood += 3;
          this.ui.toast('🪵 Срубил дерево: +3 дерева');
        } else if (kind === 'rock') {
          this.res.scrap += 2;
          this.ui.toast('⛏ Разбил камень: +2 металлолома');
        } else {
          this.res.wood += 2;
          this.ui.toast('🪵 Сломал стену: +2 дерева');
        }
      });
    }
  }

  repairTarget() {
    let best = null;
    for (const st of this.structures.list) {
      if (st.hp >= st.maxHp) continue;
      const d = dist(this.player.x, this.player.y, st.cx, st.cy);
      if (d <= REPAIR.range && (!best || d < best.d)) best = { d, st };
    }
    return best;
  }

  doRepair() {
    const t = this.repairTarget();
    if (!t) return;
    if (this.res.wood < 1) {
      this.ui.toast('Нужно дерево 🪵 для ремонта');
      return;
    }
    this.res.wood--;
    const st = t.st;
    const before = st.hp;
    st.hp = Math.min(st.maxHp, st.hp + REPAIR.hpPerWood);
    this.ui.toast(`🔧 ${STRUCTS[st.type].name}: +${Math.round(st.hp - before)} HP`);
  }

  saveCode() {
    return encodeSave(serialize(this));
  }

  importCode(text) {
    const data = decodeSave(text);
    applySave(this, data);
    storageSet(text);
    this.ui.toast('✅ Игра загружена из кода');
  }

  loadFromBrowser() {
    const code = storageGet();
    if (!code) {
      this.ui.toast('В браузере нет сохранений');
      return;
    }
    try {
      applySave(this, decodeSave(code));
      this.ui.toast('✅ Загружено из браузера');
    } catch (e) {
      this.ui.toast('❌ ' + e.message);
    }
  }

  lootTable() {
    const rolls = randInt(2, 3);
    const items = [];
    for (let i = 0; i < rolls; i++) {
      const roll = Math.random();
      if (roll < 0.26) items.push({ icon: '🪵', res: 'wood', n: randInt(3, 8) });
      else if (roll < 0.46) items.push({ icon: '🔧', res: 'scrap', n: randInt(1, 4) });
      else if (roll < 0.62) items.push({ icon: '🍖', res: 'food', n: randInt(1, 3) });
      else if (roll < 0.74) items.push({ icon: '🌱', res: 'seeds', n: randInt(1, 3) });
      else if (roll < 0.86) items.push({ icon: '💧', res: 'water', n: randInt(1, 3) });
      else if (roll < 0.95) items.push({ icon: '🔫', res: 'ammo', n: randInt(10, 25) });
      else items.push({ icon: '💊', res: 'meds', n: 1 });
    }
    return items;
  }

  openCrateLoot(crate) {
    this.world.crates = this.world.crates.filter((c) => c !== crate);
    this.activeChest = null;
    this.pendingLoot = this.lootTable();
    this.ui.showLoot('📦 Ящик', this.lootHtml());
  }

  lootHtml() {
    if (!this.pendingLoot.length) return '<div class="dim">Пусто — остальное пропало</div>';
    return this.pendingLoot.map((it, i) =>
      `<div class="loot-row"><span>${it.icon} ×${it.n}</span><button class="loot-btn" data-action="take" data-i="${i}">Взять</button></div>`
    ).join('') + '<button class="loot-btn wide" data-action="takeall">Взять всё</button>';
  }

  openChest(st) {
    this.pendingLoot = null;
    this.activeChest = st;
    this.ui.showLoot('🧰 Сундук', this.chestHtml());
  }

  chestHtml() {
    if (!this.activeChest) return '';
    const rows = [];
    for (const r of ['wood', 'scrap', 'food', 'meds', 'ammo', 'seeds', 'water']) {
      const inChest = this.activeChest.store[r] || 0;
      const inInv = this.res[r] || 0;
      rows.push(
        `<div class="loot-row"><span>${this.ui.resName(r)} сундук: ${inChest} · инвентарь: ${inInv}</span>` +
        `<span class="loot-btns">` +
        `<button class="loot-btn" data-action="dep" data-res="${r}" data-n="5">↩ 5</button>` +
        `<button class="loot-btn" data-action="wit" data-res="${r}" data-n="5">5 →</button>` +
        `</span></div>`);
    }
    return rows.join('');
  }

  lootAction(ds) {
    if (ds.action === 'take' && this.pendingLoot) {
      const it = this.pendingLoot[Number(ds.i)];
      if (it) {
        this.res[it.res] += it.n;
        this.pendingLoot.splice(Number(ds.i), 1);
      }
    } else if (ds.action === 'takeall' && this.pendingLoot) {
      for (const it of this.pendingLoot) this.res[it.res] += it.n;
      this.pendingLoot = [];
    } else if (this.activeChest && (ds.action === 'dep' || ds.action === 'wit')) {
      const r = ds.res;
      const n = Number(ds.n);
      if (ds.action === 'dep') {
        const take = Math.min(n, this.res[r] || 0);
        this.res[r] -= take;
        this.activeChest.store[r] = (this.activeChest.store[r] || 0) + take;
      } else {
        const give = Math.min(n, this.activeChest.store[r] || 0);
        this.activeChest.store[r] -= give;
        this.res[r] = (this.res[r] || 0) + give;
      }
    }
    if (this.pendingLoot && this.pendingLoot.length) this.ui.showLoot('📦 Ящик', this.lootHtml());
    else if (this.pendingLoot) this.ui.closeLoot();
    else if (this.activeChest) this.ui.showLoot('🧰 Сундук', this.chestHtml());
  }

  doInteract() {
    const pr = PLAYER.pickupRange;
    const crate = nearestOf(this.world.crates, this.player.x, this.player.y, pr);
    const waiting = this.survivors.filter((s) => s.state === 'waiting');
    const surv = nearestOf(waiting, this.player.x, this.player.y, 70);

    const farm = nearestOf(this.structures.farms(), this.player.x, this.player.y, 80);
    const farmActionable = farm && (farm.farmState === 'ready' ||
      (farm.farmState === 'empty' && this.res.seeds >= 1) ||
      (farm.farmState === 'growing' && this.res.water >= 1));
    const chests = this.structures.list.filter((o) => o.type === 'chest');
    const chest = nearestOf(chests, this.player.x, this.player.y, pr);

    if (farmActionable) {
      this.tendFarm(farm);
    } else if (chest) {
      this.openChest(chest);
    } else if (crate) {
      this.openCrateLoot(crate);
    } else if (surv) {
      surv.state = 'following';
      this.ui.toast(`${surv.name} идёт за тобой! Отведи к кровати 🛏️`);
    } else if (farm) {
      if (farm.farmState === 'empty') this.ui.toast('Нужны семена 🌱 — ищи в ящиках');
      else if (farm.farmState === 'growing') this.ui.toast('Нужна вода 💧 — построй колодец');
    }
  }

  tendFarm(f) {
    if (f.farmState === 'empty') {
      if (this.res.seeds >= 1) {
        this.res.seeds--;
        f.farmState = 'growing';
        f.growth = 0;
        this.ui.toast('🌱 Посадил семена');
      } else {
        this.ui.toast('Нет семян 🌱');
      }
    } else if (f.farmState === 'growing') {
      if (this.res.water >= 1) {
        this.res.water--;
        f.growth++;
        if (f.growth >= FARM.growDays) {
          f.farmState = 'ready';
          this.ui.toast('🌾 Урожай созрел!');
        } else {
          this.ui.toast('💧 Полил грядку');
        }
      } else {
        this.ui.toast('Нет воды 💧');
      }
    } else if (f.farmState === 'ready') {
      this.res.food += FARM.harvestFood;
      if (Math.random() < FARM.seedReturnChance) this.res.seeds++;
      f.farmState = 'empty';
      f.growth = 0;
      this.ui.toast(`🌾 Собрал урожай: +${FARM.harvestFood} еды`);
    }
  }

  tryPlaceAt(clientX, clientY) {
    if (!this.ui.buildOpen || !this.ui.selectedStruct) return false;
    const w = this.camera.toWorld(clientX, clientY);
    const tx = Math.floor(w.x / TILE);
    const ty = Math.floor(w.y / TILE);
    if (this.structures.canPlace(this.ui.selectedStruct, tx, ty, this.world, this.playerTile())) {
      if (this.structures.place(this.ui.selectedStruct, tx, ty, this)) {
        this.ui.toast(`${STRUCTS[this.ui.selectedStruct].name} построена ✅`);
        return true;
      }
    }
    return false;
  }

  handleInteractions() {
    let hint = '';
    const pr = PLAYER.pickupRange;

    const crate = nearestOf(this.world.crates, this.player.x, this.player.y, pr);
    const waiting = this.survivors.filter((s) => s.state === 'waiting');
    const surv = nearestOf(waiting, this.player.x, this.player.y, 70);
    const farm = nearestOf(this.structures.farms(), this.player.x, this.player.y, 80);
    const chests = this.structures.list.filter((o) => o.type === 'chest');
    const chest = nearestOf(chests, this.player.x, this.player.y, pr);
    const rep = this.repairTarget();

    if (this.input.pressed('KeyE')) this.doInteract();

    if (farm && farm.farmState === 'ready') hint = '[E] Собрать урожай 🌾';
    else if (farm && farm.farmState === 'empty' && this.res.seeds >= 1) hint = '[E] Посадить семена 🌱';
    else if (farm && farm.farmState === 'growing' && this.res.water >= 1) hint = '[E] Полить 💧';
    if (surv) hint = `[E] Позвать ${surv.name} идти за тобой`;
    else if (chest) hint = '[E] Открыть сундук 🧰';
    else if (crate) hint = '[E] Обыскать ящик';

    if (rep && !hint) hint = `[R] Починить ${STRUCTS[rep.st.type].name.toLowerCase()} (1 🪵)`;

    if (!hint) {
      const target = this.chopTarget();
      if (target) {
        if (target.kind === 'tree') hint = '[X] Срубить дерево 🪓';
        else if (target.kind === 'rock') hint = '[X] Разбить камень ⛏';
        else if (target.kind === 'wall') hint = '[X] Сломать стену 🪓';
        else hint = `[X] Разобрать ${STRUCTS[target.obj.type].name.toLowerCase()}`;
      }
    }

    this.ui.setHint(hint);
  }

  handleBuilding(mouseWorld) {
    if (!this.buildMode || !this.ui.selectedStruct) {
      this.buildGhost = null;
      return;
    }
    const tx = Math.floor(mouseWorld.x / TILE);
    const ty = Math.floor(mouseWorld.y / TILE);
    const valid = this.structures.canPlace(this.ui.selectedStruct, tx, ty, this.world, this.playerTile());
    this.buildGhost = { type: this.ui.selectedStruct, tx, ty, valid };

    if (this.input.mouse.clicked && valid) {
      const ok = this.structures.place(this.ui.selectedStruct, tx, ty, this);
      if (ok) this.ui.toast(`${STRUCTS[this.ui.selectedStruct].name} построена ✅`);
    }
  }

  spawnZombies(dt) {
    this.spawnT -= dt;
    const interval = this.night ? SPAWN.nightInterval : SPAWN.dayInterval;
    if (this.spawnT > 0 || this.zombies.length >= SPAWN.maxZombies) return;
    this.spawnT = interval * 0.7;
    const spot = pickZombieSpawn(this);
    if (spot) this.zombies.push(new Zombie(spot.x, spot.y));
  }

  draw() {
    const w = canvas.width;
    const h = canvas.height;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.save();
    ctx.translate(-this.camera.x, -this.camera.y);

    this.world.draw(ctx, this.camera);
    this.structures.draw(ctx, this.time);

    for (const s of this.survivors) s.draw(ctx, this.night);
    for (const z of this.zombies) z.draw(ctx);
    this.player.draw(ctx);

    for (const b of this.bullets) {
      ctx.fillStyle = '#ffe9a0';
      ctx.beginPath();
      ctx.arc(b.x, b.y, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }

    if (this.buildGhost) {
      this.structures.drawGhost(ctx, this.buildGhost.type, this.buildGhost.tx, this.buildGhost.ty, this.buildGhost.valid);
    }

    ctx.restore();
    this.drawDarkness(w, h);
    this.drawMinimap(ctx);
  }

  drawMinimap(ctx) {
    const size = Math.min(150, Math.max(96, window.innerWidth * 0.12));
    const x = 12;
    const y = 104;
    ctx.save();
    ctx.globalAlpha = 0.88;
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(x - 3, y - 3, size + 6, size + 6);
    ctx.strokeStyle = '#555';
    ctx.lineWidth = 1;
    ctx.strokeRect(x - 3, y - 3, size + 6, size + 6);
    ctx.drawImage(this.world.minimap, 0, 0, MAP_W, MAP_H, x, y, size, size);
    const k = size / (MAP_W * TILE);
    const dot = (wx, wy, color, r) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(x + wx * k, y + wy * k, r, 0, Math.PI * 2);
      ctx.fill();
    };
    for (const s of this.structures.list) {
      if (s.type === 'torch') continue;
      dot(s.cx, s.cy, '#ffb23e', 2);
    }
    for (const r of this.colony.residents) dot(r.x, r.y, '#d9b8ff', 2);
    for (const s of this.survivors) {
      if (s.state !== 'resident') dot(s.x, s.y, '#7fd0ff', 1.5);
    }
    for (const z of this.zombies) dot(z.x, z.y, '#e05a5a', 1.5);
    dot(this.player.x, this.player.y, '#ffffff', 2.5);
    ctx.restore();
  }

  drawDarkness(w, h) {
    const cycle = DAY_LENGTH + NIGHT_LENGTH;
    const tInCycle = this.time % cycle;
    let alpha = 0;
    if (tInCycle > DAY_LENGTH) {
      const nightT = tInCycle - DAY_LENGTH;
      const fade = Math.min(1, Math.min(nightT, cycle - tInCycle) / 8);
      alpha = 0.82 * fade;
    }
    if (alpha <= 0.01) return;

    if (darkness.width !== w || darkness.height !== h) {
      darkness.width = w;
      darkness.height = h;
    }
    dctx.setTransform(1, 0, 0, 1, 0, 0);
    dctx.clearRect(0, 0, w, h);
    dctx.fillStyle = `rgba(6, 8, 24, ${alpha})`;
    dctx.fillRect(0, 0, w, h);
    dctx.globalCompositeOperation = 'destination-out';

    const cut = (wx, wy, radius, strength = 1) => {
      const sx = wx - this.camera.x;
      const sy = wy - this.camera.y;
      if (sx < -radius || sy < -radius || sx > w + radius || sy > h + radius) return;
      const g = dctx.createRadialGradient(sx, sy, 0, sx, sy, radius);
      g.addColorStop(0, `rgba(0,0,0,${0.95 * strength})`);
      g.addColorStop(0.6, `rgba(0,0,0,${0.5 * strength})`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      dctx.fillStyle = g;
      dctx.beginPath();
      dctx.arc(sx, sy, radius, 0, Math.PI * 2);
      dctx.fill();
    };

    cut(this.player.x, this.player.y, 110, 0.8);
    for (const l of this.structures.lights()) {
      const flicker = 1 + Math.sin(this.time * 9 + l.tx) * 0.06;
      cut(l.cx, l.cy, STRUCTS.torch.light * flicker);
    }

    dctx.globalCompositeOperation = 'source-over';
    ctx.drawImage(darkness, 0, 0);
  }
}

let gameInstance = null;

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  if (gameInstance) gameInstance.camera.resize(canvas.width, canvas.height);
}
window.addEventListener('resize', resize);
resize();

gameInstance = new Game();
window.zombieGame = gameInstance;
