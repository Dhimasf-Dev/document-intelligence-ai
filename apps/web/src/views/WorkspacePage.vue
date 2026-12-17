<script setup lang="ts">
import ConfirmModal from '../components/ConfirmModal.vue'
import { computed, onMounted, ref, watch } from 'vue'
import { useQuery } from '@tanstack/vue-query'
import { useRoute, useRouter } from 'vue-router'
import {
  ArrowLeft,
  BookOpen,
  Check,
  ChevronDown,
  Clock3,
  Download,
  FileText,
  LockKeyhole as LockKeyholeIcon,
  Trash2,
  Sparkles,
} from '@lucide/vue'
import { api, formatSize } from '../lib/api'
import { queryClient } from '../query'
import type { ChatMessage, DocumentItem } from '../types'
import PdfViewer from '../components/PdfViewer.vue'
import ChatPanel from '../components/ChatPanel.vue'
const route = useRoute()
const router = useRouter()
const documentId = computed(() => String(route.params.id))
const tab = ref<'chat' | 'summary'>('chat')
const assistantOpen = ref(true)
const page = ref(1)
const conversationId = ref('')
const messages = ref<ChatMessage[]>([])
const summary = ref<any>(null)
const summaryBusy = ref(false)
const summaryError = ref('')
const {
  data: document,
  isLoading,
  error,
} = useQuery({
  queryKey: computed(() => ['document', documentId.value]),
  queryFn: () => api<DocumentItem>(`/documents/${documentId.value}`),
  refetchInterval: (query) =>
    ['PROCESSING', 'QUEUED'].includes(query.state.data?.status || '') ? 2000 : false,
})
async function startConversation() {
  const existingId = typeof route.query.conversation === 'string' ? route.query.conversation : ''
  if (existingId) {
    try {
      const conversation = await api<any>(`/conversations/${existingId}`)
      if (conversation.documentId === documentId.value) {
        conversationId.value = existingId
        messages.value = conversation.messages
        return
      }
    } catch {
      /* Expired or deleted conversation: create a fresh one. */
    }
  }
  if (document.value?.status === 'READY') {
    const conversation = await api<any>(`/documents/${documentId.value}/conversations`, {
      method: 'POST',
      body: JSON.stringify({}),
    })
    conversationId.value = conversation.id
    router.replace({ query: { ...route.query, conversation: conversation.id } })
  }
}
watch(
  () => document.value?.status,
  (status) => {
    if (status === 'READY' && !conversationId.value) void startConversation()
  },
)
onMounted(async () => {
  summary.value = await api<any>(`/documents/${documentId.value}/summary`).catch(() => null)
  await startConversation()
})
async function generateSummary() {
  summaryBusy.value = true
  summaryError.value = ''
  try {
    summary.value = await api<any>(`/documents/${documentId.value}/summary`, {
      method: 'POST',
      body: JSON.stringify({}),
    })
    await queryClient.invalidateQueries({ queryKey: ['summary', documentId.value] })
  } catch (cause) {
    summaryError.value = (cause as Error).message
  } finally {
    summaryBusy.value = false
  }
}
async function retryProcessing() {
  await api(`/documents/${documentId.value}/retry`, { method: 'POST' })
  await queryClient.invalidateQueries({ queryKey: ['document', documentId.value] })
}
const showDeleteModal = ref(false)
const deleting = ref(false)
function deleteDocument() {
  if (!document.value) return
  showDeleteModal.value = true
}
async function confirmDelete() {
  if (!document.value) return
  deleting.value = true
  try {
    await api(`/documents/${documentId.value}`, { method: 'DELETE' })
    showDeleteModal.value = false
    await router.push('/documents')
    await queryClient.refetchQueries({ queryKey: ['documents'] })
  } finally {
    deleting.value = false
  }
}
const statusLabel = computed(() => document.value?.status.toLowerCase() || '')
const { data: sheetPage } = useQuery({
  queryKey: computed(() => ['document-page', documentId.value, page.value]),
  queryFn: () => api<{ content: string }>(`/documents/${documentId.value}/pages/${page.value}`),
  enabled: computed(
    () =>
      document.value?.status === 'READY' &&
      !!document.value?.mimeType &&
      document.value.mimeType !== 'application/pdf',
  ),
})
</script>
<template>
  <div class="workspace-page">
    <ConfirmModal
      :open="showDeleteModal"
      title="Delete document"
      :message="`Delete “${document?.name || ''}”? Its PDF, extracted text, and conversations will be removed.`"
      :loading="deleting"
      @cancel="showDeleteModal = false"
      @confirm="confirmDelete"
    />
    <div class="workspace-header">
      <button class="back-library" @click="router.push('/documents')">
        <ArrowLeft :size="15" /> Library
      </button>
      <div class="workspace-document">
        <span class="workspace-doc-icon"><FileText :size="17" /></span>
        <div>
          <h1>{{ document?.name || 'Loading document…' }}</h1>
          <p>
            <span class="status-pill" :class="statusLabel"
              ><i></i>{{ statusLabel || 'loading' }}</span
            ><span v-if="document?.pageCount">{{ document.pageCount }} pages</span
            ><span v-if="document">{{ formatSize(document.fileSize) }}</span>
          </p>
        </div>
      </div>
      <div class="workspace-actions">
        <button
          v-if="!assistantOpen"
          type="button"
          class="quiet-button"
          @click="assistantOpen = true"
        >
          <Sparkles :size="14" /> Ask AI</button
        ><button
          class="workspace-icon-button"
          title="Delete document"
          aria-label="Delete document"
          @click="deleteDocument"
        >
          <Trash2 :size="15" />
        </button>
      </div>
    </div>
    <div v-if="isLoading" class="workspace-loading">
      <span class="loader-ring"></span> Opening your workspace…
    </div>
    <div v-else-if="error" class="workspace-failed">
      <strong>This document isn’t available.</strong>
      <p>{{ (error as Error).message }}</p>
      <button class="primary-button" @click="router.push('/documents')">Back to library</button>
    </div>
    <template v-else-if="document"
      ><div v-if="document.status === 'FAILED'" class="processing-banner failed">
        <span>!</span>
        <div>
          <strong>We couldn’t process this PDF.</strong
          ><small>{{ document.errorMessage || 'Try another text-based PDF.' }}</small>
        </div>
        <button class="retry-process" @click="retryProcessing">Retry processing</button>
      </div>
      <div v-else-if="document.status !== 'READY'" class="processing-banner">
        <span class="loader-ring"></span>
        <div>
          <strong>Making this document ready…</strong
          ><small
            >Extracting text and preparing page references. You can keep this page open.</small
          >
        </div>
      </div>
      <div v-else class="workspace-split" :class="{ 'assistant-collapsed': !assistantOpen }">
        <section class="reader-column">
          <div class="reader-topline">
            <div>
              <span class="section-kicker">YOUR DOCUMENT</span
              ><span class="reader-ready"><Check :size="12" /> Text ready</span>
            </div>
            <button class="reader-toc" @click="page = 1">
              <BookOpen :size="14" /> Pages <ChevronDown :size="13" />
            </button>
          </div>
          <PdfViewer
            v-if="document.mimeType === 'application/pdf'"
            :document="document"
            :initial-page="Number(route.query.page) || 1"
            @page-change="page = $event"
          />
          <div v-else class="sheet-preview-wrap">
            <div v-if="(document.pageCount || 1) > 1" class="sheet-tabs">
              <button
                v-for="n in document.pageCount || 1"
                :key="n"
                :class="{ active: page === n }"
                @click="page = n"
              >
                Sheet {{ n }}
              </button>
            </div>
            <pre class="sheet-preview">{{ sheetPage?.content || 'Loading sheet...' }}</pre>
          </div>
          <div class="reader-bottom-note">
            <span><Clock3 :size="12" /> Reading page {{ page }} of {{ document.pageCount }}</span
            ><span>Page references open in this viewer</span>
          </div>
        </section>
        <section v-if="assistantOpen" class="assistant-column">
          <div class="assistant-tabs">
            <button :class="{ active: tab === 'chat' }" @click="tab = 'chat'">
              <Sparkles :size="14" /> Ask AI</button
            ><button :class="{ active: tab === 'summary' }" @click="tab = 'summary'">
              <FileText :size="14" /> Summary
              <span v-if="summary" class="summary-ready-dot"></span></button
            ><span class="assistant-tab-spacer"></span
            ><span class="ai-privacy-pill">PRIVATE SESSION</span>
          </div>
          <ChatPanel
            v-if="tab === 'chat' && conversationId"
            :key="conversationId"
            :document-id="document.id"
            :conversation-id="conversationId"
            :initial-messages="messages"
            @close="assistantOpen = false"
            @open-page="
              (target) => {
                page = target
                router.replace({ query: { ...route.query, page: target } })
              }
            "
          />
          <div v-else-if="tab === 'summary'" class="summary-panel">
            <div v-if="summary" class="summary-content">
              <div class="summary-overline"><Sparkles :size="13" /> DOCUMENT BRIEF</div>
              <h2>{{ summary.content.overview || 'Your document at a glance' }}</h2>
              <section>
                <h3>Executive summary</h3>
                <p>{{ summary.content.executiveSummary }}</p>
              </section>
              <section v-if="summary.content.keyPoints?.length">
                <h3>Key takeaways</h3>
                <ul>
                  <li v-for="(point, index) in summary.content.keyPoints" :key="index">
                    {{ point }}
                  </li>
                </ul>
              </section>
              <section v-if="summary.content.topics?.length">
                <h3>Topics & concepts</h3>
                <div class="topic-chips">
                  <span v-for="(topic, index) in summary.content.topics" :key="index">{{
                    topic
                  }}</span>
                </div>
              </section>
              <section v-if="summary.content.importantDetails?.length">
                <h3>Important details</h3>
                <ul>
                  <li v-for="(detail, index) in summary.content.importantDetails" :key="index">
                    {{ detail }}
                  </li>
                </ul>
              </section>
              <section>
                <h3>Conclusion</h3>
                <p>{{ summary.content.conclusion }}</p>
              </section>
              <div class="summary-footer">
                <span><BookOpen :size="13" /> Generated from {{ document.pageCount }} pages</span
                ><button @click="generateSummary">Regenerate</button>
              </div>
            </div>
            <div v-else class="summary-empty">
              <span><Sparkles :size="20" /></span>
              <div class="section-kicker">A CLEARER PICTURE</div>
              <h2>Make this document make sense.</h2>
              <p>
                Get an overview, key takeaways, important details, and a conclusion—all grounded in
                the pages you uploaded.
              </p>
              <button class="primary-button" :disabled="summaryBusy" @click="generateSummary">
                <Sparkles :size="15" />
                {{ summaryBusy ? 'Creating your summary…' : 'Generate summary' }}</button
              ><small v-if="summaryError" class="summary-error">{{ summaryError }}</small
              ><small>Usually takes a few seconds</small>
            </div>
          </div>
          <div v-else class="chat-loading">
            <span class="loader-ring"></span>
            <p>Opening a private conversation…</p>
          </div>
        </section>
      </div></template
    >
    <footer class="workspace-foot">
      <span><LockKeyholeIcon /> Only you can access this document</span
      ><span>AI generated · Verify details in source pages</span>
    </footer>
  </div>
</template>

<style scoped>
.workspace-split.assistant-collapsed {
  grid-template-columns: 1fr;
}
</style>
