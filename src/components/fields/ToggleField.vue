<template>
  <label class="field">
    <span class="label">{{ label }}</span>
    <button
      class="toggle"
      :class="{ on: modelValue }"
      type="button"
      @click="emit('update:modelValue', !modelValue)"
    >{{ modelValue ? 'ON' : 'OFF' }}</button>
  </label>
</template>

<script setup lang="ts">
defineProps<{ label: string; modelValue: boolean }>();
const emit = defineEmits<{ 'update:modelValue': [value: boolean] }>();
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
.toggle {
  padding: 2px 10px;
  border-radius: 3px;
  font-size: 11px;
  font-weight: 600;
  border: 1px solid var(--border);
  background: var(--bg-input);
  color: var(--text-dim);
  cursor: pointer;
}
.toggle.on {
  background: var(--accent);
  border-color: var(--accent);
  color: #fff;
}
</style>
