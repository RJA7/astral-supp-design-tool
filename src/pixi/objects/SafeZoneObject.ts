import { Container, Graphics, Rectangle, Text } from 'pixi.js';
import type { FederatedPointerEvent } from 'pixi.js';
import type { SafeZoneData } from '../../types/LevelData';

export class SafeZoneObject extends Container {
  onClick: () => void = () => {};

  private readonly _g = new Graphics();
  private readonly _lbl: Text;
  private _w = 60;
  private _h = 60;
  private _sel = false;

  constructor() {
    super();
    this.eventMode = 'static';
    this.cursor = 'pointer';
    this.on('pointerdown', (e: FederatedPointerEvent) => { e.stopPropagation(); this.onClick(); });
    this.addChild(this._g);
    this._lbl = new Text({ text: '', style: { fill: 0x86efac, fontSize: 11, fontFamily: 'monospace', fontWeight: 'bold' } });
    this._lbl.anchor.set(0.5, 0.5);
    this._lbl.scale.y = -1;
    this.addChild(this._lbl);
  }

  update(d: SafeZoneData) {
    this.x = d.x;
    this.y = d.y;
    this.angle = d.angle;
    this._w = d.width;
    this._h = d.height;
    this._lbl.text = d.id;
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
    g.rect(-w / 2, -h / 2, w, h).fill({ color: 0x22c55e, alpha: 0.2 });
    g.rect(-w / 2, -h / 2, w, h).stroke({ color: sel ? 0xffffff : 0x4ade80, width: sel ? 2 : 1.5 });
    if (sel) {
      g.rect(-w / 2 - 3, -h / 2 - 3, w + 6, h + 6).stroke({ color: 0x7dd3fc, width: 1, alpha: 0.8 });
    }
  }
}
