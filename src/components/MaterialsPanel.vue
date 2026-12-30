<script setup>
import { computed, ref } from 'vue'
import { Copy } from '@lucide/vue'
import { model } from '../store.js'
import { copyFill, copyRows } from '../export.js'
import { nameOf } from '../lib/blocks.js'
import { materials, rowText, stacks } from '../lib/lists.js'
import { texUrl } from '../lib/textures.js'

const list = computed(() => materials(model.value))
const open = ref(false)
const rows = computed(() => (open.value ? rowText(model.value) : []))
</script>

<template>
  <div class="stack">
    <p v-if="!list.length" class="mute">Nothing painted yet.</p>
    <ul v-else class="mats">
      <li v-for="m in list" :key="m.key">
        <img class="pixel" :src="texUrl(m.id)" alt="" width="32" height="32" />
        <span>{{ nameOf(m.key) }}</span>
        <span class="n"
          ><b>{{ m.count.toLocaleString('en') }}</b
          ><small>{{ stacks(m.count) }}</small></span
        >
      </li>
    </ul>
    <div class="pair">
      <button class="btn" type="button" @click="copyFill"><Copy :size="16" />Copy /fill</button>
      <button class="btn" type="button" @click="copyRows"><Copy :size="16" />Copy rows</button>
    </div>
    <details @toggle="open = $event.target.open">
      <summary>Build it by hand, row by row</summary>
      <ol>
        <li v-for="r in rows" :key="r">{{ r }}</li>
      </ol>
    </details>
  </div>
</template>

<style scoped>
ul,
ol {
  list-style: none;
  margin: 0;
  padding: 0;
}
.mats li {
  display: grid;
  grid-template-columns: 32px 1fr auto;
  gap: 12px;
  align-items: center;
  min-height: 52px;
  font-weight: 550;
}
.n {
  text-align: right;
  font-variant-numeric: tabular-nums;
}
.n small {
  display: block;
  font-weight: 450;
}
summary {
  min-height: 40px;
  display: flex;
  align-items: center;
  font-weight: 600;
  cursor: pointer;
}
ol li {
  padding: 6px 0;
  border-top: 1px solid var(--line);
  font-size: 13px;
}
</style>
