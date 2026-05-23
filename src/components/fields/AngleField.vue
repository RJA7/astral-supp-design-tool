<template>
  <label class="field">
    <span class="label">{{ label }}</span>
    <input
      type="number"
      class="input"
      :value="modelValue"
      step="1"
      @change="emit('update:modelValue', Number(($event.target as HTMLInputElement).value))"
    />
    <span class="unit">°</span>
  </label>
</template>

<script setup lang="ts">
defineProps<{ label: string; modelValue: number }>();
const emit = defineEmits<{ 'update:modelValue': [value: number] }>();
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
