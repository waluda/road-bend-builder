<script setup>
import { computed, ref } from 'vue'
import { ArrowRight } from '@lucide/vue'
import { S, ui, versions } from '../store.js'
import { gameName } from '../lib/textures.js'
import GameFile from './GameFile.vue'
import VersionSelect from './VersionSelect.vue'

const busy = ref(false)
const version = computed(() => versions.value.find((v) => v.value === S.ver)?.label)
</script>

<template>
  <div class="stack">
    <div>
      <h2 class="title">Set up your game first</h2>
      <p class="mute">You can change both later.</p>
    </div>
    <section>
      <h2><label for="version">1. Your Minecraft version</label></h2>
      <VersionSelect :disabled="busy" />
      <p class="mute">Only blocks and presets from this version are shown.</p>
    </section>
    <section>
      <h2>2. Your game file (optional)</h2>
      <GameFile v-model:busy="busy">
        <template #loaded>The version above follows this file if it is a game .jar.</template>
        Choose your own copy, usually
        <code>.minecraft/versions/{{ version }}/{{ version }}.jar</code>, or a resource pack.
      </GameFile>
    </section>
    <button
      class="btn wide"
      :class="{ primary: gameName }"
      type="button"
      :disabled="busy"
      @click="ui.setup = 'done'"
    >
      {{ gameName ? 'Start building' : 'Continue without a game file' }}<ArrowRight :size="18" />
    </button>
  </div>
</template>

<style scoped>
.stack {
  gap: 24px;
}
.title {
  font-size: 18px;
}
section {
  display: grid;
  gap: 10px;
}
code {
  overflow-wrap: anywhere;
}
</style>
