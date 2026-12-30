import { createApp } from 'vue'
import '@fontsource-variable/figtree/wght.css'
import './style.css'
import App from './App.vue'
import { start } from './store.js'

createApp(App).mount('#app')
start()
