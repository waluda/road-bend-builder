<script setup>
import { ref } from 'vue'
import { Upload, X } from '@lucide/vue'
import { loadTextures, removeTextures } from '../store.js'
import { blockList, gameName, remember, setRemember } from '../lib/textures.js'

/* Loads the player's own game file. The default slot explains it, "loaded" adds a note once a file is in use. */
const busy = defineModel('busy', { type: Boolean, default: false })
const file = ref(null)
const error = ref('')
function keep(on) {
  error.value = setRemember(on)
    ? ''
    : 'This browser has no room to remember the textures. They stay until you close the page.'
}
async function load(e) {
  const f = e.target.files[0]
  e.target.value = ''
  if (!f) return
  busy.value = true
  error.value = ''
  try {
    await loadTextures(f)
    keep(remember.value)
  } catch (x) {
    error.value = x.message || 'That file could not be read.'
  }
  busy.value = false
}
</script>

<template>
  <div class="card">
    <h2>{{ gameName ? 'Your game textures' : 'See the real textures' }}</h2>
    <p v-if="gameName" class="mute">
      From {{ gameName }}, with {{ blockList.length }} blocks to choose from. <slot name="loaded" />
    </p>
    <p v-else class="mute"><slot /> The file is read on this computer and never uploaded.</p>
    <label class="keep">
      <input
        id="remember"
        type="checkbox"
        :checked="remember"
        :disabled="busy"
        @change="(keep($event.target.checked), ($event.target.checked = remember))"
      />Remember my textures in this browser
    </label>
    <p v-if="error" class="warn" role="alert">{{ error }}</p>
    <input ref="file" type="file" accept=".jar,.zip" hidden @change="load" />
    <div class="acts">
      <button class="btn" type="button" :disabled="busy" @click="file.click()">
        <Upload :size="18" />{{ busy ? 'Reading…' : gameName ? 'Load another' : 'Choose .jar or .zip' }}
      </button>
      <button v-if="gameName" class="btn" type="button" :disabled="busy" @click="removeTextures">
        <X :size="18" />Remove
      </button>
    </div>
  </div>
</template>

<style scoped>
.card {
  display: grid;
  gap: 8px;
  padding: 14px;
  border-radius: 12px;
  border: 1px solid var(--line);
}
.card .btn {
  background: var(--accent-soft);
  color: var(--accent-ink);
}
.acts {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 4px;
}
.keep {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
}
.keep input {
  width: 18px;
  height: 18px;
  margin: 0;
  accent-color: var(--accent);
}
.warn {
  font-size: 13px;
  color: light-dark(#a3340b, #ffb08f);
}
</style>
