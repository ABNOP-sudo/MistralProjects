import { clamp } from './utils.js';

export class Camera {
  constructor() {
    this.x = 0;
    this.y = 0;
    this.w = 0;
    this.h = 0;
  }

  resize(w, h) {
    this.w = w;
    this.h = h;
  }

  follow(target, worldPx) {
    this.x = clamp(target.x - this.w / 2, 0, Math.max(0, worldPx - this.w));
    this.y = clamp(target.y - this.h / 2, 0, Math.max(0, worldPx - this.h));
  }

  toWorld(mx, my) {
    return { x: mx + this.x, y: my + this.y };
  }
}
