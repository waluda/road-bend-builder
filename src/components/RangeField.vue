<script setup>
import { computed, ref } from 'vue'
import { LIMITS, S, change, clamp } from '../store.js'

const props = defineProps({
  name: String,
  label: String,
  unit: { type: String, default: '' },
  disabled: Boolean,
  fit: { type: Boolean, default: undefined },
})
const min = LIMITS[props.name][0]
const max = LIMITS[props.name][1]
const typing = ref(null)
const fill = computed(() => ((S[props.name] - min) / (max - min)) * 100 + '%')
const set = (v) =>
  change(
    { [props.name]: clamp(props.name, v) },
    { key: props.name, ...(props.fit === undefined ? {} : { fit: props.fit }) },
  )
const type = (e) => {
  typing.value = e.target.value
  if (e.target.value !== '') set(e.target.value)
}
</script>

<template>
  <div class="range" :class="{ off: disabled }">
    <label :for="name">{{ label }}</label>
    <span class="num">
      <input
        :id="name"
        type="number"
        :min="min"
        :max="max"
        :disabled="disabled"
        :value="typing ?? S[name]"
        @input="type"
        @blur="typing = null"
      /><small v-if="unit">{{ unit }}</small>
    </span>
    <input
      type="range"
      :min="min"
      :max="max"
      :disabled="disabled"
      :value="S[name]"
      :aria-label="label + ' slider'"
      :style="{ '--fill-to': fill }"
      @input="set($event.target.value)"
    />
  </div>
</template>

<style scoped>
.range {
  display: grid;
  grid-template-columns: 1fr auto;
  align-items: center;
  row-gap: 4px;
}
.off {
  opacity: 0.45;
}
label {
  font-weight: 550;
}
.num {
  display: flex;
  align-items: center;
  gap: 2px;
}
input[type='number'] {
  width: 52px;
  height: 30px;
  border: 0;
  border-radius: 7px;
  background: transparent;
  text-align: right;
  padding: 0 6px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  appearance: textfield;
}
input[type='number']:hover,
input[type='number']:focus {
  background: var(--fill);
}
input::-webkit-inner-spin-button {
  display: none;
}
input[type='range'] {
  grid-column: 1 / -1;
  appearance: none;
  width: 100%;
  height: 24px;
  margin: 0;
  background: transparent;
  cursor: pointer;
}
input[type='range']::-webkit-slider-runnable-track {
  height: 4px;
  border-radius: 4px;
  background: linear-gradient(var(--accent) 0 0) 0 / var(--fill-to) 100% no-repeat var(--line);
}
input[type='range']::-moz-range-track {
  height: 4px;
  border-radius: 4px;
  background: var(--line);
}
input[type='range']::-moz-range-progress {
  height: 4px;
  border-radius: 4px;
  background: var(--accent);
}
input[type='range']::-webkit-slider-thumb {
  appearance: none;
  width: 18px;
  height: 18px;
  margin-top: -7px;
  border-radius: 50%;
  background: #fff;
  border: 2px solid var(--accent);
  box-shadow: 0 1px 3px #0003;
}
input[type='range']::-moz-range-thumb {
  width: 14px;
  height: 14px;
  border-radius: 50%;
  background: #fff;
  border: 2px solid var(--accent);
}
@media (pointer: coarse) {
  input[type='range'] {
    height: 36px;
  }
  input[type='number'] {
    height: 40px;
    font-size: 16px;
  }
}
</style>
