'use client'
import { useState, useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import type { Store, PaymentMethod } from '@/types'
import { contrastColor } from '@/lib/utils'
import { toast as globalToast } from '@/components/ui/Toast'
import type { ToastFn } from '../SettingsLayout'
import DuoIcon from '@/components/ui/DuoIcon'
import ProFeatureLock from '@/components/ui/ProFeatureLock'

const TYPE_META: Record<PaymentMethod['type'], { label: string; icon: string; fields: string[] }> = {
  cash:          { label: 'Tunai (Cash)',       icon: 'Banknote', fields: [] },
  qris:          { label: 'QRIS',               icon: 'QrCode', fields: ['account_name', 'qris_image_url'] },
  dana:          { label: 'Dana',               icon: 'Wallet', fields: ['account_number', 'account_name'] },
  shopeepay:     { label: 'ShopeePay',          icon: 'ShoppingBag', fields: ['account_number', 'account_name'] },
  gopay:         { label: 'GoPay',              icon: 'Wallet', fields: ['account_number', 'account_name'] },
  ovo:           { label: 'OVO',                icon: 'Wallet', fields: ['account_number', 'account_name'] },
  bank_transfer: { label: 'Transfer Bank',      icon: 'Landmark', fields: ['label', 'account_number', 'account_name'] },
  cod:           { label: 'Bayar di Tempat (COD)', icon: 'Truck', fields: [] },
  other:         { label: 'Lainnya',            icon: 'CreditCard', fields: ['account_name', 'account_number'] },
}

const EMPTY: Omit<PaymentMethod, 'id' | 'store_id'> = {
  type: 'bank_transfer', label: '', account_name: null, account_number: null,
  qris_image_url: null, logo_url: null, instructions: null, is_active: true, sort_order: 0,
}

interface Props { store: Store; toast: ToastFn; paymentMethods: PaymentMethod[] }

function Toggle({ checked, onChange }: { checked: boolean; onChange: () => void }) {
  return (
    <button type="button" onClick={onChange} className="toggle flex-shrink-0"
      style={{ background: checked ? '#22C55E' : '#D1CEC7' }}>
      <span className="toggle-thumb" style={{ transform: checked ? 'translateX(20px)' : 'translateX(0)' }}/>
    </button>
  )
}

function ApiKeyInput({ 
  label, 
  value, 
  onChange, 
  placeholder, 
  hint,
  isValid,
  errorMessage,
  linkText,
  linkUrl,
}: {
  label: string
  value: string
  onChange: (val: string) => void
  placeholder: string
  hint?: string
  isValid?: boolean
  errorMessage?: string
  linkText?: string
  linkUrl?: string
}) {
  const [show, setShow] = useState(false)
  
  const hasValue = value && !value.includes('•')
  const borderColor = hasValue
    ? isValid === true ? '#16A34A'
      : isValid === false ? '#DC2626'
      : '#E8E6E1'
    : '#E8E6E1'

  return (
    <div style={{ marginBottom: 14 }}>
      <label style={{ 
        fontSize: 12, color: '#6B6860', 
        display: 'flex', justifyContent: 'space-between',
        marginBottom: 6, fontWeight: 500,
      }}>
        <span>{label}</span>
        {linkText && linkUrl && (
          <a href={linkUrl} target="_blank" rel="noopener noreferrer"
             style={{ color: '#16A34A', textDecoration: 'none' }}>
            {linkText} ↗
          </a>
        )}
      </label>

      {/* Input dengan toggle show/hide */}
      <div style={{ position: 'relative' }}>
        <input
          type={show ? 'text' : 'password'}
          value={value}
          onChange={e => onChange(e.target.value)}
          placeholder={placeholder}
          autoComplete="off"
          spellCheck={false}
          style={{
            width: '100%',
            padding: '10px 44px 10px 12px',
            border: `1px solid ${borderColor}`,
            borderRadius: 10,
            fontSize: 13,
            fontFamily: show ? 'monospace' : 'inherit',
            letterSpacing: show ? '0.02em' : 'inherit',
            outline: 'none',
            transition: 'border-color 0.2s',
            boxSizing: 'border-box',
          }}
        />
        {/* Tombol show/hide */}
        <button
          type="button"
          onClick={() => setShow(s => !s)}
          style={{
            position: 'absolute', right: 10, top: '50%',
            transform: 'translateY(-50%)',
            background: 'none', border: 'none',
            cursor: 'pointer', color: '#A3A098',
            fontSize: 14, padding: '2px 4px',
          }}
          title={show ? 'Sembunyikan' : 'Tampilkan'}
        >
          <DuoIcon name={show ? "EyeOff" : "Eye"} size={16} color="#A3A098" />
        </button>
      </div>

      {/* Panjang karakter yang sudah diketik */}
      {hasValue && (
        <p style={{ fontSize: 11, color: '#A3A098', margin: '4px 0 0', textAlign: 'right' }}>
          {value.length} karakter
        </p>
      )}

      {/* Hint */}
      {hint && !errorMessage && (
        <p style={{ fontSize: 11, color: '#A3A098', margin: '4px 0 0' }}>
          {hint}
        </p>
      )}

      {/* Error */}
        <p style={{ fontSize: 11, color: '#DC2626', margin: '4px 0 0', display: 'flex', alignItems: 'center', gap: 4 }}>
          <DuoIcon name="AlertCircle" size={12} color="#DC2626" /> {errorMessage}
        </p>

      {hasValue && isValid && (
        <p style={{ fontSize: 11, color: '#16A34A', margin: '4px 0 0', display: 'flex', alignItems: 'center', gap: 4 }}>
          <DuoIcon name="CheckCircle" size={12} color="#16A34A" /> Format key valid
        </p>
      )}
    </div>
  )
}

export default function PaymentSection({ store, toast, paymentMethods: initial }: Props) {
  const webhookUrl = `${typeof window !== 'undefined' ? window.location.origin : ''}/api/payment/midtrans-webhook`
  const [methods, setMethods] = useState<PaymentMethod[]>(initial)
  const [modal, setModal]     = useState<Partial<PaymentMethod> | null>(null)
  const [saving, setSaving]   = useState(false)
  const color   = store.primary_color || '#2563EB'
  const onColor = contrastColor(color)

  const isNew = !modal?.id

  const [midtransForm, setMidtransForm] = useState({
    server_key: store.midtrans_server_key ? '••••••••' : '',
    client_key: store.midtrans_client_key || '',
  })
  const [savingMidtrans, setSavingMidtrans] = useState(false)
  
  // Optimistic update state limits for Midtrans UI
  const [localStore, setLocalStore] = useState<Store>(store)

  useEffect(() => {
    setLocalStore(store)
    setMidtransForm({
      server_key: store.midtrans_server_key ? '••••••••' : '',
      client_key: store.midtrans_client_key || '',
    })
  }, [store])

  useEffect(() => {
    if (modal) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = ''
    }
    return () => { document.body.style.overflow = '' }
  }, [modal])

  function openNew() {
    setModal({ ...EMPTY, sort_order: methods.length })
  }
  function openEdit(m: PaymentMethod) { setModal({ ...m }) }
  function closeModal() { setModal(null) }

  const upModal = (k: string, v: string | boolean | null) => setModal(m => m ? { ...m, [k]: v } : m)

  async function saveMethod() {
    if (!modal) return
    setSaving(true)
    
    const payload = {
      store_id: store.id,
      type: modal.type ?? 'cash',
      label: modal.label || TYPE_META[modal.type ?? 'cash'].label,
      account_name: modal.account_name || null,
      account_number: modal.account_number || null,
      qris_image_url: modal.qris_image_url || null,
      logo_url: modal.logo_url || null,
      instructions: modal.instructions || null,
      is_active: modal.is_active ?? true,
      sort_order: modal.sort_order ?? methods.length,
    }

    try {
      if (isNew) {
        const res = await fetch('/api/payment-methods', {
          method: 'POST',
          body: JSON.stringify(payload)
        })
        const data = await res.json()
        if (!res.ok) throw new Error(data.error)
        setMethods(prev => [...prev, data])
      } else {
        const res = await fetch('/api/payment-methods', {
          method: 'PATCH',
          body: JSON.stringify({ id: modal.id, ...payload })
        })
        const data = await res.json()
        if (!res.ok) throw new Error(data.error)
        setMethods(prev => prev.map(m => m.id === modal.id ? { ...m, ...payload } : m))
      }
      toast(isNew ? 'Metode bayar ditambahkan!' : 'Tersimpan!')
      closeModal()
    } catch (err: any) {
      toast('Gagal: ' + err.message, 'error')
    } finally {
      setSaving(false)
    }
  }

  async function deleteMethod(id: string) {
    if (!confirm('Hapus metode pembayaran ini?')) return
    const res = await fetch(`/api/payment-methods?id=${id}`, { method: 'DELETE' })
    if (!res.ok) { toast('Gagal menghapus', 'error'); return }
    setMethods(prev => prev.filter(m => m.id !== id))
    toast('Dihapus')
  }

  async function toggleActive(m: PaymentMethod) {
    await fetch('/api/payment-methods', {
      method: 'PATCH',
      body: JSON.stringify({ id: m.id, is_active: !m.is_active })
    })
    setMethods(prev => prev.map(x => x.id === m.id ? { ...x, is_active: !x.is_active } : x))
  }

  const fields = TYPE_META[modal?.type ?? 'cash']?.fields ?? []

  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState('')
  const fileInputRef = useRef<HTMLInputElement>(null)

  async function uploadQRIS(file: File, storeId: string): Promise<string> {
    if (!file.type.startsWith('image/')) throw new Error('File harus berupa gambar (JPG, PNG, WebP)')
    if (file.size > 2 * 1024 * 1024) throw new Error('Ukuran file maksimal 2MB')
    
    const formData = new FormData()
    formData.append('file', file)
    formData.append('path', `qris/${storeId}`)

    const res = await fetch('/api/upload', {
      method: 'POST',
      body: formData
    })
    
    const data = await res.json()
    if (!res.ok) throw new Error(data.error || 'Upload gagal')
    return data.url
  }

  async function handleQRISUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true); setUploadError('')
    try {
      const url = await uploadQRIS(file, store.id)
      upModal('qris_image_url', url)
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Upload gagal')
    } finally {
      setUploading(false)
    }
  }

  async function handleSaveMidtrans() {
    setSavingMidtrans(true)
    
    const updateData: any = {
      id: store.id,
      midtrans_client_key: midtransForm.client_key,
      midtrans_mode: localStore.midtrans_mode || 'sandbox',
    }
    
    if (
      midtransForm.server_key &&
      !midtransForm.server_key.includes('•') &&
      (midtransForm.server_key.startsWith('Mid-') || midtransForm.server_key.startsWith('SB-Mid-'))
    ) {
      updateData.midtrans_server_key = midtransForm.server_key
    }
    
    await fetch('/api/stores', {
      method: 'PATCH',
      body: JSON.stringify(updateData)
    })
    setLocalStore(prev => ({ ...prev, ...updateData }))
    setSavingMidtrans(false)
    toast('Konfigurasi Midtrans disimpan!')
  }

  async function handleToggleMidtrans(enabled: boolean) {
    const updateData: any = {
      id: store.id,
      midtrans_enabled: enabled,
      active_payment_gateway: enabled ? 'midtrans' : 'manual',
    }
    await fetch('/api/stores', {
      method: 'PATCH',
      body: JSON.stringify(updateData)
    })
    setLocalStore(prev => ({ ...prev, ...updateData }))
    toast(enabled ? 'Midtrans diaktifkan!' : 'Midtrans dinonaktifkan!')
  }

  function handleUpdateMidtrans(key: string, val: string) {
    setLocalStore(prev => ({ ...prev, [key]: val }))
  }

  return (
    <div className="fade-in">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="font-display font-bold text-lg">Metode Pembayaran</h2>
          <p className="text-sm text-[#6B6860]">{methods.length} metode aktif</p>
        </div>
        <button onClick={openNew} className="btn text-sm font-bold px-4 py-2"
          style={{ background: color, color: onColor }}>
          + Tambah
        </button>
      </div>
      {methods.length === 0 ? (
        <div className="card p-12 text-center text-[#A3A098] flex flex-col items-center">
          <div className="w-14 h-14 rounded-2xl bg-[#F5F4F1] flex items-center justify-center mb-4">
            <DuoIcon name="CreditCard" size={32} color="#A3A098" />
          </div>
          <p className="font-semibold text-sm mb-1">Belum ada metode pembayaran</p>
          <p className="text-xs">Tambah metode agar customer bisa bayar</p>
        </div>
      ) : (
        <div className="space-y-2">
          {methods.map(m => (
            <div key={m.id} className="card p-4 flex items-center gap-3">
              <DuoIcon name={TYPE_META[m.type]?.icon as any} size={20} color={color} />
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-sm">{m.label || TYPE_META[m.type]?.label}</p>
                {m.account_number && <p className="text-xs text-[#6B6860]">{m.account_number}{m.account_name ? ` · ${m.account_name}` : ''}</p>}
              </div>
              <Toggle checked={m.is_active} onChange={() => toggleActive(m)}/>
              <button onClick={() => openEdit(m)} className="btn-ghost text-xs px-2 py-1">Edit</button>
              <button onClick={() => deleteMethod(m.id)} className="btn-danger text-xs px-2 py-1">Hapus</button>
            </div>
          ))}
        </div>
      )}

      <div style={{ margin: '24px 0', borderTop: '1px solid #F0EFEC' }} />

      <div>
          <div>
            <h3 style={{ fontSize: 15, fontWeight: 700, margin: '0 0 4px', display: 'flex', alignItems: 'center', gap: 8 }}>
              <DuoIcon name="CreditCard" size={20} color={color} />
              <span>Payment Gateway Otomatis</span>
            </h3>
            <p style={{ fontSize: 12, color: '#6B6860', margin: 0 }}>Pembayaran otomatis via Midtrans — uang langsung masuk rekening kamu</p>
          </div>
          {localStore.plan !== 'pro' && (
            <span style={{ fontSize: 10, fontWeight: 600, padding: '4px 10px', borderRadius: 20, background: '#FEF9C3', color: '#D97706' }}>
              ⭐ Khusus Pro
            </span>
          )}
        </div>
        {localStore.plan !== 'pro' ? (
          <div className="py-4">
            <ProFeatureLock tabName="Payment Otomatis (Midtrans)" color={color} />
          </div>
        ) : (
          <div style={{ background: '#FAFAF9', borderRadius: 12, padding: 20, border: '1px solid #F0EFEC' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <div>
                <p style={{ fontSize: 14, fontWeight: 600, margin: '0 0 2px' }}>Aktifkan Midtrans</p>
                <p style={{ fontSize: 12, color: '#6B6860', margin: 0 }}>Pembeli bisa bayar via transfer, QRIS, kartu kredit, e-wallet</p>
              </div>
              <button onClick={() => handleToggleMidtrans(!localStore.midtrans_enabled)} style={{ width: 52, height: 28, borderRadius: 14, background: localStore.midtrans_enabled ? '#16A34A' : '#E8E6E1', border: 'none', cursor: 'pointer', position: 'relative', transition: 'background 0.2s', padding: 0 }}>
                <div style={{ width: 22, height: 22, borderRadius: '50%', background: '#fff', position: 'absolute', top: 3, left: localStore.midtrans_enabled ? 27 : 3, transition: 'left 0.2s', boxShadow: '0 1px 3px rgba(0,0,0,0.2)' }} />
              </button>
            </div>

            <div style={{ marginBottom: 14 }}>
              <label style={{ fontSize: 12, color: '#6B6860', display: 'block', marginBottom: 6, fontWeight: 500 }}>Mode</label>
              <div style={{ display: 'flex', gap: 8 }}>
                {['sandbox', 'production'].map(mode => (
                  <button key={mode} onClick={() => handleUpdateMidtrans('midtrans_mode', mode)} style={{ padding: '6px 16px', borderRadius: 8, fontSize: 12, border: '1px solid', borderColor: localStore.midtrans_mode === mode ? '#16A34A' : '#E8E6E1', background: localStore.midtrans_mode === mode ? '#F0FDF4' : '#fff', color: localStore.midtrans_mode === mode ? '#16A34A' : '#6B6860', cursor: 'pointer', fontWeight: 500, display: 'flex', alignItems: 'center', gap: 6 }}>
                    <DuoIcon name={mode === 'sandbox' ? "TestTube" : "Rocket"} size={14} color="currentColor" />
                    {mode === 'sandbox' ? 'Sandbox (Testing)' : 'Production'}
                  </button>
                ))}
              </div>
              {localStore.midtrans_mode === 'sandbox' && <p style={{ fontSize: 11, color: '#D97706', margin: '6px 0 0', display: 'flex', alignItems: 'center', gap: 4 }}><DuoIcon name="AlertTriangle" size={12} color="#D97706" /> Mode sandbox — transaksi tidak nyata. Gunakan untuk testing.</p>}
            </div>

            <ApiKeyInput
              label="Server Key"
              value={midtransForm.server_key}
              onChange={val => setMidtransForm(p => ({ ...p, server_key: val }))}
              placeholder={localStore.midtrans_mode === 'sandbox' ? 'SB-Mid-server-xxxxxxxxxxxxxxxx' : 'Mid-server-xxxxxxxxxxxxxxxx'}
              hint={`Sandbox: SB-Mid-server-... (panjang ~40 karakter) | Production: Mid-server-...`}
              isValid={
                midtransForm.server_key && !midtransForm.server_key.includes('•')
                  ? localStore.midtrans_mode === 'sandbox'
                    ? midtransForm.server_key.startsWith('SB-Mid-server-')
                    : midtransForm.server_key.startsWith('Mid-server-')
                  : undefined
              }
              errorMessage={
                midtransForm.server_key && 
                !midtransForm.server_key.includes('•') &&
                !midtransForm.server_key.startsWith('SB-Mid-server-') &&
                !midtransForm.server_key.startsWith('Mid-server-')
                  ? `Format salah. ${localStore.midtrans_mode === 'sandbox' ? 'Sandbox key dimulai: SB-Mid-server-' : 'Production key dimulai: Mid-server-'}`
                  : undefined
              }
              linkText="Lihat di Midtrans"
              linkUrl="https://dashboard.midtrans.com/settings/config_info"
            />

            <ApiKeyInput
              label="Client Key"
              value={midtransForm.client_key}
              onChange={val => setMidtransForm(p => ({ ...p, client_key: val }))}
              placeholder={localStore.midtrans_mode === 'sandbox' ? 'SB-Mid-client-xxxxxxxxxxxxxxxx' : 'Mid-client-xxxxxxxxxxxxxxxx'}
              hint={`Sandbox: SB-Mid-client-... | Production: Mid-client-...`}
              isValid={
                midtransForm.client_key && !midtransForm.client_key.includes('•')
                  ? localStore.midtrans_mode === 'sandbox'
                    ? midtransForm.client_key.startsWith('SB-Mid-client-')
                    : midtransForm.client_key.startsWith('Mid-client-')
                  : undefined
              }
              errorMessage={
                midtransForm.client_key &&
                !midtransForm.client_key.includes('•') &&
                midtransForm.client_key.startsWith('Mid-server-')
                  ? 'Ini Server Key, bukan Client Key! Client Key dimulai dengan Mid-client-'
                  : undefined
              }
            />

            <div style={{ background: '#EFF6FF', borderRadius: 10, padding: 12, border: '1px solid #BFDBFE', marginBottom: 16 }}>
              <p style={{ fontSize: 12, color: '#1D4ED8', margin: '0 0 6px', fontWeight: 600 }}>Cara mendapatkan API Key Midtrans:</p>
              <ol style={{ fontSize: 11, color: '#1D4ED8', margin: 0, paddingLeft: 16 }}>
                <li>Daftar/login di <a href="https://dashboard.midtrans.com" target="_blank" style={{ color: '#1D4ED8' }}>dashboard.midtrans.com</a></li>
                <li>Pilih environment (Sandbox untuk testing)</li>
                <li>Settings &rarr; Access Keys</li>
                <li>Copy Server Key dan Client Key</li>
                <li>Paste di form di atas lalu klik Simpan</li>
              </ol>
            </div>

            <div style={{ background: '#F5F4F1', borderRadius: 10, padding: 12, marginBottom: 16 }}>
              <p style={{ fontSize: 12, color: '#6B6860', margin: '0 0 4px', fontWeight: 600 }}>Webhook URL (isi di Midtrans Dashboard):</p>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <code style={{ fontSize: 11, color: '#1A1916', flex: 1, wordBreak: 'break-all', padding: '6px 8px', background: '#fff', border: '1px solid #E8E6E1', borderRadius: 6 }}>
                  {webhookUrl}
                </code>
                <button onClick={() => { navigator.clipboard.writeText(webhookUrl); globalToast.success('URL disalin!') }} style={{ padding: '6px 10px', borderRadius: 6, background: '#fff', border: '1px solid #E8E6E1', fontSize: 11, cursor: 'pointer', flexShrink: 0, fontWeight: 600 }}>
                  Salin
                </button>
              </div>
              <p style={{ fontSize: 10, color: '#A3A098', margin: '4px 0 0' }}>Settings &rarr; Configuration &rarr; Payment Notification URL di Midtrans dashboard</p>
            </div>

            <button onClick={handleSaveMidtrans} disabled={savingMidtrans} style={{ width: '100%', height: 44, borderRadius: 10, background: savingMidtrans ? '#E8E6E1' : '#16A34A', color: savingMidtrans ? '#A3A098' : '#fff', border: 'none', cursor: savingMidtrans ? 'not-allowed' : 'pointer', fontSize: 14, fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
              <DuoIcon name={savingMidtrans ? "Loader2" : "Save"} size={18} color="currentColor" className={savingMidtrans ? "animate-spin" : ""} />
              {savingMidtrans ? 'Menyimpan...' : 'Simpan Konfigurasi Midtrans'}
            </button>
          </div>
        )}



      {/* Modal */}
      {modal && typeof document !== 'undefined' && createPortal(
        <div
          style={{ position: 'fixed', inset: 0, zIndex: 99999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}
        >
          <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.5)' }} onClick={closeModal} />
          <div
            style={{ background: '#fff', borderRadius: '20px', width: '100%', maxWidth: '480px', maxHeight: '85vh', overflowY: 'auto', position: 'relative', boxShadow: '0 25px 50px rgba(0,0,0,0.25)' }}
            onClick={e => e.stopPropagation()}
          >
            <div className="sticky top-0 bg-white rounded-t-2xl flex items-center justify-between px-6 pt-5 pb-4 border-b border-[#F3F2EF] z-10">
              <h3 className="font-display font-bold text-lg">{isNew ? 'Tambah Metode Bayar' : 'Edit Metode Bayar'}</h3>
              <button onClick={closeModal} className="btn-ghost p-1.5 -mr-1" aria-label="Tutup">
                <DuoIcon name="X" size={18} color="currentColor" />
              </button>
            </div>
            <div className="px-6 pb-6 pt-4">
              {isNew && (
                <div className="mb-4">
                  <label className="label">Tipe Pembayaran</label>
                  <div className="grid grid-cols-3 gap-2">
                    {(Object.entries(TYPE_META) as [PaymentMethod['type'], { label: string; icon: string }][]).map(([key, meta]) => (
                      <button key={key} type="button" onClick={() => upModal('type', key)}
                        className="p-2.5 rounded-xl border-2 text-center transition-all flex flex-col items-center justify-center gap-1"
                        style={{ borderColor: modal.type === key ? color : '#E8E6E1', background: modal.type === key ? color + '12' : 'white' }}>
                        <DuoIcon name={meta.icon as any} size={20} color={modal.type === key ? color : "#6B6860"} />
                        <p className="text-[10px] font-semibold mt-0.5 leading-tight" style={{ color: modal.type === key ? color : '#6B6860' }}>{meta.label}</p>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="space-y-3">
                <div>
                  <label className="label">Label Tampilan</label>
                  <input className="input" value={modal.label ?? ''} onChange={e => upModal('label', e.target.value)}
                    placeholder={TYPE_META[modal.type ?? 'cash']?.label}/>
                </div>
                {fields.includes('account_number') && (
                  <div>
                    <label className="label">{modal.type === 'bank_transfer' ? 'Nomor Rekening' : 'Nomor HP'}</label>
                    <input className="input" value={modal.account_number ?? ''} onChange={e => upModal('account_number', e.target.value)} placeholder="08xx / 1234567"/>
                  </div>
                )}
                {fields.includes('account_name') && (
                  <div>
                    <label className="label">Nama Pemilik</label>
                    <input className="input" value={modal.account_name ?? ''} onChange={e => upModal('account_name', e.target.value)} placeholder="Nama sesuai rekening"/>
                  </div>
                )}
                {fields.includes('qris_image_url') && (
                  <div>
                    <label className="label">Gambar QRIS</label>
                    {modal.qris_image_url && (
                      <div style={{ marginBottom: 10, position: 'relative', display: 'inline-block' }}>
                        <img src={modal.qris_image_url} alt="QRIS"
                          style={{ width: 160, height: 160, objectFit: 'contain', border: '1.5px solid #E8E6E1', borderRadius: 12, background: '#F5F4F1', display: 'block' }} />
                        <button onClick={() => upModal('qris_image_url', '')}
                          style={{ position: 'absolute', top: -8, right: -8, width: 24, height: 24, borderRadius: '50%', background: '#DC2626', color: '#fff', border: 'none', cursor: 'pointer', fontSize: 14, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                        >×</button>
                      </div>
                    )}
                    <div onClick={() => !uploading && fileInputRef.current?.click()}
                      style={{ border: '2px dashed #E8E6E1', borderRadius: 12, padding: '20px 16px', textAlign: 'center', cursor: uploading ? 'not-allowed' : 'pointer', background: uploading ? '#F5F4F1' : '#FAFAF9', transition: 'all 0.15s' }}
                      onMouseEnter={e => { if (!uploading) e.currentTarget.style.borderColor = color }}
                      onMouseLeave={e => { e.currentTarget.style.borderColor = '#E8E6E1' }}
                    >
                      {uploading ? (
                        <p style={{ fontSize: 13, color: '#6B6860', display: 'flex', alignItems: 'center', gap: 4 }}>
                          <DuoIcon name="Loader2" size={16} color="#6B6860" className="animate-spin" /> Mengupload...
                        </p>
                      ) : (
                        <>
                          <DuoIcon name="Camera" size={28} color="#A3A098" style={{ marginBottom: 8 }} />
                          <p style={{ fontSize: 13, fontWeight: 600, color: '#1A1916' }}>{modal.qris_image_url ? 'Ganti Gambar QRIS' : 'Upload Gambar QRIS'}</p>
                          <p style={{ fontSize: 11, color: '#A3A098', marginTop: 2 }}>JPG, PNG, WebP · Maks. 2MB</p>
                        </>
                      )}
                    </div>
                    <input ref={fileInputRef} type="file" accept="image/jpeg,image/png,image/webp" style={{ display: 'none' }} onChange={handleQRISUpload} />
                    {uploadError && <p style={{ fontSize: 12, color: '#DC2626', marginTop: 6, display: 'flex', alignItems: 'center', gap: 4 }}><DuoIcon name="AlertCircle" size={12} color="#DC2626" /> {uploadError}</p>}
                  </div>
                )}
                <div>
                  <label className="label">Instruksi (opsional)</label>
                  <textarea className="input resize-none" rows={2} value={modal.instructions ?? ''}
                    onChange={e => upModal('instructions', e.target.value)} placeholder="Instruksi untuk pembeli…"/>
                </div>
              </div>

              <div className="flex gap-3 mt-5">
                <button onClick={closeModal} className="btn-secondary flex-1 text-sm">Batal</button>
                <button onClick={saveMethod} disabled={saving} className="btn flex-1 text-sm font-bold"
                  style={{ background: color, color: onColor, opacity: saving ? 0.7 : 1 }}>
                  {saving ? 'Menyimpan…' : 'Simpan'}
                </button>
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  )
}
