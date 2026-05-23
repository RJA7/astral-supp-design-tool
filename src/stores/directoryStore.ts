import { defineStore } from 'pinia';
import { ref } from 'vue';
import { dbGet, dbPut, dbDelete } from '../utils/db';
import { type LevelData, createEmptyLevel } from '../types/LevelData';

const HANDLE_KEY = 'levelsDirectory';

const LEVEL_TS_TEMPLATE = (data: LevelData) =>
  `import { LevelData } from '../../types/LevelData';\n\nexport default ${JSON.stringify(data, null, 4).replace(/"([a-zA-Z_$][a-zA-Z0-9_$]*)"\s*:/g, '$1:')} satisfies LevelData;\n`;

export type LevelEntry = {
  name: string;
  handle: FileSystemFileHandle;
};

export const useDirectoryStore = defineStore('directory', () => {
  const directoryHandle = ref<FileSystemDirectoryHandle | null>(null);
  const levels = ref<LevelEntry[]>([]);
  const isLoading = ref(false);
  const isReady = ref(false);
  const error = ref<string | null>(null);

  async function tryRestoreDirectory(): Promise<boolean> {
    try {
      const handle = await dbGet<FileSystemDirectoryHandle>(HANDLE_KEY);
      if (!handle) return false;

      const perm = await handle.queryPermission({ mode: 'readwrite' });
      if (perm === 'granted') {
        directoryHandle.value = handle;
        await refreshLevels();
        isReady.value = true;
        return true;
      }
      directoryHandle.value = handle;
      return false;
    } catch {
      return false;
    }
  }

  async function requestPermissionForSavedHandle(): Promise<boolean> {
    if (!directoryHandle.value) return false;
    try {
      const perm = await directoryHandle.value.requestPermission({ mode: 'readwrite' });
      if (perm === 'granted') {
        await refreshLevels();
        isReady.value = true;
        return true;
      }
      return false;
    } catch {
      return false;
    }
  }

  async function selectDirectory(): Promise<boolean> {
    try {
      const handle = await window.showDirectoryPicker({ mode: 'readwrite' });
      directoryHandle.value = handle;
      await dbPut(HANDLE_KEY, handle);
      await refreshLevels();
      isReady.value = true;
      return true;
    } catch (e: unknown) {
      if (e instanceof Error && e.name !== 'AbortError') error.value = e.message;
      return false;
    }
  }

  async function refreshLevels(): Promise<void> {
    if (!directoryHandle.value) return;
    isLoading.value = true;
    const entries: LevelEntry[] = [];
    try {
      for await (const [name, handle] of directoryHandle.value.entries()) {
        if (handle.kind === 'file' && name.endsWith('.ts')) {
          entries.push({ name, handle: handle as FileSystemFileHandle });
        }
      }
      entries.sort((a, b) => a.name.localeCompare(b.name));
      levels.value = entries;
    } finally {
      isLoading.value = false;
    }
  }

  async function createLevel(name: string): Promise<FileSystemFileHandle | null> {
    if (!directoryHandle.value) return null;
    const fileName = name.endsWith('.ts') ? name : `${name}.ts`;
    try {
      const fileHandle = await directoryHandle.value.getFileHandle(fileName, { create: true });
      const writable = await fileHandle.createWritable();
      await writable.write(LEVEL_TS_TEMPLATE(createEmptyLevel()));
      await writable.close();
      await refreshLevels();
      return fileHandle;
    } catch (e: unknown) {
      if (e instanceof Error) error.value = e.message;
      return null;
    }
  }

  async function clearDirectory(): Promise<void> {
    directoryHandle.value = null;
    levels.value = [];
    isReady.value = false;
    await dbDelete(HANDLE_KEY);
  }

  return {
    directoryHandle,
    levels,
    isLoading,
    isReady,
    error,
    tryRestoreDirectory,
    requestPermissionForSavedHandle,
    selectDirectory,
    refreshLevels,
    createLevel,
    clearDirectory,
  };
});
