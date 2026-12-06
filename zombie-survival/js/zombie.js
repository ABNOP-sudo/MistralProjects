import { TILE, MAP_W, MAP_H, ZOMBIE, DROP_CHANCES } from './config.js';
import { rand, angleTo, dist, choice, randInt } from './utils.js';
import { T } from './world.js';

let idCounter = 0;

export class Zombie {
  constructor(x, y) {
    this.id = ++idCounter;
    this.x = x;
    this.y = y;
    this.radius = ZOMBIE.radius;
    this.hp = ZOMBIE.hp;
    this.speed = rand(ZOMBIE.daySpeed * 0.7, ZOMBIE.daySpeed * 1.2);
    this.attackCd = 0;
    this.wallCd = 0;
    this.wanderT = 0;
    this.wanderDir = rand(0, Math.PI * 2);
    this.walkT = 0;
  }

  tryMove(nx, ny, solidFn) {
    const r = this.radius;
    const okX = !solidFn(nx - r, this.y - r) && !solidFn(nx + r, this.y - r) &&
      !solidFn(nx - r, this.y + r) && !solidFn(nx + r, this.y + r);
    if (okX) this.x = nx;
    const okY = !solidFn(this.x - r, ny - r) && !solidFn(this.x + r, ny - r) &&
      !solidFn(this.x - r, ny + r) && !solidFn(this.x + r, ny + r);
    return { movedX: okX, movedY: okY };
  }

  attackBlockingWall(game, dirX, dirY) {
    const tx = Math.floor((this.x + dirX * (this.radius + 8)) / TILE);
    const ty = Math.floor((this.y + dirY * (this.radius + 8)) / TILE);
    game.world.damageTile(tx, ty, ZOMBIE.wallDamage, (x, y) => {
      game.ui.toast('Зомби проломили стену!');
      void x; void y;
    });
    game.structures.damage(tx, ty, ZOMBIE.wallDamage, game);
  }

  update(dt, game, night) {
    const player = game.player;
    const d = dist(this.x, this.y, player.x, player.y);
    const chasing = d < ZOMBIE.sight;
    let dirX = 0;
    let dirY = 0;

    const solidFn = game.solidForZombie.bind(game);

    if (chasing) {
      const a = angleTo(this.x, this.y, player.x, player.y);
      dirX = Math.cos(a);
      dirY = Math.sin(a);
      const speed = night ? ZOMBIE.nightSpeed : this.speed + 12;
      const res = this.tryMove(this.x + dirX * speed * dt, this.y + dirY * speed * dt, solidFn);
      this.walkT += dt * 8;

      this.attackCd -= dt;
      if (d < this.radius + player.radius + 4 && this.attackCd <= 0) {
        this.attackCd = ZOMBIE.attackCd;
        player.hp -= ZOMBIE.damage;
        game.ui.flashHp();
      }

      this.wallCd -= dt;
      if ((!res.movedX || !res.movedY) && this.wallCd <= 0) {
        this.wallCd = 0.8;
        this.attackBlockingWall(game, dirX, dirY);
      }
    } else {
      this.wanderT -= dt;
      if (this.wanderT <= 0) {
        this.wanderT = rand(1.5, 4);
        this.wanderDir = rand(0, Math.PI * 2);
      }
      dirX = Math.cos(this.wanderDir) * 0.5;
      dirY = Math.sin(this.wanderDir) * 0.5;
      this.tryMove(this.x + dirX * this.speed * dt, this.y + dirY * this.speed * dt, solidFn);
      this.walkT += dt * 4;
    }

    this.x = Math.max(TILE, Math.min(MAP_W * TILE - TILE, this.x));
    this.y = Math.max(TILE, Math.min(MAP_H * TILE - TILE, this.y));
  }

  draw(ctx) {
    const bob = Math.sin(this.walkT) * 1.5;
    ctx.save();
    ctx.translate(this.x, this.y + bob);
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath();
    ctx.ellipse(0, 8, 10, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5c7a45';
    ctx.beginPath();
    ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3d5530';
    ctx.fillRect(-this.radius, -2, this.radius * 2, 3);
    ctx.fillStyle = '#c9d6b0';
    ctx.beginPath();
    ctx.arc(-3, -3, 2.4, 0, Math.PI * 2);
    ctx.arc(3, -3, 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  dropLoot(game) {
    for (const drop of DROP_CHANCES) {
      if (Math.random() < drop.chance) {
        game.res[drop.res] += randInt(drop.amount[0], drop.amount[1]);
      }
    }
  }
}

export function pickZombieSpawn(game) {
  const p = game.player;
  const a = rand(0, Math.PI * 2);
  const r = choice([520, 580, 640]);
  const x = p.x + Math.cos(a) * r;
  const y = p.y + Math.sin(a) * r;
  const tx = Math.floor(x / TILE);
  const ty = Math.floor(y / TILE);
  if (tx < 1 || ty < 1 || tx >= MAP_W - 1 || ty >= MAP_H - 1) return null;
  if (game.world.get(tx, ty) === T.WALL) return null;
  if (game.solidForZombie(x, y)) return null;
  return { x, y };
}
