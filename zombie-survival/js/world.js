import { TILE, MAP_W, MAP_H, WORLD_PX, COLORS, TILE_HP, NAT } from './config.js';
import { randInt, shuffle } from './utils.js';

export const T = { GRASS: 0, ROAD: 1, FLOOR: 2, WALL: 3, DOOR: 4, TREE: 5, ROCK: 6 };
const SOLID_TILES = new Set([T.WALL]);

function tileMaxHp(t) {
  if (t === T.TREE) return NAT.treeHp;
  if (t === T.ROCK) return NAT.rockHp;
  return TILE_HP;
}


const MINIMAP_COLORS = {
  [T.GRASS]: '#4f7f42', [T.ROAD]: '#8a8578', [T.FLOOR]: '#8c6f52',
  [T.WALL]: '#6f655c', [T.DOOR]: '#a8743d', [T.TREE]: '#33632f', [T.ROCK]: '#7d7d76',
};

function mulberry32(seed) {
  return function () {
    seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function tileSprite(drawFn) {
  const c = document.createElement('canvas');
  c.width = TILE;
  c.height = TILE;
  drawFn(c.getContext('2d'));
  return c;
}

function speckle(x, rnd, color, count, size = 2) {
  x.fillStyle = color;
  for (let i = 0; i < count; i++) {
    x.fillRect(rnd() * TILE, rnd() * TILE, size, size);
  }
}

function makeSprites() {
  const grass = [0, 1, 2].map((v) => tileSprite((x) => {
    const rnd = mulberry32(100 + v * 7);
    x.fillStyle = ['#4f7f42', '#4b7a3e', '#528447'][v];
    x.fillRect(0, 0, TILE, TILE);
    for (let i = 0; i < 7; i++) {
      const bx = rnd() * TILE;
      const by = rnd() * TILE;
      x.strokeStyle = rnd() > 0.5 ? '#45733a' : '#5b8f4c';
      x.lineWidth = 1;
      x.beginPath();
      x.moveTo(bx, by);
      x.lineTo(bx + (rnd() - 0.5) * 3, by - 3 - rnd() * 2);
      x.stroke();
    }
    speckle(x, rnd, 'rgba(255,255,255,0.05)', 5, 1);
  }));

  const road = [0, 1].map((v) => tileSprite((x) => {
    const rnd = mulberry32(200 + v * 13);
    x.fillStyle = v ? '#8a8578' : '#918c7f';
    x.fillRect(0, 0, TILE, TILE);
    speckle(x, rnd, 'rgba(0,0,0,0.12)', 8, 2);
    speckle(x, rnd, 'rgba(255,255,255,0.08)', 6, 2);
    x.strokeStyle = 'rgba(0,0,0,0.18)';
    x.lineWidth = 1;
    for (let i = 0; i < 2; i++) {
      x.beginPath();
      x.moveTo(rnd() * TILE, rnd() * TILE);
      x.lineTo(rnd() * TILE, rnd() * TILE);
      x.stroke();
    }
  }));

  const floor = [0, 1].map((v) => tileSprite((x) => {
    const rnd = mulberry32(300 + v * 17);
    x.fillStyle = v ? '#8c6f52' : '#937659';
    x.fillRect(0, 0, TILE, TILE);
    x.fillStyle = 'rgba(0,0,0,0.22)';
    x.fillRect(0, 10, TILE, 1);
    x.fillRect(0, 21, TILE, 1);
    x.fillRect(rnd() * TILE, 0, 1, 10);
    x.fillRect(rnd() * TILE, 11, 1, 10);
    speckle(x, rnd, 'rgba(0,0,0,0.1)', 5, 1);
  }));

  const wall = tileSprite((x) => {
    x.fillStyle = '#544c45';
    x.fillRect(0, 0, TILE, TILE);
    const brick = (bx, by, w, h, shade) => {
      x.fillStyle = shade;
      x.fillRect(bx, by, w, h);
      x.fillStyle = 'rgba(255,255,255,0.14)';
      x.fillRect(bx, by, w, 2);
      x.fillStyle = 'rgba(0,0,0,0.22)';
      x.fillRect(bx, by + h - 2, w, 2);
    };
    for (let row = 0; row < 4; row++) {
      const off = row % 2 ? 8 : 0;
      for (let col = -1; col < 3; col++) {
        brick(col * 16 + off + 1, row * 8 + 1, 14, 6, ['#6f655c', '#69605a', '#756b62'][(row + col + 3) % 3]);
      }
    }
  });

  const door = tileSprite((x) => {
    x.drawImage(floor[0], 0, 0);
    x.fillStyle = '#8a5c2e';
    x.fillRect(4, 2, 24, 28);
    x.fillStyle = 'rgba(0,0,0,0.25)';
    for (let i = 0; i < 3; i++) x.fillRect(6 + i * 8, 3, 1, 26);
    x.fillStyle = '#6e4520';
    x.fillRect(4, 2, 24, 2);
    x.fillRect(4, 28, 24, 2);
    x.fillStyle = '#d9c07a';
    x.beginPath();
    x.arc(23, 16, 2, 0, Math.PI * 2);
    x.fill();
  });

  const tree = [0, 1].map((v) => tileSprite((x) => {
    const rnd = mulberry32(400 + v * 23);
    x.drawImage(grass[v], 0, 0);
    x.fillStyle = '#5d4326';
    x.fillRect(14, 20, 5, 10);
    const blobs = [[16, 12, 10], [10, 15, 7], [22, 15, 7], [16, 8, 7]];
    for (const [bx, by, r] of blobs) {
      x.fillStyle = '#2e5a2a';
      x.beginPath();
      x.arc(bx, by, r, 0, Math.PI * 2);
      x.fill();
    }
    x.fillStyle = '#3d7036';
    x.beginPath();
    x.arc(14, 10, 6, 0, Math.PI * 2);
    x.fill();
    for (let i = 0; i < 5; i++) {
      x.fillStyle = 'rgba(255,255,255,0.15)';
      x.beginPath();
      x.arc(10 + rnd() * 12, 6 + rnd() * 10, 1.5, 0, Math.PI * 2);
      x.fill();
    }
  }));

  const rock = [0, 1].map((v) => tileSprite((x) => {
    const rnd = mulberry32(500 + v * 29);
    x.drawImage(grass[v], 0, 0);
    x.fillStyle = '#7d7d76';
    x.beginPath();
    x.moveTo(6, 26);
    x.lineTo(4, 16);
    x.lineTo(12, 6);
    x.lineTo(24, 8);
    x.lineTo(28, 20);
    x.lineTo(22, 27);
    x.closePath();
    x.fill();
    x.fillStyle = '#94948c';
    x.beginPath();
    x.moveTo(12, 6);
    x.lineTo(24, 8);
    x.lineTo(20, 14);
    x.lineTo(10, 13);
    x.closePath();
    x.fill();
    x.fillStyle = 'rgba(0,0,0,0.2)';
    x.fillRect(8, 24, 16, 3);
  }));

  const crate = tileSprite((x) => {
    x.fillStyle = '#b08a3e';
    x.fillRect(3, 3, 26, 26);
    x.strokeStyle = '#7a5c22';
    x.lineWidth = 2;
    x.strokeRect(3, 3, 26, 26);
    x.beginPath();
    x.moveTo(5, 5);
    x.lineTo(27, 27);
    x.moveTo(27, 5);
    x.lineTo(5, 27);
    x.stroke();
    x.fillStyle = 'rgba(255,255,255,0.18)';
    x.fillRect(5, 5, 24, 3);
  });

  return { grass, road, floor, wall, door, tree, rock, crate };
}

export class World {
  constructor(seed = Math.floor(Math.random() * 2 ** 31)) {
    this.seed = seed >>> 0;
    this.grid = new Uint8Array(MAP_W * MAP_H);
    this.damage = new Map();
    this.crates = [];
    this.survivorSpawns = [];
    this.obstacles = new Map();
    this.sprites = makeSprites();
    const rng = mulberry32(this.seed ^ 0x9E3779B9);
    this.ri = (a, b) => a + Math.floor(rng() * (b - a + 1));
    this.rf = rng;
    this.generate();
    this.pristine = this.grid.slice();
    this.buildObstacles();
    this.minimap = this.buildMinimap();
  }

  buildObstacles() {
    this.obstacles = new Map();
    for (let ty = 0; ty < MAP_H; ty++) {
      for (let tx = 0; tx < MAP_W; tx++) {
        this.addObstacle(tx, ty);
      }
    }
  }

  addObstacle(tx, ty) {
    const t = this.get(tx, ty);
    if (t !== T.TREE && t !== T.ROCK) return;
    this.obstacles.set(`${tx},${ty}`, {
      tx, ty,
      x: tx * TILE + TILE / 2,
      y: ty * TILE + TILE / 2,
      r: t === T.TREE ? NAT.treeR : NAT.rockR,
    });
  }

  removeObstacle(tx, ty) {
    this.obstacles.delete(`${tx},${ty}`);
  }

  hitObstacle(x, y) {
    const tx = Math.floor(x / TILE);
    const ty = Math.floor(y / TILE);
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const o = this.obstacles.get(`${tx + dx},${ty + dy}`);
        if (o) {
          const ddx = x - o.x;
          const ddy = y - o.y;
          if (ddx * ddx + ddy * ddy < o.r * o.r) return o;
        }
      }
    }
    return null;
  }

  rebuildMinimap() {
    this.minimap = this.buildMinimap();
  }

  get(tx, ty) {
    if (tx < 0 || ty < 0 || tx >= MAP_W || ty >= MAP_H) return T.WALL;
    return this.grid[ty * MAP_W + tx];
  }

  set(tx, ty, v) {
    if (tx < 0 || ty < 0 || tx >= MAP_W || ty >= MAP_H) return;
    this.grid[ty * MAP_W + tx] = v;
  }

  isSolid(tx, ty) {
    return SOLID_TILES.has(this.get(tx, ty));
  }

  tileHp(tx, ty) {
    const key = `${tx},${ty}`;
    return this.damage.get(key) ?? tileMaxHp(this.get(tx, ty));
  }

  tileHpMax(tx, ty) {
    return tileMaxHp(this.get(tx, ty));
  }

  damageTile(tx, ty, dmg, onBreak) {
    const t = this.get(tx, ty);
    if (t !== T.WALL && t !== T.TREE && t !== T.ROCK) return;
    const key = `${tx},${ty}`;
    const hp = this.tileHp(tx, ty) - dmg;
    if (hp <= 0) {
      this.set(tx, ty, t === T.WALL ? T.FLOOR : T.GRASS);
      this.damage.delete(key);
      if (t !== T.WALL) this.removeObstacle(tx, ty);
      this.updateMinimapTile(tx, ty);
      if (onBreak) onBreak(tx, ty);
    } else {
      this.damage.set(key, hp);
    }
  }

  randomOpenTile() {
    for (let i = 0; i < 500; i++) {
      const tx = randInt(2, MAP_W - 3);
      const ty = randInt(2, MAP_H - 3);
      if (!this.isBlocked(tx, ty)) return { tx, ty };
    }
    return { tx: Math.floor(MAP_W / 2), ty: Math.floor(MAP_H / 2) };
  }

  isBlocked(tx, ty) {
    const t = this.get(tx, ty);
    return t === T.WALL || t === T.TREE || t === T.ROCK;
  }

  tileCenter(tx, ty) {
    return { x: tx * TILE + TILE / 2, y: ty * TILE + TILE / 2 };
  }

  generate() {
    const g = this.grid;
    const ri = this.ri;
    const rf = this.rf;
    for (let i = 0; i < g.length; i++) g[i] = T.GRASS;

    for (let i = 0; i < 6000; i++) {
      const tx = ri(0, MAP_W - 1);
      const ty = ri(0, MAP_H - 1);
      g[ty * MAP_W + tx] = T.TREE;
    }
    for (let i = 0; i < 1700; i++) {
      const tx = ri(0, MAP_W - 1);
      const ty = ri(0, MAP_H - 1);
      g[ty * MAP_W + tx] = T.ROCK;
    }

    const roadRows = [0.16, 0.34, 0.5, 0.66, 0.84].map((k) => Math.floor(MAP_H * k));
    const roadCols = [0.16, 0.34, 0.5, 0.66, 0.84].map((k) => Math.floor(MAP_W * k));
    for (const ry of roadRows) {
      for (let x = 0; x < MAP_W; x++) for (let w = 0; w < 2; w++) this.set(x, ry + w, T.ROAD);
    }
    for (const cx of roadCols) {
      for (let y = 0; y < MAP_H; y++) for (let w = 0; w < 2; w++) this.set(cx + w, y, T.ROAD);
    }

    const buildings = 120;
    let attempts = 0;
    let placed = 0;
    while (placed < buildings && attempts < 2200) {
      attempts++;
      if (this.placeBuilding()) placed++;
    }
  }

  placeBuilding() {
    const ri = this.ri;
    const rf = this.rf;
    const w = ri(7, 13);
    const h = ri(6, 11);
    const x0 = ri(2, MAP_W - w - 3);
    const y0 = ri(2, MAP_H - h - 3);
    const x1 = x0 + w - 1;
    const y1 = y0 + h - 1;

    for (let y = y0 - 1; y <= y1 + 1; y++) {
      for (let x = x0 - 1; x <= x1 + 1; x++) {
        const t = this.get(x, y);
        if (t === T.ROAD || t === T.WALL) return false;
      }
    }

    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const border = x === x0 || y === y0 || x === x1 || y === y1;
        this.set(x, y, border ? T.WALL : T.FLOOR);
      }
    }

    const side = ri(0, 3);
    let dx = 0, dy = 0;
    if (side === 0) { dx = ri(x0 + 1, x1 - 1); dy = y0; }
    else if (side === 1) { dx = ri(x0 + 1, x1 - 1); dy = y1; }
    else if (side === 2) { dx = x0; dy = ri(y0 + 1, y1 - 1); }
    else { dx = x1; dy = ri(y0 + 1, y1 - 1); }
    this.set(dx, dy, T.DOOR);

    const crates = ri(2, 4);
    for (let i = 0; i < crates; i++) {
      const tx = ri(x0 + 1, x1 - 1);
      const ty = ri(y0 + 1, y1 - 1);
      if (this.get(tx, ty) === T.FLOOR) {
        this.crates.push({ tx, ty, x: tx * TILE + TILE / 2, y: ty * TILE + TILE / 2 });
      }
    }

    if (rf() < 0.4) {
      const tx = ri(x0 + 1, x1 - 1);
      const ty = ri(y0 + 1, y1 - 1);
      if (this.get(tx, ty) === T.FLOOR) {
        this.survivorSpawns.push({ tx, ty, ...this.tileCenter(tx, ty) });
      }
    }
    return true;
  }

  buildMinimap() {
    const c = document.createElement('canvas');
    c.width = MAP_W;
    c.height = MAP_H;
    const m = c.getContext('2d');
    for (let ty = 0; ty < MAP_H; ty++) {
      for (let tx = 0; tx < MAP_W; tx++) {
        m.fillStyle = MINIMAP_COLORS[this.get(tx, ty)];
        m.fillRect(tx, ty, 1, 1);
      }
    }
    return c;
  }

  updateMinimapTile(tx, ty) {
    const m = this.minimap.getContext('2d');
    m.fillStyle = MINIMAP_COLORS[this.get(tx, ty)];
    m.fillRect(tx, ty, 1, 1);
  }

  draw(ctx, cam) {
    const tx0 = Math.max(0, Math.floor(cam.x / TILE));
    const ty0 = Math.max(0, Math.floor(cam.y / TILE));
    const tx1 = Math.min(MAP_W - 1, Math.ceil((cam.x + cam.w) / TILE));
    const ty1 = Math.min(MAP_H - 1, Math.ceil((cam.y + cam.h) / TILE));
    const sp = this.sprites;

    for (let ty = ty0; ty <= ty1; ty++) {
      for (let tx = tx0; tx <= tx1; tx++) {
        const t = this.get(tx, ty);
        const px = tx * TILE;
        const py = ty * TILE;
        const v = (tx * 7 + ty * 13) % 3;
        switch (t) {
          case T.GRASS: ctx.drawImage(sp.grass[v], px, py); break;
          case T.ROAD: ctx.drawImage(sp.road[v % 2], px, py); break;
          case T.FLOOR: ctx.drawImage(sp.floor[v % 2], px, py); break;
          case T.DOOR: ctx.drawImage(sp.door, px, py); break;
          case T.WALL:
          case T.TREE:
          case T.ROCK: {
            ctx.drawImage(t === T.WALL ? sp.wall : t === T.TREE ? sp.tree[v % 2] : sp.rock[v % 2], px, py);
            const maxHp = this.tileHpMax(tx, ty);
            if (this.tileHp(tx, ty) < maxHp) {
              const k = this.tileHp(tx, ty) / maxHp;
              ctx.fillStyle = `rgba(0,0,0,${0.5 * (1 - k)})`;
              ctx.fillRect(px, py, TILE, TILE);
              ctx.strokeStyle = 'rgba(0,0,0,0.6)';
              ctx.lineWidth = 1;
              ctx.beginPath();
              ctx.moveTo(px + 6, py + 4);
              ctx.lineTo(px + 14, py + 14);
              ctx.lineTo(px + 8, py + 24);
              ctx.moveTo(px + 20, py + 6);
              ctx.lineTo(px + 18, py + 18);
              ctx.lineTo(px + 26, py + 26);
              ctx.stroke();
            }
            break;
          }
        }
      }
    }

    const crateSprite = sp.crate;
    for (const c of this.crates) {
      if (c.tx < tx0 - 2 || c.tx > tx1 + 2 || c.ty < ty0 - 2 || c.ty > ty1 + 2) continue;
      ctx.drawImage(crateSprite, c.tx * TILE, c.ty * TILE);
    }
  }
}

export const NAMES = [
  'Аня', 'Борис', 'Вера', 'Гоша', 'Даша', 'Егор', 'Женя', 'Зина',
  'Игорь', 'Лена', 'Миша', 'Нина', 'Оля', 'Петя', 'Руслан', 'Света',
  'Таня', 'Юра', 'Костя', 'Майя', 'Дима', 'Соня', 'Гриша', 'Лиза',
  'Фёдор', 'Марина', 'Клим', 'Настя', 'Савва', 'Рита', 'Тимофей', 'Юля',
  'Артём', 'Кира', 'Даниил', 'Полина', 'Ефим', 'Алёна', 'Захар', 'Уля',
  'Никита', 'Ева', 'Прохор', 'Муза', 'Вадим', 'Дуня', 'Тихон', 'Ася',
];

export function survivorNames(count) {
  return shuffle(NAMES).slice(0, count);
}
