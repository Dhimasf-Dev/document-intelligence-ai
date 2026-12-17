import { Injectable } from '@nestjs/common'
import { createClient, SupabaseClient } from '@supabase/supabase-js'

@Injectable()
export class SupabaseService {
  readonly authClient: SupabaseClient
  readonly admin: SupabaseClient
  private readonly url: string
  private readonly anonKey: string

  constructor() {
    const url = process.env.SUPABASE_URL
    const anonKey = process.env.SUPABASE_ANON_KEY
    const secretKey = process.env.SUPABASE_SECRET_KEY
    if (!url || !anonKey || !secretKey) {
      throw new Error('Set SUPABASE_URL, SUPABASE_ANON_KEY, and SUPABASE_SECRET_KEY.')
    }
    this.url = url
    this.anonKey = anonKey
    this.authClient = this.createAuthClient()
    this.admin = createClient(url, secretKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    })
  }

  createAuthClient() {
    return createClient(this.url, this.anonKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    })
  }
}
