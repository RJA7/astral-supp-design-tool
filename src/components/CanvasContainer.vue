<template>
  <div ref="containerEl" class="canvas-wrap">
    <div v-if="!levelStore.filename" class="empty-state">
      <div class="empty-icon">📂</div>
      <p class="empty-title">No level open</p>
      <p class="empty-hint">Select a level from the <strong>Levels</strong> panel<br>or press <kbd>+</kbd> to create a new one</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount, watchEffect } from 'vue';
import { EditorApp } from '../pixi/EditorApp';
import { useToolStore } from '../stores/toolStore';
import { useLevelStore } from '../stores/levelStore';
import { useSelectionStore } from '../stores/selectionStore';
import type { HandleSide } from '../pixi/interaction/TransformHandle';
import type { SelectionType } from '../stores/selectionStore';

const containerEl = ref<HTMLDivElement | null>(null);
const toolStore = useToolStore();
const levelStore = useLevelStore();
const selStore = useSelectionStore();

let editorApp: EditorApp | null = null;
let stopLevelWatch: (() => void) | null = null;
let spaceDown = false;

interface DragState {
  side: HandleSide;
  startWorldX: number;
  startWorldY: number;
  selType: SelectionType;
  selIndex: number | null;
  objX: number;
  objY: number;
  objW: number;
  objH: number;
  objAngle: number;
}

let dragState: DragState | null = null;

function syncTransformHandle() {
  if (!editorApp) return;
  editorApp.transformHandle.sync(
    selStore.type,
    selStore.index,
    levelStore.data,
    editorApp.viewport.zoom,
  );
}

function getObjSnapshot(type: SelectionType, idx: number | null) {
  switch (type) {
    case 'safeZone': { const sz = levelStore.data.safeZones[idx!]; return { x: sz.x, y: sz.y, w: sz.width, h: sz.height, angle: sz.angle }; }
    case 'finishZone': { const fz = levelStore.data.finishZone; return { x: fz.x, y: fz.y, w: fz.width, h: fz.height, angle: fz.angle }; }
    case 'playerSpawn': { const p = levelStore.data.playerPosition; return { x: p.x, y: p.y, w: 0, h: 0, angle: 0 }; }
    case 'shooter': { const s = levelStore.data.shooters[idx!]; return { x: s.x, y: s.y, w: 0, h: 0, angle: s.angle }; }
    case 'wall': { const wall = levelStore.data.walls[idx!]; return { x: wall.x, y: wall.y, w: wall.width, h: wall.height, angle: wall.angle }; }
    default: return { x: 0, y: 0, w: 0, h: 0, angle: 0 };
  }
}

function onHandleDown(side: HandleSide, screenX: number, screenY: number) {
  if (spaceDown || !editorApp) return;
  const type = selStore.type;
  const idx = selStore.index;
  if (type === null) return;

  const world = editorApp.viewport.screenToWorld(screenX, screenY);
  const snap = getObjSnapshot(type, idx);

  dragState = {
    side,
    startWorldX: world.x,
    startWorldY: world.y,
    selType: type,
    selIndex: idx,
    objX: snap.x,
    objY: snap.y,
    objW: snap.w,
    objH: snap.h,
    objAngle: snap.angle,
  };

  window.addEventListener('mousemove', onDragMove);
  window.addEventListener('mouseup', onDragEnd);
}

function onDragMove(e: MouseEvent) {
  if (!dragState || !editorApp) return;

  const canvas = containerEl.value?.querySelector('canvas') as HTMLCanvasElement | null;
  if (!canvas) return;
  const rect = canvas.getBoundingClientRect();
  const world = editorApp.viewport.screenToWorld(e.clientX - rect.left, e.clientY - rect.top);

  const { side, startWorldX, startWorldY, selType, selIndex, objX, objY, objW, objH, objAngle } = dragState;
  const dx = world.x - startWorldX;
  const dy = world.y - startWorldY;

  if (side === 'move') {
    const rawX = objX + dx;
    const rawY = objY + dy;
    let x = rawX, y = rawY;

    if (toolStore.snapToZones) {
      const snapped = editorApp.transformHandle.snapMove(rawX, rawY, objW / 2, objH / 2, objAngle);
      x = snapped.x;
      y = snapped.y;
    }

    if (toolStore.snapToGrid) {
      const g = toolStore.gridSize;
      if (Math.abs(x - rawX) < 0.001) x = Math.round(rawX / g) * g;
      if (Math.abs(y - rawY) < 0.001) y = Math.round(rawY / g) * g;
    }

    levelStore.patchObjectDirect(selType, selIndex, { x, y });
    return;
  }

  // Project world drag delta onto the object's local axes
  const r = objAngle * Math.PI / 180;
  const cos = Math.cos(r), sin = Math.sin(r);
  const localDx = dx * cos + dy * sin;   // movement along local X axis
  const localDy = -dx * sin + dy * cos;  // movement along local Y axis

  let newX = objX, newY = objY, newW = objW, newH = objH;

  switch (side) {
    case 'right': {
      const rawLX = objW / 2 + localDx;
      const edgeLX = toolStore.snapToZones
        ? editorApp.transformHandle.snapAlongAxis(objX, objY, cos, sin, rawLX)
        : rawLX;
      newW = Math.max(10, edgeLX + objW / 2);
      const cLX = (edgeLX - objW / 2) / 2;
      newX = objX + cLX * cos;
      newY = objY + cLX * sin;
      break;
    }
    case 'left': {
      const rawLX = -objW / 2 + localDx;
      const edgeLX = toolStore.snapToZones
        ? editorApp.transformHandle.snapAlongAxis(objX, objY, cos, sin, rawLX)
        : rawLX;
      newW = Math.max(10, objW / 2 - edgeLX);
      const cLX = (objW / 2 + edgeLX) / 2;
      newX = objX + cLX * cos;
      newY = objY + cLX * sin;
      break;
    }
    case 'top': {
      const rawLY = objH / 2 + localDy;
      const edgeLY = toolStore.snapToZones
        ? editorApp.transformHandle.snapAlongAxis(objX, objY, -sin, cos, rawLY)
        : rawLY;
      newH = Math.max(10, edgeLY + objH / 2);
      const cLY = (edgeLY - objH / 2) / 2;
      newX = objX - cLY * sin;
      newY = objY + cLY * cos;
      break;
    }
    case 'bottom': {
      const rawLY = -objH / 2 + localDy;
      const edgeLY = toolStore.snapToZones
        ? editorApp.transformHandle.snapAlongAxis(objX, objY, -sin, cos, rawLY)
        : rawLY;
      newH = Math.max(10, objH / 2 - edgeLY);
      const cLY = (objH / 2 + edgeLY) / 2;
      newX = objX - cLY * sin;
      newY = objY + cLY * cos;
      break;
    }
  }

  levelStore.patchObjectDirect(selType, selIndex, { x: newX, y: newY, width: newW, height: newH });
}

function onDragEnd() {
  if (!dragState) return;

  const { selType, selIndex, objX, objY, objW, objH } = dragState;
  const snap = getObjSnapshot(selType, selIndex);

  const before: Record<string, number> = { x: objX, y: objY };
  const after: Record<string, number> = { x: snap.x, y: snap.y };
  if (objW > 0 || objH > 0) {
    before.width = objW; before.height = objH;
    after.width = snap.w; after.height = snap.h;
  }

  if (before.x !== after.x || before.y !== after.y ||
      before.width !== after.width || before.height !== after.height) {
    levelStore.pushObjectPatch(selType, selIndex, before, after);
  }

  dragState = null;
  window.removeEventListener('mousemove', onDragMove);
  window.removeEventListener('mouseup', onDragEnd);
}

onMounted(async () => {
  if (!containerEl.value) return;
  editorApp = await EditorApp.create(containerEl.value);

  const canvas = containerEl.value.querySelector('canvas') as HTMLCanvasElement | null;
  if (canvas) editorApp.viewport.attachWheelTo(canvas);

  editorApp.levelRenderer.setSelectHandler((type, index) => selStore.select(type, index));
  editorApp.viewport.setBackgroundClickHandler(() => {
    if (toolStore.active === 'select') selStore.clear();
  });

  editorApp.transformHandle.onHandleDown = onHandleDown;

  editorApp.viewport.onTransformChange = syncTransformHandle;

  stopLevelWatch = watchEffect(() => {
    const data = levelStore.data;
    const type = selStore.type;
    const idx = selStore.index;
    const hasLevel = !!levelStore.filename;
    editorApp!.levelRenderer.visible = hasLevel;
    if (hasLevel) {
      editorApp!.levelRenderer.sync(data, type, idx);
      editorApp!.transformHandle.sync(type, idx, data, editorApp!.viewport.zoom);
    } else {
      editorApp!.transformHandle.sync(null, null, data, editorApp!.viewport.zoom);
    }
  });

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
});

onBeforeUnmount(() => {
  stopLevelWatch?.();
  window.removeEventListener('mousemove', onDragMove);
  window.removeEventListener('mouseup', onDragEnd);
  const canvas = containerEl.value?.querySelector('canvas') as HTMLCanvasElement | null;
  if (canvas && editorApp) editorApp.viewport.detachWheel(canvas);
  editorApp?.destroy();
  window.removeEventListener('keydown', onKeyDown);
  window.removeEventListener('keyup', onKeyUp);
});

function deleteSelected() {
  const type = selStore.type;
  const idx = selStore.index;
  if (!type) return;
  switch (type) {
    case 'safeZone': if (idx !== null) levelStore.removeSafeZone(idx); break;
    case 'shooter':  if (idx !== null) levelStore.removeShooter(idx); break;
    case 'wall':     if (idx !== null) levelStore.removeWall(idx); break;
    default: return;
  }
  selStore.clear();
}

function onKeyDown(e: KeyboardEvent) {
  if (e.code === 'Space') {
    spaceDown = true;
    editorApp?.viewport.setSpaceDown(true);
  }
  if (e.code === 'Home') {
    editorApp?.viewport.resetView();
  }
  if (e.code === 'KeyG' && !e.ctrlKey && !e.metaKey) {
    toolStore.showGrid = !toolStore.showGrid;
  }
  if ((e.ctrlKey || e.metaKey) && e.code === 'KeyS') {
    e.preventDefault();
    levelStore.save();
  }
  if ((e.code === 'Delete' || e.code === 'Backspace') && !isEditingText()) {
    deleteSelected();
  }
}

function isEditingText(): boolean {
  const tag = (document.activeElement as HTMLElement)?.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA';
}

function onKeyUp(e: KeyboardEvent) {
  if (e.code === 'Space') {
    spaceDown = false;
    editorApp?.viewport.setSpaceDown(false);
  }
}
</script>

<style scoped>
.canvas-wrap {
  width: 100%;
  height: 100%;
  overflow: hidden;
  position: relative;
  background: #12121a;
}
.canvas-wrap :deep(canvas) {
  display: block;
  width: 100% !important;
  height: 100% !important;
}
.empty-state {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  pointer-events: none;
  user-select: none;
  z-index: 10;
}
.empty-icon {
  font-size: 48px;
  line-height: 1;
  opacity: 0.8;
}
.empty-title {
  margin: 0;
  font-size: 18px;
  font-weight: 600;
  color: #dde3f5;
}
.empty-hint {
  margin: 0;
  font-size: 13px;
  color: #aab2cc;
  text-align: center;
  line-height: 1.7;
}
.empty-hint strong {
  color: #dde3f5;
  font-weight: 600;
}
.empty-hint kbd {
  display: inline-block;
  padding: 1px 6px;
  border: 1px solid #5a5a7a;
  border-radius: 3px;
  font-size: 11px;
  font-family: inherit;
  background: #2e2e48;
  color: #dde3f5;
}
</style>
