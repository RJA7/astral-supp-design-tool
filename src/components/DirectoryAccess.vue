<template>
  <div class="screen">
    <div class="card">
      <div class="logo">Astral Supp</div>
      <div class="title">Level Editor</div>

      <template v-if="needsPermission">
        <p class="desc">
          Reconnect to <strong>{{ savedDirName }}</strong> to continue editing.
        </p>
        <button class="btn primary" @click="grantPermission">Grant Access</button>
        <button class="btn ghost" @click="dir.clearDirectory()">Choose Different Folder</button>
      </template>

      <template v-else>
        <p class="desc">
          Select your levels directory to begin.<br/>
          The editor will remember your choice.
        </p>
        <button class="btn primary" :disabled="busy" @click="selectDir">
          {{ busy ? 'Opening…' : 'Open Levels Folder' }}
        </button>
      </template>

      <div v-if="dir.error" class="error">{{ dir.error }}</div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { useDirectoryStore } from '../stores/directoryStore';

const emit = defineEmits<{ ready: [] }>();
const dir = useDirectoryStore();
const busy = ref(false);
const needsPermission = ref(false);
const savedDirName = ref('');

onMounted(async () => {
  // Check if we already have a directory handle with granted permission
  const granted = await dir.tryRestoreDirectory();
  if (granted) {
    emit('ready');
    return;
  }
  // We have a handle but permission was not already granted
  if (dir.directoryHandle) {
    needsPermission.value = true;
    savedDirName.value = dir.directoryHandle.name;
  }
});

async function grantPermission() {
  busy.value = true;
  const ok = await dir.requestPermissionForSavedHandle();
  busy.value = false;
  if (ok) {
    emit('ready');
  } else {
    needsPermission.value = false;
    dir.directoryHandle = null;
  }
}

async function selectDir() {
  busy.value = true;
  const ok = await dir.selectDirectory();
  busy.value = false;
  if (ok) emit('ready');
}
</script>

<style scoped>
.screen {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100vw;
  height: 100vh;
  background: var(--bg-dark);
}
.card {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
  padding: 48px 56px;
  background: var(--bg-panel);
  border: 1px solid var(--border);
  border-radius: 10px;
  min-width: 360px;
}
.logo {
  font-size: 13px;
  font-weight: 700;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--accent);
  opacity: 0.8;
}
.title {
  font-size: 24px;
  font-weight: 700;
  color: var(--text);
}
.desc {
  font-size: 13px;
  color: var(--text-dim);
  text-align: center;
  line-height: 1.6;
  margin: 0;
}
.desc strong { color: var(--text); }
.btn {
  width: 100%;
  padding: 10px 0;
  border-radius: 5px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  border: none;
}
.btn.primary {
  background: var(--accent);
  color: #fff;
}
.btn.primary:hover { background: var(--accent-hover); }
.btn.primary:disabled { opacity: 0.5; cursor: default; }
.btn.ghost {
  background: transparent;
  border: 1px solid var(--border);
  color: var(--text-dim);
}
.btn.ghost:hover { color: var(--text); border-color: var(--text-dim); }
.error {
  font-size: 12px;
  color: #f87171;
}
</style>
