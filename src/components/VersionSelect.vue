<script setup>
import { S, setVersion, versions } from '../store.js'
</script>

<template>
  <select
    id="version"
    class="input"
    :value="S.ver"
    @change="setVersion(versions[$event.target.selectedIndex].value)"
  >
    <option v-for="v in versions" :key="v.value" :value="v.value">{{ v.label }}</option>
  </select>
</template>
