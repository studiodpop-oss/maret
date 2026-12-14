'use client'
import { getStoreLabel, getStoreUrl } from '@/lib/constants'
import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { 
  Globe, 
  LogIn, 
  PauseCircle, 
  PlayCircle, 
  Users, 
  List, 
  Edit2, 
  Save, 
  Store as StoreIcon,
  ChevronLeft,
  Mail,
  Phone,
  MapPin,
  Calendar,
  CreditCard,
  ShoppingBag,
  DollarSign,
  User as UserIcon,
  Smartphone,
  Info
} from 'lucide-react'

interface SellerSummary {
  store_id: string; store_name: string; subdomain: string
  store_status: string; plan: string | null; owner_email: string | null
  total_revenue: number; gmv: number; total_orders: number
  unique_customers: number; avg_order_value: number
  orders_this_month: number; revenue_this_month: number
  active_products: number; max_products: number
  store_created_at: string; last_order_at: string | null; user_id?: string
  // Additional fields from stores table
  phone?: string | null
  address?: string | null
  city?: string | null
  province?: string | null
  whatsapp_number?: string | null
  instagram_url?: string | null
}

const orderBadge = (status: string) => ({
  bg: status === 'completed' ? '#D8F3DC' : status === 'pending' ? '#FEF3C7' : status === 'confirmed' ? '#E0F2FE' : '#FCEBEB',
  color: status === 'completed' ? '#2D6A4F' : status === 'pending' ? '#92400E' : status === 'confirmed' ? '#075985' : '#A32D2D',
  label: status === 'completed' ? 'SELESAI' : status === 'pending' ? 'PENDING' : status === 'confirmed' ? 'DIPROSES' : 'BATAL',
})

export default function StoreDetailPage() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const [store, setStore] = useState<SellerSummary | null>(null)
  const [buyers, setBuyers] = useState<any[]>([])
  const [transactions, setTransactions] = useState<any[]>([])
  const [logs, setLogs] = useState<any[]>([])
  const [notes, setNotes] = useState('')
  const [saving, setSaving] = useState(false)
  const [notesSaved, setNotesSaved] = useState(false)
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState<'buyers' | 'transactions' | 'logs'>('buyers')
  const [impersonateUrl, setImpersonateUrl] = useState<string | null>(null)

  useEffect(() => { fetchAll() }, [id])

  async function fetchAll() {
    setLoading(true)
    const res = await fetch(`/api/admin/stores/${id}`)
    const payload = res.ok ? await res.json() : null
    const raw = payload?.store

    if (raw) {
      setStore({
        store_id: raw.id,
        store_name: raw.name,
        subdomain: raw.subdomain,
        store_status: raw.status,
        plan: raw.plan,
        owner_email: raw.owner_email || '-',
        total_revenue: raw.total_revenue,
        gmv: raw.total_revenue,
        total_orders: raw.total_orders,
        unique_customers: raw.unique_customers,
        avg_order_value: raw.total_orders ? raw.total_revenue / raw.total_orders : 0,
        orders_this_month: raw.orders_this_month,
        revenue_this_month: raw.revenue_this_month,
        active_products: raw.active_products,
        max_products: raw.max_products || 20,
        store_created_at: raw.created_at,
        last_order_at: raw.last_order_at,
        user_id: raw.user_id,
        phone: raw.phone,
        address: raw.address,
        city: raw.city,
        province: raw.province,
        whatsapp_number: raw.whatsapp_number,
        instagram_url: raw.instagram_url,
      })
      setNotes(raw.admin_notes || '')
    } else {
      console.error('Store fetch error:', payload?.error)
    }

    setTransactions(payload?.orders || [])
    setBuyers(payload?.customers || [])
    setLogs(payload?.logs || [])

    setLoading(false)
  }

  async function handleImpersonate() {
    if (!store?.user_id) return
    const res = await fetch('/api/admin/impersonate', { 
      method: 'POST', 
      headers: { 'Content-Type': 'application/json' }, 
      body: JSON.stringify({ userId: store.user_id }) 
    })
    const result = await res.json()
    if (result.url) setImpersonateUrl(result.url)
    else alert('Gagal impersonate: ' + (result.error || 'Unknown error'))
  }

  async function handleToggleStatus() {
    if (!store) return
    const newStatus = store.store_status === 'active' ? 'suspended' : 'active'
    
    const res = await fetch('/api/admin/stores/update', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        storeId: id,
        updates: { status: newStatus }
      })
    })

    if (res.ok) fetchAll()
    else {
      const err = await res.json()
      alert('Gagal update status: ' + (err.error || 'Unknown error'))
    }
  }

  async function handleSaveNotes() {
    setSaving(true)
    const res = await fetch('/api/admin/stores/update', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        storeId: id,
        updates: { admin_notes: notes || null }
      })
    })

    if (!res.ok) {
      const err = await res.json()
      alert('Gagal simpan catatan: ' + (err.error || 'Unknown error'))
    } else {
      setNotesSaved(true)
      setTimeout(() => setNotesSaved(false), 2500)
    }
    
    setSaving(false)
  }

  if (loading) return <div style={{ padding: '60px', textAlign: 'center', color: '#B4A898' }}>Memuat data merchant lengkap...</div>

  if (!store) return (
    <div style={{ padding: '60px', textAlign: 'center' }}>
      <p style={{ color: '#8A7060' }}>Toko tidak ditemukan.</p>
      <Link href="/admin/stores" style={{ color: '#C4622A', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6, justifyContent: 'center' }}>
        <ChevronLeft size={16} /> Kembali ke Hub
      </Link>
    </div>
  )

  return (
    <div style={{ padding: '32px' }}>

      {/* Impersonate Modal */}
      {impersonateUrl && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(26,15,8,0.5)',
          backdropFilter: 'blur(6px)', display: 'flex', alignItems: 'center',
          justifyContent: 'center', zIndex: 1000
        }} onClick={() => setImpersonateUrl(null)}>
          <div onClick={e => e.stopPropagation()} style={{
            background: '#fff', borderRadius: '24px', padding: '32px',
            width: '500px', boxShadow: '0 25px 50px rgba(0,0,0,0.25)'
          }}>
            <h2 style={{ fontSize: '18px', fontWeight: 700, color: '#1A0F08', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: 8 }}>
              <LogIn size={20} color="#C4622A" /> Link Masuk Seller
            </h2>
            <p style={{ fontSize: '13px', color: '#8A7060', marginBottom: '20px', lineHeight: '1.6' }}>
              Link ini hanya berlaku sekali. Untuk menghindari keluar dari sesi admin, <strong>buka link di jendela Incognito / Private</strong> atau browser lain.
            </p>
            <div style={{
              padding: '14px', background: '#FDFCFB', borderRadius: '12px',
              border: '1px solid #F5EBE0', fontSize: '10px', fontFamily: 'monospace',
              color: '#4D4A45', wordBreak: 'break-all', marginBottom: '16px'
            }}>
              {impersonateUrl}
            </div>
            <div style={{ display: 'flex', gap: '10px' }}>
              <button
                onClick={() => { navigator.clipboard.writeText(impersonateUrl) }}
                style={{
                  flex: 1, padding: '12px', borderRadius: '12px', border: 'none',
                  background: '#3D1F0D', color: '#fff', fontWeight: 700, cursor: 'pointer'
                }}
              >
                Salin Link
              </button>
              <button
                onClick={() => setImpersonateUrl(null)}
                style={{
                  padding: '12px 20px', borderRadius: '12px', border: '1px solid #F5EBE0',
                  background: '#fff', color: '#8A7060', fontWeight: 600, cursor: 'pointer'
                }}
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Header & Back */}
      <div style={{ marginBottom: '32px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <button 
            onClick={() => router.back()}
            style={{ width: '40px', height: '40px', borderRadius: '12px', border: '1px solid #F5EBE0', background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}
          >
            <ChevronLeft size={20} color="#8A7060" />
          </button>
          <div>
            <div style={{ fontSize: '12px', fontWeight: 700, color: '#C4622A', textTransform: 'uppercase', letterSpacing: '0.1em' }}>Hub Merchant Premium</div>
            <h1 style={{ fontSize: '24px', fontWeight: 800, color: '#1A0F08', margin: 0 }}>{store.store_name}</h1>
          </div>
        </div>
        
        <div style={{ display: 'flex', gap: '12px' }}>
          <a 
            href={getStoreUrl(store.subdomain)} 
            target="_blank" 
            style={{ 
              display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 16px', borderRadius: '12px', 
              background: '#fff', border: '1px solid #F5EBE0', color: '#1A0F08', fontSize: '13px', fontWeight: 600, textDecoration: 'none' 
            }}
          >
            <Globe size={16} color="#C4622A" /> Kunjungi Toko
          </a>
          <button 
            onClick={handleImpersonate}
            style={{ 
              display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 16px', borderRadius: '12px', 
              background: 'linear-gradient(135deg, #1A0F08 0%, #3D1F0D 100%)', color: '#fff', fontSize: '13px', fontWeight: 600, border: 'none', cursor: 'pointer' 
            }}
          >
            <LogIn size={16} /> Masuk Sebagai Seller
          </button>
        </div>
      </div>

      {/* Main KPI Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '20px', marginBottom: '32px' }}>
        {[
          { label: 'Pendapatan Platform', value: `Rp ${store.total_revenue.toLocaleString('id-ID')}`, icon: DollarSign, color: '#16A34A' },
          { label: 'Total Penjualan', value: store.total_orders, icon: ShoppingBag, color: '#1D4ED8' },
          { label: 'Produk Aktif', value: store.active_products || 0, icon: List, color: '#C4622A' },
          { label: 'Pelanggan', value: buyers.length, icon: Users, color: '#7C3AED' },
        ].map(kpi => (
          <div key={kpi.label} style={{ background: '#fff', borderRadius: '24px', padding: '24px', border: '1px solid #F5EBE0', boxShadow: '0 4px 12px rgba(0,0,0,0.02)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
              <div style={{ width: '36px', height: '36px', borderRadius: '10px', background: `${kpi.color}10`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <kpi.icon size={18} color={kpi.color} />
              </div>
              <div style={{ fontSize: '11px', fontWeight: 700, color: '#8A7060', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{kpi.label}</div>
            </div>
            <div style={{ fontSize: '20px', fontWeight: 800, color: '#1A0F08' }}>{kpi.value.toLocaleString('id-ID')}</div>
          </div>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: '32px' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
          {/* Detailed Merchant Information */}
          <div style={{ background: '#fff', borderRadius: '24px', border: '1px solid #F5EBE0', padding: '32px', boxShadow: '0 8px 32px rgba(0,0,0,0.02)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '24px' }}>
              <Info size={20} color="#C4622A" />
              <h2 style={{ fontSize: '18px', fontWeight: 700, color: '#1A0F08' }}>Identitas Lengkap Merchant</h2>
            </div>
            
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '32px' }}>
              <div style={{ display: 'grid', gap: '20px' }}>
                <IdentityRow icon={StoreIcon} label="Nama Bisnis" value={store.store_name} />
                <IdentityRow icon={Globe} label="Subdomain" value={getStoreLabel(store.subdomain)} />
                <IdentityRow icon={Smartphone} label="WhatsApp" value={store.whatsapp_number || 'Belum diisi'} />
              </div>
              <div style={{ display: 'grid', gap: '20px' }}>
                <IdentityRow icon={UserIcon} label="Email Pemilik" value={store.owner_email || '-'} />
                <IdentityRow icon={Mail} label="No. Telepon" value={store.phone || 'Belum diisi'} />
                <IdentityRow icon={MapPin} label="Lokasi" value={`${store.city || ''}, ${store.province || ''}`.trim() || 'Lokasi belum diatur'} />
                <IdentityRow icon={Calendar} label="Member Sejak" value={new Date(store.store_created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })} />
              </div>
            </div>
            
            <div style={{ marginTop: '32px', paddingTop: '32px', borderTop: '1px solid #FDFCFB', display: 'flex', gap: '24px' }}>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: '11px', fontWeight: 700, color: '#B4A898', textTransform: 'uppercase', marginBottom: '8px' }}>Catatan Internal Admin</div>
                <textarea 
                  value={notes} 
                  onChange={e => setNotes(e.target.value)}
                  placeholder="Tambahkan observasi pribadi tentang merchant ini..."
                  style={{ width: '100%', padding: '16px', borderRadius: '16px', border: '1px solid #F5EBE0', background: '#FDFCFB', fontSize: '13px', outline: 'none', resize: 'none', height: '100px' }}
                />
                <button 
                  onClick={handleSaveNotes}
                  disabled={saving}
                  style={{ marginTop: '12px', padding: '10px 20px', borderRadius: '10px', background: notesSaved ? '#2D6A4F' : '#3D1F0D', color: '#fff', border: 'none', fontWeight: 600, fontSize: '13px', cursor: 'pointer', transition: 'background 0.3s' }}
                >
                  {saving ? 'Menyimpan...' : notesSaved ? 'Berhasil Tersimpan' : 'Simpan Catatan Admin'}
                </button>
              </div>
            </div>
          </div>

          {/* Activity Tabs */}
          <div style={{ background: '#fff', borderRadius: '24px', border: '1px solid #F5EBE0', overflow: 'hidden' }}>
            <div style={{ display: 'flex', background: '#FDFCFB', borderBottom: '1px solid #F5EBE0' }}>
              <button 
                onClick={() => setTab('buyers')}
                style={{ 
                  flex: 1, padding: '20px', border: 'none', background: 'none', cursor: 'pointer',
                  fontSize: '14px', fontWeight: 700, color: tab === 'buyers' ? '#C4622A' : '#8A7060',
                  borderBottom: tab === 'buyers' ? '2px solid #C4622A' : 'none'
                }}
              >
                Basis Pelanggan ({buyers.length})
              </button>
              <button 
                onClick={() => setTab('transactions')}
                style={{ 
                  flex: 1, padding: '20px', border: 'none', background: 'none', cursor: 'pointer',
                  fontSize: '14px', fontWeight: 700, color: tab === 'transactions' ? '#C4622A' : '#8A7060',
                  borderBottom: tab === 'transactions' ? '2px solid #C4622A' : 'none'
                }}
              >
                Transaksi Terbaru ({transactions.length})
              </button>
              <button 
                onClick={() => setTab('logs')}
                style={{ 
                  flex: 1, padding: '20px', border: 'none', background: 'none', cursor: 'pointer',
                  fontSize: '14px', fontWeight: 700, color: tab === 'logs' ? '#C4622A' : '#8A7060',
                  borderBottom: tab === 'logs' ? '2px solid #C4622A' : 'none'
                }}
              >
                Log Perubahan ({logs.length})
              </button>
            </div>

            <div style={{ minHeight: '400px' }}>
              {tab === 'buyers' ? (
                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                  <thead>
                    <tr style={{ textAlign: 'left', borderBottom: '1px solid #F5EBE0' }}>
                      {['Pelanggan', 'Total Belanja', 'Pesanan', 'Terakhir Dilihat'].map(h => (
                        <th key={h} style={{ padding: '16px 32px', fontSize: '11px', fontWeight: 700, color: '#B4A898', textTransform: 'uppercase' }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {buyers.length === 0 ? (
                      <tr><td colSpan={4} style={{ padding: '60px', textAlign: 'center', color: '#B4A898' }}>Belum ada pelanggan.</td></tr>
                    ) : buyers.map(b => (
                      <tr key={b.id} style={{ borderBottom: '1px solid #FDFCFB' }}>
                        <td style={{ padding: '16px 32px' }}>
                          <div style={{ fontWeight: 600, color: '#1A0F08' }}>{b.name || 'Anonymous'}</div>
                          <div style={{ fontSize: '11px', color: '#8A7060' }}>{b.phone || 'No phone'}</div>
                        </td>
                        <td style={{ padding: '16px 32px', color: '#16A34A', fontWeight: 700 }}>Rp {b.total_spent.toLocaleString('id-ID')}</td>
                        <td style={{ padding: '16px 32px', fontWeight: 600 }}>{b.total_orders}</td>
                        <td style={{ padding: '16px 32px', fontSize: '12px', color: '#B4A898' }}>{new Date(b.created_at).toLocaleDateString('id-ID')}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : tab === 'transactions' ? (
                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                  <thead>
                    <tr style={{ textAlign: 'left', borderBottom: '1px solid #F5EBE0' }}>
                      {['ID Pesanan', 'Jumlah', 'Sumber', 'Status', 'Tanggal'].map(h => (
                        <th key={h} style={{ padding: '16px 32px', fontSize: '11px', fontWeight: 700, color: '#B4A898', textTransform: 'uppercase' }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {transactions.length === 0 ? (
                      <tr><td colSpan={5} style={{ padding: '60px', textAlign: 'center', color: '#B4A898' }}>Tidak ada transaksi.</td></tr>
                    ) : transactions.map(tx => {
                      const badge = orderBadge(tx.status)
                      return (
                        <tr key={tx.id} style={{ borderBottom: '1px solid #FDFCFB' }}>
                          <td style={{ padding: '16px 32px', fontFamily: 'monospace', fontSize: '12px', color: '#8A7060' }}>#{tx.id.slice(0, 8).toUpperCase()}</td>
                          <td style={{ padding: '16px 32px', fontWeight: 700 }}>Rp {tx.total.toLocaleString('id-ID')}</td>
                          <td style={{ padding: '16px 32px', fontSize: '11px', fontWeight: 800 }}>{tx.source}</td>
                          <td style={{ padding: '16px 32px' }}>
                            <span style={{ padding: '4px 10px', borderRadius: '8px', fontSize: '9px', fontWeight: 800, background: badge.bg, color: badge.color }}>{badge.label}</span>
                          </td>
                          <td style={{ padding: '16px 32px', fontSize: '12px', color: '#B4A898' }}>{new Date(tx.created_at).toLocaleDateString('id-ID')}</td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              ) : (
                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                  <thead>
                    <tr style={{ textAlign: 'left', borderBottom: '1px solid #F5EBE0' }}>
                      {['Waktu', 'Aksi Log', 'Detail Perubahan'].map(h => (
                        <th key={h} style={{ padding: '16px 32px', fontSize: '11px', fontWeight: 700, color: '#B4A898', textTransform: 'uppercase' }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {logs.length === 0 ? (
                      <tr><td colSpan={3} style={{ padding: '60px', textAlign: 'center', color: '#B4A898' }}>Belum ada log aktivitas untuk merchant ini.</td></tr>
                    ) : logs.map((log: any) => (
                      <tr key={log.id} style={{ borderBottom: '1px solid #FDFCFB' }}>
                        <td style={{ padding: '16px 32px', fontSize: '12px', color: '#8A7060' }}>
                          {new Date(log.created_at).toLocaleString('id-ID')}
                        </td>
                        <td style={{ padding: '16px 32px', fontWeight: 600, fontSize: '12px' }}>
                          <span style={{ padding: '4px 8px', background: '#F5EBE0', borderRadius: '6px', color: '#8A7060' }}>
                            {log.action}
                          </span>
                        </td>
                        <td style={{ padding: '16px 32px', fontSize: '12px', color: '#B4A898', fontFamily: 'monospace', maxWidth: '300px', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {JSON.stringify(log.details)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>

        {/* Sidebar Actions */}
        <div style={{ display: 'grid', gap: '20px', alignContent: 'start' }}>
          <div style={{ background: '#fff', borderRadius: '24px', border: '1px solid #F5EBE0', padding: '24px' }}>
            <h3 style={{ fontSize: '14px', fontWeight: 700, color: '#1A0F08', marginBottom: '20px' }}>Subscription & Plan</h3>
            <div style={{ padding: '16px', borderRadius: '16px', background: '#FDFCFB', border: '1px solid #F5EBE0', marginBottom: '16px' }}>
              <div style={{ fontSize: '10px', fontWeight: 700, color: '#B4A898', textTransform: 'uppercase', marginBottom: '4px' }}>Current Plan</div>
              <div style={{ fontSize: '18px', fontWeight: 800, color: '#C4622A' }}>{(store.plan || 'trial').toUpperCase()}</div>
              <div style={{ fontSize: '11px', color: '#8A7060', marginTop: '4px' }}>Max Products: {store.max_products}</div>
            </div>
            
            <div style={{ display: 'grid', gap: '10px' }}>
              <button 
                onClick={handleToggleStatus}
                style={{ 
                  width: '100%', padding: '12px', borderRadius: '12px', border: 'none', cursor: 'pointer',
                  background: store.store_status === 'active' ? '#FFFBEB' : '#D8F3DC',
                  color: store.store_status === 'active' ? '#B45309' : '#2D6A4F',
                  fontWeight: 700, fontSize: '13px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px'
                }}
              >
                {store.store_status === 'active' ? <PauseCircle size={16} /> : <PlayCircle size={16} />} 
                {store.store_status === 'active' ? 'Blokir Merchant' : 'Aktifkan Merchant'}
              </button>
            </div>
          </div>

          <div style={{ background: '#FCEBEB', borderRadius: '24px', padding: '24px', border: '1px solid #FEE2E2' }}>
            <h3 style={{ fontSize: '14px', fontWeight: 700, color: '#A32D2D', marginBottom: '12px' }}>Privacy Warning</h3>
            <p style={{ fontSize: '12px', color: '#A32D2D', lineHeight: '1.6', margin: 0 }}>
              Accessing owner identity data is logged. Impersonating merchants should only be done for debugging or direct support requests.
            </p>
          </div>
          
          <div style={{ background: '#fff', borderRadius: '24px', border: '1px solid #F5EBE0', padding: '24px' }}>
            <h3 style={{ fontSize: '14px', fontWeight: 700, color: '#1A0F08', marginBottom: '16px' }}>Owner ID Reference</h3>
            <div style={{ padding: '12px', background: '#FDFCFB', borderRadius: '10px', fontSize: '10px', fontFamily: 'monospace', color: '#8A7060', wordBreak: 'break-all' }}>
              {store.user_id}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function IdentityRow({ icon: Icon, label, value }: { icon: any; label: string; value: string }) {
  return (
    <div style={{ display: 'flex', gap: '16px' }}>
      <div style={{ width: '40px', height: '40px', background: '#FDFCFB', borderRadius: '10px', border: '1px solid #F5EBE0', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
        <Icon size={18} color="#B4A898" />
      </div>
      <div>
        <div style={{ fontSize: '11px', fontWeight: 700, color: '#B4A898', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{label}</div>
        <div style={{ fontSize: '15px', fontWeight: 600, color: '#1A0F08' }}>{value}</div>
      </div>
    </div>
  )
}
