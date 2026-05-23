import { defineStore } from 'pinia';
import { ref, computed, watch, nextTick } from 'vue';
import { type LevelData, type SafeZoneData, type ShooterData, type WallData, createEmptyLevel } from '../types/LevelData';
import type { SelectionType } from './selectionStore';

type PatchData = Partial<{ x: number; y: number; width: number; height: number }>;

type Command = {
  undo: () => void;
  redo: () => void;
};

type SavedState = {
  data: LevelData;
  isDirty: boolean;
  undoStack: Command[];
  redoStack: Command[];
};

const MAX_UNDO = 100;
const AUTOSAVE_KEY = 'astral-autosave';

const LEVEL_TS_IMPORT = "import { LevelData } from '../../types/LevelData';";

function extractDefaultExport(source: string): string {
  const startIdx = source.indexOf('export default');
  if (startIdx === -1) throw new Error('No export default found');
  const braceStart = source.indexOf('{', startIdx);
  if (braceStart === -1) throw new Error('No object literal found');

  let depth = 0;
  let i = braceStart;
  for (; i < source.length; i++) {
    if (source[i] === '{') depth++;
    else if (source[i] === '}') { depth--; if (depth === 0) break; }
  }
  return source.slice(braceStart, i + 1);
}

function parseLevelTs(source: string): LevelData {
  const objStr = extractDefaultExport(source);
  // eslint-disable-next-line no-new-func
  return new Function(`return (${objStr})`)() as LevelData;
}

function toTsLiteral(obj: unknown): string {
  const json = JSON.stringify(obj, null, 4);
  // Unquote keys that are valid JS identifiers
  return json.replace(/"([a-zA-Z_$][a-zA-Z0-9_$]*)"\s*:/g, '$1:');
}

function serializeLevelTs(data: LevelData): string {
  return `${LEVEL_TS_IMPORT}\n\nexport default ${toTsLiteral(data)} satisfies LevelData;\n`;
}

export const useLevelStore = defineStore('level', () => {
  const data = ref<LevelData>(createEmptyLevel());
  const filename = ref<string | null>(null);
  const fileHandle = ref<FileSystemFileHandle | null>(null);
  const isDirty = ref(false);

  const undoStack = ref<Command[]>([]);
  const redoStack = ref<Command[]>([]);

  const pendingChanges = new Map<string, SavedState>();
  const pendingFilenames = ref<Set<string>>(new Set());

  // Track all direct mutations from Inspector (which bypass pushCommand)
  let suppressDirtyWatch = false;
  watch(data, () => {
    if (!suppressDirtyWatch) isDirty.value = true;
  }, { deep: true });

  function updatePendingFilenames() {
    const dirty = new Set<string>();
    for (const [name, state] of pendingChanges) {
      if (state.isDirty) dirty.add(name);
    }
    pendingFilenames.value = dirty;
  }

  function stashCurrent() {
    if (!filename.value) return;
    pendingChanges.set(filename.value, {
      data: JSON.parse(JSON.stringify(data.value)) as LevelData,
      isDirty: isDirty.value,
      undoStack: [...undoStack.value],
      redoStack: [...redoStack.value],
    });
    updatePendingFilenames();
  }

  function clearPending(name: string) {
    pendingChanges.delete(name);
    updatePendingFilenames();
  }

  function getPendingData(name: string): LevelData | null {
    return pendingChanges.get(name)?.data ?? null;
  }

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
    suppressDirtyWatch = true;
    data.value = levelData;
    filename.value = name;
    fileHandle.value = handle;
    isDirty.value = false;
    undoStack.value = [];
    redoStack.value = [];
    nextTick(() => { suppressDirtyWatch = false; });
  }

  function newLevel(name = 'new_level') {
    stashCurrent();
    loadData(createEmptyLevel(), name, null);
  }

  function importLevel(source: string, name: string, handle: FileSystemFileHandle | null) {
    if (name === filename.value) return;
    stashCurrent();
    const stashed = pendingChanges.get(name);
    if (stashed) {
      suppressDirtyWatch = true;
      data.value = stashed.data;
      filename.value = name;
      fileHandle.value = handle;
      isDirty.value = stashed.isDirty;
      undoStack.value = stashed.undoStack;
      redoStack.value = stashed.redoStack;
      nextTick(() => { suppressDirtyWatch = false; });
    } else {
      loadData(parseLevelTs(source), name, handle);
    }
  }

  function exportTs(): string {
    return serializeLevelTs(data.value);
  }

  async function save(): Promise<boolean> {
    if (!fileHandle.value) return false;
    try {
      const writable = await fileHandle.value.createWritable();
      await writable.write(exportTs());
      await writable.close();
      isDirty.value = false;
      if (filename.value) clearPending(filename.value);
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

  function addShooter(shooter: ShooterData) {
    const prev = [...data.value.shooters];
    const next = [...prev, shooter];
    pushCommand({
      redo: () => { data.value.shooters = next; },
      undo: () => { data.value.shooters = prev; },
    });
    data.value.shooters = next;
  }

  function addWall(wall: WallData) {
    const prev = [...data.value.walls];
    const next = [...prev, wall];
    pushCommand({
      redo: () => { data.value.walls = next; },
      undo: () => { data.value.walls = prev; },
    });
    data.value.walls = next;
  }

  function removeSafeZone(index: number) {
    const prev = [...data.value.safeZones];
    const next = prev.filter((_, i) => i !== index);
    pushCommand({
      redo: () => { data.value.safeZones = next; },
      undo: () => { data.value.safeZones = prev; },
    });
    data.value.safeZones = next;
  }

  function removeShooter(index: number) {
    const prev = [...data.value.shooters];
    const next = prev.filter((_, i) => i !== index);
    pushCommand({
      redo: () => { data.value.shooters = next; },
      undo: () => { data.value.shooters = prev; },
    });
    data.value.shooters = next;
  }

  function removeWall(index: number) {
    const prev = [...data.value.walls];
    const next = prev.filter((_, i) => i !== index);
    pushCommand({
      redo: () => { data.value.walls = next; },
      undo: () => { data.value.walls = prev; },
    });
    data.value.walls = next;
  }

  function patchObjectDirect(type: SelectionType, index: number | null, patch: PatchData): void {
    switch (type) {
      case 'safeZone':
        if (index !== null) Object.assign(data.value.safeZones[index], patch);
        break;
      case 'finishZone':
        Object.assign(data.value.finishZone, patch);
        break;
      case 'playerSpawn':
        if (patch.x !== undefined) data.value.playerPosition.x = patch.x;
        if (patch.y !== undefined) data.value.playerPosition.y = patch.y;
        break;
      case 'shooter':
        if (index !== null) {
          if (patch.x !== undefined) data.value.shooters[index].x = patch.x;
          if (patch.y !== undefined) data.value.shooters[index].y = patch.y;
        }
        break;
      case 'wall':
        if (index !== null) Object.assign(data.value.walls[index], patch);
        break;
    }
  }

  function pushObjectPatch(type: SelectionType, index: number | null, before: PatchData, after: PatchData): void {
    pushCommand({
      undo: () => patchObjectDirect(type, index, before),
      redo: () => patchObjectDirect(type, index, after),
    });
  }

  let autosaveTimer: ReturnType<typeof setInterval> | null = null;

  function startAutosave() {
    autosaveTimer = setInterval(() => {
      if (isDirty.value) localStorage.setItem(AUTOSAVE_KEY, exportTs());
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
    pendingFilenames,
    getPendingData,
    undo,
    redo,
    loadData,
    newLevel,
    importLevel,
    exportTs,
    save,
    addSafeZone,
    addShooter,
    addWall,
    removeSafeZone,
    removeShooter,
    removeWall,
    startAutosave,
    stopAutosave,
    patchObjectDirect,
    pushObjectPatch,
  };
});
