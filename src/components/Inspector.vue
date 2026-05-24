<template>
  <div class="panel">
    <div class="panel-header">
      <span>Inspector</span>
      <div class="prec-group">
        <button
          v-for="m in MULTIPLIERS"
          :key="m"
          class="prec-btn"
          :class="{ active: multiplier === m }"
          @click="multiplier = m"
        >{{ formatMultiplier(m) }}</button>
      </div>
    </div>
    <div class="panel-body">
      <div v-if="!sel.type" class="empty">Nothing selected</div>

      <!-- Player Spawn -->
      <template v-else-if="sel.type === 'playerSpawn'">
        <div class="section-title">Player Spawn</div>
        <NumberField label="X" :model-value="level.data.playerPosition.x" :snap="posSnap" :step="posSnap" @update:model-value="level.data.playerPosition.x = $event" />
        <NumberField label="Y" :model-value="level.data.playerPosition.y" :snap="posSnap" :step="posSnap" @update:model-value="level.data.playerPosition.y = $event" />
      </template>

      <!-- Finish Zone -->
      <template v-else-if="sel.type === 'finishZone'">
        <div class="section-title">Finish Zone</div>
        <NumberField label="X" :model-value="level.data.finishZone.x" :snap="posSnap" :step="posSnap" @update:model-value="level.data.finishZone.x = $event" />
        <NumberField label="Y" :model-value="level.data.finishZone.y" :snap="posSnap" :step="posSnap" @update:model-value="level.data.finishZone.y = $event" />
        <NumberField label="Width" :model-value="level.data.finishZone.width" :snap="posSnap" :step="posSnap" :min="1" @update:model-value="level.data.finishZone.width = $event" />
        <NumberField label="Height" :model-value="level.data.finishZone.height" :snap="posSnap" :step="posSnap" :min="1" @update:model-value="level.data.finishZone.height = $event" />
        <AngleField label="Angle" :model-value="level.data.finishZone.angle" :snap="angleSnap" @update:model-value="level.data.finishZone.angle = $event" />
      </template>

      <!-- Safe Zone -->
      <template v-else-if="sel.type === 'safeZone' && sz">
        <div class="section-title">Safe Zone — {{ sz.id }}</div>
        <NumberField label="X" :model-value="sz.x" :snap="posSnap" :step="posSnap" @update:model-value="sz.x = $event" />
        <NumberField label="Y" :model-value="sz.y" :snap="posSnap" :step="posSnap" @update:model-value="sz.y = $event" />
        <NumberField label="Width" :model-value="sz.width" :snap="posSnap" :step="posSnap" :min="1" @update:model-value="sz.width = $event" />
        <NumberField label="Height" :model-value="sz.height" :snap="posSnap" :step="posSnap" :min="1" @update:model-value="sz.height = $event" />
        <AngleField label="Angle" :model-value="sz.angle" :snap="angleSnap" @update:model-value="sz.angle = $event" />
      </template>

      <!-- Shooter -->
      <template v-else-if="sel.type === 'shooter' && shooter">
        <div class="section-title">Shooter {{ sel.index }}</div>
        <NumberField label="X" :model-value="shooter.x" :snap="posSnap" :step="posSnap" @update:model-value="shooter.x = $event" />
        <NumberField label="Y" :model-value="shooter.y" :snap="posSnap" :step="posSnap" @update:model-value="shooter.y = $event" />
        <AngleField label="Angle" :model-value="shooter.angle" :snap="angleSnap" @update:model-value="shooter.angle = $event" />
        <NumberField label="Interval" :model-value="shooter.fireInterval" :step="0.1" :snap="0.1" :min="0.1" @update:model-value="shooter.fireInterval = $event" />
        <NumberField label="Bullets" :model-value="shooter.bulletCount ?? 1" :min="1" :max="10" :step="1" :snap="1" @update:model-value="shooter.bulletCount = $event" />
        <NumberField label="Spread" :model-value="shooter.bulletSpread ?? 0" :min="0" :max="360" :snap="angleSnap" :step="angleSnap" @update:model-value="shooter.bulletSpread = $event" />
      </template>

      <!-- Wall -->
      <template v-else-if="sel.type === 'wall' && wall">
        <div class="section-title">Wall {{ sel.index }}</div>
        <NumberField label="X" :model-value="wall.x" :snap="posSnap" :step="posSnap" @update:model-value="wall.x = $event" />
        <NumberField label="Y" :model-value="wall.y" :snap="posSnap" :step="posSnap" @update:model-value="wall.y = $event" />
        <NumberField label="Width" :model-value="wall.width" :snap="posSnap" :step="posSnap" :min="1" @update:model-value="wall.width = $event" />
        <NumberField label="Height" :model-value="wall.height" :snap="posSnap" :step="posSnap" :min="1" @update:model-value="wall.height = $event" />
        <AngleField label="Angle" :model-value="wall.angle" :snap="angleSnap" @update:model-value="wall.angle = $event" />
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { useLevelStore } from '../stores/levelStore';
import { useSelectionStore } from '../stores/selectionStore';
import NumberField from './fields/NumberField.vue';
import AngleField from './fields/AngleField.vue';

const level = useLevelStore();
const sel = useSelectionStore();

const MULTIPLIERS = [1, 0.1, 0.01, 0.001] as const;
type Multiplier = typeof MULTIPLIERS[number];

const multiplier = ref<Multiplier>(1);
const posSnap = computed(() => 10 * multiplier.value);
const angleSnap = computed(() => 1 * multiplier.value);

function formatMultiplier(m: number): string {
  return m === 1 ? '×1' : `×${m}`;
}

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
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 10px;
  height: 28px;
  font-size: 11px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--text-dim);
  background: var(--bg-panel-header);
  border-bottom: 1px solid var(--border);
  flex-shrink: 0;
}
.prec-group {
  display: flex;
  gap: 2px;
}
.prec-btn {
  padding: 1px 5px;
  font-size: 10px;
  background: var(--bg-btn);
  border: 1px solid var(--border);
  border-radius: 3px;
  color: var(--text-dim);
  cursor: pointer;
  line-height: 1.6;
}
.prec-btn:hover { background: var(--bg-btn-hover); color: var(--text); }
.prec-btn.active {
  background: var(--accent);
  border-color: var(--accent);
  color: #fff;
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
