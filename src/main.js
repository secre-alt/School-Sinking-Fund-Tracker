import { createApp } from 'vue'
import App from './App.vue'
import { showFieldErrors } from './validation'
import { watchForUpdates } from './updates'
import { checkWhatsNew } from './whatsNew'

import '@fontsource/ibm-plex-sans/400.css'
import '@fontsource/ibm-plex-sans/500.css'
import '@fontsource/ibm-plex-sans/600.css'
import '@fontsource/source-serif-4/latin-600.css'
import './assets/main.css'

showFieldErrors()
checkWhatsNew()
createApp(App).mount('#app')
watchForUpdates()
