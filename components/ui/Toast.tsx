'use client'
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import DuoIcon, { IconName } from './DuoIcon'

export type ToastType = 'success' | 'error' | 'warning' | 'info' | 'loading'

export interface ToastItem {
  id: string
  type: ToastType
  title: string
  message?: string
  duration?: number
}

type ToastListener = (toasts: ToastItem[]) => void
let toasts: ToastItem[] = []
const listeners: Set<ToastListener> = new Set()

const notify = () => listeners.forEach(fn => fn([...toasts]))

export const toast = {
  show(item: Omit<ToastItem, 'id'>): string {
    const id = Math.random().toString(36).slice(2)
    toasts = [...toasts, { ...item, id }]
    notify()
    if (item.duration !== 0) {
      setTimeout(() => toast.dismiss(id), item.duration ?? 4000)
    }
    return id
  },
  success(title: string, message?: string) {
    return toast.show({ type: 'success', title, message })
  },
  error(title: string, message?: string) {
    return toast.show({ type: 'error', title, message, duration: 6000 })
  },
  warning(title: string, message?: string) {
    return toast.show({ type: 'warning', title, message, duration: 5000 })
  },
  info(title: string, message?: string) {
    return toast.show({ type: 'info', title, message })
  },
  loading(title: string, message?: string): string {
    return toast.show({ type: 'loading', title, message, duration: 0 })
  },
  dismiss(id: string) {
    toasts = toasts.filter(t => t.id !== id)
    notify()
  },
}

const config: Record<ToastType, {
  iconBg: string
  iconColor: string
  icon: IconName
  borderColor: string
}> = {
  success: {
    iconBg: '#DCFCE7',
    iconColor: '#16A34A',
    icon: 'Check',
    borderColor: '#BBF7D0',
  },
  error: {
    iconBg: '#FEE2E2',
    iconColor: '#DC2626',
    icon: 'X',
    borderColor: '#FECACA',
  },
  warning: {
    iconBg: '#FEF9C3',
    iconColor: '#CA8A04',
    icon: 'AlertTriangle',
    borderColor: '#FEF08A',
  },
  info: {
    iconBg: '#DBEAFE',
    iconColor: '#C4622A',
    icon: 'Info',
    borderColor: '#BFDBFE',
  },
  loading: {
    iconBg: '#F3F4F6',
    iconColor: '#6B7280',
    icon: 'Loader2',
    borderColor: '#E5E7EB',
  },
}

export function ToastProvider() {
  const [items, setItems] = useState<ToastItem[]>([])
  const [mounted, setMounted] = useState(false)
  const [visible, setVisible] = useState<Set<string>>(new Set())

  useEffect(() => {
    setMounted(true)
    listeners.add(setItems)
    return () => { listeners.delete(setItems) }
  }, [])

  useEffect(() => {
    items.forEach(item => {
      setTimeout(() => {
        setVisible(prev => new Set([...prev, item.id]))
      }, 10)
    })
  }, [items])

  if (!mounted) return null

  return createPortal(
    <div style={{
      position: 'fixed',
      top: '20px',
      right: '20px',
      zIndex: 9999,
      display: 'flex',
      flexDirection: 'column',
      gap: '10px',
      alignItems: 'flex-end',
      pointerEvents: 'none',
      width: '100%',
      maxWidth: '420px',
      padding: '0 16px',
    }}>
      <style>{`
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
      `}</style>
      {items.map(item => {
        const c = config[item.type]
        const isVisible = visible.has(item.id)
        return (
          <div
            key={item.id}
            style={{
              width: '100%',
              background: '#ffffff',
              border: `1px solid ${c.borderColor}`,
              borderRadius: '14px',
              padding: '14px 16px',
              display: 'flex',
              alignItems: 'flex-start',
              gap: '12px',
              boxShadow: '0 4px 20px rgba(0,0,0,0.08), 0 1px 4px rgba(0,0,0,0.04)',
              pointerEvents: 'all',
              opacity: isVisible ? 1 : 0,
              transform: isVisible ? 'translateY(0)' : 'translateY(-12px)',
              transition: 'opacity 0.25s ease, transform 0.25s ease',
            }}
          >
            {/* Icon circle */}
            <div style={{
              width: '32px',
              height: '32px',
              borderRadius: '50%',
              background: c.iconBg,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
              animation: item.type === 'loading' ? 'spin 1s linear infinite' : 'none',
            }}>
              <DuoIcon name={c.icon} size={16} color={c.iconColor} />
            </div>

            {/* Content */}
            <div style={{ flex: 1, minWidth: 0, paddingTop: '2px' }}>
              <div style={{
                fontSize: '14px',
                fontWeight: 600,
                color: '#111827',
                lineHeight: '1.4',
              }}>
                {item.title}
              </div>
              {item.message && (
                <div style={{
                  fontSize: '13px',
                  color: '#6B7280',
                  marginTop: '2px',
                  lineHeight: '1.5',
                }}>
                  {item.message}
                </div>
              )}
            </div>

            {/* Close button */}
            <button
              onClick={() => toast.dismiss(item.id)}
              style={{
                flexShrink: 0,
                width: '24px',
                height: '24px',
                borderRadius: '6px',
                border: 'none',
                background: 'transparent',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: 0,
                marginTop: '2px',
                transition: 'background 0.15s, color 0.15s',
              }}
              onMouseEnter={e => {
                (e.currentTarget as HTMLButtonElement).style.background = '#F3F4F6'
              }}
              onMouseLeave={e => {
                (e.currentTarget as HTMLButtonElement).style.background = 'transparent'
              }}
            >
              <DuoIcon name="X" size={14} color="#9CA3AF" />
            </button>
          </div>
        )
      })}
    </div>,
    document.body
  )
}
