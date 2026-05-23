import { Circle, Container, Graphics } from 'pixi.js';
import type { FederatedPointerEvent } from 'pixi.js';
import type { ShooterData } from '../../types/LevelData';

const RADIUS = 12;
const ARROW_LEN = 20;

export class ShooterObject extends Container {
  onClick: () => void = () => {};

  private readonly _g = new Graphics();
  private _sel = false;

  constructor() {
    super();
    this.eventMode = 'static';
    this.cursor = 'pointer';
    this.hitArea = new Circle(0, 0, RADIUS + 5);
    this.on('pointerdown', (e: FederatedPointerEvent) => { e.stopPropagation(); this.onClick(); });
    this.addChild(this._g);
    this._draw();
  }

  update(d: ShooterData) {
    this.x = d.x;
    this.y = d.y;
    this.angle = d.angle;
  }

  setSelected(v: boolean) {
    if (this._sel === v) return;
    this._sel = v;
    this._draw();
  }

  private _draw() {
    const { _g: g, _sel: sel } = this;
    const tip = RADIUS + ARROW_LEN;
    g.clear();

    // Body
    g.circle(0, 0, RADIUS).fill({ color: 0xef4444, alpha: 0.9 });
    g.circle(0, 0, RADIUS).stroke({ color: sel ? 0xffffff : 0xfca5a5, width: sel ? 2 : 1.5 });

    // Direction arrow shaft
    g.moveTo(RADIUS, 0).lineTo(tip, 0).stroke({ color: 0xfca5a5, width: 2 });

    // Arrowhead
    g.moveTo(tip, 0).lineTo(tip - 6, -4).stroke({ color: 0xfca5a5, width: 2 });
    g.moveTo(tip, 0).lineTo(tip - 6, 4).stroke({ color: 0xfca5a5, width: 2 });

    if (sel) {
      g.circle(0, 0, RADIUS + 4).stroke({ color: 0x7dd3fc, width: 1, alpha: 0.8 });
    }
  }
}
