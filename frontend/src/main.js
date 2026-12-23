import { createApp } from 'vue';
import ElementPlus from 'element-plus';
import 'element-plus/dist/index.css';
import App from './App.vue';
import router from './router';
import client from './api/client';
import { session, setUser, clearSession } from './stores/session';
import './styles.css';

// A stored token may be expired or the account may have changed: ask the server
// who we are before the first page renders.
if (session.token) {
  client
    .get('/auth/me')
    .then((res) => setUser(res.data))
    .catch(() => clearSession());
}

createApp(App).use(ElementPlus).use(router).mount('#app');