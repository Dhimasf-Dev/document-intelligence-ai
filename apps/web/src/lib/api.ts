import { supabase } from './supabase'

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public code?: string,
  ) {
    super(message)
  }
}
export async function authHeaders(extra?: HeadersInit): Promise<Headers> {
  const headers = new Headers(extra)
  const { data } = await supabase.auth.getSession()
  const token = data.session?.access_token
  if (token && !headers.has('authorization')) headers.set('authorization', `Bearer ${token}`)
  return headers
}
export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = await authHeaders(init.headers)
  if (init.body && !(init.body instanceof FormData) && !headers.has('content-type'))
    headers.set('content-type', 'application/json')
  const response = await fetch(`/api${path}`, { ...init, headers, credentials: 'include' })
  if (response.status === 204) return undefined as T
  const payload = await response.json().catch(() => null)
  if (!response.ok) {
    const error =
      payload?.message ||
      payload?.error?.message ||
      (typeof payload?.message === 'string' ? payload.message : null) ||
      `Request failed (${response.status})`
    throw new ApiError(error, response.status, payload?.code || payload?.error?.code)
  }
  return payload as T
}
export async function downloadDocumentFile(id: string, filename?: string) {
  const response = await fetch(`/api/documents/${id}/file`, {
    headers: await authHeaders(),
    credentials: 'include',
  })
  if (!response.ok) throw new ApiError('Could not download file.', response.status)
  const blob = await response.blob()
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  if (filename) a.download = filename
  else a.target = '_blank'
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
export function formatSize(bytes: number) {
  return bytes < 1024 * 1024
    ? `${Math.max(1, Math.round(bytes / 1024))} KB`
    : `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}
export function formatDate(date: string) {
  return new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', year: 'numeric' }).format(
    new Date(date),
  )
}
