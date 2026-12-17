<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { FileUp, ShieldCheck, X } from '@lucide/vue'
import { formatSize } from '../lib/api'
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
  progress.value = 0
  const form = new FormData()
  form.append('file', file)
  try {
    const { authHeaders } = await import('../lib/api')
    const headers = await authHeaders()
    const doc = await new Promise<DocumentItem>((resolve, reject) => {
      const request = new XMLHttpRequest()
      request.open('POST', '/api/documents')
      request.withCredentials = true
      const auth = headers.get('authorization')
      if (auth) request.setRequestHeader('Authorization', auth)
      request.upload.onprogress = (event) => {
        if (event.lengthComputable) progress.value = Math.round((event.loaded / event.total) * 95)
      }
      request.onerror = () =>
        reject(new Error('Network error while uploading. Check your connection and try again.'))
      request.onload = () => {
        const payload = JSON.parse(request.responseText || '{}')
        if (request.status >= 200 && request.status < 300) resolve(payload)
        else
          reject(
            new Error(
              payload.message || payload.error?.message || `Upload failed (${request.status}).`,
            ),
          )
      }
      request.send(form)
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
