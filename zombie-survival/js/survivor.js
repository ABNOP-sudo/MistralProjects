import { TILE, WORLD_PX, SURVIVOR } from './config.js';
import { rand, angleTo, dist, clamp } from './utils.js';

let idCounter = 0;

export class Survivor {
  constructor(x, y, name) {
    this.id = ++idCounter;
    this.x = x;
    this.y = y;
    this.homeX = x;
    this.homeY = y;
    this.name = name;
    this.state = 'waiting';
    this.bed = null;
    this.wanderT = 0;
    this.wanderTarget = null;
    this.walkT = 0;
  }

  tryMove(nx, ny, solidFn) {
    const r = SURVIVOR.radius;
    const okX = !solidFn(nx - r, this.y - r) && !solidFn(nx + r, this.y - r) &&
      !solidFn(nx - r, this.y + r) && !solidFn(nx + r, this.y + r);
    if (okX) this.x = nx;
    const okY = !solidFn(this.x - r, ny - r) && !solidFn(this.x + r, ny - r) &&
      !solidFn(this.x - r, ny + r) && !solidFn(this.x + r, ny + r);
  }

  moveToward(tx, ty, speed, dt, solidFn) {
    const d = dist(this.x, this.y, tx, ty);
    if (d < 4) return true;
    const a = angleTo(this.x, this.y, tx, ty);
    this.walkT += dt * 8;
    this.tryMove(
      clamp(this.x + Math.cos(a) * speed * dt, TILE, WORLD_PX - TILE),
      clamp(this.y + Math.sin(a) * speed * dt, TILE, WORLD_PX - TILE),
      solidFn,
    );
    return false;
  }

  update(dt, game, night) {
    const solidFn = game.solid.bind(game);
    const player = game.player;

    if (this.state === 'waiting') {
      this.wanderT -= dt;
      if (this.wanderT <= 0) {
        this.wanderT = rand(2, 5);
        this.wanderTarget = Math.random() < 0.5 ? null : {
          x: this.homeX + rand(-TILE * 2, TILE * 2),
          y: this.homeY + rand(-TILE * 2, TILE * 2),
        };
      }
      if (this.wanderTarget) this.moveToward(this.wanderTarget.x, this.wanderTarget.y, 40, dt, solidFn);
      return;
    }

    if (this.state === 'following') {
      const d = dist(this.x, this.y, player.x, player.y);
      if (d > SURVIVOR.followDist) {
        this.moveToward(player.x, player.y, SURVIVOR.speed * (night ? 1.1 : 1), dt, solidFn);
      }

      const bed = game.structures.freeBedNear(this.x, this.y, SURVIVOR.bedRange);
      if (bed) {
        bed.occupantId = this.id;
        bed.cx = bed.tx * TILE + TILE / 2;
        bed.cy = bed.ty * TILE + TILE / 2;
        this.bed = bed;
        this.state = 'resident';
        game.colony.residents.push(this);
        game.ui.toast(`${this.name} поселился(ась) на базе! 🏠`);
      }
      return;
    }

    if (this.state === 'resident') {
      if (night) {
        if (this.bed) this.moveToward(this.bed.cx, this.bed.cy, 70, dt, solidFn);
      } else {
        this.wanderT -= dt;
        if (this.wanderT <= 0) {
          this.wanderT = rand(2, 6);
          const anchor = this.bed ? { x: this.bed.cx, y: this.bed.cy } : { x: player.x, y: player.y };
          this.wanderTarget = {
            x: anchor.x + rand(-TILE * 3, TILE * 3),
            y: anchor.y + rand(-TILE * 3, TILE * 3),
          };
        }
        if (this.wanderTarget) this.moveToward(this.wanderTarget.x, this.wanderTarget.y, 60, dt, solidFn);
      }
    }
  }

  draw(ctx, night) {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath();
    ctx.ellipse(0, 8, 9, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    const sleeping = night && this.state === 'resident';
    ctx.fillStyle = this.state === 'resident' ? '#8f5fb0' : '#b0915f';
    ctx.beginPath();
    ctx.arc(0, 0, SURVIVOR.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f0d3a0';
    ctx.beginPath();
    ctx.arc(0, -2, 5, 0, Math.PI * 2);
    ctx.fill();

    ctx.font = '10px sans-serif';
    ctx.textAlign = 'center';
    if (this.state === 'waiting') {
      ctx.fillStyle = '#ffd34d';
      ctx.font = 'bold 16px sans-serif';
      ctx.fillText('!', 0, -16);
      ctx.fillStyle = '#fff';
      ctx.font = '10px sans-serif';
      ctx.fillText(this.name, 0, -24);
    } else if (this.state === 'following') {
      ctx.fillStyle = '#7fd0ff';
      ctx.fillText(this.name, 0, -16);
    } else if (sleeping) {
      ctx.fillStyle = '#cfe6ff';
      ctx.font = '11px sans-serif';
      ctx.fillText('zZ', 6, -14);
    } else {
      ctx.fillStyle = '#d9b8ff';
      ctx.fillText(this.name, 0, -16);
    }
    ctx.restore();
  }
}
