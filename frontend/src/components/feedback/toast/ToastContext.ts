import { createContext, useContext } from 'react'
import type { PushToast } from './types.ts'

const ToastContext = createContext<PushToast>(() => {})

export const ToastContextProvider = ToastContext.Provider

/** Returns `toast(options)`. A no-op outside a `<ToastProvider>`. */
export const useToast = () => useContext(ToastContext)
