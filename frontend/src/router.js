import { createRouter, createWebHistory } from 'vue-router';
import { session, isAdmin } from './stores/session';
import MainLayout from './layouts/MainLayout.vue';

// Login and register are outside the layout. All other pages need a login.
const routes = [
  { path: '/login', component: () => import('./views/LoginView.vue'), meta: { guest: true } },
  { path: '/register', component: () => import('./views/RegisterView.vue'), meta: { guest: true } },
  {
    path: '/',
    component: MainLayout,
    children: [
      { path: '', redirect: '/requests' },
      { path: 'requests', name: 'requests', component: () => import('./views/RequestListView.vue') },
      { path: 'requests/new', name: 'request-new', component: () => import('./views/RequestFormView.vue') },
      { path: 'requests/:id', name: 'request-detail', component: () => import('./views/RequestDetailView.vue') },
      { path: 'requests/:id/edit', name: 'request-edit', component: () => import('./views/RequestFormView.vue') },
      { path: 'admin/dashboard', name: 'dashboard', component: () => import('./views/DashboardView.vue'), meta: { admin: true } },
      { path: 'admin/rooms', name: 'rooms', component: () => import('./views/RoomsCategoriesView.vue'), meta: { admin: true } },
      { path: 'admin/users', name: 'users', component: () => import('./views/UsersView.vue'), meta: { admin: true } },
    ],
  },
  // Unknown URLs go to the request list.
  { path: '/:pathMatch(.*)*', redirect: '/requests' },
];

const router = createRouter({ history: createWebHistory(), routes });

// Guests go to login, and students cannot open admin pages.
router.beforeEach((to) => {
  if (!to.meta.guest && !session.token) return '/login';
  if (to.meta.guest && session.token) return '/requests';
  if (to.meta.admin && !isAdmin.value) return '/requests';
  return true;
});

export default router;