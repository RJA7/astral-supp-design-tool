import { Container, FederatedPointerEvent, Rectangle } from 'pixi.js';
import { GridLayer } from './grid/GridLayer';

export class EditorViewport extends Container {
  readonly grid: GridLayer;
  readonly world: Container;

  private _zoom = 1;
  private _panX = 0;
  private _panY = 0;

  private _isPanning = false;
  private _panStartX = 0;
  private _panStartY = 0;
  private _spaceDown = false;

  private _viewWidth = 800;
  private _viewHeight = 600;

  private _wheelHandler: ((e: WheelEvent) => void) | null = null;
  private _bgClickHandler: (() => void) | null = null;

  onTransformChange: (() => void) | null = null;

  constructor() {
    super();

    this.grid = new GridLayer();
    this.addChild(this.grid);

    // World container — Y-flip so positive Y is up
    this.world = new Container();
    this.world.scale.y = -1;
    this.addChild(this.world);

    this.eventMode = 'static';
    this.on('pointerdown', this._onPointerDown, this);
    this.on('pointermove', this._onPointerMove, this);
    this.on('pointerup', this._onPointerUp, this);
    this.on('pointerupoutside', this._onPointerUp, this);
  }

  attachWheelTo(canvas: HTMLCanvasElement) {
    this._wheelHandler = (e: WheelEvent) => {
      e.preventDefault();
      const zoomFactor = e.deltaY < 0 ? 1.1 : 0.9;
      const newZoom = Math.min(4, Math.max(0.1, this._zoom * zoomFactor));
      const rect = canvas.getBoundingClientRect();
      const mouseX = e.clientX - rect.left;
      const mouseY = e.clientY - rect.top;
      const wx = (mouseX - this._panX) / this._zoom;
      const wy = (mouseY - this._panY) / this._zoom;
      this._zoom = newZoom;
      this._panX = mouseX - wx * this._zoom;
      this._panY = mouseY - wy * this._zoom;
      this._updateTransform();
    };
    canvas.addEventListener('wheel', this._wheelHandler, { passive: false });
  }

  detachWheel(canvas: HTMLCanvasElement) {
    if (this._wheelHandler) {
      canvas.removeEventListener('wheel', this._wheelHandler);
      this._wheelHandler = null;
    }
  }

  resize(width: number, height: number) {
    this._viewWidth = width;
    this._viewHeight = height;
    this.hitArea = new Rectangle(0, 0, width, height);
    this._updateTransform();
    this.grid.resize(width, height);
  }

  get zoom() { return this._zoom; }
  get panX() { return this._panX; }
  get panY() { return this._panY; }

  setBackgroundClickHandler(fn: () => void) {
    this._bgClickHandler = fn;
  }

  setSpaceDown(down: boolean) {
    this._spaceDown = down;
  }

  resetView() {
    // Zoom to fit the 1280×720 level bounds with 10% padding
    this._zoom = Math.min(
      (this._viewWidth / 1280) * 0.9,
      (this._viewHeight / 720) * 0.9,
    );
    this._panX = this._viewWidth / 2;
    this._panY = this._viewHeight / 2;
    this._updateTransform();
  }

  private _onPointerDown(e: FederatedPointerEvent) {
    if (e.button === 1 || this._spaceDown) {
      this._isPanning = true;
      this._panStartX = e.globalX - this._panX;
      this._panStartY = e.globalY - this._panY;
      e.stopPropagation();
    } else if (e.button === 0) {
      this._bgClickHandler?.();
    }
  }

  private _onPointerMove(e: FederatedPointerEvent) {
    if (!this._isPanning) return;
    this._panX = e.globalX - this._panStartX;
    this._panY = e.globalY - this._panStartY;
    this._updateTransform();
  }

  private _onPointerUp() {
    this._isPanning = false;
  }

  private _updateTransform() {
    this.world.scale.set(this._zoom, -this._zoom);
    this.world.x = this._panX;
    this.world.y = this._panY;
    this.grid.draw(this._panX, this._panY, this._zoom);
    this.onTransformChange?.();
  }

  worldToScreen(wx: number, wy: number): { x: number; y: number } {
    return {
      x: wx * this._zoom + this._panX,
      y: -wy * this._zoom + this._panY,
    };
  }

  screenToWorld(sx: number, sy: number): { x: number; y: number } {
    return {
      x: (sx - this._panX) / this._zoom,
      y: -(sy - this._panY) / this._zoom,
    };
  }
}
