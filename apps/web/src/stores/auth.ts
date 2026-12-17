import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { User as SupabaseUser } from '@supabase/supabase-js'
import { api } from '../lib/api'
import { supabase } from '../lib/supabase'
import type { User } from '../types'

function mapUser(sbUser: SupabaseUser | null): User | null {
  if (!sbUser) return null
  return {
    id: sbUser.id,
    email: sbUser.email || '',
    name: String(sbUser.user_metadata?.full_name || sbUser.email?.split('@')[0] || 'User'),
  }
}

export const useAuthStore = defineStore('auth', () => {
  const user = ref<User | null>(null)
  const initialized = ref(false)
  let pending: Promise<void> | undefined

  async function initialize() {
    if (initialized.value) return
    pending ||= supabase.auth
      .getSession()
      .then(({ data }) => {
        user.value = mapUser(data.session?.user ?? null)
      })
      .finally(() => {
        initialized.value = true
      })
    supabase.auth.onAuthStateChange((_event, session) => {
      user.value = mapUser(session?.user ?? null)
    })
    await pending
  }

  async function login(email: string, password: string) {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) throw new Error(error.message)
    user.value = mapUser(data.user)
    initialized.value = true
  }

  async function register(name: string, email: string, password: string) {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: name } },
    })
    if (error) throw new Error(error.message)
    user.value = mapUser(data.user)
    initialized.value = true
  }

  async function loginAsGuest() {
    const data = await api<{ access_token: string; refresh_token: string }>('/auth/guest', {
      method: 'POST',
    })
    const { data: sessionData, error } = await supabase.auth.setSession({
      access_token: data.access_token,
      refresh_token: data.refresh_token,
    })
    if (error) throw new Error(error.message)
    user.value = mapUser(sessionData.user)
    initialized.value = true
  }

  async function logout() {
    await supabase.auth.signOut()
    user.value = null
  }

  return { user, initialized, initialize, login, register, loginAsGuest, logout }
})
