<script setup>
import { Code } from '@lucide/vue'
import { S, ui } from './store.js'
import BlockPicker from './components/BlockPicker.vue'
import BlocksPanel from './components/BlocksPanel.vue'
import ExportBar from './components/ExportBar.vue'
import HighwayPanel from './components/HighwayPanel.vue'
import MaterialsPanel from './components/MaterialsPanel.vue'
import ModeRail from './components/ModeRail.vue'
import PresetsPanel from './components/PresetsPanel.vue'
import RoadStage from './components/RoadStage.vue'
import SegmentedControl from './components/SegmentedControl.vue'
import SetupPanel from './components/SetupPanel.vue'
import ShapePanel from './components/ShapePanel.vue'
import VersionSelect from './components/VersionSelect.vue'

const repo = __REPO_URL__
const contact = __CONTACT_EMAIL__
const tabs = [
  { value: 'presets', label: 'Presets' },
  { value: 'shape', label: 'Shape' },
  { value: 'blocks', label: 'Blocks' },
  { value: 'materials', label: 'Materials' },
]
</script>

<template>
  <main :class="{ setup: ui.setup !== 'done' }">
    <ModeRail />
    <RoadStage class="preview" :class="S.mode" />
    <aside>
      <header>
        <h1>Road bend builder</h1>
        <a v-if="repo" :href="repo" target="_blank" rel="noopener"
          ><Code :size="16" aria-hidden="true" />Source</a
        >
        <p class="notice">
          Not an official Minecraft product. Not approved by or associated with Mojang or Microsoft.
        </p>
        <label v-if="ui.setup === 'done'" class="version">Minecraft <VersionSelect /></label>
        <SegmentedControl
          v-if="ui.setup === 'done'"
          v-model="ui.tab"
          class="tabs"
          label="Settings"
          :options="tabs"
        />
      </header>
      <div class="body">
        <SetupPanel v-if="ui.setup === 'ask'" />
        <template v-else-if="ui.setup === 'done'">
          <PresetsPanel v-if="ui.tab === 'presets'" />
          <HighwayPanel v-else-if="ui.tab === 'shape' && S.mode === 'highway'" />
          <ShapePanel v-else-if="ui.tab === 'shape'" />
          <BlocksPanel v-else-if="ui.tab === 'blocks'" />
          <MaterialsPanel v-else />
        </template>
        <p class="legal">
          Made by
          <a href="https://github.com/waluda/road-bend-builder" target="_blank" rel="noopener">waluda</a>.
          <template v-if="contact"
            >Contact: <a :href="'mailto:' + contact">{{ contact }}</a></template
          >
        </p>
      </div>
      <ExportBar v-if="ui.setup === 'done'" />
    </aside>
    <BlockPicker />
  </main>
</template>

<style scoped>
main {
  display: grid;
  grid-template-columns: 88px minmax(0, 1fr) clamp(320px, 30vw, 380px);
  height: 100%;
}
aside {
  display: flex;
  flex-direction: column;
  min-height: 0;
  border-left: 1px solid var(--line);
}
header {
  display: grid;
  grid-template-columns: 1fr auto;
  align-items: center;
  gap: 14px;
  padding: 18px 20px 12px;
}
h1 {
  font-size: 20px;
  font-weight: 700;
  letter-spacing: -0.01em;
}
a {
  display: flex;
  align-items: center;
  gap: 6px;
  color: var(--mute);
  font-weight: 600;
  text-decoration: none;
}
a:hover {
  color: var(--ink);
}
.tabs {
  grid-column: 1 / -1;
}
.tabs :deep(button) {
  padding: 0 6px;
}
.notice {
  grid-column: 1 / -1;
  font-size: 12px;
  line-height: 1.35;
  font-weight: 600;
  text-transform: uppercase;
}
.version {
  grid-column: 1 / -1;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  font-weight: 550;
}
.version :deep(select) {
  width: 130px;
}
.body {
  flex: 1;
  overflow-y: auto;
  padding: 10px 20px 20px;
}
.legal a {
  display: inline;
  text-decoration: underline;
}
.legal {
  margin-top: 28px;
  font-size: 13px;
  color: var(--mute);
}
@media (max-width: 799px) {
  main {
    display: flex;
    flex-direction: column;
    height: auto;
  }
  .setup .preview {
    order: 1;
  }
  .preview {
    height: 58vh;
    min-height: 380px;
  }
  .preview.paint {
    height: 72vh;
    min-height: 440px;
  }
  aside {
    border: 0;
  }
  .body {
    overflow: visible;
  }
}
</style>
