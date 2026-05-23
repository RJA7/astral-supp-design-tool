<template>
  <div class="panel">
    <div class="panel-header">Inspector</div>
    <div class="panel-body">
      <div v-if="!sel.type" class="empty">Nothing selected</div>

      <!-- Player Spawn -->
      <template v-else-if="sel.type === 'playerSpawn'">
        <div class="section-title">Player Spawn</div>
        <NumberField label="X" :model-value="level.data.playerPosition.x" @update:model-value="level.data.playerPosition.x = $event" />
        <NumberField label="Y" :model-value="level.data.playerPosition.y" @update:model-value="level.data.playerPosition.y = $event" />
      </template>

      <!-- Finish Zone -->
      <template v-else-if="sel.type === 'finishZone'">
        <div class="section-title">Finish Zone</div>
        <NumberField label="X" :model-value="level.data.finishZone.x" @update:model-value="level.data.finishZone.x = $event" />
        <NumberField label="Y" :model-value="level.data.finishZone.y" @update:model-value="level.data.finishZone.y = $event" />
        <NumberField label="Width" :model-value="level.data.finishZone.width" :min="1" @update:model-value="level.data.finishZone.width = $event" />
        <NumberField label="Height" :model-value="level.data.finishZone.height" :min="1" @update:model-value="level.data.finishZone.height = $event" />
        <AngleField label="Angle" :model-value="level.data.finishZone.angle" @update:model-value="level.data.finishZone.angle = $event" />
      </template>

      <!-- Safe Zone -->
      <template v-else-if="sel.type === 'safeZone' && sz">
        <div class="section-title">Safe Zone — {{ sz.id }}</div>
        <NumberField label="X" :model-value="sz.x" @update:model-value="sz.x = $event" />
        <NumberField label="Y" :model-value="sz.y" @update:model-value="sz.y = $event" />
        <NumberField label="Width" :model-value="sz.width" :min="1" @update:model-value="sz.width = $event" />
        <NumberField label="Height" :model-value="sz.height" :min="1" @update:model-value="sz.height = $event" />
        <AngleField label="Angle" :model-value="sz.angle" @update:model-value="sz.angle = $event" />
      </template>

      <!-- Shooter -->
      <template v-else-if="sel.type === 'shooter' && shooter">
        <div class="section-title">Shooter {{ sel.index }}</div>
        <NumberField label="X" :model-value="shooter.x" @update:model-value="shooter.x = $event" />
        <NumberField label="Y" :model-value="shooter.y" @update:model-value="shooter.y = $event" />
        <AngleField label="Angle" :model-value="shooter.angle" @update:model-value="shooter.angle = $event" />
        <NumberField label="Interval" :model-value="shooter.fireInterval" :step="0.1" :min="0.1" @update:model-value="shooter.fireInterval = $event" />
        <NumberField label="Bullets" :model-value="shooter.bulletCount ?? 1" :min="1" :max="10" :step="1" @update:model-value="shooter.bulletCount = $event" />
        <NumberField label="Spread" :model-value="shooter.bulletSpread ?? 0" :min="0" :max="360" @update:model-value="shooter.bulletSpread = $event" />
      </template>

      <!-- Wall -->
      <template v-else-if="sel.type === 'wall' && wall">
        <div class="section-title">Wall {{ sel.index }}</div>
        <NumberField label="X" :model-value="wall.x" @update:model-value="wall.x = $event" />
        <NumberField label="Y" :model-value="wall.y" @update:model-value="wall.y = $event" />
        <NumberField label="Width" :model-value="wall.width" :min="1" @update:model-value="wall.width = $event" />
        <NumberField label="Height" :model-value="wall.height" :min="1" @update:model-value="wall.height = $event" />
        <AngleField label="Angle" :model-value="wall.angle" @update:model-value="wall.angle = $event" />
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useLevelStore } from '../stores/levelStore';
import { useSelectionStore } from '../stores/selectionStore';
import NumberField from './fields/NumberField.vue';
import AngleField from './fields/AngleField.vue';

const level = useLevelStore();
const sel = useSelectionStore();

const sz = computed(() =>
  sel.type === 'safeZone' && sel.index !== null
    ? level.data.safeZones[sel.index] ?? null
    : null
);
const shooter = computed(() =>
  sel.type === 'shooter' && sel.index !== null
    ? level.data.shooters[sel.index] ?? null
    : null
);
const wall = computed(() =>
  sel.type === 'wall' && sel.index !== null
    ? level.data.walls[sel.index] ?? null
    : null
);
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
  padding: 8px 10px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.section-title {
  font-size: 12px;
  font-weight: 600;
  color: var(--text);
  margin-bottom: 2px;
  padding-bottom: 4px;
  border-bottom: 1px solid var(--border);
}
.empty {
  font-size: 12px;
  color: var(--text-dim);
  font-style: italic;
}
</style>
