'use client'
import { getStoreLabel, getStoreUrl } from '@/lib/constants'
import { useEffect, useState } from 'react'
import { CheckCircle, AlertCircle, Clock, Search, Filter, Settings, Plus, Trash2, Save, X } from 'lucide-react'

interface DbPlan { id: string; name: string; display_name: string; price: number; discount_percent: number; sort_order: number; is_active: boolean }
interface DbFeature { id?: string; plan_name: string; feature_key: string; feature_label: string; enabled: boolean; limit_value: number | null }

interface BillingRow {
  id: string; store_id: string; period: string; amount: number; status: string;
  payment_method: string | null; paid_at: string | null; notes: string | null; created_at: string;
  discount_amount: number | null;
  store?: { id: string; name: string; subdomain: string; plan: string; trial_expires_at?: string | null }
}

const AVAILABLE_FEATURES = [
  { key: 'max_products', label: 'Batas Produk Aktif', isLimit: true },
  { key: 'max_orders_per_month', label: 'Batas Transaksi/Bulan', isLimit: true },
  { key: 'pos', label: 'Kasir Digital (POS)', isLimit: false },
  { key: 'online_store', label: 'Toko Online Mandiri', isLimit: false },
  { key: 'sales_reports', label: 'Laporan Penjualan Lengkap', isLimit: false },
  { key: 'inventory_pro', label: 'Stok & Inventaris (Pro)', isLimit: false },
  { key: 'staff_management', label: 'Manajemen Staff & Akses', isLimit: false },
  { key: 'multi_branch', label: 'Manajemen Multi-Cabang', isLimit: false },
  { key: 'payment_midtrans', label: 'Integrasi Midtrans (Otomatis)', isLimit: false },
  { key: 'qris_payment', label: 'Pembayaran QRIS', isLimit: false },
  { key: 'dine_in_qr', label: 'Dine-in QR Order', isLimit: false },
  { key: 'print_receipt', label: 'Print Receipt (Cetak Struk)', isLimit: false },
  { key: 'printer_auto', label: 'Printer Auto Link', isLimit: false },
  { key: 'max_cashiers', label: 'Batas Kasir Aktif', isLimit: true },
  { key: 'unlimited_banners', label: 'Batas Banner Toko', isLimit: true },
  { key: 'telegram_notif', label: 'Notifikasi Telegram', isLimit: false },
  { key: 'order_whatsapp', label: 'Order via WhatsApp', isLimit: false },
  { key: 'analytics_pro', label: 'Dashboard Analitik Pro', isLimit: false },
  { key: 'unlimited_all', label: 'Semua Fitur Tanpa Batas', isLimit: false },
  { key: 'dedicated_am', label: 'Dedicated Account Manager', isLimit: false },
  { key: 'custom_api', label: 'Custom API / Integration', isLimit: false },
  { key: 'prio_support', label: 'Prioritas Support 24/7', isLimit: false },
]

export default function BillingPage() {
  const [billings, setBillings] = useState<BillingRow[]>([])
  const [stores, setStores] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('all')
  const [showPayModal, setShowPayModal] = useState(false)
  const [selectedBilling, setSelectedBilling] = useState<BillingRow | null>(null)
  
  const [payMethod, setPayMethod] = useState('Transfer BCA')
  const [payDate, setPayDate] = useState(new Date().toISOString().split('T')[0])
  const [payNotes, setPayNotes] = useState('')
  const [payDiscount, setPayDiscount] = useState(0)
  
  const [dbPlans, setDbPlans] = useState<DbPlan[]>([])
  const [dbFeatures, setDbFeatures] = useState<DbFeature[]>([])
  const [activeTrials, setActiveTrials] = useState<any[]>([])

  const [showEditPlanModal, setShowEditPlanModal] = useState(false)
  const [editingPlan, setEditingPlan] = useState<DbPlan | null>(null)
  const [editingFeatures, setEditingFeatures] = useState<DbFeature[]>([])
  const [savingPlan, setSavingPlan] = useState(false)
  
  const [scarcitySettings, setScarcitySettings] = useState({
    total_slots: 100,
    remaining_slots: 8,
    show_banner: true,
    banner_text: 'Promo Launch: Sisa {remaining} Slot "Gratis Selamanya". Harga akan naik setelah {total} pendaftar.'
  })
  const [scarcityId, setScarcityId] = useState<string | null>(null)
  const [savingScarcity, setSavingScarcity] = useState(false)
  const [activeTab, setActiveTab] = useState<'overview' | 'plans' | 'promo'>('overview')
  

  useEffect(() => { fetchData() }, [])

  async function fetchData() {
    try {
      setLoading(true)
      const res = await fetch('/api/admin/billing/data')
      const data = await res.json()
      
      if (!res.ok) throw new Error(data.error)
      
      setBillings(data.billings || [])
      setStores(data.stores || [])
      setDbPlans(data.plans || [])
      setDbFeatures(data.features || [])
      
      const set = data.setting
      if (set && set.value) {
        setScarcitySettings(set.value)
        setScarcityId(set.id)
      }
      
      const trials = (data.stores || []).filter((st: any) => st.trial_expires_at && new Date(st.trial_expires_at) > new Date())
      setActiveTrials(trials)
    } catch (err) {
      console.error('Billing fetch error:', err)
    } finally {
      setLoading(false)
    }
  }

  async function handleConfirmPayment() {
    if (!selectedBilling) return
    const res = await fetch('/api/admin/billing/action', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'confirm_payment',
        payload: {
          id: selectedBilling.id,
          status: 'paid',
          payment_method: payMethod,
          paid_at: new Date(payDate).toISOString(),
          notes: payNotes || null,
          discount_amount: payDiscount || 0,
          amount: selectedBilling.amount - (payDiscount || 0)
        }
      })
    })

    if (res.ok) {
      await fetch('/api/admin/log-activity', { 
        method: 'POST', 
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'mark_billing_paid', target_type: 'billing', target_id: selectedBilling.id }) 
      })
      setShowPayModal(false)
      fetchData()
    }
  }

  function handleEditPlan(plan: DbPlan) {
    setEditingPlan({ ...plan })
    setEditingFeatures(dbFeatures.filter(f => f.plan_name === plan.name))
    setShowEditPlanModal(true)
  }

  async function savePlanChanges() {
    if (!editingPlan) return
    setSavingPlan(true)
    try {
      const res = await fetch('/api/admin/plans/update', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ plan: editingPlan, features: editingFeatures })
      })
      if (res.ok) {
        setShowEditPlanModal(false)
        fetchData()
      } else {
        const err = await res.json()
        alert('Gagal simpan: ' + err.error)
      }
    } catch (e) {
      console.error(e)
    } finally {
      setSavingPlan(false)
    }
  }

  function addFeature() {
    setEditingFeatures([...editingFeatures, { plan_name: editingPlan?.name || '', feature_key: '', feature_label: '', enabled: true, limit_value: null }])
  }

  function removeFeature(index: number) {
    setEditingFeatures(editingFeatures.filter((_, i) => i !== index))
  }

  function updateFeature(index: number, key: keyof DbFeature, val: any) {
    const next = [...editingFeatures]
    next[index] = { ...next[index], [key]: val }
    setEditingFeatures(next)
  }

  async function handleGrantTrial(storeId: string) {
    if (!confirm('Berikan akses PRO Gratis selama 3 hari?')) return
    const expiresAt = new Date()
    expiresAt.setDate(expiresAt.getDate() + 3)
    
    const res = await fetch('/api/admin/billing/action', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'grant_trial',
        payload: { id: storeId, expires_at: expiresAt.toISOString() }
      })
    })
      
    if (!res.ok) {
      const err = await res.json()
      alert('Gagal: ' + err.error)
    }
    else fetchData()
  }

  async function saveScarcitySettings() {
    setSavingScarcity(true)
    try {
      const payload: any = { 
        key: 'landing_scarcity', 
        value: scarcitySettings,
        description: 'Pengaturan sisa kuota dan promo scarcity di landing page'
      }
      if (scarcityId) payload.id = scarcityId

      const res = await fetch('/api/admin/billing/action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'save_scarcity',
          payload
        })
      })
      
      const resData = await res.json()
      if (!res.ok) throw new Error(resData.error || 'Failed')
      if (resData.data && resData.data[0]) setScarcityId(resData.data[0].id)
      alert('Pengaturan scarcity berhasil disimpan!')
    } catch (err: any) {
      alert('Gagal simpan scarcity: ' + err.message)
    } finally {
      setSavingScarcity(false)
    }
  }

  const filtered = billings.filter(b => {
    if (filter === 'unpaid') return b.status !== 'paid'
    if (filter === 'paid') return b.status === 'paid'
    if (filter === 'overdue') return b.status === 'overdue'
    return true
  })

  const totalUnpaid = billings.filter(b => b.status !== 'paid').reduce((acc, b) => acc + b.amount, 0)
  const totalPaid = billings.filter(b => b.status === 'paid').reduce((acc, b) => acc + b.amount, 0)
  return (
    <div style={{ padding: '32px', minHeight: '100vh', background: '#FFFAF5' }}>
      <div style={{ marginBottom: '32px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
        <div>
          <h1 style={{ fontSize: '28px', fontWeight: 800, color: '#1A0F08', marginBottom: '8px', letterSpacing: '-0.02em' }}>
            Billing & Langganan
          </h1>
          <p style={{ fontSize: '15px', color: '#8A7060', margin: 0 }}>
            Pantau status tagihan dan manajemen konfigurasi platform Maret.
          </p>
        </div>
      </div>

      {/* Modern Tab Navigation */}
      <div style={{ 
        display: 'flex', gap: '32px', marginBottom: '40px', borderBottom: '1px solid #F5EBE0',
        padding: '0 8px'
      }}>
        {[
          { id: 'overview', label: 'Ringkasan & Transaksi', icon: Clock },
          { id: 'plans', label: 'Konfigurasi Paket', icon: Settings },
          { id: 'promo', label: 'Promo & Scarcity', icon: AlertCircle },
        ].map(t => (
          <button 
            key={t.id}
            onClick={() => setActiveTab(t.id as any)}
            style={{
              padding: '12px 4px',
              background: 'none',
              border: 'none',
              borderBottom: activeTab === t.id ? '3px solid #C4622A' : '3px solid transparent',
              color: activeTab === t.id ? '#1A0F08' : '#B4A898',
              fontSize: '14px',
              fontWeight: activeTab === t.id ? 700 : 500,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              transition: 'all 0.2s ease',
              marginBottom: '-2px'
            }}
          >
            <t.icon size={18} color={activeTab === t.id ? '#C4622A' : '#B4A898'} />
            {t.label}
          </button>
        ))}
      </div>

      {activeTab === 'promo' && (
        <div style={{ maxWidth: '600px', marginBottom: '40px' }}>
          {/* Scarcity Settings Card */}
          <div style={{ 
            background: '#fff', borderRadius: '24px', padding: '32px', border: '1px solid #F5EBE0',
            boxShadow: '0 10px 30px rgba(196, 98, 42, 0.05)'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '24px' }}>
              <div style={{ width: '40px', height: '40px', borderRadius: '12px', background: '#C4622A15', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <AlertCircle size={20} color="#C4622A" />
              </div>
              <div>
                <h3 style={{ fontSize: '18px', fontWeight: 700, color: '#3D1F0D', margin: 0 }}>Scarcity Landing Page</h3>
                <p style={{ fontSize: '12px', color: '#8A7060', margin: 0 }}>Atur batas kuota promo dan teks banner hero.</p>
              </div>
            </div>
            
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '20px' }}>
              <div>
                <label style={{ fontSize: '11px', fontWeight: 700, color: '#B4A898', textTransform: 'uppercase', marginBottom: '8px', display: 'block' }}>Total Slot</label>
                <input 
                  type="number"
                  value={scarcitySettings.total_slots}
                  onChange={e => setScarcitySettings({...scarcitySettings, total_slots: Number(e.target.value)})}
                  style={{ width: '100%', padding: '12px', borderRadius: '12px', border: '1px solid #F5EBE0', outline: 'none', fontSize: '15px' }}
                />
              </div>
              <div>
                <label style={{ fontSize: '11px', fontWeight: 700, color: '#B4A898', textTransform: 'uppercase', marginBottom: '8px', display: 'block' }}>Sisa Slot</label>
                <input 
                  type="number"
                  value={scarcitySettings.remaining_slots}
                  onChange={e => setScarcitySettings({...scarcitySettings, remaining_slots: Number(e.target.value)})}
                  style={{ width: '100%', padding: '12px', borderRadius: '12px', border: '1px solid #F5EBE0', outline: 'none', fontSize: '15px', fontWeight: 700, color: '#C4622A' }}
                />
              </div>
            </div>
            
            <div style={{ marginBottom: '24px' }}>
              <label style={{ fontSize: '11px', fontWeight: 700, color: '#B4A898', textTransform: 'uppercase', marginBottom: '8px', display: 'block' }}>Text Banner Ticker</label>
              <textarea 
                value={scarcitySettings.banner_text}
                onChange={e => setScarcitySettings({...scarcitySettings, banner_text: e.target.value})}
                style={{ width: '100%', padding: '12px', borderRadius: '12px', border: '1px solid #F5EBE0', outline: 'none', fontSize: '14px', height: '100px', resize: 'none', lineHeight: '1.6' }}
                placeholder="Gunakan {total} dan {remaining}"
              />
              <p style={{ fontSize: '11px', color: '#B4A898', marginTop: '8px' }}>Gunakan tag <code>{"{total}"}</code> dan <code>{"{remaining}"}</code> untuk data dinamis.</p>
            </div>
            
            <button 
              onClick={saveScarcitySettings}
              disabled={savingScarcity}
              style={{ 
                width: '100%', padding: '16px', borderRadius: '14px', border: 'none',
                background: '#3D1F0D', color: '#fff', fontSize: '14px', fontWeight: 700,
                cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px',
                boxShadow: '0 8px 20px rgba(61, 31, 13, 0.2)'
              }}
            >
              {savingScarcity ? 'Menyimpan...' : <><Save size={18} /> Simpan Konfigurasi Scarcity</>}
            </button>
          </div>
        </div>
      )}

      {activeTab === 'plans' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '24px', marginBottom: '40px' }}>
        {dbPlans.map(plan => {
          const features = dbFeatures.filter(f => f.plan_name === plan.name)
          const isStarter = plan.name === 'starter'
          const isPro = plan.name === 'pro'
          const isFree = plan.name === 'trial'
          const isLifetime = ['lifetime', 'enterprise'].includes(plan.name)

          // Dynamic Styling
          const borderColor = isStarter ? '#C4622A' : isPro ? '#3D1F0D' : isLifetime ? '#3D1F0D' : '#F5EBE0'
          const bgColor = isLifetime ? '#1A0F08' : isPro ? '#FFFBF7' : isFree ? '#FAFAF9' : '#fff'
          const textColor = isLifetime ? '#FDFCFB' : '#1A0F08'
          const accentColor = isStarter ? '#C4622A' : isPro ? '#3D1F0D' : '#DE9D7A'

          return (
            <div key={plan.id} style={{
              background: bgColor, borderRadius: '24px', padding: '24px',
              border: `2px solid ${borderColor}`,
              boxShadow: isStarter || isPro ? '0 12px 30px rgba(0,0,0,0.06)' : '0 4px 12px rgba(0,0,0,0.03)',
              position: 'relative',
              transition: 'transform 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
            }}>
              <button 
                onClick={() => handleEditPlan(plan)}
                style={{
                  position: 'absolute', top: '16px', right: '16px',
                  background: 'none', border: 'none', cursor: 'pointer',
                  color: isLifetime ? '#8A7060' : '#B4A898', padding: '4px'
                }}
              >
                <Settings size={16} />
              </button>
              
              {isStarter && (
                <div style={{
                  position: 'absolute', top: '-12px', left: '20px',
                  background: 'linear-gradient(90deg, #C4622A, #8A4B23)',
                  color: '#fff', fontSize: '10px', fontWeight: 800,
                  padding: '4px 12px', borderRadius: '20px',
                  boxShadow: '0 4px 8px rgba(196, 98, 42, 0.2)',
                }}>
                  POPULER
                </div>
              )}
              {isPro && (
                <div style={{
                  position: 'absolute', top: '-12px', left: '20px',
                  background: '#3D1F0D',
                  color: '#fff', fontSize: '10px', fontWeight: 800,
                  padding: '4px 12px', borderRadius: '20px',
                }}>
                  REKOMENDASI
                </div>
              )}
              {isFree && (
                <div style={{
                  position: 'absolute', top: '-12px', left: '20px',
                  background: '#8A7060',
                  color: '#fff', fontSize: '10px', fontWeight: 800,
                  padding: '4px 12px', borderRadius: '20px',
                }}>
                  GRATIS
                </div>
              )}
              {isLifetime && (
                <div style={{
                  position: 'absolute', top: '-12px', left: '20px',
                  background: '#C4622A',
                  color: '#fff', fontSize: '10px', fontWeight: 800,
                  padding: '4px 12px', borderRadius: '20px',
                }}>
                  LIFETIME
                </div>
              )}
              
              <div style={{ fontSize: '15px', fontWeight: 700, color: textColor, marginBottom: '6px' }}>{plan.display_name}</div>
              <div style={{ fontSize: '24px', fontWeight: 800, color: '#C4622A', marginBottom: '16px' }}>
                {plan.price === 0 ? 'Gratis' : `Rp ${plan.price.toLocaleString('id-ID')}`}
                {plan.price > 0 && <span style={{ fontSize: '12px', color: isLifetime ? '#8A7060' : '#B4A898', fontWeight: 400 }}> /bln</span>}
              </div>
              <div style={{ borderTop: isLifetime ? '1px solid #3D1F0D' : '1px solid #FAFAF7', paddingTop: '16px', marginBottom: '16px', maxHeight: '200px', overflowY: 'auto', paddingRight: '4px' }}>
                {isLifetime ? (
                  /* Enterprise shows its specific custom features */
                  features.map((f, i) => (
                    <div key={i} style={{ 
                      display: 'flex', alignItems: 'center', gap: '8px', 
                      fontSize: '12.5px', color: f.enabled ? '#F5EBE0' : '#4D4A45',
                      marginBottom: '8px',
                      textDecoration: f.enabled ? 'none' : 'line-through'
                    }}>
                      <CheckCircle size={14} color={f.enabled ? '#C4622A' : '#3D1F0D'} />
                      <span style={{ flex: 1 }}>{f.feature_label}</span>
                    </div>
                  ))
                ) : (
                  /* Other plans show the master list for comparison */
                  AVAILABLE_FEATURES.map((af) => {
                    const f = features.find(feat => feat.feature_key === af.key)
                    const isEnabled = f ? f.enabled : false
                    return (
                      <div key={af.key} style={{ 
                        display: 'flex', alignItems: 'center', gap: '8px', 
                        fontSize: '12px', color: isEnabled ? (isLifetime ? '#F5EBE0' : '#4D4A45') : '#CCC',
                        marginBottom: '6px',
                        textDecoration: isEnabled ? 'none' : 'line-through',
                        opacity: isEnabled ? 1 : 0.6
                      }}>
                        <CheckCircle size={13} color={isEnabled ? (isStarter ? '#C4622A' : isPro ? '#3D1F0D' : '#2D6A4F') : '#EEE'} />
                        <span style={{ 
                          flex: 1, 
                          fontWeight: isEnabled ? 600 : 400,
                          color: isEnabled ? textColor : '#B4A898' 
                        }}>
                          {af.label}
                          {isEnabled && f?.limit_value && f.limit_value < 10000 && (
                            <span style={{ fontSize: '10px', color: '#8A7060', marginLeft: '4px' }}>
                              ({f.limit_value})
                            </span>
                          )}
                        </span>
                      </div>
                    )
                  })
                )}
              </div>
              <div style={{ fontSize: '11px', color: isLifetime ? '#B4A898' : '#8A7060', fontWeight: 500 }}>
                {stores.filter((s:any) => s.plan === plan.name).length} Toko Aktif
              </div>
            </div>
          )
        })}
      </div>
      )}

      {activeTab === 'overview' && (
      <>
      {/* Trial Stores Section */}
      <div style={{ marginBottom: '40px', background: '#FDFCFB', borderRadius: '24px', padding: '24px', border: '1px solid #F5EBE0' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '20px' }}>
          <div style={{ width: '40px', height: '40px', borderRadius: '12px', background: '#C4622A15', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Clock size={20} color="#C4622A" />
          </div>
          <h2 style={{ fontSize: '18px', fontWeight: 700, color: '#1A0F08', margin: 0 }}>Daftar Active Trials (3 Hari)</h2>
        </div>
        
        {activeTrials.length > 0 ? (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '16px' }}>
            {activeTrials.map(st => (
              <div key={st.id} style={{ 
                background: '#fff', borderRadius: '16px', padding: '16px', border: '1px solid #C4622A33', 
                boxShadow: '0 4px 12px rgba(196, 98, 42, 0.05)', display: 'flex', alignItems: 'center', gap: '12px'
              }}>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 700, fontSize: '14px' }}>{st.name}</div>
                  <div style={{ fontSize: '11px', color: '#8A7060' }}>
                    Berakhir: {new Date(st.trial_expires_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })}
                  </div>
                </div>
                <div style={{ fontSize: '10px', fontWeight: 800, color: '#C4622A', background: '#C4622A15', padding: '4px 8px', borderRadius: '8px' }}>PRO TRIAL</div>
              </div>
            ))}
          </div>
        ) : (
          <div style={{ padding: '24px', textAlign: 'center', background: '#fff', borderRadius: '16px', border: '1px dashed #E8E6E1', color: '#B4A898', fontSize: '14px' }}>
            Belum ada toko yang sedang dalam masa trial. Gunakan tombol "Coba Pro" di tabel bawah untuk mencoba.
          </div>
        )}
      </div>

      {/* Stats Summary */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px', marginBottom: '32px' }}>
        {[
          { label: 'Total Invoice', value: billings.length, icon: Clock, color: '#1A0F08' },
          { label: 'Belum Terbayar', value: `Rp ${totalUnpaid.toLocaleString('id-ID')}`, icon: AlertCircle, color: '#A32D2D' },
          { label: 'Pembayaran Lunas', value: `Rp ${totalPaid.toLocaleString('id-ID')}`, icon: CheckCircle, color: '#2D6A4F' },
        ].map(s => (
          <div key={s.label} style={{
            background: '#fff', borderRadius: '16px', padding: '20px',
            border: '1px solid #F5EBE0', boxShadow: '0 4px 12px rgba(0,0,0,0.02)',
            display: 'flex', alignItems: 'center', gap: '16px'
          }}>
            <div style={{ 
              width: '48px', height: '48px', borderRadius: '14px', 
              background: `${s.color}08`, display: 'flex', alignItems: 'center', justifyContent: 'center' 
            }}>
              <s.icon size={20} color={s.color} />
            </div>
            <div>
              <div style={{ fontSize: '11px', fontWeight: 600, color: '#8A7060', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{s.label}</div>
              <div style={{ fontSize: '18px', fontWeight: 700, color: s.color }}>{s.value}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Filters & Table */}
      <div style={{ background: '#fff', borderRadius: '24px', border: '1px solid #F5EBE0', boxShadow: '0 8px 30px -4px rgba(0,0,0,0.04)', overflow: 'hidden' }}>
        <div style={{ padding: '24px 32px', borderBottom: '1px solid #F5EBE0', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', gap: '8px' }}>
            {['all', 'unpaid', 'paid', 'overdue'].map(f => (
              <button key={f} onClick={() => setFilter(f)} style={{
                padding: '8px 16px', borderRadius: '12px', fontSize: '12px', fontWeight: 600,
                border: 'none', cursor: 'pointer',
                background: filter === f ? '#3D1F0D' : '#FDFCFB',
                color: filter === f ? '#fff' : '#8A7060',
                transition: 'all 0.2s',
                boxShadow: filter === f ? '0 4px 12px rgba(61, 31, 13, 0.2)' : 'inset 0 0 0 1px #F5EBE0',
              }}>
                {f === 'all' ? 'Semua' : f === 'unpaid' ? 'Belum Bayar' : f === 'paid' ? 'Lunas' : 'Jatuh Tempo'}
              </button>
            ))}
          </div>
          <Search size={16} color="#B4A898" />
        </div>

        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ background: '#FDFCFB', borderBottom: '1px solid #F5EBE0' }}>
              {['Toko', 'Periode', 'Tagihan', 'Potongan', 'Status', 'Metode', 'Aksi'].map(h => (
                <th key={h} style={{ 
                  padding: '16px 32px', textAlign: h === 'Tagihan' || h === 'Potongan' ? 'right' : 'left', 
                  fontSize: '11px', fontWeight: 600, color: '#B4A898',
                  textTransform: 'uppercase', letterSpacing: '0.1em'
                }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filtered.map(b => (
              <tr key={b.id} style={{ borderBottom: '1px solid #FDFCFB' }}>
                <td style={{ padding: '20px 32px' }}>
                  <div style={{ fontWeight: 600, color: '#1A0F08', fontSize: '14px' }}>{b.store?.name}</div>
                  <div style={{ color: '#8A7060', fontSize: '11px' }}>{getStoreLabel(b.store?.subdomain || '')}</div>
                </td>
                <td style={{ padding: '20px 32px', color: '#4D4A45', fontSize: '13px' }}>{b.period}</td>
                <td style={{ padding: '20px 32px', textAlign: 'right', fontWeight: 700, color: '#1A0F08', fontSize: '14px' }}>
                  Rp {(b.amount + (b.discount_amount || 0)).toLocaleString('id-ID')}
                </td>
                <td style={{ padding: '20px 32px', textAlign: 'right', fontWeight: 600, color: '#A32D2D', fontSize: '13px' }}>
                  {b.discount_amount ? `- Rp ${b.discount_amount.toLocaleString('id-ID')}` : '—'}
                </td>
                <td style={{ padding: '20px 32px' }}>
                  <span style={{
                    padding: '4px 12px', borderRadius: '20px', fontSize: '10px', fontWeight: 700,
                    background: b.status === 'paid' ? '#D8F3DC' : b.status === 'overdue' ? '#FCEBEB' : '#FEF3C7',
                    color: b.status === 'paid' ? '#2D6A4F' : b.status === 'overdue' ? '#A32D2D' : '#92400E',
                  }}>
                    {b.status === 'paid' ? 'LUNAS' : b.status === 'overdue' ? 'TEMPO' : 'BELUM BAYAR'}
                  </span>
                </td>
                <td style={{ padding: '20px 32px', color: '#B4A898', fontSize: '12px' }}>
                  {b.payment_method || '—'}
                </td>
                <td style={{ padding: '20px 32px' }}>
                  {b.status !== 'paid' && (
                    <button 
                      onClick={() => { 
                        setSelectedBilling(b); 
                        setPayDiscount(0);
                        setShowPayModal(true); 
                      }}
                      style={{
                        padding: '6px 14px', borderRadius: '8px', border: 'none',
                        background: '#3D1F0D', color: '#fff', fontSize: '11px', fontWeight: 600,
                        cursor: 'pointer', boxShadow: '0 2px 6px rgba(0,0,0,0.1)'
                      }}
                    >
                      Konfirmasi Bayar
                    </button>
                  )}
                  {(!b.store?.trial_expires_at || new Date(b.store.trial_expires_at) < new Date()) && (
                    <button 
                      onClick={() => handleGrantTrial(b.store_id)}
                      style={{
                        marginLeft: '8px', padding: '6px 14px', borderRadius: '8px', border: '1px solid #F5EBE0',
                        background: '#fff', color: '#8A7060', fontSize: '11px', fontWeight: 600,
                        cursor: 'pointer'
                      }}
                    >
                      Coba Pro
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      </>
      )}

      {/* Edit Plan Modal */}
      {showEditPlanModal && editingPlan && (
        <div style={{ 
          position: 'fixed', inset: 0, background: 'rgba(26, 15, 8, 0.4)', 
          backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', 
          justifyContent: 'center', zIndex: 1000 
        }} onClick={() => setShowEditPlanModal(false)}>
          <div onClick={e => e.stopPropagation()} style={{ 
            background: '#fff', borderRadius: '24px', padding: '32px', 
            width: '600px', maxHeight: '90vh', overflowY: 'auto', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)' 
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
              <h2 style={{ fontSize: '18px', fontWeight: 700, color: '#1A0F08', margin: 0 }}>Kelola Paket: {editingPlan.name.toUpperCase()}</h2>
              <button onClick={() => setShowEditPlanModal(false)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}><X size={20} color="#B4A898" /></button>
            </div>
            
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '16px', marginBottom: '16px' }}>
              <div>
                <label style={{ fontSize: '11px', fontWeight: 700, color: '#B4A898', textTransform: 'uppercase', marginBottom: '6px', display: 'block' }}>Nama Tampilan</label>
                <input 
                  value={editingPlan.display_name} 
                  onChange={e => setEditingPlan({ ...editingPlan, display_name: e.target.value })}
                  style={{ width: '100%', padding: '10px', borderRadius: '10px', border: '1px solid #F5EBE0', outline: 'none' }} 
                />
              </div>
              <div>
                <label style={{ fontSize: '11px', fontWeight: 700, color: '#B4A898', textTransform: 'uppercase', marginBottom: '6px', display: 'block' }}>Urutan Tampil</label>
                <input 
                  type="number"
                  value={editingPlan.sort_order} 
                  onChange={e => setEditingPlan({ ...editingPlan, sort_order: Number(e.target.value) })}
                  style={{ width: '100%', padding: '10px', borderRadius: '10px', border: '1px solid #F5EBE0', outline: 'none' }} 
                />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '12px', marginBottom: '24px' }}>
              <div>
                <label style={{ fontSize: '11px', fontWeight: 700, color: '#B4A898', textTransform: 'uppercase', marginBottom: '6px', display: 'block' }}>Harga (IDR)</label>
                <input 
                  type="number"
                  value={editingPlan.price} 
                  onChange={e => setEditingPlan({ ...editingPlan, price: Number(e.target.value) })}
                  style={{ width: '100%', padding: '10px', borderRadius: '10px', border: '1px solid #F5EBE0', outline: 'none' }} 
                />
              </div>
              <div>
                <label style={{ fontSize: '11px', fontWeight: 700, color: '#B4A898', textTransform: 'uppercase', marginBottom: '6px', display: 'block' }}>Diskon (%)</label>
                <input 
                  type="number"
                  min="0" max="100"
                  value={editingPlan.discount_percent || 0} 
                  onChange={e => setEditingPlan({ ...editingPlan, discount_percent: Number(e.target.value) })}
                  style={{ width: '100%', padding: '10px', borderRadius: '10px', border: '1px solid #F5EBE0', outline: 'none' }} 
                />
              </div>
              <div>
                <label style={{ fontSize: '11px', fontWeight: 700, color: '#B4A898', textTransform: 'uppercase', marginBottom: '6px', display: 'block' }}>Limit Produk</label>
                <input 
                  type="number"
                  placeholder="999"
                  value={(editingPlan as any).max_products || 0} 
                  onChange={e => setEditingPlan({ ...editingPlan, max_products: Number(e.target.value) } as any)}
                  style={{ width: '100%', padding: '10px', borderRadius: '10px', border: '1px solid #F5EBE0', outline: 'none' }} 
                />
              </div>
              <div>
                <label style={{ fontSize: '11px', fontWeight: 700, color: '#B4A898', textTransform: 'uppercase', marginBottom: '6px', display: 'block' }}>Limit Transaksi</label>
                <input 
                  type="number"
                  placeholder="999"
                  value={(editingPlan as any).max_orders_per_month || 0} 
                  onChange={e => setEditingPlan({ ...editingPlan, max_orders_per_month: Number(e.target.value) } as any)}
                  style={{ width: '100%', padding: '10px', borderRadius: '10px', border: '1px solid #F5EBE0', outline: 'none' }} 
                />
              </div>
            </div>

            <div style={{ marginBottom: '24px' }}>
              <label style={{ fontSize: '11px', fontWeight: 700, color: '#B4A898', textTransform: 'uppercase', marginBottom: '16px', display: 'block' }}>Fitur & Limitasi Paket</label>
              
              <div style={{ 
                display: 'flex', flexDirection: 'column', gap: '8px',
                background: '#FAFAF9', borderRadius: '20px', padding: '8px', border: '1px solid #F5EBE0'
              }}>
                {AVAILABLE_FEATURES.map((af) => {
                  const existing = editingFeatures.find(ef => ef.feature_key === af.key)
                  const isEnabled = existing ? existing.enabled : false
                  
                  return (
                    <div key={af.key} style={{ 
                      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                      padding: '12px 16px', borderRadius: '14px',
                      background: isEnabled ? '#fff' : 'transparent',
                      border: isEnabled ? '1px solid #F5EBE0' : '1px solid transparent',
                      transition: 'all 0.2s'
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <div style={{
                          width: '36px', height: '36px', borderRadius: '10px',
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          background: isEnabled ? '#3D1F0D' : '#F5F4F1', color: isEnabled ? '#fff' : '#B4A898',
                          transition: 'all 0.2s'
                        }}>
                          <CheckCircle size={18} />
                        </div>
                        <div>
                          <p style={{ margin: 0, fontSize: '14px', fontWeight: 600, color: isEnabled ? '#1A0F08' : '#8A7060' }}>{af.label}</p>
                          <p style={{ margin: 0, fontSize: '10px', color: '#B4A898', fontFamily: 'monospace' }}>{af.key}</p>
                        </div>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                        {/* Limit Input - Only show if the feature is a limit-type and enabled */}
                        {af.isLimit && isEnabled && (
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <span style={{ fontSize: '11px', fontWeight: 700, color: '#B4A898' }}>LIMIT:</span>
                            <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                              <input 
                                type="text"
                                placeholder="∞"
                                value={existing?.limit_value && existing.limit_value >= 999999 ? '∞' : (existing?.limit_value || '')}
                                onChange={e => {
                                  const raw = e.target.value.replace(/[^0-9]/g, '')
                                  const val = raw ? Number(raw) : null
                                  const next = [...editingFeatures]
                                  const idx = next.findIndex(ef => ef.feature_key === af.key)
                                  if (idx >= 0) {
                                    next[idx] = { ...next[idx], limit_value: val }
                                  } else {
                                    next.push({ plan_name: editingPlan.name, feature_key: af.key, feature_label: af.label, enabled: true, limit_value: val })
                                  }
                                  setEditingFeatures(next)
                                }}
                                style={{ 
                                  width: '80px', padding: '10px 12px', borderRadius: '10px', 
                                  border: '1px solid #F5EBE0', outline: 'none', fontSize: '14px',
                                  textAlign: 'center', fontWeight: (existing?.limit_value ?? 0) >= 999999 ? 800 : 500,
                                  color: (existing?.limit_value ?? 0) >= 999999 ? '#3D1F0D' : '#1A0F08'
                                }} 
                              />
                              <button 
                                onClick={() => {
                                  const next = [...editingFeatures]
                                  const idx = next.findIndex(ef => ef.feature_key === af.key)
                                  const isUnlim = (existing?.limit_value ?? 0) >= 999999
                                  const newVal = isUnlim ? 100 : 999999
                                  if (idx >= 0) {
                                    next[idx] = { ...next[idx], limit_value: newVal }
                                  } else {
                                    next.push({ plan_name: editingPlan.name, feature_key: af.key, feature_label: af.label, enabled: true, limit_value: newVal })
                                  }
                                  setEditingFeatures(next)
                                }}
                                style={{
                                  marginLeft: '4px', padding: '8px 10px', borderRadius: '8px',
                                  border: '1px solid #F5EBE0', background: (existing?.limit_value ?? 0) >= 999999 ? '#3D1F0D' : '#fff',
                                  color: (existing?.limit_value ?? 0) >= 999999 ? '#fff' : '#3D1F0D',
                                  cursor: 'pointer', fontSize: '16px', lineHeight: 1,
                                  transition: 'all 0.2s'
                                }}
                                title={(existing?.limit_value ?? 0) >= 999999 ? "Set Manual" : "Set Unlimited"}
                              >
                                ∞
                              </button>
                            </div>
                          </div>
                        )}

                        {/* Toggle Switch */}
                        <button 
                          onClick={() => {
                            const next = [...editingFeatures]
                            const idx = next.findIndex(ef => ef.feature_key === af.key)
                            if (idx > -1) {
                              next[idx] = { ...next[idx], enabled: !isEnabled }
                            } else {
                              next.push({ 
                                plan_name: editingPlan.name, 
                                feature_key: af.key, 
                                feature_label: af.label, 
                                enabled: true, 
                                limit_value: af.isLimit ? 10 : null 
                              })
                            }
                            setEditingFeatures(next)
                          }}
                          style={{
                            width: '44px', height: '24px', borderRadius: '12px',
                            background: isEnabled ? '#2D6A4F' : '#D1CEC7',
                            border: 'none', cursor: 'pointer', position: 'relative',
                            transition: 'all 0.3s ease', padding: 0
                          }}
                        >
                          <div style={{
                            width: '18px', height: '18px', borderRadius: '50%', background: '#fff',
                            position: 'absolute', top: '3px', left: isEnabled ? '23px' : '3px',
                            transition: 'all 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275)',
                            boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
                          }} />
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>

            <div style={{ display: 'flex', gap: '12px', marginTop: '32px' }}>
              <button 
                onClick={savePlanChanges}
                disabled={savingPlan}
                style={{
                  flex: 1, padding: '16px', borderRadius: '16px', border: 'none',
                  background: '#3D1F0D', color: '#fff', fontWeight: 700, fontSize: '15px',
                  cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px',
                  boxShadow: '0 8px 20px rgba(61, 31, 13, 0.2)'
                }}
              >
                {savingPlan ? 'Menyimpan...' : <><Save size={20} /> Simpan Perubahan Paket</>}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Payment Modal */}
      {showPayModal && selectedBilling && (
        <div style={{ 
          position: 'fixed', inset: 0, background: 'rgba(26, 15, 8, 0.4)', 
          backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', 
          justifyContent: 'center', zIndex: 1000 
        }} onClick={() => setShowPayModal(false)}>
          <div onClick={e => e.stopPropagation()} style={{ 
            background: '#fff', borderRadius: '24px', padding: '32px', 
            width: '440px', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)' 
          }}>
            <h2 style={{ fontSize: '18px', fontWeight: 700, color: '#1A0F08', marginBottom: '8px' }}>Verifikasi Pembayaran</h2>
            <p style={{ fontSize: '14px', color: '#8A7060', marginBottom: '24px' }}>
              Konfirmasi pembayaran untuk <strong>{selectedBilling.store?.name}</strong> periode <strong>{selectedBilling.period}</strong>.
            </p>
            
            <div style={{ display: 'grid', gap: '16px', marginBottom: '24px' }}>
              <div>
                <label style={{ fontSize: '11px', fontWeight: 700, color: '#B4A898', textTransform: 'uppercase', marginBottom: '6px', display: 'block' }}>Metode</label>
                <select value={payMethod} onChange={e => setPayMethod(e.target.value)} style={{ width: '100%', padding: '10px', borderRadius: '10px', border: '1px solid #F5EBE0', outline: 'none' }}>
                  {['Transfer BCA', 'Transfer BRI', 'Transfer Mandiri', 'QRIS', 'Manual'].map(m => <option key={m} value={m}>{m}</option>)}
                </select>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div>
                  <label style={{ fontSize: '11px', fontWeight: 700, color: '#B4A898', textTransform: 'uppercase', marginBottom: '6px', display: 'block' }}>Potongan / Diskon (IDR)</label>
                  <input 
                    type="number" 
                    value={payDiscount} 
                    onChange={e => setPayDiscount(Number(e.target.value))} 
                    placeholder="0"
                    style={{ width: '100%', padding: '10px', borderRadius: '10px', border: '1px solid #F5EBE0', outline: 'none' }} 
                  />
                </div>
                <div>
                  <label style={{ fontSize: '11px', fontWeight: 700, color: '#B4A898', textTransform: 'uppercase', marginBottom: '6px', display: 'block' }}>Total Bayar</label>
                  <div style={{ padding: '10px', borderRadius: '10px', background: '#FDFCFB', border: '1px solid #F5EBE0', fontWeight: 700, color: '#C4622A' }}>
                    Rp {(selectedBilling.amount - payDiscount).toLocaleString('id-ID')}
                  </div>
                </div>
              </div>
              <div>
                <label style={{ fontSize: '11px', fontWeight: 700, color: '#B4A898', textTransform: 'uppercase', marginBottom: '6px', display: 'block' }}>Catatan</label>
                <textarea 
                  value={payNotes} 
                  onChange={e => setPayNotes(e.target.value)}
                  placeholder="Contoh: Lampirkan bukti transfer dari BCA Ani"
                  style={{ width: '100%', padding: '10px', borderRadius: '10px', border: '1px solid #F5EBE0', outline: 'none', height: '60px', resize: 'none' }} 
                />
              </div>
            </div>

            <div style={{ display: 'flex', gap: '12px' }}>
              <button 
                onClick={handleConfirmPayment}
                style={{
                  flex: 1, padding: '12px', borderRadius: '12px', border: 'none',
                  background: '#C4622A', color: '#fff', fontWeight: 700, cursor: 'pointer',
                  boxShadow: '0 4px 12px rgba(196, 98, 42, 0.2)'
                }}
              >
                Konfirmasi Lunas
              </button>
              <button 
                onClick={() => setShowPayModal(false)}
                style={{
                  padding: '12px 20px', borderRadius: '12px', border: '1px solid #F5EBE0',
                  background: '#fff', color: '#8A7060', fontWeight: 600, cursor: 'pointer'
                }}
              >
                Batal
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
