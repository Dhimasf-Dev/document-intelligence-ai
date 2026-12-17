<script setup lang="ts">
import ConfirmModal from '../components/ConfirmModal.vue'
import { useQuery } from '@tanstack/vue-query'
import { ArrowUpRight, Clock3, MessageSquareText, Search, Trash2 } from '@lucide/vue'
import { ref, computed } from 'vue'
import { api, formatDate } from '../lib/api'
import { queryClient } from '../query'
import { useRouter } from 'vue-router'
interface ConversationRow {
  id: string
  title: string
  updatedAt: string
  document: { id: string; name: string }
  messages: { content: string; role: string }[]
}
const router = useRouter()
const search = ref('')
const { data, isLoading, error } = useQuery({
  queryKey: ['conversations'],
  queryFn: () => api<ConversationRow[]>('/conversations'),
})
const filtered = computed(() =>
  (data.value || []).filter((row) =>
    `${row.title} ${row.document.name}`.toLowerCase().includes(search.value.toLowerCase()),
  ),
)
const pendingDelete = ref<ConversationRow | null>(null)
const deleting = ref(false)
function removeConversation(conversation: ConversationRow) {
  pendingDelete.value = conversation
}
async function confirmDelete() {
  if (!pendingDelete.value) return
  deleting.value = true
  try {
    await api(`/conversations/${pendingDelete.value.id}`, { method: 'DELETE' })
    await queryClient.refetchQueries({ queryKey: ['conversations'] })
    pendingDelete.value = null
  } finally {
    deleting.value = false
  }
}
</script>
<template>
  <div class="history-page">
    <ConfirmModal
      :open="!!pendingDelete"
      title="Delete conversation"
      :message="`Delete the conversation “${pendingDelete?.title || ''}”?`"
      :loading="deleting"
      @cancel="pendingDelete = null"
      @confirm="confirmDelete"
    />
    <div class="page-intro">
      <div>
        <div class="eyebrow"><span class="eyebrow-dot"></span> YOUR THINKING, PICKED UP AGAIN</div>
        <h1>Conversations</h1>
        <p>Thoughtful answers, grounded in the documents you’ve read.</p>
      </div>
    </div>
    <div class="history-toolbar">
      <span class="history-count"
        ><strong>{{ data?.length || 0 }}</strong> conversations</span
      ><label class="search-field"
        ><Search :size="15" /><input v-model="search" placeholder="Search conversations"
      /></label>
    </div>
    <div v-if="isLoading" class="history-loading">
      <span class="loader-ring" /> Gathering your conversations…
    </div>
    <div v-else-if="error" class="inline-error">Couldn’t load conversation history.</div>
    <div v-else-if="filtered.length" class="conversation-list">
      <div
        v-for="conversation in filtered"
        :key="conversation.id"
        class="conversation-row"
        role="link"
        tabindex="0"
        @click="
          router.push({
            path: `/documents/${conversation.document.id}`,
            query: { conversation: conversation.id },
          })
        "
        @keydown.enter="
          router.push({
            path: `/documents/${conversation.document.id}`,
            query: { conversation: conversation.id },
          })
        "
      >
        <span class="conversation-icon"><MessageSquareText :size="17" /></span
        ><span class="conversation-main"
          ><strong>{{ conversation.title }}</strong
          ><small
            ><span>{{ conversation.document.name }}</span
            ><i></i>{{ formatDate(conversation.updatedAt) }}</small
          >
          <p>
            {{ conversation.messages?.[0]?.content || 'Open this conversation to continue.' }}
          </p></span
        ><span class="conversation-open"><ArrowUpRight :size="16" /></span
        ><button
          class="conversation-delete"
          :aria-label="`Delete ${conversation.title}`"
          @click.stop="removeConversation(conversation)"
        >
          <Trash2 :size="14" />
        </button>
      </div>
    </div>
    <div v-else class="empty-library history-empty">
      <div class="empty-library-mark"><Clock3 :size="22" /></div>
      <div>
        <strong>{{ search ? 'No conversations found' : 'No conversations yet' }}</strong>
        <p>
          {{
            search
              ? 'Try another search.'
              : 'Open any ready document in My documents and ask your first question.'
          }}
        </p>
      </div>
    </div>
    <div class="history-footnote">
      Answers stay connected to their source document, so it’s easy to check the details again.
    </div>
  </div>
</template>
