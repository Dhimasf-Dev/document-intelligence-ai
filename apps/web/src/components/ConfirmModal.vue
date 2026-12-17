<script setup lang="ts">
defineProps<{
  open: boolean
  title: string
  message: string
  confirmLabel?: string
  loading?: boolean
}>()

const emit = defineEmits<{
  confirm: []
  cancel: []
}>()
</script>

<template>
  <Teleport to="body">
    <div v-if="open" class="confirm-backdrop" @click.self="!loading && emit('cancel')">
      <div class="confirm-modal" role="dialog" aria-modal="true">
        <h3>{{ title }}</h3>
        <p>{{ message }}</p>
        <div class="confirm-actions">
          <button type="button" class="btn-ghost" :disabled="loading" @click="emit('cancel')">
            Cancel
          </button>
          <button type="button" class="btn-danger" :disabled="loading" @click="emit('confirm')">
            {{ loading ? 'Deleting...' : confirmLabel || 'Delete' }}
          </button>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.confirm-backdrop {
  position: fixed;
  inset: 0;
  z-index: 60;
  display: grid;
  place-items: center;
  padding: 16px;
  background: rgba(15, 23, 42, 0.45);
  backdrop-filter: blur(2px);
}
.confirm-modal {
  width: min(400px, 100%);
  padding: 20px;
  border-radius: 12px;
  background: var(--surface, #fff);
  border: 1px solid var(--border, #e2e8f0);
  box-shadow: 0 18px 40px rgba(15, 23, 42, 0.16);
}
.confirm-modal h3 {
  margin: 0 0 8px;
  font-size: 16px;
  font-weight: 600;
}
.confirm-modal p {
  margin: 0 0 18px;
  font-size: 14px;
  line-height: 1.5;
  color: var(--muted, #64748b);
}
.confirm-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}
.btn-ghost,
.btn-danger {
  padding: 8px 14px;
  border-radius: 8px;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
}
.btn-ghost {
  border: 1px solid var(--border, #e2e8f0);
  background: transparent;
  color: inherit;
}
.btn-danger {
  border: 1px solid #dc2626;
  background: #dc2626;
  color: #fff;
}
.btn-ghost:disabled,
.btn-danger:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}
</style>
