import { Container, Graphics } from 'pixi.js';

export class GridLayer extends Container {
  private gfx = new Graphics();
  private _gridSize = 60;
  private _viewWidth = 800;
  private _viewHeight = 600;

  constructor() {
    super();
    this.addChild(this.gfx);
  }

  resize(width: number, height: number) {
    this._viewWidth = width;
    this._viewHeight = height;
    this.draw();
  }

  setGridSize(size: number) {
    this._gridSize = size;
    this.draw();
  }

  draw(camX = 0, camY = 0, zoom = 1) {
    const g = this.gfx;
    g.clear();

    const step = this._gridSize * zoom;
    if (step < 4) return;

    const w = this._viewWidth;
    const h = this._viewHeight;

    // Offset so lines stay anchored to world origin
    const offsetX = ((camX % step) + step) % step;
    const offsetY = ((camY % step) + step) % step;

    g.setStrokeStyle({ width: 1, color: 0x2a2a3a, alpha: 0.8 });

    for (let x = offsetX - step; x <= w + step; x += step) {
      g.moveTo(x, 0);
      g.lineTo(x, h);
    }
    for (let y = offsetY - step; y <= h + step; y += step) {
      g.moveTo(0, y);
      g.lineTo(w, y);
    }
    g.stroke();

    // Draw origin axes
    g.setStrokeStyle({ width: 1, color: 0x3a3a5a, alpha: 1 });
    const ox = camX;
    const oy = camY;
    if (ox >= 0 && ox <= w) {
      g.moveTo(ox, 0);
      g.lineTo(ox, h);
    }
    if (oy >= 0 && oy <= h) {
      g.moveTo(0, oy);
      g.lineTo(w, oy);
    }
    g.stroke();
  }
}
