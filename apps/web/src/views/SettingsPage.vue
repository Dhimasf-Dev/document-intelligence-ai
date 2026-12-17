<script setup lang="ts">
import { LockKeyhole, Mail, ShieldCheck, UserRound } from '@lucide/vue'
import { useAuthStore } from '../stores/auth'
const auth = useAuthStore()
</script>
<template>
  <div class="settings-page">
    <div class="page-intro">
      <div>
        <div class="eyebrow"><span class="eyebrow-dot"></span> YOUR ACCOUNT, YOUR RULES</div>
        <h1>Settings</h1>
        <p>Manage your profile and understand how your documents are handled.</p>
      </div>
    </div>
    <section class="settings-card">
      <div class="settings-card-head">
        <span><UserRound :size="16" /></span>
        <div>
          <h2>Profile</h2>
          <p>Your account information</p>
        </div>
      </div>
      <div class="settings-row">
        <div>
          <small>NAME</small><strong>{{ auth.user?.name }}</strong>
        </div>
        <div>
          <small>EMAIL ADDRESS</small><strong>{{ auth.user?.email }}</strong>
        </div>
        <span class="verified-tag"><ShieldCheck :size="13" /> Verified</span>
      </div>
    </section>
    <section class="settings-card privacy-settings">
      <div class="settings-card-head">
        <span><LockKeyhole :size="16" /></span>
        <div>
          <h2>Privacy & security</h2>
          <p>Designed to keep your reading private</p>
        </div>
      </div>
      <div class="privacy-item">
        <span><LockKeyhole :size="15" /></span>
        <div>
          <strong>Private by default</strong>
          <p>
            Only your account can access your PDFs, extracted text, conversations, and citations.
          </p>
        </div>
        <span class="privacy-state">ON</span>
      </div>
      <div class="privacy-item">
        <span><ShieldCheck :size="15" /></span>
        <div>
          <strong>Your documents stay yours</strong>
          <p>
            Chat and summaries send relevant document text to the server provider configured by your
            workspace. Review that provider’s data retention policy before use.
          </p>
        </div>
        <span class="privacy-state">ON</span>
      </div>
      <div class="privacy-item">
        <span><Mail :size="15" /></span>
        <div>
          <strong>Authentication</strong>
          <p>
            Sign-in is handled by Supabase Auth. Your session is stored in HTTP-only cookies by the
            API.
          </p>
        </div>
        <span class="privacy-state">ON</span>
      </div>
    </section>
    <div class="settings-note">
      <span>✳</span>
      <p>Questions about your account? Contact your workspace administrator.</p>
    </div>
  </div>
</template>
