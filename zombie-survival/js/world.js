import { TILE, MAP_W, MAP_H, WORLD_PX, COLORS } from './config.js';
import { randInt, choice, shuffle } from './utils.js';

export const T = { GRASS: 0, ROAD: 1, FLOOR: 2, WALL: 3, DOOR: 4, TREE: 5, ROCK: 6 };
const SOLID_TILES = new Set([T.WALL, T.TREE, T.ROCK]);

export const TILE_HP = 150;

export class World {
  constructor() {
    this.grid = new Uint8Array(MAP_W * MAP_H);
    this.damage = new Map();
    this.crates = [];
    this.survivorSpawns = [];
    this.generate();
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
    return this.damage.get(`${tx},${ty}`) ?? TILE_HP;
  }

  damageTile(tx, ty, dmg, onBreak) {
    if (!this.isSolid(tx, ty)) return;
    const key = `${tx},${ty}`;
    const hp = this.tileHp(tx, ty) - dmg;
    if (hp <= 0) {
      const t = this.get(tx, ty);
      this.set(tx, ty, t === T.WALL ? T.FLOOR : T.GRASS);
      this.damage.delete(key);
      if (onBreak) onBreak(tx, ty);
    } else {
      this.damage.set(key, hp);
    }
  }

  randomOpenTile() {
    for (let i = 0; i < 500; i++) {
      const tx = randInt(2, MAP_W - 3);
      const ty = randInt(2, MAP_H - 3);
      if (!this.isSolid(tx, ty)) return { tx, ty };
    }
    return { tx: Math.floor(MAP_W / 2), ty: Math.floor(MAP_H / 2) };
  }

  tileCenter(tx, ty) {
    return { x: tx * TILE + TILE / 2, y: ty * TILE + TILE / 2 };
  }

  generate() {
    const g = this.grid;
    for (let i = 0; i < g.length; i++) g[i] = T.GRASS;

    for (let i = 0; i < 900; i++) {
      const tx = randInt(0, MAP_W - 1);
      const ty = randInt(0, MAP_H - 1);
      g[ty * MAP_W + tx] = T.TREE;
    }
    for (let i = 0; i < 250; i++) {
      const tx = randInt(0, MAP_W - 1);
      const ty = randInt(0, MAP_H - 1);
      g[ty * MAP_W + tx] = T.ROCK;
    }

    const roadRows = [Math.floor(MAP_H * 0.25), Math.floor(MAP_H * 0.5), Math.floor(MAP_H * 0.75)];
    const roadCols = [Math.floor(MAP_W * 0.25), Math.floor(MAP_W * 0.5), Math.floor(MAP_W * 0.75)];
    for (const ry of roadRows) {
      for (let x = 0; x < MAP_W; x++) for (let w = 0; w < 2; w++) this.set(x, ry + w, T.ROAD);
    }
    for (const cx of roadCols) {
      for (let y = 0; y < MAP_H; y++) for (let w = 0; w < 2; w++) this.set(cx + w, y, T.ROAD);
    }

    const buildings = 34;
    let attempts = 0;
    let placed = 0;
    while (placed < buildings && attempts < 600) {
      attempts++;
      if (this.placeBuilding()) placed++;
    }
  }

  placeBuilding() {
    const w = randInt(7, 12);
    const h = randInt(6, 11);
    const x0 = randInt(2, MAP_W - w - 3);
    const y0 = randInt(2, MAP_H - h - 3);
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

    const side = randInt(0, 3);
    let dx = 0, dy = 0;
    if (side === 0) { dx = randInt(x0 + 1, x1 - 1); dy = y0; }
    else if (side === 1) { dx = randInt(x0 + 1, x1 - 1); dy = y1; }
    else if (side === 2) { dx = x0; dy = randInt(y0 + 1, y1 - 1); }
    else { dx = x1; dy = randInt(y0 + 1, y1 - 1); }
    this.set(dx, dy, T.DOOR);

    const crates = randInt(2, 4);
    for (let i = 0; i < crates; i++) {
      const tx = randInt(x0 + 1, x1 - 1);
      const ty = randInt(y0 + 1, y1 - 1);
      if (this.get(tx, ty) === T.FLOOR) {
        this.crates.push({ tx, ty, x: tx * TILE + TILE / 2, y: ty * TILE + TILE / 2 });
      }
    }

    if (Math.random() < 0.45) {
      const tx = randInt(x0 + 1, x1 - 1);
      const ty = randInt(y0 + 1, y1 - 1);
      if (this.get(tx, ty) === T.FLOOR) {
        this.survivorSpawns.push({ tx, ty, ...this.tileCenter(tx, ty) });
      }
    }
    return true;
  }

  draw(ctx, cam) {
    const tx0 = Math.max(0, Math.floor(cam.x / TILE));
    const ty0 = Math.max(0, Math.floor(cam.y / TILE));
    const tx1 = Math.min(MAP_W - 1, Math.ceil((cam.x + cam.w) / TILE));
    const ty1 = Math.min(MAP_H - 1, Math.ceil((cam.y + cam.h) / TILE));

    for (let ty = ty0; ty <= ty1; ty++) {
      for (let tx = tx0; tx <= tx1; tx++) {
        const t = this.get(tx, ty);
        const px = tx * TILE;
        const py = ty * TILE;
        const alt = (tx + ty) % 2 === 0;
        switch (t) {
          case T.GRASS:
            ctx.fillStyle = alt ? COLORS.grass : COLORS.grassAlt;
            ctx.fillRect(px, py, TILE, TILE);
            break;
          case T.ROAD:
            ctx.fillStyle = alt ? COLORS.road : COLORS.roadLine;
            ctx.fillRect(px, py, TILE, TILE);
            break;
          case T.FLOOR:
            ctx.fillStyle = alt ? COLORS.floor : COLORS.floorAlt;
            ctx.fillRect(px, py, TILE, TILE);
            break;
          case T.DOOR:
            ctx.fillStyle = COLORS.floorAlt;
            ctx.fillRect(px, py, TILE, TILE);
            ctx.fillStyle = COLORS.door;
            ctx.fillRect(px + 3, py + 3, TILE - 6, TILE - 6);
            break;
          case T.WALL: {
            ctx.fillStyle = COLORS.wall;
            ctx.fillRect(px, py, TILE, TILE);
            const hp = this.tileHp(tx, ty);
            if (hp < TILE_HP) {
              ctx.fillStyle = 'rgba(0,0,0,0.45)';
              ctx.fillRect(px + 4, py + 4, TILE - 8, TILE - 8);
              ctx.fillStyle = 'rgba(255,255,255,0.15)';
              ctx.fillRect(px + 4, py + 4, (TILE - 8) * (hp / TILE_HP), TILE - 8);
            }
            break;
          }
          case T.TREE:
            ctx.fillStyle = COLORS.grass;
            ctx.fillRect(px, py, TILE, TILE);
            ctx.fillStyle = COLORS.tree;
            ctx.beginPath();
            ctx.arc(px + TILE / 2, py + TILE / 2, TILE / 2 - 3, 0, Math.PI * 2);
            ctx.fill();
            break;
          case T.ROCK:
            ctx.fillStyle = COLORS.grass;
            ctx.fillRect(px, py, TILE, TILE);
            ctx.fillStyle = COLORS.rock;
            ctx.fillRect(px + 5, py + 5, TILE - 10, TILE - 10);
            break;
        }
      }
    }

    for (const c of this.crates) {
      if (c.tx < tx0 - 2 || c.tx > tx1 + 2 || c.ty < ty0 - 2 || c.ty > ty1 + 2) continue;
      const px = c.tx * TILE;
      const py = c.ty * TILE;
      ctx.fillStyle = '#b08a3e';
      ctx.fillRect(px + 4, py + 4, TILE - 8, TILE - 8);
      ctx.strokeStyle = '#6e5423';
      ctx.lineWidth = 2;
      ctx.strokeRect(px + 4, py + 4, TILE - 8, TILE - 8);
      ctx.beginPath();
      ctx.moveTo(px + 4, py + 4);
      ctx.lineTo(px + TILE - 4, py + TILE - 4);
      ctx.moveTo(px + TILE - 4, py + 4);
      ctx.lineTo(px + 4, py + TILE - 4);
      ctx.stroke();
    }
  }
}

export const NAMES = [
  'Аня', 'Борис', 'Вера', 'Гоша', 'Даша', 'Егор', 'Женя', 'Зина',
  'Игорь', 'Лена', 'Миша', 'Нина', 'Оля', 'Петя', 'Руслан', 'Света',
  'Таня', 'Юра', 'Костя', 'Майя',
];

export function survivorNames(count) {
  return shuffle(NAMES).slice(0, count);
}
