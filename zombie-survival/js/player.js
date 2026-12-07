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
    const bob = this.moving ? Math.sin(this.walkT) * 1.2 : 0;
    const step = this.moving ? Math.sin(this.walkT) : 0;
    ctx.save();
    ctx.translate(this.x, this.y + bob);

    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath();
    ctx.ellipse(0, 9, 9, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#3a3f4a';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-3, 4);
    ctx.lineTo(-3 + step * 3, 9);
    ctx.moveTo(3, 4);
    ctx.lineTo(3 - step * 3, 9);
    ctx.stroke();

    ctx.fillStyle = '#3e6fa3';
    ctx.beginPath();
    ctx.roundRect(-6, -4, 12, 10, 3);
    ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    ctx.fillRect(-6, 2, 12, 2);

    const ax = Math.cos(this.aim);
    const ay = Math.sin(this.aim);
    ctx.strokeStyle = '#e8c98f';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, -1);
    ctx.lineTo(ax * 9, ay * 9 - 1);
    ctx.stroke();

    ctx.fillStyle = '#2c2f36';
    ctx.fillRect(ax * 9 - 2, ay * 9 - 3, 9, 3);

    ctx.fillStyle = '#f0d3a0';
    ctx.beginPath();
    ctx.arc(0, -8, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5a4632';
    ctx.beginPath();
    ctx.arc(0, -10, 5.2, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#222';
    ctx.fillRect(ax * 2 - 1, -8.5, 1.5, 1.5);
    ctx.fillRect(ax * 4 - 1, -8.5, 1.5, 1.5);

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
