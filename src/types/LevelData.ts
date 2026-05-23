export type PointData = { x: number; y: number };

export type RectZoneData = {
  x: number;
  y: number;
  width: number;
  height: number;
  angle: number;
};

export type AnimatedProperty =
  | 'scale'
  | 'scale.x'
  | 'scale.y'
  | 'position.x'
  | 'position.y'
  | 'euler.z';

export type AnimationKeyframe = {
  time: number;
  value: number;
};

export type AnimationTrack = {
  property: AnimatedProperty;
  keyframes: AnimationKeyframe[];
  loop?: boolean;
  loopDuration?: number;
};

export type SafeZoneData = RectZoneData & {
  id: string;
  animations?: AnimationTrack[];
};

export type FinishZoneData = RectZoneData;

export type WallData = RectZoneData;

export type ShooterData = {
  x: number;
  y: number;
  angle: number;
  fireInterval: number;
  bulletCount?: number;
  bulletSpread?: number;
  animations?: AnimationTrack[];
};

export type LevelData = {
  safeZones: SafeZoneData[];
  finishZone: FinishZoneData;
  playerPosition: PointData;
  shooters: ShooterData[];
  walls: WallData[];
};

export function createEmptyLevel(): LevelData {
  return {
    safeZones: [],
    finishZone: { x: 0, y: 0, width: 60, height: 60, angle: 0 },
    playerPosition: { x: 0, y: 0 },
    shooters: [],
    walls: [],
  };
}
