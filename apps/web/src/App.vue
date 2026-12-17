<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import AppShell from './components/AppShell.vue'
const route = useRoute()
const authenticated = computed(() => route.meta.auth === true)
</script>
<template>
  <AppShell v-if="authenticated"><RouterView /></AppShell><RouterView v-else />
</template>
