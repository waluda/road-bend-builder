<script setup>
import { computed, ref } from 'vue'
import { ChevronRight, Shuffle, Upload, X } from '@lucide/vue'
import { S, change, loadTextures, removeTextures, ui } from '../store.js'
import { nameOf } from '../lib/blocks.js'
import { blockList, gameName, remember, setRemember, texUrl } from '../lib/textures.js'
import RangeField from './RangeField.vue'
import { SLOTS } from './slots.js'

const file = ref(null)
const error = ref('')
const busy = ref(false)
const slots = computed(() =>
  SLOTS.filter((s) => !s.modes || s.modes.includes(S.mode)).map((s) => ({
    ...s,
    block: S.b[s.id],
    off: s.off(S),
  })),
)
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
    <RangeField name="mix" label="Mix-in amount" unit="%" :fit="false" />
    <RangeField name="mix2" label="Second mix-in amount" unit="%" :fit="false" />
    <button
      v-if="S.mix || S.mix2"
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
        resource pack. The file is read on this computer and never uploaded.
      </p>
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
code {
  overflow-wrap: anywhere;
}
.warn {
  font-size: 13px;
  color: light-dark(#a3340b, #ffb08f);
}
</style>
