<script setup>
defineProps({ name: String, image: String, active: Boolean, square: Boolean })
</script>

<template>
  <button type="button" class="preset" :aria-pressed="active">
    <img :src="image" alt="" :class="{ square }" /><span>{{ name }}</span>
  </button>
</template>

<style scoped>
.preset {
  display: grid;
  gap: 6px;
  padding: 0 0 4px;
  text-align: left;
  font-size: 13px;
  font-weight: 600;
  align-content: start;
}
img {
  display: block;
  width: 100%;
  aspect-ratio: 26 / 15;
  object-fit: cover;
  background: var(--ground);
  border-radius: 10px;
  image-rendering: pixelated;
}
img.square {
  aspect-ratio: 1;
}
.preset:hover img {
  filter: brightness(1.06);
}
.preset[aria-pressed='true'] img {
  outline: 3px solid var(--accent);
  outline-offset: 2px;
}
.preset[aria-pressed='true'] {
  color: var(--accent-ink);
}
</style>
