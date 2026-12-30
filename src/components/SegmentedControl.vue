<script setup>
defineProps({ modelValue: [String, Number], options: Array, label: String, iconOnly: Boolean })
defineEmits(['update:modelValue'])
</script>

<template>
  <div class="seg" role="group" :aria-label="label">
    <button
      v-for="o in options"
      :key="o.value"
      type="button"
      :aria-pressed="o.value === modelValue"
      :title="o.title"
      :aria-label="iconOnly ? o.label : undefined"
      @click="$emit('update:modelValue', o.value)"
    >
      <component :is="o.icon" v-if="o.icon" :size="18" aria-hidden="true" />
      <span v-if="!iconOnly">{{ o.label }}</span>
    </button>
  </div>
</template>

<style scoped>
.seg {
  display: flex;
  gap: 2px;
  padding: 3px;
  border-radius: 12px;
  background: var(--fill);
}
button {
  flex: 1 1 auto;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-height: 36px;
  padding: 0 10px;
  border-radius: 9px;
  color: var(--mute);
  font-weight: 600;
  white-space: nowrap;
}
button:hover {
  color: var(--ink);
}
button[aria-pressed='true'] {
  background: light-dark(#fff, #3a3f48);
  color: var(--ink);
  box-shadow: 0 1px 3px #0002;
}
@media (pointer: coarse) {
  button {
    min-height: 42px;
  }
}
</style>
