import { Container, Graphics, Text } from 'pixi.js';

const W = 1280;
const H = 720;
const COLOR = 0x6366f1;

export class BoundsLayer extends Container {
  constructor() {
    super();

    const g = new Graphics();
    // Fill
    g.rect(-W / 2, -H / 2, W, H).fill({ color: 0x1e1b4b, alpha: 0.15 });
    // Border
    g.rect(-W / 2, -H / 2, W, H).stroke({ color: COLOR, width: 1.5, alpha: 0.6 });
    // Corner ticks (8px)
    const t = 8;
    const corners: [number, number][] = [
      [-W / 2, -H / 2], [W / 2, -H / 2], [W / 2, H / 2], [-W / 2, H / 2],
    ];
    for (const [cx, cy] of corners) {
      const sx = cx > 0 ? -1 : 1;
      const sy = cy > 0 ? -1 : 1;
      g.moveTo(cx, cy).lineTo(cx + sx * t, cy).stroke({ color: COLOR, width: 2, alpha: 0.9 });
      g.moveTo(cx, cy).lineTo(cx, cy + sy * t).stroke({ color: COLOR, width: 2, alpha: 0.9 });
    }
    this.addChild(g);

    const lbl = new Text({ text: '1280 × 720', style: { fill: COLOR, fontSize: 11, fontFamily: 'monospace', alpha: 0.7 } });
    lbl.anchor.set(0, 1);
    lbl.x = -W / 2 + 4;
    lbl.y = H / 2 - 4;
    lbl.scale.y = -1;
    this.addChild(lbl);
  }
}
