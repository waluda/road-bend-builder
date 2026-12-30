<script setup>
import { Brush, Building2, Road, Spline } from '@lucide/vue'
import { S, setMode } from '../store.js'

const MODES = [
  { value: 'bend', label: 'Bend', icon: Spline },
  { value: 'paint', label: 'Paint', icon: Brush },
  { value: 'city', label: 'City', icon: Building2 },
  { value: 'highway', label: 'Highway', icon: Road },
]
</script>

<template>
  <nav aria-label="Mode">
    <button
      v-for="m in MODES"
      :key="m.value"
      type="button"
      :aria-pressed="S.mode === m.value"
      @click="setMode(m.value)"
    >
      <component :is="m.icon" :size="22" aria-hidden="true" />{{ m.label }}
    </button>
  </nav>
</template>

<style scoped>
nav {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 14px 8px;
  border-right: 1px solid var(--line);
}
button {
  display: grid;
  justify-items: center;
  gap: 5px;
  padding: 11px 4px 9px;
  border-radius: 12px;
  color: var(--mute);
  font-size: 13px;
  font-weight: 600;
}
button:hover {
  background: var(--fill);
  color: var(--ink);
}
button[aria-pressed='true'] {
  background: var(--accent);
  color: #fff;
}
@media (max-width: 799px) {
  nav {
    flex-direction: row;
    gap: 4px;
    padding: 6px 8px;
    border: 0;
    border-bottom: 1px solid var(--line);
  }
  button {
    flex: 1;
    gap: 3px;
    padding: 7px 4px 6px;
  }
}
</style>
