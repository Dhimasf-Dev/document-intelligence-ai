<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { ChevronLeft, ChevronRight, Download, Minus, Plus, Search } from '@lucide/vue'
import { downloadDocumentFile } from '../lib/api'
import type { DocumentItem } from '../types'
const props = defineProps<{ document: DocumentItem; initialPage?: number }>()
const page = ref(props.initialPage || 1)
const pageCount = ref(props.document.pageCount || 0)
const zoom = ref(1)
const canvas = ref<HTMLCanvasElement | null>(null)
const loading = ref(true)
const error = ref('')
const searchText = ref('')
const searchStatus = ref('')
const matchingPages = ref<number[]>([])
let lastSearch = ''
const emit = defineEmits<{ pageChange: [page: number] }>()
let pdf: any
let renderTask: any
let generation = 0
async function render() {
  if (!pdf || !canvas.value) return
  const run = ++generation
  loading.value = true
  error.value = ''
  try {
    renderTask?.cancel()
    const pdfPage = await pdf.getPage(Math.min(Math.max(1, page.value), pageCount.value))
    const viewport = pdfPage.getViewport({
      scale: zoom.value * Math.min(1.6, window.devicePixelRatio || 1),
    })
    const target = canvas.value
    const context = target.getContext('2d')
    if (!context) throw new Error('Canvas is unavailable.')
    target.width = Math.floor(viewport.width)
    target.height = Math.floor(viewport.height)
    target.style.width = `${Math.floor(viewport.width / Math.min(1.6, window.devicePixelRatio || 1))}px`
    target.style.height = `${Math.floor(viewport.height / Math.min(1.6, window.devicePixelRatio || 1))}px`
    renderTask = pdfPage.render({ canvasContext: context, viewport })
    await renderTask.promise
    if (run === generation) loading.value = false
  } catch (cause) {
    if ((cause as Error).name !== 'RenderingCancelledException') {
      error.value = (cause as Error).message
      loading.value = false
    }
  }
}
function setPage(value: number) {
  page.value = Math.max(1, Math.min(pageCount.value, value))
  emit('pageChange', page.value)
}
async function searchPdf() {
  const term = searchText.value.trim().toLocaleLowerCase()
  if (!pdf || !term) return
  const isNewSearch = term !== lastSearch
  if (isNewSearch) {
    matchingPages.value = []
    lastSearch = term
    searchStatus.value = 'Searching…'
    for (let number = 1; number <= pageCount.value; number++) {
      const content = await (await pdf.getPage(number)).getTextContent()
      const text = content.items
        .filter((item: any) => 'str' in item)
        .map((item: any) => item.str)
        .join(' ')
        .toLocaleLowerCase()
      if (text.includes(term)) matchingPages.value.push(number)
    }
  }
  if (!matchingPages.value.length) {
    searchStatus.value = 'No matches'
    return
  }
  const nextIndex = matchingPages.value.findIndex((number) =>
    isNewSearch ? number >= page.value : number > page.value,
  )
  const index = nextIndex >= 0 ? nextIndex : 0
  setPage(matchingPages.value[index])
  searchStatus.value = `${index + 1} / ${matchingPages.value.length}`
}
function onKeyboard(event: KeyboardEvent) {
  const target = event.target as HTMLElement
  if (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return
  if (event.key === 'ArrowLeft' && page.value > 1) setPage(page.value - 1)
  if (event.key === 'ArrowRight' && page.value < pageCount.value) setPage(page.value + 1)
}
onMounted(async () => {
  document.addEventListener('keydown', onKeyboard)
  try {
    const pdfjs = await import('pdfjs-dist')
    pdfjs.GlobalWorkerOptions.workerSrc = new URL(
      'pdfjs-dist/build/pdf.worker.min.mjs',
      import.meta.url,
    ).toString()
    const { authHeaders } = await import('../lib/api')
    const response = await fetch(`/api/documents/${props.document.id}/file`, {
      headers: await authHeaders(),
      credentials: 'include',
    })
    if (!response.ok) throw new Error('Could not open this PDF.')
    pdf = await pdfjs.getDocument({ data: new Uint8Array(await response.arrayBuffer()) }).promise
    pageCount.value = pdf.numPages
    setPage(Math.min(page.value, pageCount.value))
    await render()
  } catch (cause) {
    error.value = (cause as Error).message
    loading.value = false
  }
})
watch(
  () => props.initialPage,
  (value) => {
    if (value && value !== page.value) setPage(value)
  },
)
watch([page, zoom], () => {
  emit('pageChange', page.value)
  void render()
})
onBeforeUnmount(() => {
  generation++
  document.removeEventListener('keydown', onKeyboard)
  renderTask?.cancel()
  void pdf?.destroy?.()
})
</script>
<template>
  <section class="pdf-reader">
    <div class="pdf-toolbar">
      <div class="pdf-file-tag">
        <span class="pdf-toolbar-icon">PDF</span><span>{{ document.originalFilename }}</span>
      </div>
      <label class="pdf-find"
        ><Search :size="13" /><input
          v-model="searchText"
          aria-label="Search PDF text"
          placeholder="Find in PDF"
          @keydown.enter.prevent="searchPdf"
        /><span v-if="searchStatus">{{ searchStatus }}</span></label
      >
      <div class="pdf-controls">
        <button aria-label="Previous page" :disabled="page <= 1" @click="setPage(page - 1)">
          <ChevronLeft :size="16" /></button
        ><label
          ><input
            v-model.number="page"
            type="number"
            min="1"
            :max="pageCount"
            @change="setPage(page)"
          /><span>of {{ pageCount || '—' }}</span></label
        ><button aria-label="Next page" :disabled="page >= pageCount" @click="setPage(page + 1)">
          <ChevronRight :size="16" /></button
        ><span class="pdf-control-divider"></span
        ><button
          aria-label="Zoom out"
          :disabled="zoom <= 0.65"
          @click="zoom = Math.max(0.65, zoom - 0.1)"
        >
          <Minus :size="15" /></button
        ><span class="zoom-label">{{ Math.round(zoom * 100) }}%</span
        ><button
          aria-label="Zoom in"
          :disabled="zoom >= 1.6"
          @click="zoom = Math.min(1.6, zoom + 0.1)"
        >
          <Plus :size="15" /></button
        ><span class="pdf-control-divider"></span
        ><button
          type="button"
          title="Download PDF"
          @click="downloadDocumentFile(document.id, document.originalFilename)"
        >
          <Download :size="15" />
        </button>
      </div>
    </div>
    <div class="pdf-stage">
      <div class="pdf-paper" :class="{ 'is-loading': loading }">
        <canvas ref="canvas"></canvas>
        <div v-if="loading && !error" class="pdf-loading">
          <span class="loader-ring"></span><strong>Preparing page {{ page }}…</strong>
        </div>
        <div v-if="error" class="pdf-load-error">{{ error }}</div>
      </div>
    </div>
    <div class="pdf-stage-foot">
      <span>Page {{ page }} of {{ pageCount || '—' }}</span
      ><span>Use <kbd>←</kbd> <kbd>→</kbd> to navigate pages</span>
    </div>
  </section>
</template>
