import { TILE, WORLD_PX, FARM } from './config.js';

export const STRUCTS = {
  wall: {
    name: 'Стена', icon: '🧱', cost: { wood: 5 }, hp: 220, solid: true, w: 1, h: 1,
    desc: 'Крепкая стена против зомби',
  },
  door: {
    name: 'Дверь', icon: '🚪', cost: { wood: 8 }, hp: 130, solid: false, solidForZombie: true, w: 1, h: 1,
    desc: 'Проходишь ты, зомби — нет',
  },
  bed: {
    name: 'Кровать', icon: '🛏️', cost: { wood: 10, scrap: 2 }, hp: 80, solid: false, bed: true, w: 2, h: 1,
    desc: 'Сон для жителя, размер 2×1',
  },
  farm: {
    name: 'Ферма', icon: '🌾', cost: { wood: 12 }, hp: 60, solid: false, farm: true, workplace: 1, w: 2, h: 2,
    desc: 'Семена + вода → еда. Нужен фермер',
  },
  well: {
    name: 'Колодец', icon: '💧', cost: { wood: 10, scrap: 6 }, hp: 140, solid: false, well: true, workplace: 2, w: 1, h: 1,
    desc: '+2 воды в день, +1 за работника',
  },
  tower: {
    name: 'Вышка', icon: '🗼', cost: { wood: 15, scrap: 5 }, hp: 200, solid: false, workplace: 2, w: 1, h: 1,
    desc: 'Страж охраняет округу',
  },
  bench: {
    name: 'Верстак', icon: '🛠️', cost: { wood: 10, scrap: 4 }, hp: 120, solid: false, workplace: 2, w: 1, h: 1,
    desc: 'Ремонтник чинит постройки рядом',
  },
  chest: {
    name: 'Сундук', icon: '🧰', cost: { wood: 8 }, hp: 100, solid: false, chest: true, w: 1, h: 1,
    desc: 'Склад: клади и забирай ресурсы (E)',
  },
  torch: {
    name: 'Факел', icon: '🔥', cost: { wood: 3 }, hp: 40, solid: false, light: 130, w: 1, h: 1,
    desc: 'Освещает ночь',
  },
};

export const BUILD_ORDER = ['wall', 'door', 'bed', 'farm', 'well', 'tower', 'bench', 'chest', 'torch'];

let sid = 0;

export function resetSid(v) { sid = v; }
export function currentSid() { return sid; }

export class Structures {
  constructor() {
    this.list = [];
  }

  at(tx, ty) {
    return this.list.find((s) =>
      tx >= s.tx && tx < s.tx + s.w && ty >= s.ty && ty < s.ty + s.h) || null;
  }

  canPlace(type, tx, ty, world, playerTile) {
    const def = STRUCTS[type];
    for (let dy = 0; dy < def.h; dy++) {
      for (let dx = 0; dx < def.w; dx++) {
        const x = tx + dx;
        const y = ty + dy;
        if (x < 1 || y < 1 || x * TILE >= WORLD_PX - TILE || y * TILE >= WORLD_PX - TILE) return false;
        if (this.at(x, y)) return false;
        const t = world.get(x, y);
        if (t === 3 || t === 5 || t === 6) return false;
        if (world.crates.some((c) => c.tx === x && c.ty === y)) return false;
        if (playerTile.tx === x && playerTile.ty === y) return false;
      }
    }
    return true;
  }

  place(type, tx, ty, game) {
    const def = STRUCTS[type];
    for (const [res, amount] of Object.entries(def.cost)) {
      if ((game.res[res] ?? 0) < amount) {
        game.ui.toast(`Не хватает: ${game.ui.resName(res)} ❌`);
        return false;
      }
    }
    for (const [res, amount] of Object.entries(def.cost)) game.res[res] -= amount;
    const s = {
      id: ++sid,
      type, tx, ty, w: def.w, h: def.h, hp: def.hp, maxHp: def.hp,
      x: tx * TILE, y: ty * TILE,
      cx: tx * TILE + (def.w * TILE) / 2,
      cy: ty * TILE + (def.h * TILE) / 2,
      occupantId: null,
      farmState: 'empty',
      growth: 0,
      store: {},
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
    for (const r of game.colony.residents) {
      if (r.job && r.job.id === s.id) r.job = null;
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

  beds() { return this.list.filter((s) => STRUCTS[s.type].bed); }
  farms() { return this.list.filter((s) => STRUCTS[s.type].farm); }
  wells() { return this.list.filter((s) => STRUCTS[s.type].well); }
  lights() { return this.list.filter((s) => STRUCTS[s.type].light); }
  workplaces() { return this.list.filter((s) => STRUCTS[s.type].workplace); }

  isSolidTile(tx, ty, forZombie = false) {
    const s = this.at(tx, ty);
    if (!s) return false;
    const def = STRUCTS[s.type];
    if (def.solid) return true;
    if (forZombie && def.solidForZombie) return true;
    return false;
  }

  draw(ctx, time) {
    for (const s of this.list) {
      const px = s.tx * TILE;
      const py = s.ty * TILE;
      const w = s.w * TILE;
      const h = s.h * TILE;
      switch (s.type) {
        case 'wall': {
          ctx.strokeStyle = '#5e3a22';
          ctx.lineWidth = 2;
          ctx.strokeRect(px + 1, py + 1, w - 2, h - 2);
          ctx.fillStyle = '#9a5f38';
          ctx.fillRect(px + 2, py + 2, w - 4, h - 4);
          ctx.fillStyle = 'rgba(255,255,255,0.12)';
          ctx.fillRect(px + 2, py + 2, w - 4, 3);
          break;
        }
        case 'door': {
          ctx.fillStyle = '#c98a3d';
          ctx.fillRect(px + 4, py + 2, w - 8, h - 4);
          ctx.fillStyle = 'rgba(0,0,0,0.25)';
          for (let i = 0; i < 3; i++) ctx.fillRect(px + 7 + i * 7, py + 4, 1, h - 8);
          ctx.fillStyle = '#5e3a22';
          ctx.fillRect(px + w - 12, py + h / 2 - 2, 5, 5);
          break;
        }
        case 'bed': {
          ctx.fillStyle = '#6e4a26';
          ctx.fillRect(px + 2, py + 3, w - 4, h - 6);
          ctx.fillStyle = '#8a5f33';
          ctx.fillRect(px + 8, py + 5, w - 12, h - 10);
          ctx.fillStyle = '#e8e0d0';
          ctx.fillRect(px + 10, py + 6, w - 30, h - 12);
          ctx.fillStyle = '#a33d3d';
          ctx.fillRect(px + w / 2 - 4, py + 5, w / 2 - 6, h - 10);
          ctx.fillStyle = 'rgba(255,255,255,0.25)';
          ctx.fillRect(px + w / 2 - 4, py + 5, w / 2 - 6, 4);
          break;
        }
        case 'farm': {
          ctx.fillStyle = '#5d452c';
          ctx.fillRect(px + 2, py + 2, w - 4, h - 4);
          ctx.fillStyle = '#4a3620';
          for (let r = 0; r < 4; r++) ctx.fillRect(px + 4, py + 8 + r * 14, w - 8, 4);
          if (s.farmState === 'growing') {
            ctx.fillStyle = '#4caf50';
            for (let r = 0; r < 4; r++) {
              for (let c = 0; c < 4; c++) {
                const hh = 4 + s.growth * 3;
                ctx.fillRect(px + 10 + c * 12, py + 12 + r * 14 - hh, 4, hh);
              }
            }
          } else if (s.farmState === 'ready') {
            for (let r = 0; r < 4; r++) {
              for (let c = 0; c < 4; c++) {
                const sx = px + 10 + c * 12;
                const sy = py + 12 + r * 14;
                ctx.strokeStyle = '#c9a227';
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.moveTo(sx + 2, sy + 4);
                ctx.lineTo(sx + 2, sy - 8);
                ctx.stroke();
                ctx.fillStyle = '#e8c34a';
                ctx.fillRect(sx, sy - 12, 5, 7);
              }
            }
          }
          break;
        }
        case 'well': {
          ctx.fillStyle = 'rgba(0,0,0,0.2)';
          ctx.beginPath();
          ctx.ellipse(px + 16, py + 24, 12, 6, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#8f8f88';
          ctx.beginPath();
          ctx.arc(px + 16, py + 16, 12, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#1d3a5f';
          ctx.beginPath();
          ctx.arc(px + 16, py + 16, 7, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = 'rgba(120,190,255,0.5)';
          ctx.beginPath();
          ctx.arc(px + 14, py + 14, 3, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#6e4a26';
          ctx.fillRect(px + 4, py - 6, 3, 16);
          ctx.fillRect(px + 25, py - 6, 3, 16);
          ctx.fillRect(px + 2, py - 8, 28, 3);
          ctx.strokeStyle = '#4a3620';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(px + 16, py - 5);
          ctx.lineTo(px + 16, py + 8);
          ctx.stroke();
          ctx.fillStyle = '#6e4a26';
          ctx.fillRect(px + 13, py + 8, 6, 5);
          break;
        }
        case 'torch': {
          ctx.fillStyle = '#6e4a26';
          ctx.fillRect(px + 14, py + 10, 4, 16);
          const fl = 1 + Math.sin(time * 9 + s.tx) * 0.15;
          ctx.fillStyle = '#ff9633';
          ctx.beginPath();
          ctx.ellipse(px + 16, py + 8, 4 * fl, 6 * fl, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ffd23e';
          ctx.beginPath();
          ctx.ellipse(px + 16, py + 9, 2 * fl, 3.5 * fl, 0, 0, Math.PI * 2);
          ctx.fill();
          break;
        }
      }
      if (s.hp < s.maxHp) {
        ctx.fillStyle = 'rgba(0,0,0,0.5)';
        ctx.fillRect(px + 4, py + h - 6, w - 8, 3);
        ctx.fillStyle = '#7ec96b';
        ctx.fillRect(px + 4, py + h - 6, (w - 8) * (s.hp / s.maxHp), 3);
      }
    }
  }

  drawGhost(ctx, type, tx, ty, valid) {
    if (!type) return;
    const def = STRUCTS[type];
    const px = tx * TILE;
    const py = ty * TILE;
    ctx.save();
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = valid ? '#7ec96b' : '#d05a5a';
    ctx.fillRect(px, py, def.w * TILE, def.h * TILE);
    ctx.globalAlpha = 0.95;
    ctx.font = '18px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(def.icon, px + (def.w * TILE) / 2, py + (def.h * TILE) / 2 + 6);
    ctx.restore();
  }

  farmInfo(s) {
    if (s.farmState === 'empty') return 'нужны семена';
    if (s.farmState === 'growing') return `растёт (${s.growth}/${FARM.growDays}), нужна вода`;
    return 'урожай готов!';
  }
}
