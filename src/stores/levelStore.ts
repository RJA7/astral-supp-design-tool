import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import { type LevelData, type SafeZoneData, createEmptyLevel } from '../types/LevelData';

type Command = {
  undo: () => void;
  redo: () => void;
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

  function importLevel(source: string, name: string, handle: FileSystemFileHandle | null) {
    const parsed = parseLevelTs(source);
    loadData(parsed, name, handle);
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
    undo,
    redo,
    loadData,
    newLevel,
    importLevel,
    exportTs,
    save,
    addSafeZone,
    startAutosave,
    stopAutosave,
  };
});
