import { Application } from 'pixi.js';
import { EditorViewport } from './EditorViewport';

export class EditorApp {
  readonly app: Application;
  readonly viewport: EditorViewport;

  private constructor(app: Application, viewport: EditorViewport) {
    this.app = app;
    this.viewport = viewport;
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

    // Keep viewport sized to canvas
    app.renderer.on('resize', (w: number, h: number) => {
      viewport.resize(w, h);
    });

    return new EditorApp(app, viewport);
  }

  destroy() {
    this.app.destroy(true);
  }
}
