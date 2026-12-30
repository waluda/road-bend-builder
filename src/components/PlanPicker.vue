<script setup>
import { S, change } from '../store.js'
import { PLANS } from '../lib/city.js'
import { planThumb } from '../lib/thumbs.js'
import PresetCard from './PresetCard.vue'

const sample = { size: 96, plot: 18, w: 7, sw: 4, sq: 0, vary: 45, cseed: 3 }
</script>

<template>
  <div class="plans" role="group" aria-label="Town plan">
    <PresetCard
      v-for="p in PLANS"
      :key="p.value"
      :name="p.label"
      :image="planThumb('plan' + p.value, { ...sample, plan: p.value })"
      :active="S.plan === p.value"
      square
      @click="change({ plan: p.value })"
    />
  </div>
</template>

<style scoped>
.plans {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 14px 12px;
}
</style>
