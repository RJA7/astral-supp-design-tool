<template>
  <NumberField :label="label" :model-value="modelValue" :snap="snap ?? 1" :step="snap ?? 1" unit="°" @update:model-value="emit('update:modelValue', $event)" />
</template>

<script setup lang="ts">
import NumberField from './NumberField.vue';

defineProps<{ label: string; modelValue: number; snap?: number }>();
const emit = defineEmits<{ 'update:modelValue': [value: number] }>();
</script>
