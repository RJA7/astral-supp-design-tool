<template>
  <header class="toolbar">
    <div class="group tools">
      <button
        v-for="t in tools"
        :key="t.id"
        class="tool-btn"
        :class="{ active: toolStore.active === t.id }"
        :title="t.label"
        @click="toolStore.setTool(t.id)"
      >{{ t.icon }}</button>
    </div>

    <div class="sep" />

    <div class="group">
      <button class="btn" :disabled="!levelStore.canUndo" title="Undo (Ctrl+Z)" @click="levelStore.undo">↩</button>
      <button class="btn" :disabled="!levelStore.canRedo" title="Redo (Ctrl+Shift+Z)" @click="levelStore.redo">↪</button>
    </div>

    <div class="sep" />

    <div class="group">
      <ToggleField label="Grid" :model-value="toolStore.showGrid" @update:model-value="toolStore.showGrid = $event" />
      <ToggleField label="Snap" :model-value="toolStore.snapToGrid" @update:model-value="toolStore.snapToGrid = $event" />
    </div>

    <div class="spacer" />

    <span class="filename">{{ levelStore.filename ?? 'untitled' }}{{ levelStore.isDirty ? ' *' : '' }}</span>

    <div class="sep" />

    <button class="btn btn-close" title="Close folder and return to start" @click="closeFolder">✕ Close Folder</button>
  </header>
</template>

<script setup lang="ts">
import { useLevelStore } from '../stores/levelStore';
import { useToolStore, type Tool } from '../stores/toolStore';
import { useDirectoryStore } from '../stores/directoryStore';
import ToggleField from './fields/ToggleField.vue';

const levelStore = useLevelStore();
const toolStore = useToolStore();
const dirStore = useDirectoryStore();

const tools: { id: Tool; icon: string; label: string }[] = [
  { id: 'select',      icon: '▷', label: 'Select (V)' },
  { id: 'safeZone',    icon: '□', label: 'Safe Zone (S)' },
  { id: 'shooter',     icon: '◎', label: 'Shooter (H)' },
  { id: 'wall',        icon: '▬', label: 'Wall (W)' },
  { id: 'finishZone',  icon: '⬜', label: 'Finish Zone (F)' },
  { id: 'playerSpawn', icon: '⊕', label: 'Player Spawn (P)' },
];

async function closeFolder() {
  if (levelStore.isDirty && !confirm('You have unsaved changes. Close folder anyway?')) return;
  await dirStore.clearDirectory();
}
</script>

<style scoped>
.toolbar {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 0 10px;
  height: 40px;
  background: var(--bg-toolbar);
  border-bottom: 1px solid var(--border);
  flex-shrink: 0;
}
.group {
  display: flex;
  align-items: center;
  gap: 4px;
}
.sep {
  width: 1px;
  height: 20px;
  background: var(--border);
  margin: 0 4px;
}
.spacer { flex: 1; }
.btn {
  padding: 3px 10px;
  font-size: 12px;
  background: var(--bg-btn);
  border: 1px solid var(--border);
  border-radius: 3px;
  color: var(--text);
  cursor: pointer;
  white-space: nowrap;
}
.btn:hover { background: var(--bg-btn-hover); }
.btn:disabled { opacity: 0.4; cursor: default; }
.btn-close { color: var(--text-dim); }
.btn-close:hover { color: #f87171; border-color: #f87171; background: #1a0f0f; }
.tool-btn {
  width: 28px;
  height: 26px;
  font-size: 14px;
  background: var(--bg-btn);
  border: 1px solid var(--border);
  border-radius: 3px;
  color: var(--text);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
}
.tool-btn:hover { background: var(--bg-btn-hover); }
.tool-btn.active {
  background: var(--accent);
  border-color: var(--accent);
  color: #fff;
}
.filename {
  font-size: 12px;
  color: var(--text-dim);
  max-width: 200px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
