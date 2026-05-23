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
        <div class="group-header">Safe Zones ({{ level.data.safeZones.length }})</div>
        <div
          v-for="(sz, i) in level.data.safeZones"
          :key="sz.id"
          class="item"
          :class="{ selected: sel.type === 'safeZone' && sel.index === i }"
          @click="sel.select('safeZone', i)"
        >□ {{ sz.id }}</div>
      </div>

      <!-- Shooters -->
      <div class="group">
        <div class="group-header">Shooters ({{ level.data.shooters.length }})</div>
        <div
          v-for="(_, i) in level.data.shooters"
          :key="i"
          class="item"
          :class="{ selected: sel.type === 'shooter' && sel.index === i }"
          @click="sel.select('shooter', i)"
        >◎ Shooter {{ i }}</div>
      </div>

      <!-- Walls -->
      <div class="group">
        <div class="group-header">Walls ({{ level.data.walls.length }})</div>
        <div
          v-for="(_, i) in level.data.walls"
          :key="i"
          class="item"
          :class="{ selected: sel.type === 'wall' && sel.index === i }"
          @click="sel.select('wall', i)"
        >▬ Wall {{ i }}</div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useLevelStore } from '../stores/levelStore';
import { useSelectionStore } from '../stores/selectionStore';

const level = useLevelStore();
const sel = useSelectionStore();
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
  padding: 3px 10px;
  font-size: 10px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--text-dim);
  opacity: 0.7;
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
