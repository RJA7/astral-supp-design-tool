import { Circle, Container, Graphics, Rectangle } from 'pixi.js';
import type { FederatedPointerEvent } from 'pixi.js';
import type { LevelData } from '../../types/LevelData';
import type { SelectionType } from '../../stores/selectionStore';

const MOVE_R_PX = 10;
const EDGE_SZ_PX = 5;
const SNAP_PX = 12;

export type ResizeSide = 'left' | 'right' | 'top' | 'bottom';
export type HandleSide = 'move' | ResizeSide;

function gatherSnapPoints(
  data: LevelData,
  excludeType: SelectionType,
  excludeIndex: number | null,
): { x: number; y: number }[] {
  const pts: { x: number; y: number }[] = [];
  function addRect(z: { x: number; y: number; width: number; height: number }) {
    const hw = z.width / 2, hh = z.height / 2;
    pts.push(
      { x: z.x - hw, y: z.y - hh },
      { x: z.x + hw, y: z.y - hh },
      { x: z.x - hw, y: z.y + hh },
      { x: z.x + hw, y: z.y + hh },
    );
  }
  if (excludeType !== 'finishZone') addRect(data.finishZone);
  data.safeZones.forEach((sz, i) => {
    if (excludeType === 'safeZone' && excludeIndex === i) return;
    addRect(sz);
  });
  data.walls.forEach((wall, i) => {
    if (excludeType === 'wall' && excludeIndex === i) return;
    addRect(wall);
  });
  return pts;
}

export class TransformHandle extends Container {
  onHandleDown: ((side: HandleSide, screenX: number, screenY: number) => void) | null = null;

  private readonly _moveG = new Graphics();
  private readonly _edgeGs: Record<ResizeSide, Graphics> = {
    left: new Graphics(),
    right: new Graphics(),
    top: new Graphics(),
    bottom: new Graphics(),
  };

  private _snapPts: { x: number; y: number }[] = [];
  private _snapThreshWld = 0;

  constructor() {
    super();
    this.eventMode = 'passive';
    this.visible = false;

    for (const side of ['left', 'right', 'top', 'bottom'] as ResizeSide[]) {
      const g = this._edgeGs[side];
      g.eventMode = 'static';
      g.cursor = side === 'left' || side === 'right' ? 'ew-resize' : 'ns-resize';
      g.on('pointerdown', (e: FederatedPointerEvent) => {
        e.stopPropagation();
        this.onHandleDown?.(side, e.globalX, e.globalY);
      });
      this.addChild(g);
    }

    this._moveG.eventMode = 'static';
    this._moveG.cursor = 'move';
    this._moveG.on('pointerdown', (e: FederatedPointerEvent) => {
      e.stopPropagation();
      this.onHandleDown?.('move', e.globalX, e.globalY);
    });
    this.addChild(this._moveG);
  }

  sync(selType: SelectionType, selIndex: number | null, data: LevelData, zoom: number): void {
    if (selType === null) { this.visible = false; return; }

    let cx = 0, cy = 0, w = 0, h = 0;
    switch (selType) {
      case 'safeZone': {
        const sz = data.safeZones[selIndex!];
        if (!sz) { this.visible = false; return; }
        cx = sz.x; cy = sz.y; w = sz.width; h = sz.height; break;
      }
      case 'finishZone':
        cx = data.finishZone.x; cy = data.finishZone.y;
        w = data.finishZone.width; h = data.finishZone.height; break;
      case 'playerSpawn':
        cx = data.playerPosition.x; cy = data.playerPosition.y; break;
      case 'shooter': {
        const s = data.shooters[selIndex!];
        if (!s) { this.visible = false; return; }
        cx = s.x; cy = s.y; break;
      }
      case 'wall': {
        const wall = data.walls[selIndex!];
        if (!wall) { this.visible = false; return; }
        cx = wall.x; cy = wall.y; break;
      }
    }

    const showResize = selType === 'safeZone' || selType === 'finishZone';
    this._snapPts = gatherSnapPoints(data, selType, selIndex);
    this._snapThreshWld = SNAP_PX / zoom;
    this.visible = true;

    const mR = MOVE_R_PX / zoom;
    const eSz = EDGE_SZ_PX / zoom;
    const lw = 1.5 / zoom;

    this._moveG.clear();
    this._moveG.x = cx;
    this._moveG.y = cy;
    this._moveG.circle(0, 0, mR).fill({ color: 0xffffff, alpha: 0.9 });
    this._moveG.circle(0, 0, mR).stroke({ color: 0x0ea5e9, width: lw });
    this._moveG.hitArea = new Circle(0, 0, mR);

    for (const side of ['left', 'right', 'top', 'bottom'] as ResizeSide[]) {
      const g = this._edgeGs[side];
      g.visible = showResize;
      if (!showResize) { g.clear(); continue; }

      let ex = cx, ey = cy;
      if (side === 'left')   ex = cx - w / 2;
      if (side === 'right')  ex = cx + w / 2;
      if (side === 'top')    ey = cy + h / 2;
      if (side === 'bottom') ey = cy - h / 2;

      g.x = ex; g.y = ey;
      g.clear();
      g.rect(-eSz, -eSz, eSz * 2, eSz * 2).fill({ color: 0xffffff });
      g.rect(-eSz, -eSz, eSz * 2, eSz * 2).stroke({ color: 0x0ea5e9, width: lw });
      const hSz = eSz * 2;
      g.hitArea = new Rectangle(-hSz, -hSz, hSz * 2, hSz * 2);
    }
  }

  snapX(wx: number): number {
    let best = wx, bestDist = this._snapThreshWld;
    for (const pt of this._snapPts) {
      const d = Math.abs(pt.x - wx);
      if (d < bestDist) { bestDist = d; best = pt.x; }
    }
    return best;
  }

  snapY(wy: number): number {
    let best = wy, bestDist = this._snapThreshWld;
    for (const pt of this._snapPts) {
      const d = Math.abs(pt.y - wy);
      if (d < bestDist) { bestDist = d; best = pt.y; }
    }
    return best;
  }

  // Snap a moving object's center by checking each of its corners against snap points.
  // hw/hh = half-width/half-height (pass 0 for point objects).
  snapMove(cx: number, cy: number, hw: number, hh: number): { x: number; y: number } {
    let snapX = cx, bestXDist = this._snapThreshWld;
    let snapY = cy, bestYDist = this._snapThreshWld;

    const cornerXs = hw > 0 ? [cx - hw, cx + hw] : [cx];
    const cornerYs = hh > 0 ? [cy - hh, cy + hh] : [cy];

    for (const pt of this._snapPts) {
      for (const ox of cornerXs) {
        const d = Math.abs(pt.x - ox);
        if (d < bestXDist) { bestXDist = d; snapX = cx + (pt.x - ox); }
      }
      for (const oy of cornerYs) {
        const d = Math.abs(pt.y - oy);
        if (d < bestYDist) { bestYDist = d; snapY = cy + (pt.y - oy); }
      }
    }

    return { x: snapX, y: snapY };
  }
}
