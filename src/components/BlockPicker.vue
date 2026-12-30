<script setup>
import { computed, nextTick, ref, watch } from 'vue'
import { Search, X } from '@lucide/vue'
import { S, setBlock, ui, versions } from '../store.js'
import { nameOf } from '../lib/blocks.js'
import { blockList, texUrl } from '../lib/textures.js'
import { SLOTS } from './slots.js'

const dialog = ref(null)
const query = ref('')
const version = computed(() => versions.value.find((v) => v.value === S.ver)?.label)
const title = computed(() => SLOTS.find((s) => s.id === ui.picking)?.label)
const found = computed(() => {
  const q = query.value
    .trim()
    .toLowerCase()
    .replace(/^minecraft:/, '')
  return blockList.value.filter(
    (b) => b.v <= S.ver && (b.id.includes(q.replace(/\s+/g, '_')) || nameOf(b.id).toLowerCase().includes(q)),
  )
})
watch(
  () => ui.picking,
  async (on) => {
    if (!on) return dialog.value.close()
    query.value = ''
    await nextTick()
    dialog.value.showModal()
  },
)
const choose = (id) => {
  setBlock(ui.picking, id)
  ui.picking = ''
}
</script>

<template>
  <dialog ref="dialog" aria-labelledby="picker-title" @close="ui.picking = ''" @click.self="ui.picking = ''">
    <div v-if="ui.picking" class="box">
      <header>
        <h2 id="picker-title">{{ title }}</h2>
        <button class="btn icon" type="button" aria-label="Close" @click="ui.picking = ''">
          <X :size="18" />
        </button>
        <label class="search"
          ><Search :size="18" aria-hidden="true" /><input
            id="block-search"
            v-model="query"
            class="input"
            type="search"
            placeholder="Search blocks"
            aria-label="Search blocks"
        /></label>
      </header>
      <div class="grid">
        <button
          v-for="b in found"
          :key="b.id"
          type="button"
          :title="'minecraft:' + b.id"
          :aria-pressed="S.b[ui.picking] === b.id"
          @click="choose(b.id)"
        >
          <img class="pixel" :src="texUrl(b.id)" alt="" width="48" height="48" loading="lazy" />{{
            nameOf(b.id)
          }}
        </button>
        <p v-if="!found.length" class="mute">
          No block in {{ version }} matches that. Try part of the name, like "brick".
        </p>
      </div>
    </div>
  </dialog>
</template>

<style scoped>
dialog {
  width: min(640px, calc(100vw - 24px));
  height: min(640px, calc(100dvh - 24px));
  padding: 0;
  border: 0;
  border-radius: 16px;
  background: var(--surface);
  color: var(--ink);
  box-shadow: 0 20px 60px #0005;
}
dialog::backdrop {
  background: #0a0c1080;
}
.box {
  display: flex;
  flex-direction: column;
  height: 100%;
}
header {
  display: grid;
  grid-template-columns: 1fr auto;
  gap: 12px;
  align-items: center;
  padding: 16px 16px 12px 20px;
}
h2 {
  font-size: 18px;
}
.icon {
  width: 40px;
  padding: 0;
}
.search {
  grid-column: 1 / -1;
  position: relative;
  margin-left: -4px;
}
.search svg {
  position: absolute;
  left: 12px;
  top: 11px;
  color: var(--mute);
}
.search .input {
  padding-left: 40px;
}
.grid {
  flex: 1;
  overflow-y: auto;
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(104px, 1fr));
  gap: 4px;
  align-content: start;
  padding: 4px 16px 16px;
}
.grid button {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  padding: 12px 6px;
  border-radius: 12px;
  font-size: 13px;
  line-height: 1.25;
  text-align: center;
}
.grid button:hover {
  background: var(--fill);
}
.grid button[aria-pressed='true'] {
  background: var(--accent-soft);
  color: var(--accent-ink);
  font-weight: 600;
}
.grid p {
  grid-column: 1 / -1;
  padding: 12px 4px;
}
</style>
