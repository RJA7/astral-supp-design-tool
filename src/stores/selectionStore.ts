import { defineStore } from 'pinia';
import { ref } from 'vue';

export type SelectionType = 'safeZone' | 'shooter' | 'wall' | 'finishZone' | 'playerSpawn' | null;

export const useSelectionStore = defineStore('selection', () => {
  const type = ref<SelectionType>(null);
  const index = ref<number | null>(null);

  function select(t: SelectionType, i: number | null) {
    type.value = t;
    index.value = i;
  }

  function clear() {
    type.value = null;
    index.value = null;
  }

  return { type, index, select, clear };
});
