<template>
  <DirectoryAccess v-if="!ready" @ready="ready = true" />
  <EditorLayout v-else />
</template>

<script setup lang="ts">
import { ref } from 'vue';
import DirectoryAccess from './components/DirectoryAccess.vue';
import EditorLayout from './components/EditorLayout.vue';

const ready = ref(false);
</script>
