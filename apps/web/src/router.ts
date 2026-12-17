import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from './stores/auth'
import AuthPage from './views/AuthPage.vue'

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/login', component: AuthPage, meta: { guest: true } },
    { path: '/register', component: AuthPage, meta: { guest: true } },
    { path: '/', component: () => import('./views/DashboardPage.vue'), meta: { auth: true } },
    {
      path: '/documents',
      component: () => import('./views/DocumentsPage.vue'),
      meta: { auth: true },
    },
    {
      path: '/documents/:id',
      component: () => import('./views/WorkspacePage.vue'),
      meta: { auth: true },
    },
    { path: '/history', component: () => import('./views/HistoryPage.vue'), meta: { auth: true } },
    {
      path: '/settings',
      component: () => import('./views/SettingsPage.vue'),
      meta: { auth: true },
    },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
})
router.beforeEach(async (to) => {
  const auth = useAuthStore()
  await auth.initialize()
  if (to.meta.auth && !auth.user) return { path: '/login', query: { redirect: to.fullPath } }
  if (to.meta.guest && auth.user) return '/'
})
