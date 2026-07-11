import { createApp } from 'vue'
import { createPinia } from 'pinia'
import Antd from 'ant-design-vue'
import 'ant-design-vue/dist/reset.css'
import App from './App.vue'
import router from './router/index.js'

const app = createApp(App)
const pinia = createPinia()
app.use(pinia)

import { useConfigStore } from './stores/config.js'
useConfigStore().loadConfig()

app.use(router)
app.use(Antd)
app.mount('#app')