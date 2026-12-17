<script setup lang="ts">
import ConfirmModal from '../components/ConfirmModal.vue'
import { computed, ref } from 'vue'
import { useQuery } from '@tanstack/vue-query'
import { ArrowUpRight, BookOpenCheck, FileText, Plus, Sparkles } from '@lucide/vue'
import { useAuthStore } from '../stores/auth'
import { api } from '../lib/api'
import type { DocumentItem } from '../types'
import DocumentCard from '../components/DocumentCard.vue'
import UploadDropzone from '../components/UploadDropzone.vue'
import { queryClient } from '../query'
import { useRouter } from 'vue-router'
const auth = useAuthStore()
const router = useRouter()
const { data, isLoading, error } = useQuery({
  queryKey: ['documents'],
  queryFn: () => api<DocumentItem[]>('/documents'),
  refetchInterval: (query) =>
    query.state.data?.some((doc) => ['PROCESSING', 'QUEUED', 'UPLOADING'].includes(doc.status))
      ? 2000
      : false,
})
const docs = computed(() => data.value || [])
const readyCount = computed(() => docs.value.filter((doc) => doc.status === 'READY').length)
const greeting = computed(() => {
  const hour = new Date().getHours()
  if (hour < 12) return 'Good morning'
  if (hour < 18) return 'Good afternoon'
  return 'Good evening'
})
const processingCount = computed(
  () =>
    docs.value.filter((doc) => ['PROCESSING', 'QUEUED', 'UPLOADING'].includes(doc.status)).length,
)
const showUpload = ref(false)
const targetFormat = ref<'pdf' | 'txt' | 'md' | 'csv'>('pdf')
const converting = ref(false)
const convertError = ref('')
async function convertFile(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return
  converting.value = true
  convertError.value = ''
  try {
    const { authHeaders } = await import('../lib/api')
    const form = new FormData()
    form.append('file', file)
    const res = await fetch(`/api/convert/${targetFormat.value}`, {
      method: 'POST',
      headers: await authHeaders(),
      credentials: 'include',
      body: form,
    })
    if (!res.ok) {
      const payload = await res.json().catch(() => null)
      throw new Error(payload?.message || payload?.error?.message || 'Conversion failed.')
    }
    const blob = await res.blob()
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${file.name.replace(/\.[^.]+$/, '')}.${targetFormat.value}`
    a.click()
    URL.revokeObjectURL(url)
  } catch (err) {
    convertError.value = (err as Error).message
  } finally {
    converting.value = false
  }
}
const pendingDelete = ref<DocumentItem | null>(null)
const deleting = ref(false)
function remove(doc: DocumentItem) {
  pendingDelete.value = doc
}
async function confirmDelete() {
  if (!pendingDelete.value) return
  deleting.value = true
  try {
    await api(`/documents/${pendingDelete.value.id}`, { method: 'DELETE' })
    await queryClient.refetchQueries({ queryKey: ['documents'] })
    pendingDelete.value = null
  } finally {
    deleting.value = false
  }
}
</script>
<template>
  <div class="dashboard-page">
    <ConfirmModal
      :open="!!pendingDelete"
      title="Delete document"
      :message="`Delete “${pendingDelete?.name || ''}”? Its PDF, extracted text, and conversations will be removed.`"
      :loading="deleting"
      @cancel="pendingDelete = null"
      @confirm="confirmDelete"
    />
    <section class="welcome-row">
      <div>
        <h1>{{ greeting }}, {{ auth.user?.name.split(' ')[0] }}<span class="wave">✳</span></h1>
      </div>
      <button class="primary-button" @click="showUpload = true">
        <Sparkles :size="15" /> Analyze with AI
      </button>
    </section>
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
    <section class="welcome-banner">
      <div class="banner-orbit orbit-one"></div>
      <div class="banner-orbit orbit-two"></div>
      <div class="banner-copy">
        <span class="banner-kicker"
          ><Sparkles :size="13" /> YOUR KNOWLEDGE, READY WHEN YOU ARE</span
        >
        <h2>Read less. Understand more.</h2>
        <p>
          Upload a PDF and ask anything. Every answer comes with page references you can verify.
        </p>
      </div>
      <div class="banner-illustration">
        <div class="illustration-doc">
          <span class="illus-badge"><Sparkles :size="14" /></span><i></i><i></i><i></i>
          <div class="illus-highlight"></div>
          <div class="illus-page">12</div>
        </div>
        <div class="floating-answer">
          <span><Sparkles :size="12" /></span><i></i><i></i><i class="short"></i
          ><small>source · p. 12</small>
        </div>
      </div>
    </section>
    <section class="metrics-grid">
      <div class="metric-card">
        <span class="metric-icon blue"><FileText :size="17" /></span>
        <div>
          <small>IN YOUR LIBRARY</small
          ><strong>{{ docs.length.toString().padStart(2, '0') }} <span>documents</span></strong>
        </div>
        <span class="metric-note">All files</span>
      </div>
      <div class="metric-card">
        <span class="metric-icon green"><BookOpenCheck :size="17" /></span>
        <div>
          <small>READY TO EXPLORE</small
          ><strong>{{ readyCount.toString().padStart(2, '0') }} <span>processed</span></strong>
        </div>
        <span class="metric-status"><i></i> Ready</span>
      </div>
      <div class="metric-card">
        <span class="metric-icon amber"><Sparkles :size="17" /></span>
        <div>
          <small>IN THE WORKS</small
          ><strong
            >{{ processingCount.toString().padStart(2, '0') }} <span>processing</span></strong
          >
        </div>
        <span class="metric-note">Usually under a minute</span>
      </div>
    </section>
    <section class="convert-card">
      <div class="convert-info">
        <span class="convert-badge"><Sparkles :size="16" /></span>
        <div>
          <strong>Document Converter</strong>
          <p>Convert PDF, Word, Excel, CSV, Markdown, or text into your chosen format.</p>
          <p v-if="convertError" class="convert-error">{{ convertError }}</p>
        </div>
      </div>
      <div class="convert-controls">
        <div class="format-pills" role="group" aria-label="Target format">
          <button
            v-for="fmt in ['pdf', 'txt', 'md', 'csv'] as const"
            :key="fmt"
            type="button"
            class="format-pill"
            :class="{ active: targetFormat === fmt }"
            @click="targetFormat = fmt"
          >
            {{ fmt.toUpperCase() }}
          </button>
        </div>
        <label class="primary-button convert-btn" :class="{ disabled: converting }">
          {{ converting ? 'Converting...' : `Convert to ${targetFormat.toUpperCase()}` }}
          <input
            type="file"
            hidden
            :disabled="converting"
            accept=".pdf,.docx,.xlsx,.xls,.csv,.txt,.md"
            @change="convertFile"
          />
        </label>
      </div>
    </section>
    <section class="section-heading">
      <div>
        <h2>Recent documents</h2>
      </div>
      <RouterLink to="/documents" class="text-link">Browse library <span>→</span></RouterLink>
    </section>
    <div v-if="isLoading" class="cards-grid">
      <div v-for="n in 3" :key="n" class="skeleton-card"></div>
    </div>
    <div v-else-if="error" class="inline-error">
      Couldn’t load your library.
      <button @click="queryClient.invalidateQueries({ queryKey: ['documents'] })">Try again</button>
    </div>
    <div v-else-if="docs.length" class="cards-grid">
      <DocumentCard
        v-for="doc in docs.slice(0, 3)"
        :key="doc.id"
        :document="doc"
        @open="router.push(`/documents/${doc.id}`)"
        @remove="remove(doc)"
      />
    </div>
    <section v-else class="empty-library">
      <div class="empty-library-mark"><FileText :size="22" /></div>
      <div>
        <strong>Your library is a blank page.</strong>
        <p>Start with the PDF you’ve been meaning to read.</p>
      </div>
    </section>
    <footer class="page-foot">
      <span>Made for the curious.</span
      ><span><i></i> Private by default · Your files stay yours</span>
    </footer>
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
.convert-card {
  margin-top: 20px;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 18px 20px;
  border-radius: 7px;
  border: 1px solid #e9ecee;
  background: #fff;
}
.convert-info {
  display: flex;
  align-items: center;
  gap: 12px;
}
.convert-badge {
  width: 38px;
  height: 38px;
  flex: none;
  display: grid;
  place-items: center;
  border-radius: 10px;
  background: #f0f1ff;
  color: #5b67d8;
}
.convert-controls {
  display: flex;
  align-items: center;
  gap: 10px;
}
.format-pills {
  display: inline-flex;
  padding: 3px;
  border-radius: 8px;
  background: var(--bg, #f8fafc);
  border: 1px solid var(--border, #e2e8f0);
}
.format-pill {
  border: 0;
  background: transparent;
  padding: 5px 10px;
  border-radius: 6px;
  font-size: 12px;
  font-weight: 600;
  color: var(--muted, #64748b);
  cursor: pointer;
}
.format-pill.active {
  background: var(--surface, #fff);
  color: var(--text, #0f172a);
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.08);
}
.convert-card strong {
  font-size: 14px;
}
.convert-card p {
  margin: 4px 0 0;
  font-size: 12px;
  color: var(--muted, #64748b);
}
.convert-error {
  color: #dc2626 !important;
}
.convert-btn {
  cursor: pointer;
  white-space: nowrap;
}
.convert-btn.disabled {
  opacity: 0.6;
  pointer-events: none;
}
</style>
