'use client'
import { getStoreLabel, getStoreUrl } from '@/lib/constants'
import { useState } from 'react'
import { 
  Search, 
  Filter, 
  ExternalLink, 
  MoreVertical, 
  Calendar, 
  ShoppingBag,
  User,
  ShieldAlert,
  ShieldCheck,
  Zap,
  Star,
  Smartphone
} from 'lucide-react'
import Link from 'next/link'

const PLANS = ['trial', 'starter', 'pro', 'lifetime']
const PLAN_CONFIG: Record<string, { bg: string; text: string; label: string; icon: any }> = {
  trial:      { bg: '#F8F9FA', text: '#8A7060', label: 'TRIAL', icon: ClockIcon },
  starter:    { bg: '#F5EBE0', text: '#C4622A', label: 'STARTER', icon: Zap },
  pro:        { bg: '#FDF4FF', text: '#A21CAF', label: 'PRO', icon: Star },
  lifetime:   { bg: '#E6F1FB', text: '#185FA5', label: 'LIFETIME', icon: ShieldCheck },
}

function ClockIcon(props: any) {
  return <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
}

export default function StoresClient({ stores: initial }: { stores: any[] }) {
  const [stores, setStores] = useState(initial)
  const [search, setSearch] = useState('')
  const [filterPlan, setFilterPlan] = useState('all')
  const [loading, setLoading] = useState<string | null>(null)

  const filtered = stores.filter((s) => {
    const sName = s.name || ''
    const sEmail = s.email || ''
    const sSubdomain = s.subdomain || ''
    const matchSearch = !search ||
      sName.toLowerCase().includes(search.toLowerCase()) ||
      sEmail.toLowerCase().includes(search.toLowerCase()) ||
      sSubdomain.toLowerCase().includes(search.toLowerCase())
    const matchPlan = filterPlan === 'all' || s.plan === filterPlan
    return matchSearch && matchPlan
  })

  async function updateStore(id: string, updates: Record<string, any>) {
    setLoading(id)
    const res = await fetch('/api/admin/stores/update', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        storeId: id,
        updates
      })
    })

    if (res.ok) {
      setStores((prev) =>
        prev.map((s) => s.id === id ? { ...s, ...updates } : s)
      )
    } else {
      const err = await res.json()
      alert('Gagal update store: ' + (err.error || 'Unknown error'))
    }
    setLoading(null)
  }

  return (
    <div style={{ padding: '40px' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '32px' }}>
        <div>
          <h1 style={{ fontSize: '28px', fontWeight: 800, color: '#1A0F08', letterSpacing: '-0.02em', margin: 0 }}>
            Registri Merchant
          </h1>
          <p style={{ fontSize: '14px', color: '#8A7060', marginTop: '4px' }}>
            Total {stores.length} toko terdaftar | {stores.filter(s => s.status === 'active').length} Aktif
          </p>
        </div>
        
        <div style={{ display: 'flex', gap: '12px' }}>
          <div style={{ position: 'relative' }}>
            <Search style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#B4A898' }} size={16} />
            <input 
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Cari merchant..."
              style={{ 
                padding: '12px 16px 12px 38px', borderRadius: '14px', border: '1px solid #F5EBE0', 
                width: '260px', fontSize: '14px', outline: 'none', background: '#fff',
                boxShadow: '0 2px 6px rgba(0,0,0,0.02)'
              }}
            />
          </div>
          <select
            value={filterPlan}
            onChange={(e) => setFilterPlan(e.target.value)}
            style={{
              padding: '12px 16px', border: '1px solid #F5EBE0',
              borderRadius: '14px', fontSize: '14px', background: '#fff',
              outline: 'none', cursor: 'pointer', color: '#1A0F08', fontWeight: 600
            }}
          >
            <option value="all">Filer: Semua Plan</option>
            {PLANS.map((p) => (
              <option key={p} value={p}>{p.toUpperCase()}</option>
            ))}
          </select>
        </div>
      </div>

      <div style={{ 
        background: '#fff', borderRadius: '24px', border: '1px solid #F5EBE0', 
        boxShadow: '0 8px 30px -4px rgba(0,0,0,0.04)', overflow: 'hidden' 
      }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ background: '#FDFCFB', borderBottom: '1px solid #F5EBE0' }}>
              {['Info Merchant', 'Identitas Pemilik', 'Paket', 'Status', 'Vol Bulanan', 'Aksi'].map(h => (
                <th key={h} style={{ 
                  padding: '16px 32px', textAlign: 'left', 
                  fontSize: '11px', fontWeight: 700, color: '#B4A898',
                  textTransform: 'uppercase', letterSpacing: '0.1em'
                }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filtered.map((store) => {
              const isLoading = loading === store.id
              return (
                <tr key={store.id} style={{ 
                  borderBottom: '1px solid #FDFCFB',
                  opacity: isLoading ? 0.6 : 1,
                  transition: 'opacity 0.2s'
                }}>
                  <td style={{ padding: '20px 32px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <div style={{ 
                        width: '40px', height: '40px', borderRadius: '12px', 
                        background: '#FDFCFB', border: '1px solid #F5EBE0',
                        display: 'flex', alignItems: 'center', justifyContent: 'center'
                      }}>
                        <ShoppingBag size={18} color="#C4622A" />
                      </div>
                      <div>
                        <div style={{ fontWeight: 700, color: '#1A0F08', fontSize: '14px' }}>{store.name}</div>
                        <div style={{ color: '#8A7060', fontSize: '12px' }}>{getStoreLabel(store.subdomain || '')}</div>
                      </div>
                    </div>
                  </td>

                  <td style={{ padding: '20px 32px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#4D4A45', fontSize: '13px', marginBottom: '4px', fontWeight: 600 }}>
                      <User size={14} opacity={0.5} />
                      {store.email}
                    </div>
                    <div style={{ color: '#B4A898', fontSize: '10px', fontFamily: 'monospace' }}>
                      ID: {store.user_id?.slice(0, 16)}...
                    </div>
                  </td>

                  <td style={{ padding: '20px 32px' }}>
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                      {(() => {
                        const planKey = (store.plan || 'trial').toLowerCase()
                        const cfg = PLAN_CONFIG[planKey] || PLAN_CONFIG['trial']
                        const PlanIcon = cfg.icon
                        return (
                          <>
                            <PlanIcon size={14} color={cfg.text} />
                            <select
                              value={store.plan}
                              disabled={isLoading}
                              onChange={(e) => updateStore(store.id, { plan: e.target.value })}
                              style={{
                                padding: '4px 10px', borderRadius: '12px',
                                border: 'none', fontSize: '11px', fontWeight: 800,
                                background: cfg.bg, color: cfg.text,
                                cursor: 'pointer', outline: 'none',
                              }}
                            >
                              {PLANS.map((p) => (
                                <option key={p} value={p}>{p.toUpperCase()}</option>
                              ))}
                            </select>
                          </>
                        )
                      })()}
                    </div>
                  </td>

                  <td style={{ padding: '20px 32px' }}>
                    {store.status === 'pending_payment' ? (
                      <button
                        disabled={isLoading}
                        onClick={() => updateStore(store.id, { status: 'active' })}
                        style={{
                          padding: '8px 14px', borderRadius: '20px', border: 'none',
                          fontSize: '11px', fontWeight: 800, cursor: 'pointer',
                          background: '#FFFBEB', color: '#B45309',
                          display: 'flex', alignItems: 'center', gap: '6px',
                          boxShadow: '0 0 0 2px #FEF3C7'
                        }}
                      >
                        <ClockIcon size={14} />
                        VERIFIKASI BAYAR
                      </button>
                    ) : (
                      <button
                        disabled={isLoading}
                        onClick={() => updateStore(store.id, {
                          status: store.status === 'active' ? 'suspended' : 'active'
                        })}
                        style={{
                          padding: '6px 14px', borderRadius: '20px', border: 'none',
                          fontSize: '11px', fontWeight: 800, cursor: 'pointer',
                          background: store.status === 'active' ? '#D8F3DC' : '#FCEBEB',
                          color: store.status === 'active' ? '#2D6A4F' : '#A32D2D',
                          display: 'flex', alignItems: 'center', gap: '6px'
                        }}
                      >
                        {store.status === 'active' ? <ShieldCheck size={14} /> : <ShieldAlert size={14} />}
                        {store.status === 'active' ? 'AKTIF' : 'DIBLOKIR'}
                      </button>
                    )}
                  </td>

                  <td style={{ padding: '20px 32px' }}>
                    <div style={{ fontWeight: 700, color: '#1A0F08', fontSize: '16px' }}>{store.orders_this_month}</div>
                    <div style={{ fontSize: '10px', color: '#B4A898', fontWeight: 700 }}>PESANAN</div>
                  </td>

                  <td style={{ padding: '20px 32px' }}>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      {store.plan === 'trial' && (
                        <button
                          disabled={isLoading}
                          onClick={() => {
                            const d = new Date()
                            d.setDate(d.getDate() + 30)
                            updateStore(store.id, { trial_ends_at: d.toISOString() })
                          }}
                          style={{
                            padding: '8px 12px', borderRadius: '10px',
                            border: '1px solid #F5EBE0', fontSize: '11px',
                            background: '#fff', color: '#1A0F08', fontWeight: 700,
                            cursor: 'pointer', transition: 'all 0.2s'
                          }}
                        >
                          +30d
                        </button>
                      )}
                      <Link
                        href={`/admin/stores/${store.id}`}
                        style={{
                          padding: '8px 16px', borderRadius: '10px',
                          border: 'none', background: '#3D1F0D', color: '#fff',
                          fontSize: '11px', fontWeight: 700, textDecoration: 'none',
                          display: 'flex', alignItems: 'center', gap: '6px'
                        }}
                      >
                        Detail
                      </Link>
                      <a
                        href={getStoreUrl(store.subdomain)}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{
                          width: '36px', height: '36px', borderRadius: '10px',
                          border: '1px solid #F5EBE0', background: '#fff',
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          color: '#C4622A', transition: 'all 0.2s'
                        }}
                      >
                        <ExternalLink size={16} />
                      </a>
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
