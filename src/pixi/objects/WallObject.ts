import { Container, Graphics, Rectangle } from 'pixi.js';
import type { FederatedPointerEvent } from 'pixi.js';
import type { WallData } from '../../types/LevelData';

export class WallObject extends Container {
  onClick: () => void = () => {};

  private readonly _g = new Graphics();
  private _w = 60;
  private _h = 60;
  private _sel = false;

  constructor() {
    super();
    this.eventMode = 'static';
    this.cursor = 'pointer';
    this.on('pointerdown', (e: FederatedPointerEvent) => { e.stopPropagation(); this.onClick(); });
    this.addChild(this._g);
  }

  update(d: WallData) {
    this.x = d.x;
    this.y = d.y;
    this.angle = d.angle;
    this._w = d.width;
    this._h = d.height;
    this.hitArea = new Rectangle(-d.width / 2, -d.height / 2, d.width, d.height);
    this._draw();
  }

  setSelected(v: boolean) {
    if (this._sel === v) return;
    this._sel = v;
    this._draw();
  }

  private _draw() {
    const { _g: g, _w: w, _h: h, _sel: sel } = this;
    g.clear();
    g.rect(-w / 2, -h / 2, w, h).fill({ color: 0x475569, alpha: 0.7 });
    g.rect(-w / 2, -h / 2, w, h).stroke({ color: sel ? 0xffffff : 0x94a3b8, width: sel ? 2 : 1 });
    if (sel) {
      g.rect(-w / 2 - 3, -h / 2 - 3, w + 6, h + 6).stroke({ color: 0x7dd3fc, width: 1, alpha: 0.8 });
    }
  }
}
