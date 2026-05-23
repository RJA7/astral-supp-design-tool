<template>
  <div ref="containerEl" class="canvas-wrap" />
</template>

<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount, watchEffect } from 'vue';
import { EditorApp } from '../pixi/EditorApp';
import { useToolStore } from '../stores/toolStore';
import { useLevelStore } from '../stores/levelStore';
import { useSelectionStore } from '../stores/selectionStore';

const containerEl = ref<HTMLDivElement | null>(null);
const toolStore = useToolStore();
const levelStore = useLevelStore();
const selStore = useSelectionStore();

let editorApp: EditorApp | null = null;
let stopLevelWatch: (() => void) | null = null;

onMounted(async () => {
  if (!containerEl.value) return;
  editorApp = await EditorApp.create(containerEl.value);

  const canvas = containerEl.value.querySelector('canvas') as HTMLCanvasElement | null;
  if (canvas) editorApp.viewport.attachWheelTo(canvas);

  editorApp.levelRenderer.setSelectHandler((type, index) => selStore.select(type, index));
  editorApp.viewport.setBackgroundClickHandler(() => {
    if (toolStore.active === 'select') selStore.clear();
  });

  stopLevelWatch = watchEffect(() => {
    editorApp!.levelRenderer.sync(levelStore.data, selStore.type, selStore.index);
  });

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
});

onBeforeUnmount(() => {
  stopLevelWatch?.();
  const canvas = containerEl.value?.querySelector('canvas') as HTMLCanvasElement | null;
  if (canvas && editorApp) editorApp.viewport.detachWheel(canvas);
  editorApp?.destroy();
  window.removeEventListener('keydown', onKeyDown);
  window.removeEventListener('keyup', onKeyUp);
});

function onKeyDown(e: KeyboardEvent) {
  if (e.code === 'Space') {
    editorApp?.viewport.setSpaceDown(true);
  }
  if (e.code === 'Home') {
    editorApp?.viewport.resetView();
  }
  if (e.code === 'KeyG' && !e.ctrlKey && !e.metaKey) {
    toolStore.showGrid = !toolStore.showGrid;
  }
}

function onKeyUp(e: KeyboardEvent) {
  if (e.code === 'Space') {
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
</style>
