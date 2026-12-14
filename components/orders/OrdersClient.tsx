'use client'
import { useState, useEffect, useMemo } from 'react'
import { createPortal } from 'react-dom'
import type { Order, Store, Branch } from '@/types'
import { fmt, fmtDate, contrastColor, fmtCompact } from '@/lib/utils'
import { toast } from '@/components/ui/Toast'
import DuoIcon from '@/components/ui/DuoIcon'
import ReceiptView, { ReceiptData } from '@/components/pos/ReceiptView'
import { getWAStrukLink } from '@/lib/struk'


const PAY_LABELS: Record<string, string> = { cash: 'Tunai', transfer: 'Transfer', qris: 'QRIS' }
const PAY_ICONS: Record<string, any> = { cash: 'Banknote', transfer: 'Landmark', qris: 'QrCode' }
const STATUS_CFG: Record<string, { label: string, bg: string, color: string, border: string }> = {
  pending:   { label: 'MENUNGGU',  bg: '#FFFBEB', color: '#B45309', border: '#FDE68A' },
  confirmed: { label: 'DIKONFIRMASI', bg: '#EFF6FF', color: '#1D4ED8', border: '#BFDBFE' },
  completed: { label: 'SELESAI',   bg: '#F0FDF4', color: '#15803D', border: '#BBF7D0' },
  cancelled: { label: 'DIBATALKAN', bg: '#FFF1F2', color: '#BE123C', border: '#FECDD3' },
}

const PAY_STATUS_CFG: Record<string, { label: string, bg: string, color: string }> = {
  paid: { label: 'LUNAS', bg: '#F0FDF4', color: '#16A34A' },
  unpaid: { label: 'BELUM BAYAR', bg: '#FFFBEB', color: '#B45309' },
  failed: { label: 'GAGAL', bg: '#FEF2F2', color: '#DC2626' },
  expired: { label: 'EXPIRED', bg: '#F5F4F1', color: '#6B6860' },
}

type DateFilter = 'all' | 'today' | 'week' | 'month'
type SourceFilter = 'all' | 'POS' | 'ONLINE'

function inRange(dateStr: string, range: DateFilter) {
  if (range === 'all') return true
  const d = new Date(dateStr)
  const now = new Date()
  if (range === 'today') {
    return d.toDateString() === now.toDateString()
  }
  if (range === 'week') {
    const start = new Date(now); start.setDate(now.getDate() - 6); start.setHours(0,0,0,0)
    return d >= start
  }
  if (range === 'month') {
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear()
  }
  return true
}

interface NotifSettings {
  wame_enabled: boolean
  wame_phone: string | null
}

export default function OrdersClient({ store, initialOrders, notifSettings, branches = [], isOwner }: { store: Store; initialOrders: Order[]; notifSettings?: NotifSettings | null, branches?: Branch[], isOwner?: boolean }) {
  const color = store.primary_color || '#2563EB'
  const onColor = contrastColor(color)
  const [orders, setOrders] = useState<Order[]>(initialOrders)
  const [sourceFilter, setSourceFilter] = useState<SourceFilter>('all')
  const [branchFilter, setBranchFilter] = useState<string>('all')
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [dateFilter, setDateFilter] = useState<DateFilter>('all')
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState<Order | null>(null)
  const [selectedItems, setSelectedItems] = useState<any[]>([])
  const [updating, setUpdating] = useState<string | null>(null)
  const [exporting, setExporting] = useState(false)
  const [printingOrder, setPrintingOrder] = useState<Order | null>(null)
  const [viewType, setViewType] = useState<'list' | 'card'>('list')
  const [isMobile, setIsMobile] = useState(false)

  const [trackingNumber, setTrackingNumber] = useState('')
  const [sendingTracking, setSendingTracking] = useState(false)

  useEffect(() => {
    const check = () => {
      const mobile = window.innerWidth < 768
      setIsMobile(mobile)
      if (mobile) setViewType('card')
    }
    check()
    window.addEventListener('resize', check)
    return () => window.removeEventListener('resize', check)
  }, [])

  const chartData = useMemo(() => {
    const last7 = []
    for (let i = 6; i >= 0; i--) {
      const d = new Date()
      d.setDate(d.getDate() - i)
      const label = d.toLocaleDateString('id-ID', { weekday: 'short' })
      const key = d.toISOString().slice(0, 10)
      const count = orders.filter(o => o.created_at.startsWith(key)).length
      last7.push({ label, count, key })
    }
    return last7
  }, [orders])

  const avgOrderValue = useMemo(() => {
    const completed = orders.filter(o => o.status === 'completed')
    if (completed.length === 0) return 0
    return completed.reduce((a, b) => a + b.total, 0) / completed.length
  }, [orders])

  useEffect(() => {
    if (selected) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = ''
    }
    return () => { document.body.style.overflow = '' }
  }, [selected])
  
  // Removed Supabase Real-time listener

  async function openOrderDetail(order: Order) {
    setSelected(order)
    setTrackingNumber(order.tracking_number || '')
    
    // Provide optimistic UI if order_items are already present
    setSelectedItems(order.order_items || [])
    
    const res = await fetch(`/api/order-items?order_id=${order.id}`)
    const items = await res.json()
    
    if (items) {
      setSelectedItems(items)
      // also update the order in the list with these items for caching
      setOrders(prev => prev.map(o => o.id === order.id ? { ...o, order_items: items } : o))
    }
  }

  async function handleSaveTracking(order: Order, sendEmail: boolean) {
    if (!trackingNumber.trim()) {
      toast.error('Masukkan nomor resi')
      return
    }
    
    setSendingTracking(true)
    try {
      // 1. Update DB
      const res = await fetch('/api/orders', {
        method: 'PATCH',
        body: JSON.stringify({ id: order.id, store_id: store.id, tracking_number: trackingNumber })
      })
      
      if (!res.ok) throw new Error('Failed to update tracking')

      // 2. Update local state
      setOrders(prev => prev.map(o => o.id === order.id ? { ...o, tracking_number: trackingNumber } : o))
      
      // 3. Send Email if requested
      if (sendEmail) {
        if (!order.customer_email) {
          toast.error('Email pelanggan tidak tersedia')
        } else {
          const { sendShippingConfirmationAction } = await import('@/app/actions/email')
          const res = await sendShippingConfirmationAction({ orderId: order.id })
          if (res.success) toast.success('Resi disimpan & Email terkirim')
          else toast.error('Resi disimpan, tapi email gagal: ' + res.error)
        }
      } else {
        toast.success('Nomor resi berhasil disimpan')
      }
    } catch (err: any) {
      toast.error('Gagal simpan resi: ' + err.message)
    } finally {
      setSendingTracking(false)
    }
  }

  const filtered = useMemo(() => {
    return orders.filter(o => {
      if (sourceFilter !== 'all' && o.source !== sourceFilter) return false
      if (branchFilter !== 'all' && o.branch_id !== branchFilter) return false
      if (statusFilter !== 'all' && o.status !== statusFilter) return false
      if (!inRange(o.created_at, dateFilter)) return false
      if (search.trim()) {
        const q = search.toLowerCase()
        const matchId = o.id.slice(0,8).toLowerCase().includes(q)
        const matchName = o.customer_name?.toLowerCase().includes(q) ?? false
        if (!matchId && !matchName) return false
      }
      return true
    })
  }, [orders, sourceFilter, statusFilter, dateFilter, search])

  const posCount = filtered.filter(o => o.source === 'POS').length
  const webCount = filtered.filter(o => o.source === 'ONLINE').length
  const totalCompleted = filtered.filter(o => o.status === 'completed').length

  const pendingCount = filtered.filter(o => o.status === 'pending').length
  const completedCount = filtered.filter(o => o.status === 'completed').length
  const completedRevenue = filtered.filter(o => o.status === 'completed').reduce((a, o) => a + o.total, 0)

  async function handleUpdateStatus(orderId: string, newStatus: string) {
    const orderToUpdate = orders.find(o => o.id === orderId)
    if (!orderToUpdate) return
    const oldStatus = orderToUpdate.status

    // Update optimistic dulu (langsung update UI)
    setOrders(prev => prev.map(o =>
      o.id === orderId ? { 
        ...o, 
        status: newStatus as Order['status'],
        payment_status: (newStatus === 'confirmed' || newStatus === 'completed') ? 'paid' : o.payment_status
      } : o
    ))
    if (selected?.id === orderId) setSelected(s => s ? { 
      ...s, 
      status: newStatus as Order['status'],
      payment_status: (newStatus === 'confirmed' || newStatus === 'completed') ? 'paid' : s.payment_status
    } : s)

    // Lalu simpan ke DB
    const res = await fetch('/api/orders', {
      method: 'PATCH',
      body: JSON.stringify({ 
        id: orderId,
        store_id: store.id,
        status: newStatus,
        payment_status: (newStatus === 'confirmed' || newStatus === 'completed') ? 'paid' : undefined
      })
    })

    if (!res.ok) {
      // Rollback kalau gagal
      setOrders(prev => prev.map(o =>
        o.id === orderId ? { ...o, status: oldStatus } : o
      ))
      if (selected?.id === orderId) setSelected(s => s ? { ...s, status: oldStatus } : s)
      toast.error('Gagal', 'Gagal update status. Coba lagi.')
    } else {
      // Record Notification history
      const statusLabels: Record<string, string> = {
        confirmed: 'Dikonfirmasi',
        completed: 'Selesai',
        cancelled: 'Dibatalkan',
        pending: 'Menunggu'
      }
      
      await fetch('/api/notifications', {
        method: 'POST',
        body: JSON.stringify({
          store_id: store.id,
          title: `Pesanan ${statusLabels[newStatus] || newStatus}`,
          message: `Status pesanan #${orderId.slice(0, 8).toUpperCase()} telah diubah ke ${statusLabels[newStatus] || newStatus}.`,
          type: newStatus === 'cancelled' ? 'warning' : 'info',
          link: `/orders`
        })
      })
    }
  }

  async function handleExport() {
    setExporting(true)
    try {
      const xlsx = await import('xlsx')
      const rows = filtered.map(o => ({
        'ID Pesanan': '#' + o.id.slice(0,8).toUpperCase(),
        'Waktu': fmtDate(o.created_at),
        'Sumber': o.source,
        'Pelanggan': o.customer_name || '-',
        'Items': (o.order_items || []).map(i => `${i.product_name} x${i.qty}`).join(', '),
        'Subtotal': o.total + (o.discount || 0),
        'Diskon': o.discount || 0,
        'Total': o.total,
        'Metode Bayar': PAY_LABELS[o.payment_method] || o.payment_method || 'cash',
        'Catatan': o.notes || '-',
        'Status': STATUS_CFG[o.status]?.label || o.status,
      }))
      const ws = xlsx.utils.json_to_sheet(rows)
      const wb = xlsx.utils.book_new()
      xlsx.utils.book_append_sheet(wb, ws, 'Pesanan')
      const label = dateFilter === 'today' ? 'Hari-Ini' : dateFilter === 'week' ? 'Minggu-Ini' : dateFilter === 'month' ? 'Bulan-Ini' : 'Semua'
      xlsx.writeFile(wb, `pesanan-${label}-${new Date().toISOString().slice(0,10)}.xlsx`)
    } finally {
      setExporting(false)
    }
  }

  function handlePrint(order: Order) {
    setPrintingOrder(order)
    setTimeout(() => {
      window.print()
      setPrintingOrder(null)
    }, 500)
  }

  const hasFilter = sourceFilter !== 'all' || dateFilter !== 'all' || search.trim() !== ''

  return (
    <div className="fade-in">
      {/* Header layout */}
      <div style={{
        display: 'flex', justifyContent: 'space-between',
        alignItems: 'flex-start', marginBottom: 32, flexWrap: 'wrap', gap: 16
      }}>
        <div>
          <h1 style={{ fontSize: 28, fontWeight: 700, margin: '0 0 8px' }}>
            Pesanan
          </h1>
          <p style={{ fontSize: 14, color: '#6B6860', margin: 0 }}>
            {filtered.length} total · {pendingCount} menunggu konfirmasi
          </p>
        </div>
        
        <button onClick={handleExport} disabled={exporting || filtered.length === 0} style={{
          display: 'flex', alignItems: 'center', gap: 8,
          padding: '10px 20px', borderRadius: 12,
          background: '#fff', border: '1px solid #E8E6E1',
          fontSize: 14, fontWeight: 600, cursor: 'pointer',
          fontFamily: 'inherit', opacity: (exporting || filtered.length === 0) ? 0.5 : 1
        }}>
          <DuoIcon name="Download" size={16} color="#1A1916" />
          {exporting ? '...' : 'Export Spreadsheet'}
        </button>
      </div>

      {/* High-Density Analytics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4 mb-8">
        {/* Card 1: Trend Area Chart - Spans 2 on Mobile for clarity */}
        <div className="col-span-1" style={{
          background: '#fff', borderRadius: 18, padding: '20px', border: '1px solid #EEEDE9',
          display: 'flex', flexDirection: 'column', gap: 8, height: 160, position: 'relative', overflow: 'hidden'
        }}>
          <div style={{ position: 'relative', zIndex: 1 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <h3 style={{ fontSize: 11, fontWeight: 800, color: '#A3A098', margin: '0 0 4px', letterSpacing: '0.1em' }}>TREN MINGGUAN</h3>
              <DuoIcon name="TrendingUp" size={16} color="#A3A098" />
            </div>
            <p style={{ fontSize: 24, fontWeight: 800, color: '#1A1916', margin: 0 }} className="truncate">
              {chartData.reduce((a, b) => a + b.count, 0)} <span style={{ fontSize: 13, fontWeight: 500, color: '#A3A098' }}>Order</span>
            </p>
          </div>
          
          {/* Background Grid Lines */}
          <div style={{ position: 'absolute', inset: '56px 16px 30px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', zIndex: 0, opacity: 0.4 }}>
            <div style={{ borderTop: '1px dashed #E8E6E1', width: '100%', height: 1 }} />
            <div style={{ borderTop: '1px dashed #E8E6E1', width: '100%', height: 1 }} />
            <div style={{ borderTop: '1px dashed #E8E6E1', width: '100%', height: 1 }} />
          </div>

          <div style={{ flex: 1, position: 'relative', display: 'flex', alignItems: 'flex-end', gap: '6%', paddingTop: 4, zIndex: 1, minHeight: 60 }}>
            {chartData.map((d, i) => {
              const max = Math.max(...chartData.map(x => x.count), 1)
              const height = (d.count / max) * 100
              const isActive = d.count > 0
              return (
                <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, height: '100%' }}>
                  <div style={{ flex: 1, width: '100%', display: 'flex', alignItems: 'flex-end' }}>
                    <div style={{ 
                      width: '100%', 
                      height: `${Math.max(height, 6)}%`, 
                      background: isActive 
                        ? `linear-gradient(to top, ${color}, ${color}99)` 
                        : '#F5F4F1', 
                      borderRadius: '6px 6px 2px 2px',
                      transition: 'all 0.3s ease',
                      boxShadow: isActive ? `0 2px 8px ${color}15` : 'none',
                      opacity: isActive ? 0.85 : 1
                    }} />
                  </div>
                  <span style={{ fontSize: 9, color: '#A3A098', fontWeight: 800 }}>{d.label.toUpperCase()}</span>
                </div>
              )
            })}
          </div>
        </div>

        {/* Card 2: Estimated Revenue */}
        <div style={{ 
          background: color, borderRadius: 18, padding: '20px', color: onColor,
          display: 'flex', flexDirection: 'column', justifyContent: 'space-between', height: 160,
          boxShadow: `0 10px 30px ${color}20`, border: 'none'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div className="flex-1 min-w-0">
              <p style={{ fontSize: 28, fontWeight: 900, lineHeight: 1.1, margin: 0 }}>{fmtCompact(completedRevenue)}</p>
              <p style={{ fontSize: 11, fontWeight: 700, margin: '2px 0 0', opacity: 0.8, letterSpacing: '0.05em' }}>REVENUE SELESAI</p>
            </div>
            <DuoIcon name="Banknote" size={20} color={onColor} />
          </div>
          <div style={{ borderTop: `1px solid ${onColor}20`, paddingTop: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
            <div style={{ width: 8, height: 8, borderRadius: '50%', background: onColor, opacity: 0.6 }} />
            <p style={{ fontSize: 13, margin: 0, fontWeight: 600 }}>{totalCompleted} Pesanan Selesai</p>
          </div>
        </div>

        <div style={{ 
          background: '#fff', borderRadius: 18, padding: '20px', border: '1px solid #EEEDE9',
          display: 'flex', flexDirection: 'column', justifyContent: 'space-between', height: 160
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div className="flex-1 min-w-0">
              <p style={{ fontSize: 28, fontWeight: 900, color: '#1A1916', margin: 0 }}>{filtered.length}</p>
              <p style={{ fontSize: 11, fontWeight: 700, color: '#A3A098', margin: '2px 0 0', letterSpacing: '0.05em' }}>JUMLAH PESANAN</p>
            </div>
            <DuoIcon name="ClipboardList" size={20} color="#A3A098" />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, paddingTop: 14, borderTop: '1px solid #F5F4F1' }}>
            <div style={{ width: 10, height: 10, borderRadius: '50%', background: pendingCount > 0 ? '#D97706' : '#16A34A' }} />
            <p style={{ fontSize: 14, color: '#6B6860', margin: 0, fontWeight: 600 }}>
              {pendingCount > 0 ? `${pendingCount} Menunggu Tindakan` : 'Semua Pesanan Terproses'}
            </p>
          </div>
        </div>

        <div style={{ 
          background: '#fff', borderRadius: 18, padding: '20px', border: '1px solid #EEEDE9',
          display: 'flex', flexDirection: 'column', justifyContent: 'space-between', height: 160
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div className="flex-1 min-w-0">
              <p style={{ fontSize: 24, fontWeight: 900, color: '#1A1916', margin: 0 }}>{fmt(Math.round(avgOrderValue))}</p>
              <p style={{ fontSize: 11, fontWeight: 700, color: '#A3A098', margin: '2px 0 0', letterSpacing: '0.05em' }}>RATA-RATA / PESANAN</p>
            </div>
            <DuoIcon name="Activity" size={20} color="#A3A098" />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, paddingTop: 14, borderTop: '1px solid #F5F4F1' }}>
            <div style={{ width: 10, height: 10, borderRadius: '50%', background: '#16A34A' }} />
            <p style={{ fontSize: 14, color: '#6B6860', margin: 0, fontWeight: 600 }}>Performansi Baik</p>
          </div>
        </div>

        {/* Card 5: Channel Split */}
        <div style={{ 
          background: '#fff', borderRadius: 18, padding: '20px', border: '1px solid #EEEDE9',
          display: 'flex', flexDirection: 'column', gap: 12, height: 160, justifyContent: 'center'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <p style={{ fontSize: 11, fontWeight: 800, color: '#A3A098', letterSpacing: '0.1em', margin: 0 }}>SUMBER TRANSAKSI</p>
            <DuoIcon name="Share2" size={16} color="#A3A098" />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                <span style={{ fontSize: 14, fontWeight: 700, color: '#1A1916' }}>POS</span>
                <span style={{ fontSize: 12, fontWeight: 600, color: '#A3A098' }}>{Math.round((posCount / (filtered.length || 1)) * 100)}%</span>
              </div>
              <div style={{ height: 6, background: '#F5F4F1', borderRadius: 3 }}>
                <div style={{ height: '100%', width: `${(posCount / (filtered.length || 1)) * 100}%`, background: '#7C3AED', borderRadius: 3 }} />
              </div>
            </div>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                <span style={{ fontSize: 14, fontWeight: 700, color: '#1A1916' }}>WEB</span>
                <span style={{ fontSize: 12, fontWeight: 600, color: '#A3A098' }}>{Math.round((webCount / (filtered.length || 1)) * 100)}%</span>
              </div>
              <div style={{ height: 6, background: '#F5F4F1', borderRadius: 3 }}>
                <div style={{ height: '100%', width: `${(webCount / (filtered.length || 1)) * 100}%`, background: '#16A34A', borderRadius: 3 }} />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Filter bar */}
      <div style={{ display: 'flex', gap: 12, marginBottom: 24, alignItems: 'center', flexWrap: 'wrap' }}>
        {/* Search */}
        <div style={{ flex: 1, position: 'relative', minWidth: 240 }}>
          <input
            value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Cari ID atau nama pelanggan..."
            style={{ width: '100%', padding: '12px 16px', border: '1px solid #E8E6E1', borderRadius: 12, fontSize: 14, outline: 'none', boxSizing: 'border-box', fontFamily: 'inherit' }}
          />
        </div>

        {/* Status Filter */}
        <select 
          value={sourceFilter}
          onChange={e => setSourceFilter(e.target.value as any)}
          className="input cursor-pointer"
          style={{ width: 'auto', fontSize: 13, fontWeight: 700, color: '#6B6860' }}
        >
          <option value="all">SEMUA SUMBER</option>
          <option value="POS">POS / KASIR</option>
          <option value="ONLINE">ONLINE / WEB</option>
        </select>

        {isOwner && branches.length > 0 && (
          <select 
            value={branchFilter}
            onChange={e => setBranchFilter(e.target.value)}
            className="input cursor-pointer"
            style={{ width: 'auto', fontSize: 13, fontWeight: 700, color: '#6B6860' }}
          >
            <option value="all">SEMUA CABANG</option>
            {branches.map(b => (
              <option key={b.id} value={b.id}>{b.name.toUpperCase()}</option>
            ))}
          </select>
        )}

        <select 
          value={statusFilter}
          onChange={e => setStatusFilter(e.target.value)}
          className="input cursor-pointer"
          style={{ width: 'auto', fontSize: 13, fontWeight: 700, color: '#6B6860' }}
        >
          <option value="all">SEMUA STATUS</option>
          <option value="pending">MENUNGGU</option>
          <option value="confirmed">DIKONFIRMASI</option>
          <option value="completed">SELESAI</option>
          <option value="cancelled">BATAL</option>
        </select>

        {/* View Toggle (Desktop Only) */}
        {!isMobile && (
          <div style={{ display: 'flex', background: '#F5F4F1', padding: 5, borderRadius: 12, border: '1px solid #E8E6E1' }}>
            <button 
              onClick={() => setViewType('list')}
              style={{ 
                padding: '8px 12px', borderRadius: 10, border: 'none', 
                background: viewType === 'list' ? '#fff' : 'transparent',
                color: viewType === 'list' ? color : '#A3A098',
                boxShadow: viewType === 'list' ? '0 2px 6px rgba(0,0,0,0.06)' : 'none',
                cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8, fontSize: 14
              }}
            >
              <DuoIcon name="List" size={16} color={viewType === 'list' ? color : '#A3A098'} />
            </button>
            <button 
              onClick={() => setViewType('card')}
              style={{ 
                padding: '8px 12px', borderRadius: 10, border: 'none', 
                background: viewType === 'card' ? '#fff' : 'transparent',
                color: viewType === 'card' ? color : '#A3A098',
                boxShadow: viewType === 'card' ? '0 2px 6px rgba(0,0,0,0.06)' : 'none',
                cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8, fontSize: 14
              }}
            >
              <DuoIcon name="LayoutGrid" size={16} color={viewType === 'card' ? color : '#A3A098'} />
            </button>
          </div>
        )}
        
        {/* Filter chips */}
        <div style={{ display: 'flex', gap: 8 }}>
          {(['Semua', 'POS / Kasir', 'Online']).map(f => {
            const curKey: SourceFilter = f === 'Semua' ? 'all' : (f === 'Online' ? 'ONLINE' : 'POS')
            const active = sourceFilter === curKey
            return (
              <button key={f} onClick={() => setSourceFilter(curKey)}
                style={{
                  padding: '10px 18px', borderRadius: 12, fontSize: 13, fontWeight: 700,
                  border: '1px solid', whiteSpace: 'nowrap', cursor: 'pointer',
                  borderColor: active ? color : '#E8E6E1',
                  background: active ? color : '#fff',
                  color: active ? '#fff' : '#6B6860',
                  fontFamily: 'inherit',
                  transition: 'all 0.2s'
                }}
              >{f.toUpperCase()}</button>
            )
          })}
        </div>
      </div>

      {/* Tabel pesanan */}
      {viewType === 'list' ? (
        <div style={{ background: '#fff', borderRadius: 20, border: '1px solid #F0EFEC', overflowX: 'auto', boxShadow: '0 4px 20px rgba(0,0,0,0.02)' }}>
        <div style={{ minWidth: 1100 }}>
          {/* Header */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'minmax(100px, 0.5fr) minmax(90px, 0.5fr) minmax(160px, 1.2fr) minmax(180px, 1fr) minmax(220px, 1.5fr) minmax(200px, 1.5fr)',
            padding: '18px 24px', background: '#FAFAF9',
            borderBottom: '1px solid #F0EFEC', gap: 16,
            alignItems: 'center'
          }}>
            {['ID', 'WAKTU', 'PELANGGAN', 'CABANG & SUMBER', 'PRODUK', 'STATUS & AKSI'].map(h => (
              <span key={h} style={{ fontSize: 11, fontWeight: 800, color: '#A3A098', letterSpacing: '0.08em' }}>
                {h}
              </span>
            ))}
          </div>

          {/* Rows */}
          {filtered.map(order => (
            <div key={order.id}
              style={{
                display: 'grid',
                gridTemplateColumns: 'minmax(100px, 0.5fr) minmax(90px, 0.5fr) minmax(160px, 1.2fr) minmax(180px, 1fr) minmax(220px, 1.5fr) minmax(200px, 1.5fr)',
                padding: '20px 24px', gap: 16,
                borderBottom: '1px solid #F5F4F1',
                alignItems: 'center',
                transition: 'all 0.15s',
                opacity: order.status === 'cancelled' ? 0.6 : 1,
              }}
              onMouseEnter={e => {
                e.currentTarget.style.background = '#FAFAF9'
                e.currentTarget.style.transform = 'translateY(-1px)'
              }}
              onMouseLeave={e => {
                e.currentTarget.style.background = ''
                e.currentTarget.style.transform = 'none'
              }}
            >
              {/* ID */}
              <span style={{ fontSize: 13, fontWeight: 700, fontFamily: "'JetBrains Mono', monospace", color: '#1A1916' }}>
                #{order.id.slice(0,8).toUpperCase()}
              </span>

              {/* Waktu */}
              <div>
                <p style={{ fontSize: 13, fontWeight: 600, margin: 0, color: '#1A1916' }}>
                  {new Date(order.created_at).toLocaleDateString('id-ID', { day:'2-digit', month:'short' })}
                </p>
                <p style={{ fontSize: 12, margin: 0, color: '#A3A098' }}>
                  {new Date(order.created_at).toLocaleTimeString('id-ID', { hour:'2-digit', minute:'2-digit' })}
                </p>
              </div>

              {/* Pelanggan */}
              <div>
                <p style={{ fontSize: 14, fontWeight: 600, margin: 0, color: '#1A1916', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {order.customer_name || '-'}
                </p>
                {order.customer_phone && (
                  <p style={{ fontSize: 12, margin: 0, color: '#A3A098', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {order.customer_phone}
                  </p>
                )}
              </div>

              {/* Cabang & Sumber */}
              <div>
                {order.branches?.name ? (
                  <p style={{ fontSize: 12, fontWeight: 800, color: '#1A1916', margin: '0 0 4px' }}>
                    {order.branches.name}
                  </p>
                ) : (
                  <p style={{ fontSize: 12, fontWeight: 800, color: '#A3A098', margin: '0 0 4px' }}>Pusat</p>
                )}
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                   <span style={{
                    fontSize: 10, fontWeight: 800, padding: '3px 8px', borderRadius: 6,
                    background: order.source === 'POS' ? '#F5F3FF' : '#F0FDF4',
                    color: order.source === 'POS' ? '#7C3AED' : '#16A34A',
                  }}>
                    {order.source}
                  </span>
                  {order.is_dine_in && (
                    <span style={{ fontSize: 10, fontWeight: 800, color: '#D97706', background: '#FFFBEB', padding: '3px 8px', borderRadius: 6 }}>
                      {order.table_number ? `MEJA ${order.table_number}` : 'AMBIL'}
                    </span>
                  )}
                </div>
              </div>

              {/* Produk / Total */}
              <div style={{ minWidth: 0 }}>
                <p style={{ fontSize: 14, fontWeight: 800, margin: '0 0 4px', color: '#1A1916', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {order?.order_items?.[0] ? order.order_items[0].product_name : 'Pesanan'}
                  {(order?.order_items?.length || 0) > 1 && <span style={{ color: '#A3A098', fontWeight: 600 }}> +{order.order_items!.length - 1}</span>}
                </p>
                <p style={{ fontSize: 13, fontWeight: 700, margin: 0, color: color }}>
                  {fmt(order.total)}
                </p>
              </div>

              {/* STATUS & AKSI */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                
                {/* Toggle konfirmasi untuk "pending" */}
                {order.status === 'pending' && (
                  <button
                    onClick={() => handleUpdateStatus(order.id, 'confirmed')}
                    style={{
                      padding: '8px 16px', borderRadius: 10, border: 'none',
                      background: '#FFFBEB', color: '#B45309',
                      fontSize: 11, fontWeight: 800, cursor: 'pointer',
                      whiteSpace: 'nowrap', fontFamily: 'inherit',
                    }}
                  >
                    KONFIRMASI
                  </button>
                )}

                {order.status === 'confirmed' && (
                  <button
                    onClick={() => handleUpdateStatus(order.id, 'completed')}
                    style={{
                      padding: '8px 16px', borderRadius: 10, border: 'none',
                      background: '#EFF6FF', color: '#1D4ED8',
                      fontSize: 11, fontWeight: 800, cursor: 'pointer',
                      whiteSpace: 'nowrap', fontFamily: 'inherit',
                    }}
                  >
                    SELESAIKAN
                  </button>
                )}

                {order.status === 'completed' && (
                  <span style={{
                    padding: '6px 14px', borderRadius: 10,
                    background: '#F0FDF4', color: '#16A34A',
                    fontSize: 12, fontWeight: 700,
                    display: 'flex', alignItems: 'center', gap: 6
                  }}>
                    <DuoIcon name="CheckCircle" size={14} color="#16A34A" /> Selesai
                  </span>
                )}

                {order.status === 'cancelled' && (
                  <span style={{
                    padding: '6px 14px', borderRadius: 10,
                    background: '#FEF2F2', color: '#DC2626',
                    fontSize: 12, fontWeight: 700,
                    display: 'flex', alignItems: 'center', gap: 6
                  }}>
                    <DuoIcon name="XCircle" size={14} color="#DC2626" /> Batal
                  </span>
                )}

                {/* Detail link */}
                <button
                  onClick={() => openOrderDetail(order)}
                  style={{
                    padding: '8px 14px', borderRadius: 10,
                    background: '#F5F4F1', border: 'none',
                    cursor: 'pointer', fontSize: 11, fontWeight: 700,
                    color: '#1A1916'
                  }}
                >
                  LIHAT
                </button>

                {/* Print Button */}
                <button
                  onClick={() => handlePrint(order)}
                  title="Cetak Struk"
                  style={{
                    padding: '6px 10px', borderRadius: 8,
                    background: '#fff', border: '1px solid #E8E6E1',
                    cursor: 'pointer', fontSize: 10, fontWeight: 700,
                    color: '#1A1916', display: 'flex', alignItems: 'center', justifyContent: 'center'
                  }}
                >
                  <DuoIcon name="Printer" size={12} color="#1A1916" />
                </button>

                {/* WhatsApp Link */}
                {(() => {
                  const waLink = getWAStrukLink(order, store?.name ?? '')
                  if (!waLink) return null
                  return (
                    <a
                      href={waLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{
                        padding: '6px 10px', borderRadius: 8,
                        background: '#F0FDF4', color: '#16A34A',
                        fontSize: 10, fontWeight: 700, textDecoration: 'none',
                      }}
                    >
                      WHATSAPP
                    </a>
                  )
                })()}
              </div>
            </div>
          ))}

          {filtered.length === 0 && (
            <div style={{ padding: 48, textAlign: 'center' }}>
              <div style={{ marginBottom: 12, opacity: 0.5 }}>
                <DuoIcon name="Inbox" size={32} color="#A3A098" />
              </div>
              <p style={{ fontSize: 14, color: '#6B6860', margin: 0 }}>
                {hasFilter ? 'Tidak ada pesanan sesuai filter' : 'Belum ada pesanan'}
              </p>
            </div>
          )}
        </div>
      </div>
      ) : (
        /* Card View */
        <div style={{ 
          display: 'grid', 
          gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', 
          gap: 16 
        }}>
          {filtered.map(order => (
            <div key={order.id} style={{ 
              background: '#fff', borderRadius: 16, border: '1px solid #F0EFEC', padding: 16,
              display: 'flex', flexDirection: 'column', gap: 14,
              opacity: order.status === 'cancelled' ? 0.7 : 1,
              position: 'relative', overflow: 'hidden'
            }}>
              {/* Card Header */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <p style={{ fontSize: 11, fontWeight: 600, color: '#A3A098', margin: '0 0 2px', fontFamily: 'monospace' }}>
                    #{order.id.slice(0,8).toUpperCase()}
                  </p>
                  <p style={{ fontSize: 12, fontWeight: 600, color: '#1A1916', margin: 0 }}>
                    {fmtDate(order.created_at)}
                  </p>
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, justifyContent: 'flex-end' }}>
                   <span style={{
                    fontSize: 9, fontWeight: 800, padding: '3px 6px', borderRadius: 4,
                    background: order.source === 'POS' ? '#F5F3FF' : '#F0FDF4',
                    color: order.source === 'POS' ? '#7C3AED' : '#16A34A',
                  }}>
                    {order.source === 'POS' ? 'POS' : 'WEB'}
                  </span>
                  <span style={{
                    fontSize: 9, fontWeight: 800, padding: '3px 6px', borderRadius: 4,
                    background: STATUS_CFG[order.status]?.bg || '#F5F4F1',
                    color: STATUS_CFG[order.status]?.color || '#6B6860',
                    border: `1px solid ${STATUS_CFG[order.status]?.border || '#E8E6E1'}`,
                  }}>
                    {STATUS_CFG[order.status]?.label.toUpperCase()}
                  </span>
                </div>
              </div>

              {/* Customer Info */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px', border: '1px solid #EEEDE9', borderRadius: 12 }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p style={{ fontSize: 13, fontWeight: 700, color: '#1A1916', margin: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {order.customer_name || 'Pelanggan Walk-in'}
                  </p>
                  <p style={{ fontSize: 11, color: '#A3A098', margin: 0, fontWeight: 600 }}>
                    {order.customer_phone || (order.source === 'POS' ? 'Kasir' : 'No Phone')}
                  </p>
                </div>
                {order.customer_phone && (
                  <a href={`https://wa.me/${order.customer_phone.replace(/^0/,'62').replace(/\D/g,'')}`} target="_blank" rel="noopener" style={{ color: '#16A34A', fontSize: 11, fontWeight: 800, textDecoration: 'none' }}>WHATSAPP</a>
                )}
              </div>

              {/* Items List */}
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {order.order_items?.slice(0, 3).map((item, i) => (
                    <div key={i} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                      <span style={{ color: '#6B6860' }}>{item.product_name} <span style={{ color: '#A3A098' }}>×{item.qty}</span></span>
                      <span style={{ fontWeight: 600, color: '#1A1916' }}>{fmt(item.price * item.qty)}</span>
                    </div>
                  ))}
                  {(order.order_items?.length || 0) > 3 && (
                    <p style={{ fontSize: 11, color: '#A3A098', margin: '2px 0 0', fontStyle: 'italic' }}>
                      + {(order.order_items?.length || 0) - 3} produk lainnya...
                    </p>
                  )}
                </div>
              </div>

              {/* Footer */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', paddingTop: 12, borderTop: '1px solid #F5F4F1', marginTop: 'auto' }}>
                <div>
                  <p style={{ fontSize: 10, color: '#A3A098', margin: '0 0 2px', fontWeight: 600 }}>TIPE BAYAR</p>
                  <p style={{ fontSize: 12, fontWeight: 600, color: '#6B6860', margin: 0, display: 'flex', alignItems: 'center', gap: 4 }}>
                    <DuoIcon name={PAY_ICONS[order.payment_method] || 'Banknote'} size={12} color="#A3A098" />
                    {PAY_LABELS[order.payment_method] || order.payment_method || 'cash'}
                  </p>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <p style={{ fontSize: 10, color: '#A3A098', margin: '0 0 2px', fontWeight: 600 }}>TOTAL AKHIR</p>
                  <p style={{ fontSize: 18, fontWeight: 800, color: order.status === 'cancelled' ? '#A3A098' : color, margin: 0 }}>
                    {fmt(order.total)}
                  </p>
                </div>
              </div>

              {/* Actions */}
              <div style={{ display: 'flex', gap: 8 }}>
                <button 
                  onClick={() => openOrderDetail(order)}
                  style={{ flex: 1, padding: '10px', borderRadius: 10, background: '#F5F4F1', border: 'none', fontSize: 12, fontWeight: 700, color: '#1A1916', cursor: 'pointer' }}
                >
                  Detail
                </button>
                <button 
                  onClick={() => handlePrint(order)}
                  style={{ padding: '10px 14px', borderRadius: 10, background: '#fff', border: '1px solid #E8E6E1', fontSize: 12, fontWeight: 700, color: '#1A1916', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                >
                  <DuoIcon name="Printer" size={14} color="#1A1916" />
                </button>

                {/* WhatsApp Link */}
                {(() => {
                  const waLink = getWAStrukLink(order, store?.name ?? '')
                  if (!waLink) return null
                  return (
                    <a
                      href={waLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        padding: '10px 14px', borderRadius: 10, background: '#F0FDF4', color: '#16A34A',
                        fontSize: 12, fontWeight: 700, textDecoration: 'none',
                      }}
                    >
                      WHATSAPP
                    </a>
                  )
                })()}
                {order.status === 'pending' && (
                  <button 
                    onClick={() => handleUpdateStatus(order.id, 'confirmed')}
                    style={{ flex: 1, padding: '10px', borderRadius: 10, background: color, border: 'none', fontSize: 12, fontWeight: 700, color: '#fff', cursor: 'pointer' }}
                  >
                    Konfirmasi
                  </button>
                )}
                {order.status === 'confirmed' && (
                  <button 
                    onClick={() => handleUpdateStatus(order.id, 'completed')}
                    style={{ flex: 1, padding: '10px', borderRadius: 10, background: '#16A34A', border: 'none', fontSize: 12, fontWeight: 700, color: '#fff', cursor: 'pointer' }}
                  >
                    Selesaikan
                  </button>
                )}
              </div>
            </div>
          ))}
          {filtered.length === 0 && (
            <div style={{ gridColumn: '1/-1', padding: 48, textAlign: 'center' }}>
              <div style={{ marginBottom: 12, opacity: 0.5 }}>
                <DuoIcon name="Inbox" size={32} color="#A3A098" />
              </div>
              <p style={{ fontSize: 14, color: '#6B6860', margin: 0 }}>
                {hasFilter ? 'Tidak ada pesanan sesuai filter' : 'Belum ada pesanan'}
              </p>
            </div>
          )}
        </div>
      )}

      {/* Detail Modal – rendered via Portal */}
      {selected && typeof document !== 'undefined' && createPortal(
        <div
          onClick={(e) => { if (e.target === e.currentTarget) setSelected(null) }}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.5)',
            zIndex: 99999,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px',
          }}
        >
          <div
            onClick={e => e.stopPropagation()}
            style={{
              background: '#fff',
              borderRadius: 20,
              width: '100%',
              maxWidth: 720,
              maxHeight: '92vh',
              overflowY: 'auto',
              position: 'relative',
              boxShadow: '0 24px 64px rgba(0,0,0,0.25)',
            }}
          >
            <div style={{ padding: 24 }}>
              {/* Header modal */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20 }}>
                <div>
                  <h2 style={{ margin: '0 0 4px', fontSize: 17, fontWeight: 700 }}>Detail Pesanan</h2>
                  <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                    <span style={{ fontSize: 12, fontFamily: 'monospace', color: '#6B6860' }}>
                      #{selected.id.slice(0,8).toUpperCase()}
                    </span>
                      <span style={{
                        fontSize: 10, padding: '2px 8px', borderRadius: 4,
                        background: selected.source === 'POS' ? '#EFF6FF' : '#F0FDF4',
                        color: selected.source === 'POS' ? '#1D4ED8' : '#16A34A',
                        fontWeight: 600, display: 'flex', alignItems: 'center', gap: 4
                      }}>
                        <DuoIcon name={selected.source === 'POS' ? 'Monitor' : 'Globe'} size={10} color={selected.source === 'POS' ? '#1D4ED8' : '#16A34A'} />
                        {selected.source === 'POS' ? 'POS' : (selected.is_dine_in ? 'Dine-in' : 'Online')}
                      </span>
                      {selected.is_dine_in && (
                        <span style={{ 
                          fontSize: 13, padding: '4px 12px', borderRadius: 8, 
                          background: '#EA580C', color: '#fff', fontWeight: 900,
                          boxShadow: '0 4px 12px rgba(234, 88, 12, 0.2)'
                        }}>
                          {selected.table_number ? `MEJA ${selected.table_number}` : 'AMBIL DI TOKO'}
                        </span>
                      )}
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <select
                    value={selected.status}
                    onChange={e => handleUpdateStatus(selected.id, e.target.value)}
                    disabled={updating === selected.id}
                    style={{
                      padding: '6px 10px', borderRadius: 8, fontSize: 12,
                      border: '1px solid #E8E6E1', cursor: 'pointer', outline: 'none',
                      fontFamily: 'inherit', opacity: updating === selected.id ? 0.6 : 1,
                    }}
                  >
                    <option value="pending">Menunggu</option>
                    <option value="confirmed">Dikonfirmasi</option>
                    <option value="completed">Selesai</option>
                    <option value="cancelled">Dibatalkan</option>
                  </select>
                  <button
                    onClick={() => setSelected(null)}
                    style={{
                      width: 32, height: 32, borderRadius: '50%',
                      background: '#F5F4F1', border: 'none',
                      cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
                    }}
                  >
                    <DuoIcon name="X" size={16} color="#6B6860" />
                  </button>
                </div>
              </div>

              {/* Grid Data Pemesan & Pembayaran */}
              <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: isMobile ? 8 : 12, marginBottom: 12 }}>
                {/* Data Pemesan */}
                <div style={{ background: '#FAFAF9', borderRadius: 12, padding: 14 }}>
                  <p style={{ fontSize: 11, fontWeight: 600, color: '#A3A098', margin: '0 0 8px', letterSpacing: 0.5 }}>DATA PEMESAN</p>
                  <p style={{ fontSize: 13, fontWeight: 600, margin: '0 0 2px' }}>{selected.customer_name || '-'}</p>
                  <p style={{ fontSize: 12, color: '#6B6860', margin: '0 0 2px' }}>{selected.customer_phone || '-'}</p>
                  <p style={{ fontSize: 12, color: '#6B6860', margin: 0 }}>
                    {selected.is_dine_in ? (selected.table_number ? `Makan di Tempat (Meja: ${selected.table_number})` : 'Ambil di toko') : (selected.customer_address || '-')}
                  </p>
                  {selected.notes && (
                    <p style={{ fontSize: 11, color: '#A3A098', margin: '6px 0 0', display: 'flex', alignItems: 'center', gap: 6 }}>
                      <DuoIcon name="FileText" size={12} color="#A3A098" /> {selected.notes}
                    </p>
                  )}
                </div>

                {/* Pembayaran */}
                <div style={{ background: '#FAFAF9', borderRadius: 12, padding: 14 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                    <p style={{ fontSize: 11, fontWeight: 600, color: '#A3A098', margin: 0, letterSpacing: 0.5 }}>PEMBAYARAN</p>
                    <span style={{
                      fontSize: 10, fontWeight: 600, padding: '2px 6px', borderRadius: 4,
                      background: selected.payment_status === 'paid' ? '#F0FDF4' :
                                  selected.payment_status === 'failed' ? '#FEF2F2' : '#FEF9C3',
                      color: selected.payment_status === 'paid' ? '#16A34A' :
                             selected.payment_status === 'failed' ? '#DC2626' : '#D97706',
                      display: 'flex', alignItems: 'center', gap: 4
                    }}>
                      <DuoIcon 
                        name={selected.payment_status === 'paid' ? 'CheckCircle2' : 
                             selected.payment_status === 'failed' ? 'XCircle' : 'Loader2'} 
                        size={12} 
                        color={selected.payment_status === 'paid' ? '#16A34A' : 
                               selected.payment_status === 'failed' ? '#DC2626' : '#D97706'} 
                      />
                      {selected.payment_status === 'paid' ? 'Lunas' :
                       selected.payment_status === 'failed' ? 'Gagal' :
                       selected.payment_status === 'expired' ? 'Expired' : 'Belum Bayar'}
                    </span>
                  </div>
                  <p style={{ fontSize: 13, fontWeight: 600, margin: '0 0 4px' }}>{PAY_LABELS[selected.payment_method] || selected.payment_method || 'Cash'}</p>
                  <div style={{ fontSize: 12, color: '#6B6860' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 2 }}>
                      <span>Subtotal</span>
                      <span>{fmt(selected.total - (selected.shipping_cost || 0) + (selected.discount || 0))}</span>
                    </div>
                    {(selected.discount || 0) > 0 && (
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 2, color: '#16A34A' }}>
                        <span>Diskon</span>
                        <span>-{fmt(selected.discount || 0)}</span>
                      </div>
                    )}
                    {(selected.shipping_cost || 0) > 0 && (
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 2 }}>
                        <span>Ongkir</span>
                        <span>{fmt(selected.shipping_cost || 0)}</span>
                      </div>
                    )}
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, color: '#1A1916', marginTop: 4, paddingTop: 4, borderTop: '1px solid #E8E6E1' }}>
                      <span>Total</span>
                      <span style={{ color }}>{fmt(selected.total)}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Item Pesanan */}
              <div style={{ background: '#FAFAF9', borderRadius: 12, padding: 14, marginBottom: 12 }}>
                <p style={{ fontSize: 11, fontWeight: 600, color: '#A3A098', margin: '0 0 10px', letterSpacing: 0.5 }}>ITEM PESANAN</p>
                {selectedItems.length === 0 ? (
                  <p style={{ fontSize: 12, color: '#A3A098', margin: 0 }}>Loading...</p>
                ) : (
                  selectedItems.map((item: any, i: number) => (
                    <div key={i} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6, fontSize: 13 }}>
                      <span>{item.product_name} <span style={{ color: '#A3A098' }}>×{item.qty}</span></span>
                      <span style={{ fontWeight: 600 }}>{fmt(item.price * item.qty)}</span>
                    </div>
                  ))
                )}
              </div>

              {/* PENGIRIMAN & RESI (Hanya untuk Online Order) */}
              {!selected.is_dine_in && selected.source === 'ONLINE' && (
                <div style={{ background: '#F0FDF4', border: '1px solid #BBF7D0', borderRadius: 12, padding: 16, marginBottom: 16 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                    <p style={{ fontSize: 11, fontWeight: 700, color: '#15803D', margin: 0, letterSpacing: 0.5 }}>PENGIRIMAN & RESI</p>
                    {selected.tracking_number && (
                      <span style={{ fontSize: 10, fontWeight: 800, color: '#16A34A', background: '#fff', padding: '2px 8px', borderRadius: 6, border: '1px solid #16A34A' }}>
                        TERSEDIA
                      </span>
                    )}
                  </div>
                  
                  <div style={{ display: 'flex', gap: 8 }}>
                    <input 
                      value={trackingNumber}
                      onChange={e => setTrackingNumber(e.target.value)}
                      placeholder="Masukkan Nomor Resi / Tracking ID..."
                      style={{ 
                        flex: 1, padding: '10px 14px', borderRadius: 10, border: '1.5px solid #BBF7D0', 
                        fontSize: 14, outline: 'none', fontFamily: 'monospace' 
                      }}
                    />
                    <button
                      onClick={() => handleSaveTracking(selected, true)}
                      disabled={sendingTracking || !trackingNumber}
                      style={{ 
                        padding: '0 16px', borderRadius: 10, background: '#16A34A', color: '#fff', 
                        fontSize: 12, fontWeight: 700, border: 'none', cursor: 'pointer', height: 44,
                        opacity: sendingTracking || !trackingNumber ? 0.6 : 1
                      }}
                    >
                      {sendingTracking ? '...' : 'SIMPAN & NOTIFIKASI'}
                    </button>
                  </div>
                  <p style={{ fontSize: 11, color: '#16A34A', marginTop: 8, margin: 0 }}>
                    * Pelanggan akan menerima notifikasi email setelah resi disimpan.
                  </p>
                </div>
              )}

              {/* Tombol aksi */}
              <div style={{ display: 'flex', flexDirection: isMobile ? 'column' : 'row', gap: 8, flexWrap: 'wrap' }}>
                {selected.customer_phone && (
                  <a
                    href={`https://wa.me/${selected.customer_phone.replace(/^0/,'62').replace(/\D/g,'')}?text=${encodeURIComponent(`Halo ${selected.customer_name}, pesanan #${selected.id.slice(0,8).toUpperCase()} sudah kami proses. Total: ${fmt(selected.total)}. Terima kasih!`)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      flex: 1, padding: '10px 12px', background: '#F5F4F1', color: color,
                      textAlign: 'center', borderRadius: 10, fontWeight: 600,
                      fontSize: 13, textDecoration: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                      border: '1px solid #E8E6E1'
                    }}
                  >
                    <DuoIcon name="MessageCircle" size={16} color={color} /> Chat WA
                  </a>
                )}

                {/* Kirim Digital Receipt via WA */}
                {(() => {
                  const waReceiptLink = getWAStrukLink(selected, store.name)
                  if (!waReceiptLink) return null
                  return (
                    <a
                      href={waReceiptLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{
                        flex: 1, padding: '10px 12px', background: '#16A34A', color: '#fff',
                        textAlign: 'center', borderRadius: 10, fontWeight: 600,
                        fontSize: 13, textDecoration: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8
                      }}
                    >
                      <DuoIcon name="Share2" size={16} color="#fff" /> Kirim Struk WA
                    </a>
                  )
                })()}

                {/* Copy Receipt Link */}
                {selected.order_token && (
                  <button
                    onClick={() => {
                      const url = `${window.location.origin}/struk/${selected.order_token}`
                      navigator.clipboard.writeText(url)
                      toast.success('Berhasil', 'Link struk disalin!')
                    }}
                    style={{
                      flex: 1, padding: '10px 12px', background: '#fff', color: '#1A1916',
                      textAlign: 'center', borderRadius: 10, fontWeight: 600,
                      fontSize: 13, border: '1px solid #E8E6E1',
                      display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, cursor: 'pointer'
                    }}
                  >
                    <DuoIcon name="Copy" size={16} color="#1A1916" /> Salin Link
                  </button>
                )}

                <button
                  onClick={() => handlePrint(selected)}
                  style={{
                    padding: '10px 12px', background: '#fff', color: '#1A1916',
                    textAlign: 'center', borderRadius: 10, fontWeight: 600,
                    fontSize: 13, border: '1px solid #E8E6E1',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, cursor: 'pointer'
                  }}
                >
                  <DuoIcon name="Printer" size={16} color="#1A1916" /> Cetak
                </button>
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Printing Portal */}
      {printingOrder && typeof document !== 'undefined' && createPortal(
        <div id="print-receipt-portal">
          <ReceiptView 
            store={store} 
            receipt={{
              order: printingOrder as any,
              items: (printingOrder.order_items || []).map(i => ({ 
                name: i.product_name, 
                qty: i.qty, 
                price: i.price 
              })),
              subtotal: (printingOrder.total || 0) + (printingOrder.discount || 0) - (printingOrder.shipping_cost || 0),
              discount: printingOrder.discount || 0,
              grandTotal: printingOrder.total || 0,
              payMethod: printingOrder.payment_method || 'cash',
              paid: printingOrder.payment_method === 'cash' ? printingOrder.total : printingOrder.total,
              change: 0,
              notes: printingOrder.notes || undefined
            }} 
          />
        </div>,
        document.body
      )}
    </div>
  )
}

