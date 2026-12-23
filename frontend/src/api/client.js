import axios from 'axios';
import { ElMessage } from 'element-plus';
import { session, clearSession } from '../stores/session';

// One axios instance for the whole app.
export const client = axios.create({ baseURL: '/api' });

// Add the login token to every request.
client.interceptors.request.use((config) => {
  if (session.token) config.headers.Authorization = `Bearer ${session.token}`;
  return config;
});

// Show every server error as a message here, so the pages can leave their catch blocks empty.
client.interceptors.response.use(
  (response) => response,
  async (error) => {
    const status = error.response?.status;
    const message = error.response?.data?.error || 'Cannot reach the server';
    const url = error.config?.url || '';
    // A 401 from login means a wrong password, not an expired session.
    if (status === 401 && !url.startsWith('/auth/')) {
      clearSession();
      const { default: router } = await import('../router');
      if (router.currentRoute.value.path !== '/login') {
        ElMessage.error('Your session expired, please log in again');
        router.push('/login');
      }
      return Promise.reject(error);
    }
    ElMessage.error(message);
    return Promise.reject(error);
  }
);

export default client;