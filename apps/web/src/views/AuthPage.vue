<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { BookOpen, Check, Eye, EyeOff, FileText, LockKeyhole, Mail, Sparkles } from '@lucide/vue'
import { useAuthStore } from '../stores/auth'
const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const isRegister = computed(() => route.path === '/register')
const name = ref('')
const email = ref('')
const password = ref('')
const MAX_GUEST_USES = 5
const GUEST_USES_KEY = 'adi_guest_uses'
const visible = ref(false)
const busy = ref(false)
const error = ref('')
const guestUses = ref(Math.max(0, Number(localStorage.getItem(GUEST_USES_KEY)) || 0))
const guestRemaining = computed(() => Math.max(0, MAX_GUEST_USES - guestUses.value))
async function submit() {
  busy.value = true
  error.value = ''
  try {
    if (isRegister.value) await auth.register(name.value, email.value, password.value)
    else await auth.login(email.value, password.value)
    router.push(typeof route.query.redirect === 'string' ? route.query.redirect : '/')
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : 'Something went wrong. Please try again.'
  } finally {
    busy.value = false
  }
}
async function loginGuest() {
  if (guestRemaining.value <= 0 || busy.value) return
  busy.value = true
  error.value = ''
  try {
    await auth.loginAsGuest()
    guestUses.value += 1
    localStorage.setItem(GUEST_USES_KEY, String(guestUses.value))
    router.push(typeof route.query.redirect === 'string' ? route.query.redirect : '/')
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : 'Guest login failed. Please try again.'
  } finally {
    busy.value = false
  }
}
</script>
<template>
  <main class="auth-layout">
    <section class="auth-story">
      <RouterLink to="/login" class="brand auth-brand"
        ><span class="brand-symbol"><BookOpen :size="17" /></span
        ><span
          >papertrail<span class="brand-ai">AI</span><small>DOCUMENT INTELLIGENCE</small></span
        ></RouterLink
      >
      <div class="auth-story-center">
        <div class="auth-kicker"><Sparkles :size="13" /> A calmer way to work with information</div>
        <h1>Your documents.<br /><em>Your knowledge.</em><br />One AI assistant.</h1>
        <p>Make sense of what you read. Get clear answers with sources you can verify.</p>
        <div class="story-proof">
          <span class="proof-icon"><FileText :size="16" /></span>
          <div>
            <strong>Every answer has a source.</strong
            ><small>Go straight from an answer to the page that supports it.</small>
          </div>
          <Check :size="16" class="proof-check" />
        </div>
      </div>
      <div class="auth-story-foot">
        <span>Designed for deep work.</span
        ><span>Privacy comes first <LockKeyhole :size="12" /></span>
      </div>
    </section>
    <section class="auth-form-area">
      <div class="auth-form-wrap">
        <div class="auth-mobile-brand"><BookOpen :size="20" /> papertrail <span>AI</span></div>
        <div class="auth-form-heading">
          <div class="form-kicker">
            {{ isRegister ? 'YOUR OWN PRIVATE KNOWLEDGE SPACE' : 'WELCOME BACK' }}
          </div>
          <h2>{{ isRegister ? 'Create your account' : 'Sign in to your workspace' }}</h2>
          <p>
            {{
              isRegister
                ? 'Start turning your PDFs into answers.'
                : 'Pick up where your reading left off.'
            }}
          </p>
        </div>
        <form class="auth-form" @submit.prevent="submit">
          <label v-if="isRegister" class="field-label"
            >Your name
            <div class="field-control">
              <input
                v-model="name"
                type="text"
                autocomplete="name"
                placeholder="e.g. Alex Morgan"
                required
                maxlength="100"
              /></div></label
          ><label class="field-label"
            >Email address
            <div class="field-control">
              <Mail :size="16" /><input
                v-model="email"
                type="email"
                autocomplete="email"
                placeholder="you@example.com"
                required
              /></div></label
          ><label class="field-label"
            >Password
            <div class="field-control">
              <LockKeyhole :size="16" /><input
                v-model="password"
                :type="visible ? 'text' : 'password'"
                :autocomplete="isRegister ? 'new-password' : 'current-password'"
                :placeholder="isRegister ? 'At least 10 characters' : 'Enter your password'"
                required
                minlength="10"
                maxlength="128"
              /><button
                type="button"
                class="password-toggle"
                :aria-label="visible ? 'Hide password' : 'Show password'"
                @click="visible = !visible"
              >
                <EyeOff v-if="visible" :size="16" /><Eye v-else :size="16" />
              </button></div
          ></label>
          <div v-if="error" role="alert" class="auth-error">{{ error }}</div>
          <button class="primary-button auth-submit" :disabled="busy">
            <span>{{
              busy ? 'Please wait…' : isRegister ? 'Create account' : 'Sign in'
            }}</span><span>→</span>
          </button>
          <button
            type="button"
            class="quiet-button auth-guest"
            :disabled="busy || guestRemaining <= 0"
            @click="loginGuest"
          >
            <span>{{ `Login as a Guest (${guestRemaining} left)` }}</span>
          </button>
        </form>
        <div class="auth-switch">
          {{ isRegister ? 'Already have an account?' : 'New to Papertrail?' }}
          <RouterLink :to="isRegister ? '/login' : '/register'">{{
            isRegister ? 'Sign in' : 'Create an account'
          }}</RouterLink>
        </div>
        <div class="auth-privacy">
          <LockKeyhole :size="13" /> Your PDFs are private to your account. AI features use the
          provider configured by your workspace.
        </div>
      </div>
      <div class="auth-form-foot">
        © 2026 Papertrail <span>Terms of use</span><span>Privacy</span>
      </div>
    </section>
  </main>
</template>
