<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  Check,
  Copy,
  LoaderCircle,
  MessageSquareText,
  PanelRightClose,
  Sparkles,
  Square,
  ThumbsDown,
  ThumbsUp,
} from '@lucide/vue'
import { api } from '../lib/api'
import type { ChatMessage, Source } from '../types'
const props = defineProps<{
  documentId: string
  conversationId: string
  initialMessages?: ChatMessage[]
}>()
const emit = defineEmits<{ openPage: [page: number]; close: [] }>()
const router = useRouter()
const messages = ref<ChatMessage[]>(props.initialMessages || [])
const draft = ref('')
const busy = ref(false)
const error = ref('')
const streamController = ref<AbortController | null>(null)
const scrollArea = ref<HTMLElement | null>(null)
const suggestions = [
  'What is this document about?',
  'Summarize the main takeaways',
  'What should I pay attention to?',
]
const canSend = computed(() => draft.value.trim().length > 0 && !busy.value)
async function scrollToBottom() {
  await nextTick()
  if (scrollArea.value) scrollArea.value.scrollTop = scrollArea.value.scrollHeight
}
async function send(value = draft.value) {
  const question = value.trim()
  if (!question || busy.value) return
  error.value = ''
  draft.value = ''
  busy.value = true
  messages.value.push({
    id: crypto.randomUUID(),
    role: 'USER',
    content: question,
    status: 'COMPLETE',
  })
  const answer: ChatMessage = {
    id: crypto.randomUUID(),
    role: 'ASSISTANT',
    content: '',
    status: 'STREAMING',
    sources: [],
  }
  messages.value.push(answer)
  await scrollToBottom()
  const controller = new AbortController()
  streamController.value = controller
  try {
    const { authHeaders } = await import('../lib/api')
    const response = await fetch(`/api/conversations/${props.conversationId}/messages/stream`, {
      method: 'POST',
      credentials: 'include',
      headers: await authHeaders({ 'content-type': 'application/json' }),
      body: JSON.stringify({ message: question }),
      signal: controller.signal,
    })
    if (!response.ok || !response.body) {
      const payload = await response.json().catch(() => null)
      throw new Error(payload?.message || 'Could not start the response stream.')
    }
    const reader = response.body.getReader()
    const decoder = new TextDecoder()
    let buffer = ''
    while (true) {
      const { value, done } = await reader.read()
      if (done) break
      buffer += decoder.decode(value, { stream: true })
      const blocks = buffer.split(/\r?\n\r?\n/)
      buffer = blocks.pop() || ''
      for (const block of blocks) {
        const event = block
          .split(/\r?\n/)
          .find((line) => line.startsWith('event: '))
          ?.slice(7)
        const dataLine = block
          .split(/\r?\n/)
          .find((line) => line.startsWith('data: '))
          ?.slice(6)
        if (!event || !dataLine) continue
        let payload: any
        try {
          payload = JSON.parse(dataLine)
        } catch {
          continue
        }
        if (event === 'source') answer.sources!.push(payload as Source)
        if (event === 'token') answer.content += payload.text || ''
        if (event === 'error') {
          error.value = payload.message || 'The response was interrupted.'
          answer.status = 'FAILED'
        }
        if (event === 'message_complete') {
          answer.id = payload.messageId
          answer.status = 'COMPLETE'
        }
        await scrollToBottom()
      }
    }
    if (answer.status === 'STREAMING') answer.status = 'COMPLETE'
  } catch (cause) {
    if ((cause as Error).name === 'AbortError') answer.status = 'INTERRUPTED'
    else {
      answer.status = 'FAILED'
      error.value = (cause as Error).message
    }
  } finally {
    busy.value = false
    streamController.value = null
  }
}
function stop() {
  streamController.value?.abort()
}
async function copy(text: string) {
  await navigator.clipboard.writeText(text)
}
function vote(kind: string) {
  error.value = `Thanks for the ${kind} feedback. Feedback controls are ready to connect to your workspace.`
  setTimeout(() => (error.value = ''), 3500)
}
watch(
  () => props.conversationId,
  () => {
    messages.value = props.initialMessages || []
  },
)
watch(
  () => props.initialMessages,
  (value) => {
    if (value) messages.value = value
  },
  { deep: true },
)
</script>
<template>
  <section class="assistant-panel">
    <header class="assistant-heading">
      <span class="assistant-mark"><Sparkles :size="15" /></span>
      <div>
        <strong>Ask Papertrail</strong><small><i></i> GROUNDED IN THIS DOCUMENT</small>
      </div>
      <button type="button" class="assistant-close" title="Close assistant" @click="emit('close')">
        <PanelRightClose :size="15" />
      </button>
    </header>
    <div ref="scrollArea" class="chat-scroll">
      <div v-if="!messages.length" class="chat-welcome">
        <div class="chat-welcome-orbit">
          <span><Sparkles :size="20" /></span><i></i><i></i>
        </div>
        <span class="chat-kicker">A NEW WAY TO READ</span>
        <h2>What’s on your mind?</h2>
        <p>
          Ask a question about this document. I’ll find the relevant pages and show you exactly
          where each answer comes from.
        </p>
        <div class="suggestion-list">
          <button v-for="(question, index) in suggestions" :key="question" @click="send(question)">
            <span>{{ ['✳', '↗', '◷'][index] }}</span>{{ question }}<ArrowUp :size="13" />
          </button>
        </div>
        <div class="chat-grounding-note">
          <BookOpen :size="13" /> Answers are grounded in this PDF, with page references.
        </div>
      </div>
      <div v-else class="message-list">
        <article
          v-for="message in messages"
          :key="message.id"
          class="chat-message"
          :class="message.role.toLowerCase()"
        >
          <div v-if="message.role === 'ASSISTANT'" class="message-avatar">
            <Sparkles :size="13" />
          </div>
          <div class="message-body">
            <div class="message-author">
              {{ message.role === 'USER' ? 'You' : 'Papertrail'
              }}<span v-if="message.status === 'STREAMING'" class="live-writing"
                ><i></i> writing</span
              ><span v-if="message.status === 'INTERRUPTED'" class="interrupted-label"
                >Stopped</span
              >
            </div>
            <div v-if="message.role === 'USER'" class="user-bubble">{{ message.content }}</div>
            <div v-else class="answer-markdown">{{ message.content }}</div>
            <div v-if="message.status === 'STREAMING' && !message.content" class="typing-dots">
              <i></i><i></i><i></i>
            </div>
            <div v-if="message.sources?.length" class="source-list">
              <span class="source-label">SOURCES</span
              ><button
                v-for="(source, index) in message.sources"
                :key="source.chunkId"
                class="source-card"
                @click="emit('openPage', source.page)"
              >
                <span class="source-number">{{ String(index + 1).padStart(2, '0') }}</span><span
                  class="source-text"
                  ><strong>Page {{ source.page }}</strong
                  ><small
                    >“{{ source.excerpt.slice(0, 104)
                    }}{{ source.excerpt.length > 104 ? '…' : '' }}”</small
                  ></span
                ><span class="source-open">↗</span>
              </button>
            </div>
            <div
              v-if="
                message.role === 'ASSISTANT' && message.status !== 'STREAMING' && message.content
              "
              class="message-actions"
            >
              <button title="Copy answer" @click="copy(message.content)">
                <Copy :size="13" /> Copy</button
              ><i></i
              ><button title="Helpful" @click="vote('helpful')"><ThumbsUp :size="13" /></button
              ><button title="Not helpful" @click="vote('not helpful')">
                <ThumbsDown :size="13" /></button
              ><button
                v-if="message.status === 'FAILED'"
                @click="send(messages[messages.indexOf(message) - 1]?.content || '')"
              >
                Retry
              </button>
            </div>
          </div>
        </article>
      </div>
    </div>
    <div class="chat-error" v-if="error">{{ error }}</div>
    <div class="composer-wrap">
      <div class="composer-box">
        <textarea
          v-model="draft"
          rows="2"
          placeholder="Ask anything about this document…"
          :disabled="busy"
          @keydown.enter.exact.prevent="send()"
        ></textarea>
        <div class="composer-footer">
          <span><Sparkles :size="12" /> Answers based on your PDF</span
          ><button v-if="busy" class="composer-send stop" aria-label="Stop response" @click="stop">
            <Square :size="12" fill="currentColor" /></button
          ><button
            v-else
            class="composer-send"
            :disabled="!canSend"
            aria-label="Send message"
            @click="send()"
          >
            <ArrowUp :size="16" />
          </button>
        </div>
      </div>
      <div class="composer-disclaimer">
        AI can make mistakes. Check important details against the source.
      </div>
    </div>
  </section>
</template>
