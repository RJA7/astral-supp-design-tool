# Level Editor — Design Document

## Overview

A standalone web application for authoring levels for the Astral Supp physics survival game. Built with **Vue 3 + Pixi.js v8**. Outputs `LevelData` JSON consumed directly by the Defold game runtime.

The editor renders the game world using Pixi.js in a canvas viewport. Vue manages UI panels (toolbox, inspector, animation timeline). No server required — runs entirely in the browser; levels are loaded and saved as local JSON files.

---

## LevelData Format

The canonical type lives at `src/modules/core/types/LevelData.ts`. The editor reads and writes exactly this shape as JSON.

```ts
type LevelData = {
  safeZones:     SafeZoneData[];
  finishZone:    FinishZoneData;
  playerPosition: PointData;
  shooters:      ShooterData[];
  walls:         WallData[];
};

type RectZoneData = {
  x:      number;  // center x, world units
  y:      number;  // center y, world units (Y-up)
  width:  number;  // world units
  height: number;  // world units
  angle:  number;  // degrees, CCW positive
};

type SafeZoneData = RectZoneData & {
  id:          string;
  animations?: AnimationTrack[];
};

type FinishZoneData = RectZoneData;

type WallData = RectZoneData;

type PointData = { x: number; y: number };

type ShooterData = {
  x:            number;
  y:            number;
  angle:        number;         // initial facing direction, degrees
  fireInterval: number;         // seconds between shots
  bulletCount?: number;         // default 1
  bulletSpread?: number;        // total spread cone, degrees; default 0
  animations?:  AnimationTrack[];
};

type AnimationTrack = {
  property:      AnimatedProperty;
  keyframes:     AnimationKeyframe[];
  loop?:         boolean;
  loopDuration?: number;  // seconds; full cycle length when loop=true
};

type AnimationKeyframe = {
  time:  number;  // seconds from start
  value: number;
};

type AnimatedProperty =
  | 'scale'
  | 'scale.x'
  | 'scale.y'
  | 'position.x'
  | 'position.y'
  | 'euler.z';
```

### Coordinate System

The game uses a **Y-up** world coordinate system. The editor canvas must mirror this: positive Y points upward. Pixi.js defaults to Y-down; the root container should be y-flipped (`scale.y = -1`) so that world coordinates map correctly. All values stored in the JSON are in world units (pixels at 1:1 scale inside Defold).

---

## Game Mechanics Reference

Understanding each object's role informs how the editor must present and constrain them.

### Safe Zone
A rectangular platform the player must stand on. Leaving all active safe zones deals **60 HP/s** (1 HP per 60 Hz physics tick). Standard scale is **60 world units wide or tall**.

Can be **animated** — the primary pattern is a scale-in / scale-out loop that makes platforms appear and disappear. The scale collider is kept in sync with the visual, so a scale of `0` means no collision.

> **Editor concern:** the animation timeline is the most complex editing surface; safe zones need a dedicated keyframe editor.

### Shooter
A static game object that fires bullets periodically. Bullet direction is determined by the shooter's current `angle` (plus animation rotation). Multiple bullets can be spread across a cone defined by `bulletSpread`.

Key parameters:
- `fireInterval` — 0.3 s (aggressive) to 2.0 s (slow)
- `bulletCount` — 1 to 5
- `bulletSpread` — 0° (single beam) to 360° (circle burst)
- Animation: most shooters continuously rotate (`euler.z` looping over 6 s)

Bullets travel **1 500 world units** before auto-despawning and are destroyed by walls or the player.

### Wall
A static rectangular collider. Destroys bullets on contact. Has no physics interaction with the player (the player can pass through walls — only safe zones grant standing surface). Used to create corridors that redirect bullet trajectories.

### Finish Zone
A single trigger zone; when the player enters it the level ends in a win. Typically small (`width=1, height=1` means it acts as a point trigger using Defold's box collider).

### Player
Not authored per se — only `playerPosition` (spawn point) is set in the editor. The player object itself is created by the game engine.

### Slow-Down Trigger *(future)*
Mechanics spec describes a one-time invisible trigger that halves `timeScale`. No `LevelData` field exists yet; reserved for a future schema addition.

---

## Editor Architecture

### Technology Stack

| Layer | Library | Version |
|-------|---------|---------|
| UI framework | Vue 3 + Composition API | ^3.5 |
| Canvas renderer | Pixi.js | ^8.x |
| State management | Pinia | ^2.x |
| Build tool | Vite | ^6.x |
| Language | TypeScript | ^5.x |
| Styling | CSS Modules | — |

No component library — custom UI only, styled to match a dark "game tools" aesthetic.

### Project Structure

```
level-editor/
├── src/
│   ├── main.ts
│   ├── App.vue                   # root layout: toolbar + canvas + inspector
│   ├── pixi/
│   │   ├── EditorApp.ts          # Pixi Application wrapper
│   │   ├── EditorViewport.ts     # camera pan/zoom, Y-flip root container
│   │   ├── grid/
│   │   │   └── GridLayer.ts      # background grid
│   │   ├── objects/
│   │   │   ├── SafeZoneObject.ts # Pixi display object for safe zone
│   │   │   ├── ShooterObject.ts
│   │   │   ├── WallObject.ts
│   │   │   ├── FinishZoneObject.ts
│   │   │   └── PlayerSpawnObject.ts
│   │   └── interaction/
│   │       ├── SelectTool.ts
│   │       ├── PlaceTool.ts
│   │       └── TransformHandle.ts
│   ├── stores/
│   │   ├── levelStore.ts         # LevelData state, undo/redo stack
│   │   ├── selectionStore.ts     # selected object(s)
│   │   └── toolStore.ts          # active tool, placement mode
│   ├── components/
│   │   ├── Toolbar.vue
│   │   ├── CanvasContainer.vue   # mounts Pixi canvas
│   │   ├── Inspector.vue         # property panel (right sidebar)
│   │   ├── AnimationPanel.vue    # keyframe timeline (bottom panel)
│   │   ├── ObjectList.vue        # scene hierarchy list (left sidebar)
│   │   └── fields/
│   │       ├── NumberField.vue
│   │       ├── AngleField.vue
│   │       └── ToggleField.vue
│   └── types/
│       └── LevelData.ts          # copy of game types (shared source of truth)
└── vite.config.ts
```

---

## UI Layout

```
┌──────────────────────────────────────────────────────────┐
│  [Toolbar]  Tools  Undo/Redo  Grid/Snap     [Level name] │
├──────────┬────────────────────────────┬───────────────────┤
│          │                            │                   │
│ Hierarchy│      Pixi Canvas           │   Inspector       │
│  (scene  │      (viewport)            │   (properties)    │
│  objects)│                            │                   │
│          │                            │                   │
├──────────┤                            │                   │
│  Levels  │                            │                   │
│  List    │                            │                   │
│ (files)  │                            │                   │
├──────────┴────────────────────────────┴───────────────────┤
│  [Animation Timeline / Keyframe Editor — Pixi-based]      │
└──────────────────────────────────────────────────────────┘
```

The left sidebar is split vertically:
- **Top (Hierarchy):** scene objects grouped by type (Safe Zones, Shooters, Walls, Finish Zone, Player Spawn)
- **Bottom (Levels List):** `.json` files in the selected directory; click to open, `+` to create new

### Toolbar

| Button | Action |
|--------|--------|
| New / Open / Save | JSON file I/O via File System Access API |
| Select (V) | Select + move tool |
| Safe Zone (S) | Place safe zone |
| Shooter (H) | Place shooter |
| Wall (W) | Place wall |
| Finish Zone (F) | Place/move finish zone (one per level) |
| Player Spawn (P) | Move player spawn point |
| Undo / Redo | Ctrl+Z / Ctrl+Shift+Z |

### Object List Panel (left)

Tree list of all level objects grouped by type:
- Safe Zones (`sz0`, `sz1`, …)
- Shooters
- Walls
- Finish Zone
- Player Spawn

Clicking selects the object and focuses the inspector. Objects can be deleted with Delete key. Drag to reorder within group (order matters for safe zone IDs).

### Inspector Panel (right)

Shows editable fields for the currently selected object. All fields update the Pixi viewport in real time.

**Safe Zone fields:**
- `id` (text)
- `x`, `y` (number, world units)
- `width`, `height` (number)
- `angle` (degrees, drag or type)
- `+ Add Animation Track` button

**Shooter fields:**
- `x`, `y`
- `angle` (with a directional arrow preview)
- `fireInterval` (seconds, min 0.1)
- `bulletCount` (integer 1–10)
- `bulletSpread` (degrees 0–360)
- `+ Add Animation Track` button

**Wall fields:**
- `x`, `y`, `width`, `height`, `angle`

**Finish Zone fields:**
- `x`, `y`, `width`, `height`, `angle`

**Player Spawn fields:**
- `x`, `y`

### Animation Panel (bottom)

Visible only when the selected object has at least one animation track. Shows a horizontal timeline for each track.

```
Track:  euler.z    [loop ✓]  loopDuration: [6.0]
       |----●-----------●----|
       0s   ◆0°          ◆-360°  6s

Track:  scale.x    [loop ✓]  loopDuration: [1.5]
       |--●-------●--|
       0s ◆0.01   ◆180  1.5s
```

- Keyframe diamonds (◆) are draggable on the time axis
- Click a keyframe to edit its `time` and `value` in a small popover
- `+` button adds a new keyframe at the playhead position
- Loop toggle and loopDuration field per track
- `+ Add Track` adds a new `AnimationTrack` for the selected object (property picker dropdown)

---

## Pixi Viewport

### Camera Controls
- **Pan:** middle-mouse drag or Space + left-drag
- **Zoom:** mouse wheel; range 0.1× – 4×
- **Reset view:** Home key (fit all objects in view)

### Grid
- Background dot or line grid, 60 world units spacing (matches standard safe zone scale)
- Toggled with G key
- Grid snapping toggled with Shift; snaps to 10 world units by default

### Object Visuals

| Object | Pixi representation |
|--------|---------------------|
| Safe Zone | Semi-transparent blue rectangle with border; `id` label above |
| Shooter | Orange circle with direction arrow showing `angle`; bullet arc preview for `bulletSpread` |
| Wall | Dark grey filled rectangle with outline |
| Finish Zone | Green semi-transparent rectangle with "FINISH" label |
| Player Spawn | Cyan crosshair marker |
| Bullet preview | Dashed lines showing bullet travel paths from shooter (direction + 1500 unit range) |

### Selection & Transform
- Click to select; Shift+click for multi-select
- Selected object gets **transform handles**: 8 resize handles (corners + edges) and a rotation handle
- Drag body of object to move
- Arrow keys nudge selected object by 1 unit; Shift+arrow by 10 units
- Delete key removes selected object(s)

---

## State Management (Pinia)

### `levelStore`

```ts
interface LevelState {
  data: LevelData;
  filename: string | null;
  isDirty: boolean;
}
```

- Single source of truth for level data
- All mutations go through store actions
- Undo/redo via command stack (max 100 steps)
- `exportJSON(): string` — serializes `LevelData` to formatted JSON
- `importJSON(json: string): void` — parses and validates before loading

### `selectionStore`

```ts
interface SelectionState {
  type: 'safeZone' | 'shooter' | 'wall' | 'finishZone' | 'playerSpawn' | null;
  index: number | null;   // index in the relevant array
}
```

### `toolStore`

```ts
type Tool = 'select' | 'safeZone' | 'shooter' | 'wall' | 'finishZone' | 'playerSpawn';
interface ToolState {
  active: Tool;
  snapToGrid: boolean;
  gridSize: number;   // world units
  showGrid: boolean;
  showBulletPreview: boolean;
}
```

---

## File I/O

### Directory Access (initial screen)
On first launch, the user selects a levels directory via `showDirectoryPicker()`. The `FileSystemDirectoryHandle` is persisted in **IndexedDB** so the browser can skip the picker on subsequent visits (re-requesting permission with a single click via `requestPermission()`).

### Save
Uses the **File System Access API** (`showSaveFilePicker` or the handle from the levels list). Output is indented JSON matching `LevelData`.

### Load
Opening a level from the levels list uses the stored `FileSystemFileHandle`. The toolbar "Open" button uses `showOpenFilePicker` as a one-off alternative. Parsed JSON is validated against required fields before loading. Unknown fields are stripped.

### Auto-save
`localStorage` backup every 30 seconds while editing.

---

## Validation

On save and on load, the editor validates:
- `playerPosition` is defined
- `finishZone` is defined
- Every `safeZone` has a unique non-empty `id`
- All numeric fields are finite numbers
- `fireInterval > 0`
- `bulletCount >= 1`
- `bulletSpread >= 0 && bulletSpread <= 360`
- Animation tracks: each track has at least 2 keyframes, `time >= 0`, keyframes sorted by time

Validation errors are shown as inline warnings in the inspector (non-blocking) and as a summary dialog on attempted save.

---

## Constraints & Defaults

| Object | Default size | Default angle |
|--------|-------------|---------------|
| Safe Zone | width=60, height=60 | 0 |
| Shooter | — | 0 |
| Wall | width=60, height=60 | 0 |
| Finish Zone | width=60, height=60 | 0 |

Safe zone IDs are auto-generated as `sz0`, `sz1`, … based on insertion order and must be kept stable (the animation system references them at runtime via the Level controller).

---

## Out of Scope (v1)

- In-editor game simulation / playback
- Slow-Down Trigger placement (mechanic exists but has no `LevelData` field yet)
- Circular safe zone variant
- Level preview thumbnail generation
- Undo for animation keyframe edits (tracked as future work)
- Multiplayer / cloud sync
