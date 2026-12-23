import { createRouter, createWebHistory } from 'vue-router';
import { session, isAdmin } from './stores/session';
import MainLayout from './layouts/MainLayout.vue';

// Guest pages are outside the layout; everything else sits inside it and needs a token.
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
  // Unknown URLs fall back to the request list.
  { path: '/:pathMatch(.*)*', redirect: '/requests' },
];

const router = createRouter({ history: createWebHistory(), routes });

// Route guards: no token -> login; already logged in -> away from guest pages;
// admin-only pages -> back to the list for students.
router.beforeEach((to) => {
  if (!to.meta.guest && !session.token) return '/login';
  if (to.meta.guest && session.token) return '/requests';
  if (to.meta.admin && !isAdmin.value) return '/requests';
  return true;
});

export default router;