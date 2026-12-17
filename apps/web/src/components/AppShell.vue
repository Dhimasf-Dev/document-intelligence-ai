<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import UploadDropzone from './UploadDropzone.vue'
import {
  BookOpen,
  ChevronDown,
  Clock3,
  FileText,
  LayoutDashboard,
  LogOut,
  Search,
  Settings2,
  Sparkles,
  UploadCloud,
} from '@lucide/vue'
const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const showUpload = ref(false)
const active = computed(() => (route.path.startsWith('/documents/') ? '/documents' : route.path))
async function signOut() {
  await auth.logout()
  router.push('/login')
}
</script>
<template>
  <div class="app-frame">
    <aside class="sidebar">
      <RouterLink to="/" class="brand"
        ><span class="brand-symbol"><BookOpen :size="17" /></span
        ><span
          >papertrail<span class="brand-ai">AI</span><small>DOCUMENT INTELLIGENCE</small></span
        ></RouterLink
      >
      <button type="button" class="new-document" @click="showUpload = true">
        <UploadCloud :size="16" /> Upload document <span>⌘ U</span>
      </button>
      <div class="side-label">WORKSPACE</div>
      <nav class="primary-nav">
        <RouterLink to="/" :class="{ current: active === '/' }"
          ><LayoutDashboard :size="16" /> Overview</RouterLink
        >
        <RouterLink to="/documents" :class="{ current: active === '/documents' }"
          ><FileText :size="16" /> My documents</RouterLink
        >
        <RouterLink to="/history" :class="{ current: active === '/history' }"
          ><Clock3 :size="16" /> Conversations</RouterLink
        >
      </nav>
      <div class="sidebar-bottom">
        <RouterLink to="/settings" class="settings-link"
          ><Settings2 :size="16" /> Settings</RouterLink
        >
        <button class="account-button" @click="signOut">
          <span class="avatar">{{ auth.user?.name.slice(0, 1).toUpperCase() }}</span><span
            class="account-text"
            ><strong>{{ auth.user?.name }}</strong
            ><small>{{ auth.user?.email }}</small></span
          ><LogOut :size="15" /><ChevronDown :size="14" class="account-chevron" />
        </button>
      </div>
    </aside>
    <main class="main-area">
      <header class="topbar">
        <div class="breadcrumb">
          <span>Workspace</span><span class="crumb-slash">/</span
          ><strong>{{
            route.path.startsWith('/documents/')
              ? 'Document workspace'
              : route.path === '/'
                ? 'Overview'
                : route.path.slice(1).replace(/^./, (c) => c.toUpperCase())
          }}</strong>
        </div>
        <div class="topbar-right">
          <span class="secure-note"><span></span> Your files are private</span>
        </div>
      </header>
      <div class="page-content"><slot /></div>
    </main>
    <nav class="mobile-nav" aria-label="Mobile navigation">
      <RouterLink to="/" :class="{ current: active === '/' }">
        <LayoutDashboard :size="18" /><span>Overview</span>
      </RouterLink>
      <RouterLink to="/documents" :class="{ current: active === '/documents' }">
        <FileText :size="18" /><span>Documents</span>
      </RouterLink>
      <RouterLink to="/history" :class="{ current: active === '/history' }">
        <Clock3 :size="18" /><span>History</span>
      </RouterLink>
      <RouterLink to="/settings" :class="{ current: active === '/settings' }">
        <Settings2 :size="18" /><span>Settings</span>
      </RouterLink>
    </nav>
    <Teleport to="body">
      <div v-if="showUpload" class="upload-backdrop" @click.self="showUpload = false">
        <div class="upload-modal" role="dialog" aria-modal="true">
          <div class="upload-modal-head">
            <h3>Upload PDF or CSV</h3>
            <button type="button" class="upload-close" @click="showUpload = false">×</button>
          </div>
          <UploadDropzone />
        </div>
      </div>
    </Teleport>
  </div>
</template>

<style scoped>
.upload-backdrop {
  position: fixed;
  inset: 0;
  z-index: 60;
  display: grid;
  place-items: center;
  padding: 16px;
  background: rgba(15, 23, 42, 0.45);
  backdrop-filter: blur(2px);
}
.upload-modal {
  width: min(520px, 100%);
  padding: 20px;
  border-radius: 12px;
  background: var(--surface, #fff);
  border: 1px solid var(--border, #e2e8f0);
  box-shadow: 0 18px 40px rgba(15, 23, 42, 0.16);
}
.upload-modal-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 14px;
}
.upload-modal-head h3 {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
}
.upload-close {
  border: 0;
  background: transparent;
  font-size: 20px;
  line-height: 1;
  color: var(--muted, #64748b);
  cursor: pointer;
}
</style>
