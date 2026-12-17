<script setup lang="ts">
import { FileText, Sparkles, Trash2 } from '@lucide/vue'
import { formatDate, formatSize } from '../lib/api'
import type { DocumentItem } from '../types'
defineProps<{ document: DocumentItem }>()
const emit = defineEmits<{ open: []; remove: [] }>()
</script>
<template>
  <article class="document-card" @click="emit('open')">
    <div class="doc-card-top">
      <span class="pdf-icon"><FileText :size="19" /></span
      ><button class="icon-button" aria-label="Delete document" @click.stop="emit('remove')">
        <Trash2 :size="15" />
      </button>
    </div>
    <h3>{{ document.name }}</h3>
    <p>
      {{ formatSize(document.fileSize) }} <i></i>
      {{ document.pageCount ? `${document.pageCount} pages` : 'Page count pending' }}
    </p>
    <div class="document-card-bottom">
      <span class="status-pill" :class="document.status.toLowerCase()"
        ><i></i>{{ document.status.toLowerCase() }}</span
      ><span class="document-date">{{ formatDate(document.createdAt) }}</span>
    </div>
    <div class="doc-hover"><Sparkles :size="14" /> Open document <span>↗</span></div>
  </article>
</template>
