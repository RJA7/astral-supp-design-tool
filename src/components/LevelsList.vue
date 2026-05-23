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
        :class="{
          active: level.filename === entry.name,
          dirty: isLevelDirty(entry.name),
        }"
        @click="openLevel(entry)"
        @contextmenu.prevent="showContextMenu($event, entry)"
      >
        <span class="item-name">{{ entry.name }}</span>
        <span v-if="isLevelDirty(entry.name)" class="dirty-dot" title="Unsaved changes">●</span>
      </div>
    </div>

    <Teleport to="body">
      <div
        v-if="menu.visible"
        class="levels-context-menu"
        :style="{ top: menu.y + 'px', left: menu.x + 'px' }"
        @click.stop
      >
        <button
          class="menu-item"
          :disabled="menu.entry?.name !== level.filename"
          @click="menuSave"
        >Save</button>
        <button class="menu-item" @click="menuCopyJson">Copy as JSON</button>
      </div>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import { reactive, onMounted, onUnmounted } from 'vue';
import { useDirectoryStore, type LevelEntry } from '../stores/directoryStore';
import { useLevelStore } from '../stores/levelStore';

const dir = useDirectoryStore();
const level = useLevelStore();

function isLevelDirty(name: string): boolean {
  return (level.isDirty && level.filename === name) || level.pendingFilenames.has(name);
}

type MenuState = {
  visible: boolean;
  x: number;
  y: number;
  entry: LevelEntry | null;
};

const menu = reactive<MenuState>({ visible: false, x: 0, y: 0, entry: null });

function showContextMenu(event: MouseEvent, entry: LevelEntry) {
  menu.visible = true;
  menu.x = event.clientX;
  menu.y = event.clientY;
  menu.entry = entry;
}

function closeMenu() {
  menu.visible = false;
  menu.entry = null;
}

function handleKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape') closeMenu();
}

onMounted(() => {
  document.addEventListener('click', closeMenu);
  document.addEventListener('keydown', handleKeydown);
});

onUnmounted(() => {
  document.removeEventListener('click', closeMenu);
  document.removeEventListener('keydown', handleKeydown);
});

async function menuSave() {
  closeMenu();
  await level.save();
}

async function menuCopyJson() {
  const entry = menu.entry;
  closeMenu();
  if (!entry) return;

  let data: unknown;
  if (entry.name === level.filename) {
    data = level.data;
  } else {
    const pending = level.getPendingData(entry.name);
    if (pending) {
      data = pending;
    } else {
      const file = await entry.handle.getFile();
      const text = await file.text();
      try {
        const startIdx = text.indexOf('export default');
        if (startIdx === -1) return;
        const braceStart = text.indexOf('{', startIdx);
        if (braceStart === -1) return;
        let depth = 0;
        let i = braceStart;
        for (; i < text.length; i++) {
          if (text[i] === '{') depth++;
          else if (text[i] === '}') { depth--; if (depth === 0) break; }
        }
        const objStr = text.slice(braceStart, i + 1);
        // eslint-disable-next-line no-new-func
        data = new Function(`return (${objStr})`)();
      } catch {
        return;
      }
    }
  }

  await navigator.clipboard.writeText(JSON.stringify(data, null, 2));
}

async function openLevel(entry: LevelEntry) {
  if (entry.name === level.filename) return;
  const file = await entry.handle.getFile();
  const text = await file.text();
  level.importLevel(text, entry.name, entry.handle);
}

async function handleNewLevel() {
  const name = prompt('Level name (without extension):');
  if (!name) return;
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
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 5px 10px;
  font-size: 12px;
  color: var(--text);
  cursor: pointer;
  white-space: nowrap;
  overflow: hidden;
}
.item-name {
  overflow: hidden;
  text-overflow: ellipsis;
  flex: 1;
}
.item:hover { background: var(--bg-hover); }
.item.active { background: var(--accent-muted); color: var(--accent-light); }
.item.dirty .item-name { font-style: italic; }
.dirty-dot {
  flex-shrink: 0;
  margin-left: 4px;
  font-size: 8px;
  color: #f0a040;
  line-height: 1;
}
.empty {
  padding: 10px;
  font-size: 12px;
  color: var(--text-dim);
  font-style: italic;
}
</style>

<style>
.levels-context-menu {
  position: fixed;
  z-index: 9999;
  background: var(--bg-panel, #1e1e2e);
  border: 1px solid var(--border, #3a3a4e);
  border-radius: 4px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.4);
  padding: 3px 0;
  min-width: 140px;
}
.levels-context-menu .menu-item {
  display: block;
  width: 100%;
  padding: 6px 12px;
  font-size: 12px;
  text-align: left;
  background: none;
  border: none;
  color: var(--text, #cdd6f4);
  cursor: pointer;
}
.levels-context-menu .menu-item:hover:not(:disabled) {
  background: var(--bg-hover, #2a2a3e);
}
.levels-context-menu .menu-item:disabled {
  color: var(--text-dim, #6c7086);
  cursor: default;
}
</style>
