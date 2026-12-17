<script setup lang="ts">
import ConfirmModal from '../components/ConfirmModal.vue'
import { computed, ref } from 'vue'
import { useQuery } from '@tanstack/vue-query'
import { FilePlus2, Search, SlidersHorizontal } from '@lucide/vue'
import { useRouter } from 'vue-router'
import { api } from '../lib/api'
import { queryClient } from '../query'
import type { DocumentItem } from '../types'
import DocumentCard from '../components/DocumentCard.vue'
import UploadDropzone from '../components/UploadDropzone.vue'
const router = useRouter()
const search = ref('')
const showUpload = ref(false)
const showFilter = ref(false)
const statusFilter = ref('all')
const queryKey = computed(() => ['documents', search.value])
const { data, isLoading, error } = useQuery({
  queryKey,
  queryFn: () =>
    api<DocumentItem[]>(
      `/documents${search.value ? `?q=${encodeURIComponent(search.value)}` : ''}`,
    ),
  refetchInterval: (query) =>
    query.state.data?.some((doc) => ['PROCESSING', 'QUEUED', 'UPLOADING'].includes(doc.status))
      ? 2000
      : false,
})
const docs = computed(() => data.value || [])
const visibleDocs = computed(() =>
  docs.value.filter((doc) => {
    if (statusFilter.value === 'all') return true
    if (statusFilter.value === 'processing')
      return ['PROCESSING', 'QUEUED', 'UPLOADING'].includes(doc.status)
    return doc.status.toLowerCase() === statusFilter.value
  }),
)
const filters = ['all', 'ready', 'processing', 'failed']
function setStatusFilter(status: string) {
  statusFilter.value = status
  showFilter.value = false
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
  <div class="library-page">
    <ConfirmModal
      :open="!!pendingDelete"
      title="Delete document"
      :message="`Delete “${pendingDelete?.name || ''}”? This also removes its extracted text and conversations.`"
      :loading="deleting"
      @cancel="pendingDelete = null"
      @confirm="confirmDelete"
    />
    <div class="page-intro">
      <div>
        <h1>Your library</h1>
        <p>Every document, ready to be read, searched, and understood.</p>
      </div>
      <button class="primary-button" @click="showUpload = true">
        <FilePlus2 :size="16" /> Add document
      </button>
    </div>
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
    <div class="library-toolbar">
      <div class="library-count">
        <strong>{{ docs.length }}</strong> {{ docs.length === 1 ? 'document' : 'documents' }}
      </div>
      <label class="search-field"
        ><Search :size="15" /><input v-model="search" placeholder="Search your documents" /><kbd
          >⌘ K</kbd
        ></label
      >
      <div class="filter-wrap">
        <button class="filter-button" :aria-expanded="showFilter" @click="showFilter = !showFilter">
          <SlidersHorizontal :size="15" /> Filter
        </button>
        <div v-if="showFilter" class="filter-menu">
          <button
            v-for="item in filters"
            :key="item"
            :class="{ selected: statusFilter === item }"
            @click="setStatusFilter(item)"
          >
            {{ item === 'all' ? 'All documents' : item[0].toUpperCase() + item.slice(1) }}
          </button>
        </div>
      </div>
    </div>
    <div v-if="isLoading" class="cards-grid">
      <div v-for="n in 6" :key="n" class="skeleton-card"></div>
    </div>
    <div v-else-if="error" class="inline-error">
      Couldn’t load your documents.
      <button @click="queryClient.invalidateQueries({ queryKey: ['documents'] })">Try again</button>
    </div>
    <div v-else-if="visibleDocs.length" class="cards-grid">
      <DocumentCard
        v-for="doc in visibleDocs"
        :key="doc.id"
        :document="doc"
        @open="router.push(`/documents/${doc.id}`)"
        @remove="remove(doc)"
      />
    </div>
    <div v-else class="empty-library library-empty">
      <div class="empty-library-mark"><FilePlus2 :size="22" /></div>
      <div>
        <strong>{{
          search || statusFilter !== 'all' ? 'No matching documents' : 'No documents yet'
        }}</strong>
        <p>
          {{
            search || statusFilter !== 'all'
              ? 'Adjust your search or status filter.'
              : 'Click "Add document" above to upload a PDF and start asking questions.'
          }}
        </p>
      </div>
    </div>
    <div class="library-note">
      <span class="privacy-mark">✳</span
      ><span
        >Your documents are private to your account. AI features send relevant text to the provider
        configured by your workspace.</span
      >
    </div>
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
