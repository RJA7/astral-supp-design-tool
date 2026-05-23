<template>
  <div class="panel">
    <div class="panel-header">Hierarchy</div>
    <div class="panel-body">
      <!-- Player Spawn -->
      <div class="group">
        <div
          class="item"
          :class="{ selected: sel.type === 'playerSpawn' }"
          @click="sel.select('playerSpawn', null)"
        >⊕ Player Spawn</div>
      </div>

      <!-- Finish Zone -->
      <div class="group">
        <div
          class="item"
          :class="{ selected: sel.type === 'finishZone' }"
          @click="sel.select('finishZone', null)"
        >⬜ Finish Zone</div>
      </div>

      <!-- Safe Zones -->
      <div class="group">
        <div class="group-header">
          <span>Safe Zones ({{ level.data.safeZones.length }})</span>
          <button class="add-btn" title="Add Safe Zone" @click.stop="addSafeZone">+</button>
        </div>
        <div
          v-for="(sz, i) in level.data.safeZones"
          :key="sz.id"
          class="item"
          :class="{ selected: sel.type === 'safeZone' && sel.index === i }"
          @click="sel.select('safeZone', i)"
          @contextmenu.prevent.stop="openMenu($event, 'safeZone', i)"
        >□ SafeZone {{ i }}</div>
      </div>

      <!-- Shooters -->
      <div class="group">
        <div class="group-header">
          <span>Shooters ({{ level.data.shooters.length }})</span>
          <button class="add-btn" title="Add Shooter" @click.stop="addShooter">+</button>
        </div>
        <div
          v-for="(_, i) in level.data.shooters"
          :key="i"
          class="item"
          :class="{ selected: sel.type === 'shooter' && sel.index === i }"
          @click="sel.select('shooter', i)"
          @contextmenu.prevent.stop="openMenu($event, 'shooter', i)"
        >◎ Shooter {{ i }}</div>
      </div>

      <!-- Walls -->
      <div class="group">
        <div class="group-header">
          <span>Walls ({{ level.data.walls.length }})</span>
          <button class="add-btn" title="Add Wall" @click.stop="addWall">+</button>
        </div>
        <div
          v-for="(_, i) in level.data.walls"
          :key="i"
          class="item"
          :class="{ selected: sel.type === 'wall' && sel.index === i }"
          @click="sel.select('wall', i)"
          @contextmenu.prevent.stop="openMenu($event, 'wall', i)"
        >▬ Wall {{ i }}</div>
      </div>
    </div>

    <!-- Context menu overlay -->
    <Teleport to="body">
      <div v-if="ctxMenu.visible" class="ctx-overlay" @click="closeMenu" @contextmenu.prevent="closeMenu" />
      <div
        v-if="ctxMenu.visible"
        class="ctx-menu"
        :style="{ top: ctxMenu.y + 'px', left: ctxMenu.x + 'px' }"
      >
        <div class="ctx-item ctx-remove" @click="removeItem">Remove</div>
      </div>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import { reactive } from 'vue';
import { useLevelStore } from '../stores/levelStore';
import { useSelectionStore, type SelectionType } from '../stores/selectionStore';

const level = useLevelStore();
const sel = useSelectionStore();

const ctxMenu = reactive({
  visible: false,
  x: 0,
  y: 0,
  type: null as SelectionType,
  index: null as number | null,
});

function openMenu(e: MouseEvent, type: SelectionType, index: number) {
  ctxMenu.visible = true;
  ctxMenu.x = e.clientX;
  ctxMenu.y = e.clientY;
  ctxMenu.type = type;
  ctxMenu.index = index;
}

function closeMenu() {
  ctxMenu.visible = false;
}

function removeItem() {
  const { type, index } = ctxMenu;
  closeMenu();
  if (index === null) return;

  if (type === 'safeZone') {
    if (sel.type === 'safeZone' && sel.index !== null) {
      if (sel.index === index) sel.clear();
      else if (sel.index > index) sel.select('safeZone', sel.index - 1);
    }
    level.removeSafeZone(index);
  } else if (type === 'shooter') {
    if (sel.type === 'shooter' && sel.index !== null) {
      if (sel.index === index) sel.clear();
      else if (sel.index > index) sel.select('shooter', sel.index - 1);
    }
    level.removeShooter(index);
  } else if (type === 'wall') {
    if (sel.type === 'wall' && sel.index !== null) {
      if (sel.index === index) sel.clear();
      else if (sel.index > index) sel.select('wall', sel.index - 1);
    }
    level.removeWall(index);
  }
}

function addSafeZone() {
  level.addSafeZone({ x: 0, y: 0, width: 80, height: 80, angle: 0 });
  sel.select('safeZone', level.data.safeZones.length - 1);
}

function addShooter() {
  level.addShooter({ x: 0, y: 100, angle: 0, fireInterval: 2 });
  sel.select('shooter', level.data.shooters.length - 1);
}

function addWall() {
  level.addWall({ x: 0, y: 0, width: 100, height: 20, angle: 0 });
  sel.select('wall', level.data.walls.length - 1);
}
</script>

<style scoped>
.panel {
  display: flex;
  flex-direction: column;
  height: 100%;
  overflow: hidden;
}
.panel-header {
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
.panel-body {
  flex: 1;
  overflow-y: auto;
  padding: 4px 0;
}
.group { margin-bottom: 4px; }
.group-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 3px 6px 3px 10px;
  font-size: 10px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--text-dim);
  opacity: 0.7;
}
.add-btn {
  flex-shrink: 0;
  width: 18px;
  height: 18px;
  padding: 0;
  border: 1px solid var(--border);
  border-radius: 3px;
  background: transparent;
  color: var(--text-dim);
  font-size: 14px;
  line-height: 1;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  opacity: 0.6;
}
.add-btn:hover {
  opacity: 1;
  background: var(--bg-hover);
  color: var(--accent-light);
  border-color: var(--accent-light);
}
.item {
  padding: 4px 10px 4px 16px;
  font-size: 12px;
  color: var(--text);
  cursor: pointer;
  user-select: none;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.item:hover { background: var(--bg-hover); }
.item.selected { background: var(--accent-muted); color: var(--accent-light); }
</style>

<style>
.ctx-overlay {
  position: fixed;
  inset: 0;
  z-index: 999;
}
.ctx-menu {
  position: fixed;
  z-index: 1000;
  background: var(--bg-panel, #1e1e2e);
  border: 1px solid var(--border, #333);
  border-radius: 4px;
  padding: 3px 0;
  min-width: 110px;
  box-shadow: 0 4px 12px rgba(0,0,0,0.5);
}
.ctx-item {
  padding: 6px 12px;
  font-size: 12px;
  cursor: pointer;
  user-select: none;
  color: var(--text, #ccc);
}
.ctx-item:hover { background: var(--bg-hover, #2a2a3a); }
.ctx-remove { color: #f87171; }
.ctx-remove:hover { background: rgba(248, 113, 113, 0.15); }
</style>
