<script setup>
import { computed } from 'vue'
import { RotateCcw } from '@lucide/vue'
import { LENGTHS, S, change, resetAll } from '../store.js'
import { crossSection, lengthOf } from '../lib/highway.js'
import RangeField from './RangeField.vue'
import SegmentedControl from './SegmentedControl.vue'
import SelectField from './SelectField.vue'

const opt = (...labels) => labels.map((label, value) => ({ label, value }))
const lengths = LENGTHS.map((value) => ({ value, label: value === 1 ? '1 block' : `${value} blocks` }))
const width = computed(() => crossSection(S).width)
const longer = computed(() => S.hs !== 1 && lengthOf(S) > S.hlen)
</script>

<template>
  <div class="stack">
    <SegmentedControl
      label="Highway shape"
      :options="opt('Straight', 'Curve', 'S-bend')"
      :model-value="S.hs"
      @update:model-value="change({ hs: $event })"
    />
    <template v-if="S.hs === 1">
      <RangeField name="r" label="Inner radius" />
      <RangeField name="a" label="Angle" unit="°" />
      <RangeField name="lead" label="Straight at each end" />
    </template>
    <template v-else>
      <RangeField name="hlen" label="Length" />
      <RangeField v-if="S.hs === 2" name="hshift" label="Moves sideways by" />
    </template>
    <p v-if="longer" class="mute">Made {{ lengthOf(S) }} blocks long, so that everything fits.</p>
    <div class="pair">
      <SelectField name="head" label="Starts going" :options="opt('North', 'East', 'South', 'West')" />
      <SelectField v-if="S.hs === 1" name="side" label="Turns" :options="opt('Left', 'Right')" />
      <SelectField v-else name="side" label="Traffic drives on the" :options="opt('Right', 'Left')" />
    </div>
    <hr />
    <h2>Lanes</h2>
    <SegmentedControl
      label="Directions"
      :options="opt('Both directions', 'One way')"
      :model-value="S.one"
      @update:model-value="change({ one: $event })"
    />
    <RangeField name="lanes" :label="S.one ? 'Lanes' : 'Lanes in each direction'" />
    <RangeField name="lw" label="Lane width" />
    <div class="pair">
      <SelectField name="dash" label="Dash" :options="lengths" />
      <SelectField name="gap" label="Gap" :options="lengths" />
    </div>
    <p class="mute">The whole highway is {{ width }} blocks wide.</p>
    <hr />
    <h2>Sides and middle</h2>
    <RangeField name="shd" label="Shoulder width" />
    <SelectField name="wall" label="Outside barriers" :options="opt('Off', 'On')" />
    <template v-if="!S.one">
      <RangeField name="med" label="Central strip width" />
      <SelectField name="mb" label="Central barrier" :disabled="!S.med" :options="opt('Off', 'On')" />
      <p v-if="!S.med" class="mute">Without a strip, a double line separates the directions.</p>
    </template>
    <hr />
    <h2>Ramps</h2>
    <SelectField
      name="ramps"
      label="In each direction"
      :disabled="S.hs === 1"
      :options="opt('None', 'Exit', 'Entry', 'Exit and entry')"
    />
    <p v-if="S.hs === 1" class="mute">Ramps work on straight highways and S-bends.</p>
    <hr />
    <h2>Height</h2>
    <RangeField name="elev" label="Raised above the ground" />
    <RangeField name="pgap" label="Distance between pillars" :disabled="!S.elev" />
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
</style>
