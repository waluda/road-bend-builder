<script setup>
import { S, change, setShape } from '../store.js'
import SegmentedControl from './SegmentedControl.vue'

const SHAPES = ['Straight', 'Curve', 'S-bend'].map((label, value) => ({ label, value }))
</script>

<template>
  <section>
    <h2>Piece</h2>
    <SegmentedControl
      label="Highway shape"
      :options="SHAPES"
      :model-value="S.hs"
      @update:model-value="setShape"
    />
    <label class="exits" :class="{ off: S.hs === 1 }">
      <span>Exits and entries</span>
      <input
        id="exits"
        type="checkbox"
        role="switch"
        :checked="S.ramps > 0 && S.hs !== 1"
        :disabled="S.hs === 1"
        @change="change({ ramps: $event.target.checked ? 3 : 0 })"
      />
    </label>
    <p class="mute">
      {{
        S.hs === 1
          ? 'Curves have no exits. Use a straight or an S-bend for those.'
          : 'Pieces with the same look join end to end.'
      }}
    </p>
  </section>
</template>

<style scoped>
section {
  display: grid;
  gap: 12px;
}
.exits {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-weight: 550;
  cursor: pointer;
}
.exits.off {
  opacity: 0.5;
  cursor: default;
}
input {
  appearance: none;
  width: 44px;
  height: 26px;
  margin: 0;
  padding: 3px;
  border-radius: 13px;
  background: light-dark(#c3c8d1, #4a505b);
  cursor: inherit;
  transition: background 0.12s;
}
input::before {
  content: '';
  display: block;
  width: 20px;
  height: 20px;
  border-radius: 50%;
  background: #fff;
  transition: translate 0.12s;
}
input:checked {
  background: var(--accent);
}
input:checked::before {
  translate: 18px 0;
}
</style>
