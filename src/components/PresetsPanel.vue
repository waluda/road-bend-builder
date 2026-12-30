<script setup>
import { computed } from 'vue'
import { S, applyStyle, versions } from '../store.js'
import { HIGHWAYS, STYLES, TOWNS } from '../lib/presets.js'
import { highwayThumb, planThumb, styleThumb } from '../lib/thumbs.js'
import HighwayPiece from './HighwayPiece.vue'
import PresetCard from './PresetCard.vue'

const version = computed(() => versions.value.find((v) => v.value === S.ver)?.label)
const styles = computed(() => STYLES.filter((s) => s.since <= S.ver))
const groups = computed(() =>
  ['Modern', 'Medieval', 'Fantasy']
    .map((name) => ({ name, list: styles.value.filter((s) => s.group === name) }))
    .filter((g) => g.list.length),
)
const towns = computed(() => (S.mode === 'city' ? TOWNS.filter((t) => t.style.since <= S.ver) : []))
const highways = computed(() => (S.mode === 'highway' ? HIGHWAYS.filter((h) => h.since <= S.ver) : []))
const whole = (h) => ({ ...h.style.patch, ...h.patch, b: { ...h.style.patch.b, ...h.b } })
const hidden = computed(() => STYLES.length - styles.value.length)

const same = (patch) =>
  Object.keys(patch).every((k) =>
    k === 'b' ? Object.keys(patch.b).every((s) => S.b[s] === patch.b[s]) : S[k] === patch[k],
  )
const look = ({ w, sw, ...rest }) => rest
</script>

<template>
  <div class="stack">
    <section v-if="towns.length">
      <h2>Ready-made towns</h2>
      <div class="cards three">
        <PresetCard
          v-for="t in towns"
          :key="t.id"
          :name="t.name"
          :image="planThumb('town' + t.id, { ...t.style.patch, ...t.patch, cseed: 1 })"
          :active="same({ ...t.style.patch, ...t.patch })"
          square
          @click="applyStyle(t.style, t)"
        />
      </div>
    </section>
    <HighwayPiece v-if="S.mode === 'highway'" />
    <section v-if="highways.length">
      <h2>Highway looks</h2>
      <div class="cards three">
        <PresetCard
          v-for="h in highways"
          :key="h.id"
          :name="h.name"
          :image="highwayThumb('highway' + h.id, whole(h))"
          :active="same(whole(h))"
          square
          @click="applyStyle(h.style, h)"
        />
      </div>
    </section>
    <section v-for="g in groups" :key="g.name">
      <h2>{{ g.name }} roads</h2>
      <div class="cards">
        <PresetCard
          v-for="s in g.list"
          :key="s.id"
          :name="s.name"
          :image="styleThumb(s)"
          :active="same(look(s.patch))"
          @click="applyStyle(s)"
        />
      </div>
    </section>
    <p v-if="hidden" class="mute">
      {{ hidden }} more {{ hidden === 1 ? 'road needs' : 'roads need' }} a newer version than {{ version }}.
    </p>
  </div>
</template>

<style scoped>
section {
  display: grid;
  gap: 12px;
}
.cards {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 14px 12px;
}
.three {
  grid-template-columns: repeat(3, 1fr);
}
</style>
