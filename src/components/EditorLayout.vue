<template>
  <div class="editor">
    <Toolbar class="toolbar" />

    <div class="main">
      <!-- Left sidebar: hierarchy top, levels list bottom -->
      <aside class="left-sidebar">
        <div class="left-top">
          <ObjectList />
        </div>
        <div class="left-bottom">
          <LevelsList />
        </div>
      </aside>

      <!-- Center: Pixi canvas -->
      <div class="canvas-area">
        <CanvasContainer />
      </div>

      <!-- Right sidebar: inspector -->
      <aside class="right-sidebar">
        <Inspector />
      </aside>
    </div>

    <!-- Bottom: animation panel -->
    <div class="anim-panel">
      <AnimationPanel />
    </div>
  </div>
</template>

<script setup lang="ts">
import Toolbar from './Toolbar.vue';
import ObjectList from './ObjectList.vue';
import LevelsList from './LevelsList.vue';
import CanvasContainer from './CanvasContainer.vue';
import Inspector from './Inspector.vue';
import AnimationPanel from './AnimationPanel.vue';
import { useLevelStore } from '../stores/levelStore';

const levelStore = useLevelStore();
levelStore.startAutosave();
</script>

<style scoped>
.editor {
  display: flex;
  flex-direction: column;
  width: 100vw;
  height: 100vh;
  overflow: hidden;
  background: var(--bg-dark);
}
.toolbar {
  flex-shrink: 0;
}
.main {
  flex: 1;
  display: flex;
  min-height: 0;
}
.left-sidebar {
  width: 220px;
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  border-right: 1px solid var(--border);
  background: var(--bg-panel);
  overflow: hidden;
}
.left-top {
  flex: 1;
  min-height: 0;
  overflow: hidden;
}
.left-bottom {
  height: 220px;
  flex-shrink: 0;
  overflow: hidden;
}
.canvas-area {
  flex: 1;
  min-width: 0;
  overflow: hidden;
}
.right-sidebar {
  width: 280px;
  flex-shrink: 0;
  border-left: 1px solid var(--border);
  background: var(--bg-panel);
  overflow: hidden;
}
.anim-panel {
  height: 160px;
  flex-shrink: 0;
  background: var(--bg-panel);
  overflow: hidden;
}
</style>
