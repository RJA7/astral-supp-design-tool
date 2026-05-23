<template>
  <div class="panel">
    <div class="panel-header">
      <span>Levels</span>
      <div class="header-actions">
        <button class="icon-btn" title="Refresh" @click="dir.refreshLevels()">↺</button>
        <button class="icon-btn" title="New level" @click="handleNewLevel">+</button>
      </div>
    </div>
    <div class="panel-body">
      <div v-if="dir.isLoading" class="empty">Loading…</div>
      <div v-else-if="dir.levels.length === 0" class="empty">No .ts files found</div>
      <div
        v-for="entry in dir.levels"
        :key="entry.name"
        class="item"
        :class="{ active: level.filename === entry.name }"
        @click="openLevel(entry)"
      >{{ entry.name }}</div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useDirectoryStore, type LevelEntry } from '../stores/directoryStore';
import { useLevelStore } from '../stores/levelStore';

const dir = useDirectoryStore();
const level = useLevelStore();

async function openLevel(entry: LevelEntry) {
  if (level.isDirty && !confirm('Discard unsaved changes?')) return;
  const file = await entry.handle.getFile();
  const text = await file.text();
  level.importLevel(text, entry.name, entry.handle);
}

async function handleNewLevel() {
  const name = prompt('Level name (without extension):');
  if (!name) return;
  if (level.isDirty && !confirm('Discard unsaved changes?')) return;
  const handle = await dir.createLevel(name);
  if (!handle) return;
  const fileName = name.endsWith('.ts') ? name : `${name}.ts`;
  level.newLevel(fileName);
  level.fileHandle = handle;
  await level.save();
}
</script>

<style scoped>
.panel {
  display: flex;
  flex-direction: column;
  height: 100%;
  overflow: hidden;
  border-top: 1px solid var(--border);
}
.panel-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 6px 10px;
  font-size: 11px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--text-dim);
  background: var(--bg-panel-header);
  border-bottom: 1px solid var(--border);
  flex-shrink: 0;
}
.header-actions {
  display: flex;
  gap: 4px;
}
.icon-btn {
  background: none;
  border: 1px solid var(--border);
  border-radius: 3px;
  color: var(--text-dim);
  cursor: pointer;
  font-size: 13px;
  line-height: 1;
  padding: 1px 5px;
}
.icon-btn:hover { background: var(--bg-btn-hover); color: var(--text); }
.panel-body {
  flex: 1;
  overflow-y: auto;
  padding: 4px 0;
}
.item {
  padding: 5px 10px;
  font-size: 12px;
  color: var(--text);
  cursor: pointer;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.item:hover { background: var(--bg-hover); }
.item.active { background: var(--accent-muted); color: var(--accent-light); }
.empty {
  padding: 10px;
  font-size: 12px;
  color: var(--text-dim);
  font-style: italic;
}
</style>
