<template>
  <label class="field">
    <span class="label" @mousedown.prevent="onLabelDown">{{ label }}</span>
    <input
      type="number"
      class="input"
      :value="modelValue"
      :step="snap ?? step ?? 1"
      :min="min"
      :max="max"
      @change="emit('update:modelValue', clampValue(Number(($event.target as HTMLInputElement).value)))"
    />
    <span v-if="unit" class="unit">{{ unit }}</span>
  </label>
</template>

<script setup lang="ts">
const props = defineProps<{
  label: string;
  modelValue: number;
  step?: number;
  snap?: number;
  min?: number;
  max?: number;
  unit?: string;
}>();
const emit = defineEmits<{ 'update:modelValue': [value: number] }>();

function snapPrecision(s: number): number {
  if (s >= 1) return 0;
  return Math.ceil(-Math.log10(s));
}

function clampValue(v: number): number {
  if (props.min !== undefined) v = Math.max(props.min, v);
  if (props.max !== undefined) v = Math.min(props.max, v);
  return v;
}

function roundToSnap(value: number, s: number): number {
  const prec = snapPrecision(s);
  return parseFloat((Math.round(value / s) * s).toFixed(prec));
}

function onLabelDown(e: MouseEvent) {
  const startY = e.clientY;
  const startValue = props.modelValue;
  const s = props.snap ?? props.step ?? 1;

  document.body.style.cursor = 'ns-resize';
  document.body.style.userSelect = 'none';

  function onMove(ev: MouseEvent) {
    const deltaY = startY - ev.clientY;
    const raw = startValue + deltaY * s;
    emit('update:modelValue', clampValue(roundToSnap(raw, s)));
  }

  function onUp() {
    document.body.style.cursor = '';
    document.body.style.userSelect = '';
    document.removeEventListener('mousemove', onMove);
    document.removeEventListener('mouseup', onUp);
  }

  document.addEventListener('mousemove', onMove);
  document.addEventListener('mouseup', onUp);
}
</script>

<style scoped>
.field {
  display: flex;
  align-items: center;
  gap: 6px;
  width: 100%;
}
.label {
  font-size: 11px;
  color: var(--text-dim);
  min-width: 56px;
  text-align: right;
  cursor: ns-resize;
  user-select: none;
}
.label:hover {
  color: var(--text);
}
.input {
  flex: 1;
  background: var(--bg-input);
  border: 1px solid var(--border);
  border-radius: 3px;
  color: var(--text);
  font-size: 12px;
  padding: 3px 6px;
  min-width: 0;
}
.input:focus {
  outline: none;
  border-color: var(--accent);
}
.unit {
  font-size: 11px;
  color: var(--text-dim);
}
</style>
