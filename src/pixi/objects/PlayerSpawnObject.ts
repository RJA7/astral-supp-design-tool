import { Circle, Container, Graphics, Sprite } from 'pixi.js';
import type { FederatedPointerEvent } from 'pixi.js';
import type { PointData } from '../../types/LevelData';

const SPRITE_SCALE = 0.5;
const HIT_RADIUS = 24;

export class PlayerSpawnObject extends Container {
  onClick: () => void = () => {};

  private readonly _sprite: Sprite;
  private readonly _sel: Graphics = new Graphics();

  constructor() {
    super();
    this.eventMode = 'static';
    this.cursor = 'pointer';
    this.hitArea = new Circle(0, 0, HIT_RADIUS);
    this.on('pointerdown', (e: FederatedPointerEvent) => { e.stopPropagation(); this.onClick(); });

    this._sprite = Sprite.from('/images/player_red.png');
    this._sprite.anchor.set(0.5, 0.5);
    // Y negated to counter-flip the parent world container's scale.y = -1
    this._sprite.scale.set(SPRITE_SCALE, -SPRITE_SCALE);

    this.addChild(this._sel);
    this.addChild(this._sprite);
  }

  update(d: PointData) {
    this.x = d.x;
    this.y = d.y;
  }

  setSelected(v: boolean) {
    this._sel.clear();
    if (v) {
      this._sel.circle(0, 0, 24).stroke({ color: 0xffffff, width: 2 });
      this._sel.circle(0, 0, 28).stroke({ color: 0x7dd3fc, width: 1, alpha: 0.8 });
    }
  }
}
