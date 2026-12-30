<script setup>
import { computed } from 'vue'
import { Brush, Dices, RotateCcw, Spline } from '@lucide/vue'
import { LENGTHS, S, addBend, change, model, newLayout, paintTown, resetAll } from '../store.js'
import { nameOf } from '../lib/blocks.js'
import PlanPicker from './PlanPicker.vue'
import RangeField from './RangeField.vue'
import SegmentedControl from './SegmentedControl.vue'
import SelectField from './SelectField.vue'

const opt = (...labels) => labels.map((label, value) => ({ label, value }))
const angles = [45, 90, 180, 270, 360].map((value) => ({ value, label: value + '°' }))
const lengths = LENGTHS.map((value) => ({ value, label: value === 1 ? '1 block' : `${value} blocks` }))
const paint = computed(() => S.mode !== 'bend')
const sides = computed(() => (paint.value ? opt('Both', 'Left', 'Right') : opt('Both', 'Inner', 'Outer')))
const hints = {
  road: 'Drag to draw a road. Click once for a round turning area, or finish where you started for a loop.',
  line: 'Drag from one end to the other. It locks to straight and diagonal lines when you are close.',
  block: 'Drag to paint single blocks over your roads.',
  erase: 'Drag to clear blocks.',
  move: 'Drag to move the view.',
}
</script>

<template>
  <div class="stack">
    <template v-if="S.mode === 'city'">
      <PlanPicker />
      <RangeField name="size" label="Town size" />
      <RangeField name="plot" label="Distance between streets" />
      <RangeField name="w" label="Main road width" />
      <RangeField name="sw" label="Side road width" />
      <RangeField name="vary" label="Irregular" unit="%" />
      <RangeField
        v-if="S.plan !== 'suburb'"
        name="sq"
        :label="S.plan === 'ring' ? 'Centre island' : 'Town square'"
      />
      <div class="pair">
        <button class="btn" type="button" @click="newLayout"><Dices :size="18" />New layout</button>
        <button class="btn" type="button" @click="paintTown"><Brush :size="18" />Edit in Paint</button>
      </div>
    </template>
    <template v-else-if="paint">
      <p class="hint">
        {{ hints[S.tool] }} <span v-if="S.tool !== 'move'">Right-drag or two fingers moves the view.</span>
      </p>
      <RangeField name="w" label="Width of the next road" />
      <button class="btn" type="button" @click="addBend">
        <Spline :size="18" />Add the bend from Bend mode
      </button>
    </template>
    <template v-else>
      <RangeField name="r" label="Inner radius" />
      <RangeField name="w" label="Road width" />
      <RangeField name="a" label="Angle" unit="°" />
      <SegmentedControl
        label="Common angles"
        :options="angles"
        :model-value="S.a"
        @update:model-value="change({ a: $event })"
      />
      <RangeField name="lead" label="Straight at each end" :disabled="S.a >= 360" />
      <div class="pair">
        <SelectField name="head" label="Enters going" :options="opt('North', 'East', 'South', 'West')" />
        <SelectField name="side" label="Turns" :options="opt('Left', 'Right')" />
      </div>
    </template>
    <hr />
    <h2>Kerb</h2>
    <RangeField name="k" label="Thickness" />
    <div class="pair">
      <SelectField
        name="kh"
        label="Height"
        :disabled="!S.k"
        :options="opt('Level', 'Half slab', 'Full block')"
      />
      <SelectField name="ks" label="Sides" :disabled="!S.k" :options="sides" />
    </div>
    <SelectField
      name="st"
      label="Stripes"
      :disabled="!S.k"
      :options="opt('Off', 'Every block', 'Every 2 blocks', 'Every 3 blocks', 'Every 4 blocks')"
    />
    <RangeField name="worn" label="Worn edges" unit="%" :disabled="!S.k" :fit="false" />
    <p v-if="model.noSlab.length" class="mute">
      {{ model.noSlab.map(nameOf).join(' and ') }} has no slab in this version, so it goes up a full block.
    </p>
    <hr />
    <h2>Centre line</h2>
    <SegmentedControl
      label="Centre line"
      :options="opt('None', 'Dashed', 'Solid')"
      :model-value="S.ln"
      @update:model-value="change({ ln: $event })"
    />
    <div v-if="S.ln === 1" class="pair">
      <SelectField name="dash" label="Dash" :options="lengths" />
      <SelectField name="gap" label="Gap" :options="lengths" />
    </div>
    <p v-if="S.ln && S.w < 3" class="mute">The line needs a road at least 3 blocks wide.</p>
    <p v-else-if="S.ln && S.w % 2 === 0" class="mute">
      An even width has no middle block, so the line sits half a block to one side.
    </p>
    <hr />
    <RangeField name="base" label="Foundation depth" />
    <button class="btn" type="button" @click="resetAll"><RotateCcw :size="18" />Reset all settings</button>
  </div>
</template>

<style scoped>
hr {
  width: 100%;
  margin: 2px 0;
  border: 0;
  border-top: 1px solid var(--line);
}
.hint {
  color: var(--mute);
}
</style>
