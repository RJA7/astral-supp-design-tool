<template>
  <div class="panel">
    <div class="panel-header">
      <span>Levels</span>
      <button class="add-btn" title="New level" @click="handleNewLevel">+</button>
    </div>
    <div class="panel-body">
      <div v-if="dir.isLoading" class="empty">Loading…</div>
      <div v-else-if="dir.levels.length === 0" class="empty">No .json files found</div>
      <div
        v-for="entry in dir.levels"
        :key="entry.name"
        class="item"
        :class="{ active: level.filename === entry.name }"
        @click="openLevel(entry)"
      >{{ entry.name }}</div>
    </div>
    <div class="footer">
      <button class="footer-btn" @click="dir.refreshLevels()">↺ Refresh</button>
      <button class="footer-btn" @click="dir.clearDirectory()">✕ Disconnect</button>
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
  level.importJSON(text, entry.name, entry.handle);
}

async function handleNewLevel() {
  const name = prompt('Level name:');
  if (!name) return;
  const handle = await dir.createLevel(name);
  if (!handle) return;
  if (level.isDirty && !confirm('Discard unsaved changes?')) return;
  level.newLevel(name.endsWith('.json') ? name : `${name}.json`);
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
.add-btn {
  background: none;
  border: 1px solid var(--border);
  border-radius: 3px;
  color: var(--text);
  cursor: pointer;
  font-size: 14px;
  line-height: 1;
  padding: 0 5px;
}
.add-btn:hover { background: var(--bg-btn-hover); }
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
.footer {
  display: flex;
  gap: 4px;
  padding: 4px 6px;
  border-top: 1px solid var(--border);
  flex-shrink: 0;
}
.footer-btn {
  flex: 1;
  padding: 3px 0;
  font-size: 10px;
  background: var(--bg-btn);
  border: 1px solid var(--border);
  border-radius: 3px;
  color: var(--text-dim);
  cursor: pointer;
}
.footer-btn:hover { background: var(--bg-btn-hover); color: var(--text); }
</style>
