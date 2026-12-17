export type ProcessingStatus =
  'UPLOADING' | 'QUEUED' | 'PROCESSING' | 'READY' | 'FAILED' | 'DELETING'
export interface User {
  id: string
  name: string
  email: string
}
export interface DocumentItem {
  id: string
  name: string
  originalFilename: string
  mimeType: string
  fileSize: number
  pageCount: number | null
  status: ProcessingStatus
  errorMessage: string | null
  createdAt: string
  updatedAt: string
}
export interface Source {
  documentId: string
  page: number
  chunkId: string
  excerpt: string
}
export interface ChatMessage {
  id: string
  role: 'USER' | 'ASSISTANT'
  content: string
  status: 'STREAMING' | 'COMPLETE' | 'INTERRUPTED' | 'FAILED'
  createdAt?: string
  sources?: Source[]
}
export interface Conversation {
  id: string
  title: string
  document: { id: string; name: string }
  messages?: ChatMessage[]
}
