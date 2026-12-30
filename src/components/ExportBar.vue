<script setup>
import { Download } from '@lucide/vue'
import { S, look, save, ui } from '../store.js'
import { FORMATS, download } from '../export.js'
import SegmentedControl from './SegmentedControl.vue'
</script>

<template>
  <footer>
    <SegmentedControl
      label="File type"
      :options="FORMATS"
      :model-value="S.fmt"
      @update:model-value="look({ fmt: $event })"
    />
    <label class="field"
      >File name<input
        id="filename"
        v-model="S.nm"
        class="input"
        type="text"
        maxlength="60"
        spellcheck="false"
        @input="save"
    /></label>
    <button class="btn primary wide" type="button" @click="download">
      <Download :size="18" />Download .{{ S.fmt }}
    </button>
    <p v-if="ui.message" class="mute" role="status">{{ ui.message }}</p>
  </footer>
</template>

<style scoped>
footer {
  display: grid;
  gap: 12px;
  padding: 16px 20px;
  border-top: 1px solid var(--line);
  background: var(--surface);
}
footer .field {
  font-size: 13px;
}
footer .input {
  font-size: 15px;
}
footer :deep(.seg button) {
  padding: 0 6px;
  font-size: 14px;
}
footer .btn {
  min-height: 44px;
}
</style>
