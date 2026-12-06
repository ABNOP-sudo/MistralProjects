import { TILE, WORLD_PX } from './config.js';

export const STRUCTS = {
  wall: {
    name: 'Стена', icon: '🧱', cost: { wood: 5 }, hp: 220, solid: true,
    desc: 'Крепкая стена против зомби',
  },
  door: {
    name: 'Дверь', icon: '🚪', cost: { wood: 8 }, hp: 130, solid: false, solidForZombie: true,
    desc: 'Проходишь ты, зомби — нет',
  },
  bed: {
    name: 'Кровать', icon: '🛏️', cost: { wood: 10, scrap: 2 }, hp: 80, solid: false, bed: true,
    desc: 'Место для выжившего',
  },
  farm: {
    name: 'Грядка', icon: '🌱', cost: { wood: 12 }, hp: 60, solid: false, farm: true,
    desc: '+2 еды каждый день',
  },
  torch: {
    name: 'Факел', icon: '🔥', cost: { wood: 3 }, hp: 40, solid: false, light: 130,
    desc: 'Освещает ночь',
  },
};

export const BUILD_ORDER = ['wall', 'door', 'bed', 'farm', 'torch'];

export class Structures {
  constructor() {
    this.list = [];
  }

  at(tx, ty) {
    return this.list.find((s) => s.tx === tx && s.ty === ty) || null;
  }

  canPlace(type, tx, ty, world, playerTile) {
    if (tx < 1 || ty < 1 || tx * TILE >= WORLD_PX - TILE || ty * TILE >= WORLD_PX - TILE) return false;
    if (this.at(tx, ty)) return false;
    const t = world.get(tx, ty);
    if (t === 3 || t === 5 || t === 6) return false;
    if (world.crates.some((c) => c.tx === tx && c.ty === ty)) return false;
    if (playerTile.tx === tx && playerTile.ty === ty) return false;
    return true;
  }

  place(type, tx, ty, game) {
    const def = STRUCTS[type];
    for (const [res, amount] of Object.entries(def.cost)) {
      if ((game.res[res] ?? 0) < amount) {
        game.ui.toast(`Не хватает: ${res === 'wood' ? 'дерева' : res === 'scrap' ? 'металлолома' : res} ❌`);
        return false;
      }
    }
    for (const [res, amount] of Object.entries(def.cost)) game.res[res] -= amount;
    const s = {
      type, tx, ty, hp: def.hp, maxHp: def.hp,
      x: tx * TILE + TILE / 2, y: ty * TILE + TILE / 2,
      cx: tx * TILE + TILE / 2, cy: ty * TILE + TILE / 2,
      occupantId: null,
    };
    this.list.push(s);
    return true;
  }

  damage(tx, ty, dmg, game) {
    const s = this.at(tx, ty);
    if (!s) return;
    s.hp -= dmg;
    if (s.hp <= 0) {
      this.remove(s, game);
      game.ui.toast(`${STRUCTS[s.type].name} разрушена! 💥`);
    }
  }

  remove(s, game) {
    this.list = this.list.filter((o) => o !== s);
    if (s.occupantId) {
      const surv = game.survivors.find((v) => v.id === s.occupantId);
      if (surv) {
        surv.bed = null;
        surv.state = 'following';
        game.colony.residents = game.colony.residents.filter((r) => r !== surv);
        game.ui.toast(`${surv.name} остался(ась) без кровати!`);
      }
    }
  }

  freeBedNear(x, y, range) {
    let best = null;
    let bestD = range;
    for (const s of this.list) {
      if (STRUCTS[s.type].bed && !s.occupantId) {
        const d = Math.hypot(s.cx - x, s.cy - y);
        if (d < bestD) { best = s; bestD = d; }
      }
    }
    return best;
  }

  beds() {
    return this.list.filter((s) => STRUCTS[s.type].bed);
  }

  farms() {
    return this.list.filter((s) => STRUCTS[s.type].farm);
  }

  lights() {
    return this.list.filter((s) => STRUCTS[s.type].light);
  }

  isSolidTile(tx, ty, forZombie = false) {
    const s = this.at(tx, ty);
    if (!s) return false;
    const def = STRUCTS[s.type];
    if (def.solid) return true;
    if (forZombie && def.solidForZombie) return true;
    return false;
  }

  draw(ctx) {
    for (const s of this.list) {
      const px = s.tx * TILE;
      const py = s.ty * TILE;
      switch (s.type) {
        case 'wall':
          ctx.fillStyle = '#9a5f38';
          ctx.fillRect(px, py, TILE, TILE);
          ctx.strokeStyle = '#5e3a22';
          ctx.lineWidth = 2;
          ctx.strokeRect(px + 1, py + 1, TILE - 2, TILE - 2);
          ctx.beginPath();
          ctx.moveTo(px, py + TILE / 3);
          ctx.lineTo(px + TILE, py + TILE / 3);
          ctx.moveTo(px, py + (TILE * 2) / 3);
          ctx.lineTo(px + TILE, py + (TILE * 2) / 3);
          ctx.stroke();
          break;
        case 'door':
          ctx.fillStyle = '#c98a3d';
          ctx.fillRect(px + 4, py + 2, TILE - 8, TILE - 4);
          ctx.fillStyle = '#5e3a22';
          ctx.fillRect(px + TILE - 12, py + TILE / 2 - 2, 5, 5);
          break;
        case 'bed':
          ctx.fillStyle = '#a33d3d';
          ctx.fillRect(px + 4, py + 4, TILE - 8, TILE - 8);
          ctx.fillStyle = '#e8e0d0';
          ctx.fillRect(px + 7, py + 7, TILE - 14, 8);
          break;
        case 'farm':
          ctx.fillStyle = '#5d452c';
          ctx.fillRect(px + 2, py + 2, TILE - 4, TILE - 4);
          ctx.fillStyle = '#4caf50';
          ctx.fillRect(px + 8, py + 8, 6, 6);
          ctx.fillRect(px + 18, py + 14, 6, 6);
          ctx.fillRect(px + 10, py + 20, 6, 6);
          break;
        case 'torch':
          ctx.fillStyle = '#6e4a26';
          ctx.fillRect(px + TILE / 2 - 2, py + TILE / 2 - 4, 4, 12);
          ctx.fillStyle = '#ffb23e';
          ctx.beginPath();
          ctx.arc(px + TILE / 2, py + TILE / 2 - 6, 5, 0, Math.PI * 2);
          ctx.fill();
          break;
      }
      if (s.hp < s.maxHp) {
        ctx.fillStyle = 'rgba(0,0,0,0.5)';
        ctx.fillRect(px + 4, py + TILE - 6, TILE - 8, 3);
        ctx.fillStyle = '#7ec96b';
        ctx.fillRect(px + 4, py + TILE - 6, (TILE - 8) * (s.hp / s.maxHp), 3);
      }
    }
  }

  drawGhost(ctx, type, tx, ty, valid) {
    if (!type) return;
    const px = tx * TILE;
    const py = ty * TILE;
    ctx.save();
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = valid ? '#7ec96b' : '#d05a5a';
    ctx.fillRect(px, py, TILE, TILE);
    ctx.globalAlpha = 0.9;
    ctx.font = '16px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(STRUCTS[type].icon, px + TILE / 2, py + TILE / 2 + 6);
    ctx.restore();
  }
}

