import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import { type LevelData, type SafeZoneData, createEmptyLevel } from '../types/LevelData';

type Command = {
  undo: () => void;
  redo: () => void;
};

const MAX_UNDO = 100;
const AUTOSAVE_KEY = 'astral-autosave';

export const useLevelStore = defineStore('level', () => {
  const data = ref<LevelData>(createEmptyLevel());
  const filename = ref<string | null>(null);
  const fileHandle = ref<FileSystemFileHandle | null>(null);
  const isDirty = ref(false);

  const undoStack = ref<Command[]>([]);
  const redoStack = ref<Command[]>([]);

  const canUndo = computed(() => undoStack.value.length > 0);
  const canRedo = computed(() => redoStack.value.length > 0);

  function pushCommand(cmd: Command) {
    undoStack.value.push(cmd);
    if (undoStack.value.length > MAX_UNDO) undoStack.value.shift();
    redoStack.value = [];
    isDirty.value = true;
  }

  function undo() {
    const cmd = undoStack.value.pop();
    if (!cmd) return;
    cmd.undo();
    redoStack.value.push(cmd);
  }

  function redo() {
    const cmd = redoStack.value.pop();
    if (!cmd) return;
    cmd.redo();
    undoStack.value.push(cmd);
  }

  function loadData(levelData: LevelData, name: string, handle: FileSystemFileHandle | null) {
    data.value = levelData;
    filename.value = name;
    fileHandle.value = handle;
    isDirty.value = false;
    undoStack.value = [];
    redoStack.value = [];
  }

  function newLevel(name = 'new_level') {
    loadData(createEmptyLevel(), name, null);
  }

  function exportJSON(): string {
    return JSON.stringify(data.value, null, 2);
  }

  function importJSON(json: string, name: string, handle: FileSystemFileHandle | null) {
    const parsed = JSON.parse(json) as LevelData;
    loadData(parsed, name, handle);
  }

  async function save(): Promise<boolean> {
    if (!fileHandle.value) return false;
    try {
      const writable = await fileHandle.value.createWritable();
      await writable.write(exportJSON());
      await writable.close();
      isDirty.value = false;
      return true;
    } catch {
      return false;
    }
  }

  function addSafeZone(zone: Omit<SafeZoneData, 'id'>) {
    const id = `sz${data.value.safeZones.length}`;
    const newZone = { ...zone, id };
    const prev = [...data.value.safeZones];
    pushCommand({
      redo: () => { data.value.safeZones = [...prev, newZone]; },
      undo: () => { data.value.safeZones = prev; },
    });
    data.value.safeZones = [...data.value.safeZones, newZone];
  }

  // Auto-save
  let autosaveTimer: ReturnType<typeof setInterval> | null = null;

  function startAutosave() {
    autosaveTimer = setInterval(() => {
      if (isDirty.value) {
        localStorage.setItem(AUTOSAVE_KEY, exportJSON());
      }
    }, 30_000);
  }

  function stopAutosave() {
    if (autosaveTimer) clearInterval(autosaveTimer);
  }

  return {
    data,
    filename,
    fileHandle,
    isDirty,
    canUndo,
    canRedo,
    undo,
    redo,
    loadData,
    newLevel,
    exportJSON,
    importJSON,
    save,
    addSafeZone,
    startAutosave,
    stopAutosave,
  };
});
