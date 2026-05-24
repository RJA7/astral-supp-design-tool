import { defineStore } from 'pinia';
import { ref } from 'vue';

export type Tool = 'select' | 'safeZone' | 'shooter' | 'wall' | 'finishZone' | 'playerSpawn';

export const useToolStore = defineStore('tool', () => {
  const active = ref<Tool>('select');
  const snapToGrid = ref(false);
  const snapToZones = ref(true);
  const gridSize = ref(10);
  const showGrid = ref(true);
  const showBulletPreview = ref(true);

  function setTool(tool: Tool) {
    active.value = tool;
  }

  return { active, snapToGrid, snapToZones, gridSize, showGrid, showBulletPreview, setTool };
});
