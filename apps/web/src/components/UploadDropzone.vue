<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { FileUp, ShieldCheck, X } from '@lucide/vue'
import { api, formatSize } from '../lib/api'
import { supabase } from '../lib/supabase'
import { queryClient } from '../query'
import type { DocumentItem } from '../types'
const router = useRouter()
const dragging = ref(false)
const uploading = ref(false)
const progress = ref(0)
const error = ref('')
const emit = defineEmits<{ uploaded: [document: DocumentItem] }>()
async function upload(file?: File) {
  if (!file) return
  error.value = ''
  const lower = file.name.toLowerCase()
  const isPdf = lower.endsWith('.pdf') && file.type === 'application/pdf'
  const isCsv =
    lower.endsWith('.csv') &&
    (!file.type || file.type === 'text/csv' || file.type === 'application/vnd.ms-excel')
  if (!isPdf && !isCsv) {
    error.value = 'Only PDF and CSV files are supported.'
    return
  }
  if (file.size > 20 * 1024 * 1024) {
    error.value = 'This file is larger than the 20 MB upload limit.'
    return
  }
  uploading.value = true
  progress.value = 10
  try {
    const { storageKey, token, bucket, mimeType } = await api<{
      storageKey: string
      token: string
      bucket: string
      mimeType: string
    }>('/documents/upload-url', {
      method: 'POST',
      body: JSON.stringify({ filename: file.name, size: file.size }),
    })
    progress.value = 35
    const { error: uploadError } = await supabase.storage
      .from(bucket)
      .uploadToSignedUrl(storageKey, token, file, { contentType: mimeType })
    if (uploadError) throw new Error(uploadError.message)
    progress.value = 85
    const doc = await api<DocumentItem>('/documents', {
      method: 'POST',
      body: JSON.stringify({ storageKey, filename: file.name, fileSize: file.size }),
    })
    progress.value = 100
    await queryClient.invalidateQueries({ queryKey: ['documents'] })
    emit('uploaded', doc)
    setTimeout(() => router.push(`/documents/${doc.id}`), 350)
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : 'Upload failed. Please try again.'
  } finally {
    uploading.value = false
  }
}
function onDrop(event: DragEvent) {
  dragging.value = false
  void upload(event.dataTransfer?.files[0])
}
</script>
<template>
  <div
    class="dropzone"
    :class="{ dragging, busy: uploading }"
    @dragover.prevent="dragging = true"
    @dragleave.prevent="dragging = false"
    @drop.prevent="onDrop"
  >
    <div class="upload-symbol"><FileUp :size="21" /></div>
    <div class="drop-copy">
      <strong>{{
        uploading
          ? 'Uploading your document…'
          : dragging
            ? 'Drop to add your document'
            : 'Bring your documents to life'
      }}</strong><span>{{
        uploading
          ? `${progress}% uploaded`
          : 'Drop a PDF or CSV file here, or choose from your device'
      }}</span>
    </div>
    <label v-if="!uploading" class="upload-action"
      >Choose file<input
        type="file"
        accept=".pdf,.csv,application/pdf,text/csv"
        @change="
          upload(($event.target as HTMLInputElement).files?.[0])
          ;($event.target as HTMLInputElement).value = ''
        "
    /></label>
    <div v-else class="upload-progress"><i :style="{ width: `${progress}%` }"></i></div>
    <div class="upload-foot">
      <ShieldCheck :size="13" /> Private workspace · PDF & CSV only · Up to 20 MB
    </div>
    <div v-if="error" class="upload-error">
      <span>{{ error }}</span><button @click="error = ''"><X :size="13" /></button>
    </div>
  </div>
</template>
