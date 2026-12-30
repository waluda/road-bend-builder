<script setup>
import { computed, ref } from 'vue'
import { ChevronRight, Shuffle, Upload, X } from '@lucide/vue'
import { S, change, loadTextures, removeTextures, ui, versions } from '../store.js'
import { by, nameOf } from '../lib/blocks.js'
import { blockList, gameName, texUrl } from '../lib/textures.js'
import RangeField from './RangeField.vue'
import { SLOTS } from './slots.js'

const file = ref(null)
const error = ref('')
const busy = ref(false)
const slots = computed(() =>
  SLOTS.filter((s) => s.id !== 'free' || S.mode === 'paint').map((s) => ({
    ...s,
    block: S.b[s.id],
    off: s.off(S),
  })),
)
const late = computed(() => [
  ...new Set(slots.value.filter((s) => !s.off && (by[s.block]?.v || 0) > S.ver).map((s) => nameOf(s.block))),
])
const version = computed(() => versions.value.find((v) => v.value === S.ver)?.label)
async function load(e) {
  const f = e.target.files[0]
  e.target.value = ''
  if (!f) return
  busy.value = true
  error.value = ''
  try {
    await loadTextures(f)
  } catch (x) {
    error.value = x.message || 'That file could not be read.'
  }
  busy.value = false
}
</script>

<template>
  <div class="stack">
    <ul>
      <li v-for="s in slots" :key="s.id">
        <button type="button" class="slot" @click="ui.picking = s.id">
          <img class="pixel" :src="texUrl(s.block)" alt="" width="40" height="40" :class="{ off: s.off }" />
          <span
            ><small>{{ s.label }}{{ s.off ? `, ${s.off}` : '' }}</small
            ><b>{{ nameOf(s.block) }}</b></span
          >
          <ChevronRight :size="18" aria-hidden="true" />
        </button>
      </li>
    </ul>
    <p v-if="late.length" class="warn">{{ late.join(', ') }} does not exist yet in {{ version }}.</p>
    <RangeField name="mix" label="Mix-in amount" unit="%" :fit="false" />
    <button
      v-if="S.mix"
      class="btn"
      type="button"
      @click="change({ seed: (S.seed % 9999) + 1 }, { fit: false })"
    >
      <Shuffle :size="18" />Shuffle the mix
    </button>
    <div class="card">
      <h2>{{ gameName ? 'Your game textures' : 'See the real textures' }}</h2>
      <p v-if="gameName" class="mute">
        From {{ gameName }}, with {{ blockList.length }} blocks to choose from.
      </p>
      <p v-else class="mute">
        Previews use stand-in art. Load your own game file from <code>.minecraft/versions/</code> or a
        resource pack. It stays in this browser.
      </p>
      <p v-if="error" class="warn" role="alert">{{ error }}</p>
      <input ref="file" type="file" accept=".jar,.zip" hidden @change="load" />
      <div class="acts">
        <button class="btn" type="button" :disabled="busy" @click="file.click()">
          <Upload :size="18" />{{ busy ? 'Reading…' : gameName ? 'Load another' : 'Choose .jar or .zip' }}
        </button>
        <button v-if="gameName" class="btn" type="button" @click="removeTextures">
          <X :size="18" />Remove
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
ul {
  list-style: none;
  margin: -6px -8px 0;
  padding: 0;
}
.slot {
  display: grid;
  grid-template-columns: 40px 1fr 18px;
  gap: 12px;
  align-items: center;
  width: 100%;
  padding: 8px;
  border-radius: var(--radius);
  text-align: left;
}
.slot:hover {
  background: var(--fill);
}
.slot b {
  display: block;
  font-weight: 600;
}
.slot svg {
  color: var(--mute);
}
.off {
  opacity: 0.4;
}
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
code {
  overflow-wrap: anywhere;
}
.warn {
  font-size: 13px;
  color: light-dark(#a3340b, #ffb08f);
}
</style>
