import { TILE, WORLD_PX, PLAYER, BULLET } from './config.js';
import { clamp, angleTo, dist } from './utils.js';

export class Player {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.radius = PLAYER.radius;
    this.speed = PLAYER.speed;
    this.hp = PLAYER.maxHp;
    this.maxHp = PLAYER.maxHp;
    this.fireCd = 0;
    this.aim = 0;
    this.moving = false;
    this.walkT = 0;
  }

  tryMove(nx, ny, solidFn) {
    const r = this.radius;
    const okX = !solidFn(nx - r, this.y - r) && !solidFn(nx + r, this.y - r) &&
      !solidFn(nx - r, this.y + r) && !solidFn(nx + r, this.y + r);
    if (okX) this.x = nx;
    const okY = !solidFn(this.x - r, ny - r) && !solidFn(this.x + r, ny - r) &&
      !solidFn(this.x - r, ny + r) && !solidFn(this.x + r, ny + r);
    if (okY) this.y = ny;
  }

  update(dt, input, solidFn, mouseWorld, game) {
    let dx = 0;
    let dy = 0;
    if (input.down('KeyW') || input.down('ArrowUp')) dy -= 1;
    if (input.down('KeyS') || input.down('ArrowDown')) dy += 1;
    if (input.down('KeyA') || input.down('ArrowLeft')) dx -= 1;
    if (input.down('KeyD') || input.down('ArrowRight')) dx += 1;
    dx += input.touchMove.x;
    dy += input.touchMove.y;

    const norm = Math.hypot(dx, dy);
    this.moving = norm > 0.01;
    if (this.moving) {
      this.walkT += dt * 10;
      const k = Math.min(1, norm);
      this.tryMove(
        clamp(this.x + (dx / Math.max(norm, 1)) * this.speed * k * dt, TILE, WORLD_PX - TILE),
        clamp(this.y + (dy / Math.max(norm, 1)) * this.speed * k * dt, TILE, WORLD_PX - TILE),
        solidFn,
      );
    }

    if (input.touchAim.active) {
      this.aim = input.touchAim.angle;
    } else {
      this.aim = angleTo(this.x, this.y, mouseWorld.x, mouseWorld.y);
    }

    const firing = game.buildMode ? false : (input.touchAim.active ? input.touchAim.firing : input.mouse.down);

    this.fireCd -= dt;
    if (firing && this.fireCd <= 0 && game.res.ammo > 0) {
      this.fireCd = PLAYER.fireCooldown;
      game.res.ammo--;
      game.bullets.push({
        x: this.x + Math.cos(this.aim) * 16,
        y: this.y + Math.sin(this.aim) * 16,
        vx: Math.cos(this.aim) * BULLET.speed,
        vy: Math.sin(this.aim) * BULLET.speed,
        life: BULLET.life,
      });
    }
  }

  draw(ctx) {
    const bob = this.moving ? Math.sin(this.walkT) * 1.5 : 0;
    ctx.save();
    ctx.translate(this.x, this.y + bob);

    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath();
    ctx.ellipse(0, 8, 10, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#3e6fa3';
    ctx.beginPath();
    ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#274b70';
    ctx.fillRect(-this.radius, -2, this.radius * 2, 3);

    ctx.strokeStyle = '#e8c98f';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(Math.cos(this.aim) * 6, Math.sin(this.aim) * 6);
    ctx.lineTo(Math.cos(this.aim) * 16, Math.sin(this.aim) * 16);
    ctx.stroke();

    ctx.fillStyle = '#f0d3a0';
    ctx.beginPath();
    ctx.arc(0, -2, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

export function nearestOf(list, x, y, range) {
  let best = null;
  let bestD = range;
  for (const item of list) {
    const d = dist(x, y, item.x, item.y);
    if (d < bestD) { best = item; bestD = d; }
  }
  return best;
}
