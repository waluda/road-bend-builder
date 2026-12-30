<script setup>
import { computed } from 'vue'
import { ChevronRight, Shuffle } from '@lucide/vue'
import { S, change, ui } from '../store.js'
import { nameOf } from '../lib/blocks.js'
import { texUrl } from '../lib/textures.js'
import GameFile from './GameFile.vue'
import RangeField from './RangeField.vue'
import { SLOTS } from './slots.js'

const slots = computed(() =>
  SLOTS.filter((s) => !s.modes || s.modes.includes(S.mode)).map((s) => ({
    ...s,
    block: S.b[s.id],
    off: s.off(S),
  })),
)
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
    <GameFile>
      Previews use stand-in art. Load your own game file from <code>.minecraft/versions/</code> or a resource
      pack.
    </GameFile>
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
code {
  overflow-wrap: anywhere;
}
</style>
