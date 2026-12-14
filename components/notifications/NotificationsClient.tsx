'use client'
import { useState } from 'react'
import type { Notification, Store } from '@/types'
import { toast } from '@/components/ui/Toast'
import { fmtDate } from '@/lib/utils'
import DuoIcon, { IconName } from '@/components/ui/DuoIcon'
import Link from 'next/link'
import { Check, Trash2, BellOff, Info, CheckCircle2, AlertTriangle, XCircle } from 'lucide-react'

export default function NotificationsClient({ store, initialNotifications }: { store: Store; initialNotifications: Notification[] }) {
  const [notifications, setNotifications] = useState<Notification[]>(initialNotifications)
  const [loading, setLoading] = useState(false)
  const unreadCount = notifications.filter(n => !n.is_read).length

  async function markAsRead(id: string) {
    const res = await fetch('/api/notifications', {
      method: 'PATCH',
      body: JSON.stringify({ id, is_read: true })
    })
    
    if (!res.ok) {
      toast.show({ type: 'error', title: 'Gagal', message: 'Tidak dapat memperbarui notifikasi' })
      return
    }
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, is_read: true } : n))
  }

  async function markAllAsRead() {
    setLoading(true)
    const res = await fetch('/api/notifications', {
      method: 'PATCH',
      body: JSON.stringify({ store_id: store.id, is_read: true })
    })
    
    if (!res.ok) {
      toast.show({ type: 'error', title: 'Gagal', message: 'Tidak dapat memperbarui notifikasi' })
    } else {
      setNotifications(prev => prev.map(n => ({ ...n, is_read: true })))
      toast.success('Berhasil', 'Semua notifikasi ditandai sudah dibaca')
    }
    setLoading(false)
  }

  async function deleteNotif(id: string) {
    const res = await fetch(`/api/notifications?id=${id}`, { method: 'DELETE' })
    if (!res.ok) {
      toast.show({ type: 'error', title: 'Gagal', message: 'Tidak dapat menghapus notifikasi' })
      return
    }
    setNotifications(prev => prev.filter(n => n.id !== id))
  }

  const getTypeStyles = (type: Notification['type']) => {
    switch (type) {
      case 'success': return { icon: 'CheckCircle2', color: '#16A34A', bg: '#F0FDF4' }
      case 'warning': return { icon: 'AlertTriangle', color: '#D97706', bg: '#FFFBEB' }
      case 'error':   return { icon: 'XCircle', color: '#DC2626', bg: '#FEF2F2' }
      default:        return { icon: 'Info', color: '#2563EB', bg: '#EFF6FF' }
    }
  }

  return (
    <div className="max-w-4xl">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          {unreadCount > 0 && (
            <span className="px-2 py-0.5 rounded-full bg-red-100 text-red-600 text-xs font-bold">
              {unreadCount} Pesan Baru
            </span>
          )}
        </div>
        {unreadCount > 0 && (
          <button 
            onClick={markAllAsRead}
            disabled={loading}
            className="text-sm font-semibold text-blue-600 hover:text-blue-700 disabled:opacity-50"
          >
            Tandai semua sudah dibaca
          </button>
        )}
      </div>

      <div className="bg-white rounded-2xl border border-[#E8E6E1] overflow-hidden shadow-sm">
        {notifications.length === 0 ? (
          <div className="p-12 text-center">
            <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-4">
              <BellOff className="text-gray-300" size={32} />
            </div>
            <h3 className="text-lg font-bold text-[#1A1916]">Belum ada notifikasi</h3>
            <p className="text-sm text-gray-500 max-w-xs mx-auto mt-1">
              Semua aktivitas toko Anda akan muncul di sini agar Anda tetap terinformasi.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#E8E6E1]">
            {notifications.map(n => {
              const styles = getTypeStyles(n.type)
              return (
                <div key={n.id} className={`p-4 flex gap-4 transition-colors ${!n.is_read ? 'bg-blue-50/30' : 'hover:bg-gray-50'}`}>
                  <div className={`w-10 h-10 rounded-full flex-shrink-0 flex items-center justify-center`} style={{ background: styles.bg }}>
                    <DuoIcon name={styles.icon as IconName} size={20} color={styles.color} />
                  </div>
                  
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2 mb-0.5">
                      <h4 className={`text-sm font-bold truncate ${!n.is_read ? 'text-[#1A1916]' : 'text-gray-600'}`}>
                        {n.title}
                      </h4>
                      <span className="text-[11px] text-gray-400 whitespace-nowrap">
                        {fmtDate(n.created_at)}
                      </span>
                    </div>
                    <p className={`text-sm leading-relaxed ${!n.is_read ? 'text-gray-700' : 'text-gray-500'}`}>
                      {n.message}
                    </p>
                    
                    <div className="flex items-center gap-4 mt-3">
                      {n.link && (
                        <Link href={n.link} className="text-xs font-bold text-blue-600 hover:underline">
                          Lihat Detail
                        </Link>
                      )}
                      {!n.is_read && (
                        <button onClick={() => markAsRead(n.id)} className="text-xs font-semibold text-gray-500 hover:text-gray-700 flex items-center gap-1">
                          <Check size={12} /> Tandai sudah dibaca
                        </button>
                      )}
                      <button onClick={() => deleteNotif(n.id)} className="text-xs font-semibold text-red-400 hover:text-red-600 flex items-center gap-1">
                        <Trash2 size={12} /> Hapus
                      </button>
                    </div>
                  </div>

                  {!n.is_read && (
                    <div className="w-2 h-2 rounded-full bg-blue-600 mt-2 flex-shrink-0" />
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
