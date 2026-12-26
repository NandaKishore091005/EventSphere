import { createContext, useContext, useState, useCallback } from 'react'
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react'

const ToastContext = createContext(null)

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  const showToast = useCallback((message, type = 'info') => {
    const id = Date.now() + Math.random()
    setToasts((prev) => [...prev, { id, message, type }])
    setTimeout(() => removeToast(id), 4000)
  }, [removeToast])

  const toast = {
    success: (msg) => showToast(msg, 'success'),
    error: (msg) => showToast(msg, 'error'),
    info: (msg) => showToast(msg, 'info'),
  }

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div className="fixed bottom-5 right-5 z-50 flex w-full max-w-sm flex-col gap-2.5 px-4 sm:px-0">
        {toasts.map((item) => {
          const styles = {
            success: 'border-emerald-200 bg-white text-emerald-900',
            error: 'border-rose-200 bg-white text-rose-900',
            info: 'border-brand-200 bg-white text-slate-900',
          }[item.type]
          const Icon = {
            success: CheckCircle2,
            error: AlertCircle,
            info: Info,
          }[item.type]
          const iconColor = {
            success: 'text-emerald-600',
            error: 'text-rose-600',
            info: 'text-brand-600',
          }[item.type]

          return (
            <div
              key={item.id}
              className={`animate-slide-up flex items-start gap-3 rounded-2xl border p-4 shadow-hover ${styles}`}
            >
              <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${iconColor}`} />
              <p className="flex-1 text-sm font-medium leading-snug">{item.message}</p>
              <button
                onClick={() => removeToast(item.id)}
                className="text-slate-400 transition hover:text-slate-600"
                aria-label="Close notification"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )
        })}
      </div>
    </ToastContext.Provider>
  )
}

export const useToast = () => useContext(ToastContext)
