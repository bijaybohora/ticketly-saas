export type ToastKind = 'info' | 'success' | 'error'

export interface ToastItem {
  id: number
  kind: ToastKind
  title: string
  body?: string
}

/** What callers pass to `useToast()`. */
export interface ToastOptions {
  kind?: ToastKind
  title: string
  body?: string
  durationMs?: number
}

export type PushToast = (toast: ToastOptions) => void
