import { createContext, useCallback, useContext, useMemo, useState } from 'react'
import { TONE_CLASSES } from '../lib/constants'

const ToastContext = createContext(null)

const ICONS = {
  success: 'check_circle',
  error: 'error',
  warning: 'warning',
  info: 'info',
}

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])

  const dismiss = useCallback((id) => {
    setToasts((current) => current.filter((item) => item.id !== id))
  }, [])

  const toast = useCallback(
    (message, type = 'success', duration = 3800) => {
      const id = `${Date.now()}-${Math.random().toString(16).slice(2)}`
      setToasts((current) => [...current, { id, message, type }])
      if (duration > 0) {
        window.setTimeout(() => dismiss(id), duration)
      }
      return id
    },
    [dismiss],
  )

  const value = useMemo(() => ({ toast, dismiss }), [toast, dismiss])

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="true"
        className="pointer-events-none fixed bottom-5 right-4 z-[120] flex w-[calc(100%-2rem)] max-w-sm flex-col gap-2"
      >
        {toasts.map((item) => (
          <div
            key={item.id}
            className="pointer-events-auto flex items-start gap-3 rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-4 shadow-float animate-slide-up"
          >
            <span
              className={`material-symbols-outlined rounded-full p-1.5 text-title-md ${TONE_CLASSES[item.type] || TONE_CLASSES.info}`}
              aria-hidden="true"
            >
              {ICONS[item.type] || ICONS.info}
            </span>
            <p className="flex-1 font-body text-body-sm text-light-on-surface">{item.message}</p>
            <button
              type="button"
              onClick={() => dismiss(item.id)}
              className="text-light-on-surface-variant transition-colors hover:text-light-on-surface"
              aria-label="Tutup notifikasi"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                close
              </span>
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast() {
  const context = useContext(ToastContext)
  if (!context) throw new Error('useToast harus dipakai di dalam ToastProvider')
  return context
}
