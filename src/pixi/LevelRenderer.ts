import { Container } from 'pixi.js';
import type { LevelData } from '../types/LevelData';
import type { SelectionType } from '../stores/selectionStore';
import { SafeZoneObject } from './objects/SafeZoneObject';
import { WallObject } from './objects/WallObject';
import { FinishZoneObject } from './objects/FinishZoneObject';
import { ShooterObject } from './objects/ShooterObject';
import { PlayerSpawnObject } from './objects/PlayerSpawnObject';

type Clickable = Container & { onClick: () => void };

export class LevelRenderer extends Container {
  private readonly _wallLayer = new Container();
  private readonly _safeZoneLayer = new Container();
  private readonly _finishLayer = new Container();
  private readonly _shooterLayer = new Container();
  private readonly _spawnLayer = new Container();

  private _walls: WallObject[] = [];
  private _safeZones: SafeZoneObject[] = [];
  private readonly _finishZone = new FinishZoneObject();
  private _shooters: ShooterObject[] = [];
  private readonly _playerSpawn = new PlayerSpawnObject();

  private _onSelect: (type: SelectionType, index: number | null) => void = () => {};

  constructor() {
    super();
    this.addChild(this._wallLayer);
    this.addChild(this._safeZoneLayer);
    this._finishLayer.addChild(this._finishZone);
    this.addChild(this._finishLayer);
    this.addChild(this._shooterLayer);
    this._spawnLayer.addChild(this._playerSpawn);
    this.addChild(this._spawnLayer);

    this._finishZone.onClick = () => this._onSelect('finishZone', null);
    this._playerSpawn.onClick = () => this._onSelect('playerSpawn', null);
  }

  setSelectHandler(fn: (type: SelectionType, index: number | null) => void) {
    this._onSelect = fn;
  }

  sync(data: LevelData, selType: SelectionType, selIndex: number | null) {
    this._syncWalls(data, selType, selIndex);
    this._syncSafeZones(data, selType, selIndex);
    this._syncFinishZone(data, selType);
    this._syncShooters(data, selType, selIndex);
    this._syncPlayerSpawn(data, selType);
  }

  private _syncWalls(data: LevelData, selType: SelectionType, selIndex: number | null) {
    this._resize(this._walls, this._wallLayer, data.walls.length, () => new WallObject(), 'wall');
    for (let i = 0; i < data.walls.length; i++) {
      this._walls[i].update(data.walls[i]);
      this._walls[i].setSelected(selType === 'wall' && selIndex === i);
    }
  }

  private _syncSafeZones(data: LevelData, selType: SelectionType, selIndex: number | null) {
    this._resize(this._safeZones, this._safeZoneLayer, data.safeZones.length, () => new SafeZoneObject(), 'safeZone');
    for (let i = 0; i < data.safeZones.length; i++) {
      this._safeZones[i].update(data.safeZones[i]);
      this._safeZones[i].setSelected(selType === 'safeZone' && selIndex === i);
    }
  }

  private _syncFinishZone(data: LevelData, selType: SelectionType) {
    this._finishZone.update(data.finishZone);
    this._finishZone.setSelected(selType === 'finishZone');
  }

  private _syncShooters(data: LevelData, selType: SelectionType, selIndex: number | null) {
    this._resize(this._shooters, this._shooterLayer, data.shooters.length, () => new ShooterObject(), 'shooter');
    for (let i = 0; i < data.shooters.length; i++) {
      this._shooters[i].update(data.shooters[i]);
      this._shooters[i].setSelected(selType === 'shooter' && selIndex === i);
    }
  }

  private _syncPlayerSpawn(data: LevelData, selType: SelectionType) {
    this._playerSpawn.update(data.playerPosition);
    this._playerSpawn.setSelected(selType === 'playerSpawn');
  }

  private _resize<T extends Clickable>(
    arr: T[],
    layer: Container,
    targetLen: number,
    factory: () => T,
    selType: SelectionType,
  ) {
    while (arr.length < targetLen) {
      const index = arr.length;
      const obj = factory();
      obj.onClick = () => this._onSelect(selType, index);
      layer.addChild(obj);
      arr.push(obj);
    }
    while (arr.length > targetLen) {
      const obj = arr.pop()!;
      layer.removeChild(obj);
      obj.destroy();
    }
  }
}
