import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common'
import { SupabaseService } from './supabase.service'

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private readonly supabase: SupabaseService) {}
  async canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest()
    const response = context.switchToHttp().getResponse()
    const authHeader = request.headers.authorization
    const bearerToken =
      typeof authHeader === 'string' && authHeader.startsWith('Bearer ')
        ? authHeader.slice('Bearer '.length).trim()
        : undefined
    const token =
      bearerToken ||
      request.headers.cookie
        ?.split(';')
        .map((part: string) => part.trim())
        .find((part: string) => part.startsWith('adi_session='))
        ?.slice('adi_session='.length)
    const refreshToken = request.headers.cookie
      ?.split(';')
      .map((part: string) => part.trim())
      .find((part: string) => part.startsWith('adi_refresh='))
      ?.slice('adi_refresh='.length)
    if (!token)
      throw new UnauthorizedException({
        code: 'UNAUTHENTICATED',
        message: 'Please sign in to continue.',
      })
    try {
      const verified = await this.supabase.authClient.auth.getUser(token)
      let user = verified.data.user
      let error: Error | null = verified.error
      if (error && refreshToken) {
        const refreshed = await this.supabase.createAuthClient().auth.refreshSession({
          refresh_token: refreshToken,
        })
        if (refreshed.data.session) {
          user = refreshed.data.user
          error = refreshed.error
          response.setHeader('Set-Cookie', [
            `adi_session=${refreshed.data.session.access_token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${refreshed.data.session.expires_in}${process.env.COOKIE_SECURE === 'true' ? '; Secure' : ''}`,
            `adi_refresh=${refreshed.data.session.refresh_token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=2592000${process.env.COOKIE_SECURE === 'true' ? '; Secure' : ''}`,
          ])
        }
      }
      if (error || !user) throw error || new Error('Session is invalid.')
      const name = String(user.user_metadata?.full_name || user.email?.split('@')[0] || 'User')
      await this.supabase.admin
        .from('users')
        .upsert({ id: user.id, email: user.email || '', name }, { onConflict: 'id' })
      request.user = {
        id: user.id,
        email: user.email,
        name,
      }
      return true
    } catch {
      throw new UnauthorizedException({
        code: 'UNAUTHENTICATED',
        message: 'Your session expired. Please sign in again.',
      })
    }
  }
}
