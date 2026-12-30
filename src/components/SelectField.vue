<script setup>
import { S, change, look } from '../store.js'

const props = defineProps({ name: String, label: String, options: Array, disabled: Boolean, quiet: Boolean })
const set = (e) => {
  const value = props.options[e.target.selectedIndex].value
  props.quiet ? look({ [props.name]: value }) : change({ [props.name]: value })
}
</script>

<template>
  <label class="field">
    {{ label }}
    <select class="input" :id="name" :value="S[name]" :disabled="disabled" @change="set">
      <option v-for="o in options" :key="o.value" :value="o.value">{{ o.label }}</option>
    </select>
  </label>
</template>
