import { Application } from 'pixi.js';
import { EditorViewport } from './EditorViewport';
import { LevelRenderer } from './LevelRenderer';
import { BoundsLayer } from './BoundsLayer';
import { TransformHandle } from './interaction/TransformHandle';

export class EditorApp {
  readonly app: Application;
  readonly viewport: EditorViewport;
  readonly levelRenderer: LevelRenderer;
  readonly transformHandle: TransformHandle;

  private constructor(
    app: Application,
    viewport: EditorViewport,
    levelRenderer: LevelRenderer,
    transformHandle: TransformHandle,
  ) {
    this.app = app;
    this.viewport = viewport;
    this.levelRenderer = levelRenderer;
    this.transformHandle = transformHandle;
  }

  static async create(container: HTMLElement): Promise<EditorApp> {
    const app = new Application();
    await app.init({
      resizeTo: container,
      backgroundColor: 0x12121a,
      antialias: true,
      resolution: window.devicePixelRatio ?? 1,
      autoDensity: true,
    });

    container.appendChild(app.canvas);

    const viewport = new EditorViewport();
    app.stage.addChild(viewport);

    const { width, height } = app.screen;
    viewport.resize(width, height);
    viewport.resetView();

    viewport.world.addChild(new BoundsLayer());
    const levelRenderer = new LevelRenderer();
    viewport.world.addChild(levelRenderer);
    const transformHandle = new TransformHandle();
    viewport.world.addChild(transformHandle);

    app.renderer.on('resize', (w: number, h: number) => {
      viewport.resize(w, h);
    });

    return new EditorApp(app, viewport, levelRenderer, transformHandle);
  }

  destroy() {
    this.app.destroy(true);
  }
}
