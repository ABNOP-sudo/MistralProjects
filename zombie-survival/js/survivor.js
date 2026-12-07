import { TILE, WORLD_PX, SURVIVOR } from './config.js';
import { rand, angleTo, dist, clamp } from './utils.js';

let idCounter = 0;

export function setIdCounter(v) { idCounter = v; }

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
    this.job = null;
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
    if (okY) this.y = ny;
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
          let anchor = this.bed ? { x: this.bed.cx, y: this.bed.cy } : { x: player.x, y: player.y };
          if (this.job) {
            const ws = game.structures.list.find((o) => o.id === this.job.id);
            if (ws) anchor = { x: ws.cx, y: ws.cy };
          }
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
    const sleeping = night && this.state === 'resident' && this.bed &&
      Math.hypot(this.x - this.bed.cx, this.y - this.bed.cy) < 20;
    const step = Math.sin(this.walkT);
    const shirts = ['#b0915f', '#7f9fb0', '#a06a8a', '#8aa06a'];
    const shirt = shirts[this.id % shirts.length];

    ctx.save();
    ctx.translate(this.x, this.y);

    if (sleeping) {
      ctx.rotate(Math.PI / 2);
      ctx.translate(2, 2);
    } else {
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      ctx.beginPath();
      ctx.ellipse(0, 9, 8, 3.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.strokeStyle = '#3a3f4a';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-3, 4);
    ctx.lineTo(-3 + (sleeping ? 0 : step * 3), 9);
    ctx.moveTo(3, 4);
    ctx.lineTo(3 - (sleeping ? 0 : step * 3), 9);
    ctx.stroke();

    ctx.fillStyle = shirt;
    ctx.beginPath();
    ctx.roundRect(-6, -4, 12, 10, 3);
    ctx.fill();

    ctx.strokeStyle = '#e8c98f';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-5, -2);
    ctx.lineTo(-7, 2);
    ctx.moveTo(5, -2);
    ctx.lineTo(7, 2);
    ctx.stroke();

    ctx.fillStyle = '#f0d3a0';
    ctx.beginPath();
    ctx.arc(0, -8, 5.5, 0, Math.PI * 2);
    ctx.fill();
    const hairColors = ['#3a2a1a', '#6a5a3a', '#1a1a1a', '#8a5a2a'];
    ctx.fillStyle = hairColors[this.id % hairColors.length];
    ctx.beginPath();
    ctx.arc(0, -10, 5.2, Math.PI, Math.PI * 2);
    ctx.fill();

    ctx.restore();

    ctx.font = '10px sans-serif';
    ctx.textAlign = 'center';
    if (this.state === 'waiting') {
      ctx.fillStyle = '#ffd34d';
      ctx.font = 'bold 16px sans-serif';
      ctx.fillText('!', this.x, this.y - 20);
      ctx.fillStyle = '#fff';
      ctx.font = '10px sans-serif';
      ctx.fillText(this.name, this.x, this.y - 28);
    } else {
      ctx.fillStyle = this.state === 'resident' ? '#d9b8ff' : '#7fd0ff';
      ctx.fillText(this.name, this.x, this.y - 20);
      if (this.job) {
        ctx.fillText(this.job.type === 'farm' ? '🌾' : '💧', this.x + 16, this.y - 20);
      }
    }
    if (sleeping) {
      ctx.fillStyle = '#cfe6ff';
      ctx.font = '11px sans-serif';
      ctx.fillText('zZ', this.x + 10, this.y - 10);
    }
  }
}
