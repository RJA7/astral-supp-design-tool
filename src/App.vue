<template>
  <DirectoryAccess v-if="!dirStore.isReady" />
  <EditorLayout v-else />
</template>

<script setup lang="ts">
import { useDirectoryStore } from './stores/directoryStore';
import DirectoryAccess from './components/DirectoryAccess.vue';
import EditorLayout from './components/EditorLayout.vue';

const dirStore = useDirectoryStore();
</script>
