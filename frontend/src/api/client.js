import axios from 'axios';
import { ElMessage } from 'element-plus';
import { session, clearSession } from '../stores/session';

// One axios instance for the whole app. The Vite proxy forwards /api to Express.
export const client = axios.create({ baseURL: '/api' });

// Every request carries the JWT, so routes behind requireAuth accept it.
client.interceptors.request.use((config) => {
  if (session.token) config.headers.Authorization = `Bearer ${session.token}`;
  return config;
});

// One place that turns server errors into a toast, so pages never double-report.
client.interceptors.response.use(
  (response) => response,
  async (error) => {
    const status = error.response?.status;
    const message = error.response?.data?.error || 'Cannot reach the server';
    const url = error.config?.url || '';
    // A 401 from login/register is just "wrong credentials", not an expired session.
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