'use client'
import { useState, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { fmt, contrastColor } from '@/lib/utils'
import type { ToastFn } from '../SettingsLayout'
import DuoIcon from '@/components/ui/DuoIcon'
import type { Store, ShippingMethod } from '@/types'
import Link from 'next/link'

const EKSPEDISI_LIST = [
  { value: 'jne',       label: 'JNE',           icon: 'Package' },
  { value: 'jnt',       label: 'J&T Express',   icon: 'Package' },
  { value: 'sicepat',   label: 'SiCepat',       icon: 'Package' },
  { value: 'anteraja',  label: 'AnterAja',      icon: 'Package' },
  { value: 'pos',       label: 'POS Indonesia', icon: 'Mailbox' },
  { value: 'tiki',      label: 'TIKI',          icon: 'Package' },
  { value: 'lion',      label: 'Lion Parcel',   icon: 'Package' },
  { value: 'ninja',     label: 'Ninja Xpress',  icon: 'Package' },
  { value: 'sap',       label: 'SAP Express',   icon: 'Package' },
  { value: 'idexpress', label: 'ID Express',    icon: 'Package' },
  { value: 'pickup',    label: 'Ambil di Toko', icon: 'Store' },
  { value: 'kurir',     label: 'Kurir Lokal',   icon: 'Bike' },
  { value: 'custom',    label: 'Lainnya',       icon: 'Edit3' },
]

const LAYANAN_MAP: Record<string, string[]> = {
  jne:       ['REG', 'YES', 'OKE', 'JTR'],
  jnt:       ['EZ', 'Express'],
  sicepat:   ['BEST', 'GOKIL', 'HALU'],
  anteraja:  ['Reguler', 'Sameday', 'Nextday'],
  pos:       ['Reguler', 'Kilat Khusus', 'Express'],
  tiki:      ['REG', 'ECO', 'ONS', 'SDS'],
  lion:      ['REGPACK', 'ONEPACK'],
  ninja:     ['Reguler'],
  sap:       ['Reguler', 'YES'],
  idexpress: ['Reguler'],
  pickup:    [''],
  kurir:     ['Reguler'],
  custom:    [],
}

const TYPE_OPTS = [
  { key: 'flat' as const,   label: 'Flat Rate',  desc: 'Tarif tetap' },
  { key: 'free' as const,   label: 'Gratis',     desc: 'Tanpa biaya' },
  { key: 'custom' as const, label: 'Custom',     desc: 'Ongkir dikonfirmasi manual oleh penjual ke customer' },
]

function Toggle({ checked, onChange }: { checked: boolean; onChange: () => void }) {
  return (
    <button type="button" onClick={onChange} className="toggle flex-shrink-0"
      style={{ background: checked ? '#22C55E' : '#D1CEC7' }}>
      <span className="toggle-thumb" style={{ transform: checked ? 'translateX(20px)' : 'translateX(0)' }}/>
    </button>
  )
}

interface ModalForm {
  id?: string
  step: 1 | 2 | 3
  ekspedisi: string
  layanan: string
  customLayanan: string
  type: ShippingMethod['type']
  flat_rate: number
  estimated_days: string
  description: string
  is_active: boolean
  sort_order: number
}

const EMPTY_FORM: ModalForm = {
  step: 1, ekspedisi: '', layanan: '', customLayanan: '',
  type: 'flat', flat_rate: 0, estimated_days: '', description: '',
  is_active: true, sort_order: 0,
}

interface Props { store: Store; toast: ToastFn; shippingMethods: ShippingMethod[] }

export default function ShippingSection({ store, toast, shippingMethods: initial }: Props) {
  const [methods, setMethods] = useState<ShippingMethod[]>(initial)
  const [modal, setModal]     = useState<ModalForm | null>(null)
  const [saving, setSaving]   = useState(false)
  const [isShippingEnabled, setIsShippingEnabled] = useState(store.is_shipping_enabled)
  const [rajaongkirEnabled, setRajaongkirEnabled] = useState(store.rajaongkir_enabled || false)
  const [selectedCouriers, setSelectedCouriers] = useState<string[]>(store.rajaongkir_couriers || ['jne', 'pos', 'tiki'])
  const [selectedServices, setSelectedServices] = useState<Record<string, string[]>>(store.rajaongkir_services || {})
  const [savingRO, setSavingRO] = useState(false)
  
  const color   = store.primary_color || '#2563EB'
  const onColor = contrastColor(color)

  useEffect(() => {
    if (modal) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = ''
    }
    return () => { document.body.style.overflow = '' }
  }, [modal])

  const isEdit = !!modal?.id
  const ekspedisiInfo = EKSPEDISI_LIST.find(e => e.value === modal?.ekspedisi)
  const layanans = modal ? (LAYANAN_MAP[modal.ekspedisi] || []) : []

  function openNew() {
    setModal({ ...EMPTY_FORM, sort_order: methods.length })
  }

  function openEdit(m: ShippingMethod) {
    setModal({
      id: m.id, step: 3,
      ekspedisi: 'custom', layanan: m.name, customLayanan: m.name,
      type: m.type,
      flat_rate: m.flat_rate || 0,
      estimated_days: m.estimated_days || '',
      description: m.description || '',
      is_active: m.is_active, sort_order: m.sort_order,
    })
  }

  function closeModal() { setModal(null) }

  const up = (k: keyof ModalForm, v: ModalForm[keyof ModalForm]) =>
    setModal(m => m ? { ...m, [k]: v } : m)

  function pickEkspedisi(val: string) {
    const layananList = LAYANAN_MAP[val] || []
    if (val === 'pickup') {
      setModal(m => m ? { ...m, ekspedisi: val, layanan: 'Ambil Langsung', step: 3, type: 'free', flat_rate: 0 } : m)
    } else if (val === 'custom') {
      setModal(m => m ? { ...m, ekspedisi: val, layanan: '', step: 2 } : m)
    } else if (layananList.length === 0) {
      setModal(m => m ? { ...m, ekspedisi: val, layanan: val, step: 3 } : m)
    } else {
      setModal(m => m ? { ...m, ekspedisi: val, layanan: layananList[0], step: 2 } : m)
    }
  }

  function getDisplayName(): string {
    if (!modal) return ''
    if (modal.ekspedisi === 'custom') return modal.customLayanan || ''
    if (modal.ekspedisi === 'pickup') return 'Ambil di Toko'
    const exp = EKSPEDISI_LIST.find(e => e.value === modal.ekspedisi)
    if (!exp) return modal.layanan
    return modal.layanan ? `${exp.label} ${modal.layanan}` : exp.label
  }

  async function saveMethod() {
    if (!modal) return
    const name = getDisplayName().trim()
    if (!name) return toast('Nama layanan wajib diisi', 'error')

    if (modal.type === 'flat') {
      if (modal.flat_rate === undefined || modal.flat_rate === null || modal.flat_rate < 0) {
        return toast('Tarif Flat Rate tidak boleh kosong atau negatif (minimal 0)', 'error')
      }
    }

    setSaving(true)
    const dbType = modal.type
    const dbRate = modal.type === 'free' ? 0 : (modal.type === 'custom' ? 0 : (modal.flat_rate || 0))
    const payload = {
      store_id: store.id,
      name,
      type: dbType,
      flat_rate: dbRate,
      description: modal.description || null,
      estimated_days: modal.estimated_days || null,
      is_active: modal.is_active,
      sort_order: modal.sort_order,
    }

    try {
      if (!isEdit) {
        const res = await fetch('/api/shipping-methods', {
          method: 'POST',
          body: JSON.stringify(payload)
        })
        const data = await res.json()
        if (!res.ok) throw new Error(data.error)
        
        setMethods(prev => [...prev, data])
        toast('Pengiriman ditambahkan!')
      } else {
        const res = await fetch(`/api/shipping-methods/${modal.id}`, {
          method: 'PATCH',
          body: JSON.stringify(payload)
        })
        const data = await res.json()
        if (!res.ok) throw new Error(data.error)

        setMethods(prev => prev.map(m => m.id === modal.id ? { ...m, ...payload } : m))
        toast('Tersimpan!')
      }
      setModal(null)
    } catch (err: any) {
      toast('Gagal: ' + err.message, 'error')
    } finally {
      setSaving(false)
    }
  }

  async function deleteMethod(id: string) {
    if (!confirm('Hapus metode pengiriman ini?')) return
    try {
      const res = await fetch(`/api/shipping-methods/${id}`, { method: 'DELETE' })
      if (!res.ok) throw new Error('Gagal menghapus')
      setMethods(prev => prev.filter(m => m.id !== id))
      toast('Dihapus')
    } catch (err: any) {
      toast(err.message, 'error')
    }
  }

  async function toggleActive(m: ShippingMethod) {
    try {
      const res = await fetch(`/api/shipping-methods/${m.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ is_active: !m.is_active })
      })
      if (!res.ok) throw new Error('Gagal update')
      setMethods(prev => prev.map(x => x.id === m.id ? { ...x, is_active: !x.is_active } : x))
    } catch (err: any) {
      toast(err.message, 'error')
    }
  }

  async function saveRO() {
    setSavingRO(true)
    try {
      const res = await fetch(`/api/stores/${store.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          rajaongkir_enabled: rajaongkirEnabled,
          rajaongkir_couriers: selectedCouriers,
          rajaongkir_services: selectedServices
        })
      })
      if (!res.ok) throw new Error('Gagal menyimpan')
      toast('Pengaturan RajaOngkir diperbarui!')
    } catch (err: any) {
      toast('Gagal menyimpan: ' + err.message, 'error')
    } finally {
      setSavingRO(false)
    }
  }

  const toggleCourier = (c: string) => {
    setSelectedCouriers(prev => 
      prev.includes(c) ? prev.filter(x => x !== c) : [...prev, c]
    )
  }

  const toggleService = (courier: string, svc: string) => {
    setSelectedServices(prev => {
      const current = prev[courier] || []
      const next = current.includes(svc) 
        ? current.filter(s => s !== svc) 
        : [...current, svc]
      return { ...prev, [courier]: next }
    })
  }


  const isFree = store.plan === 'trial'

  return (
    <div className="fade-in">
      {isFree ? (
        <div className="relative overflow-hidden p-6 rounded-[20px] border border-[#E8E2D8] mb-8" style={{ background: 'linear-gradient(135deg, #FAFAF7 0%, #F5F1E9 100%)' }}>
          <div className="absolute -top-6 -right-6 opacity-[0.05] rotate-12">
            <DuoIcon name="Crown" size={120} color="#3D1F0D" />
          </div>
          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-2">
                <span className="px-2 py-0.5 rounded-md text-[10px] font-bold text-white uppercase tracking-wider" style={{ background: '#C4622A' }}>
                  Premium Feature
                </span>
                <DuoIcon name="Lock" size={14} color="#3D1F0D" />
              </div>
              <h3 className="text-base font-bold mb-1" style={{ color: '#3D1F0D' }}>Integrasi Ongkir Otomatis (RajaOngkir)</h3>
              <p className="text-xs leading-relaxed" style={{ color: '#8A7060' }}>
                Hitung ongkos kirim secara otomatis dan akurat dari berbagai kurir (JNE, J&T, SiCepat, dll) langsung di checkout pembeli. Upgrade ke paket Premium untuk mengaktifkan fitur ini.
              </p>
            </div>
            <Link 
              href="/billing"
              className="flex-shrink-0 px-5 py-2.5 rounded-xl font-bold text-xs text-white shadow-md hover:brightness-110 transition-all text-center"
              style={{ background: '#3D1F0D' }}
            >
              Aktifkan Sekarang
            </Link>
          </div>
        </div>
      ) : (
        <div className="card p-6 mb-8 border-[#BFDBFE]" style={{ background: '#F0F7FF' }}>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <div className="w-10 h-10 rounded-xl bg-white flex items-center justify-center shadow-sm">
                <DuoIcon name="Truck" size={24} color="#2563EB" />
              </div>
              <div>
                <h3 className="font-bold text-sm" style={{ color: '#1E40AF' }}>Hitung Ongkir Otomatis (RajaOngkir)</h3>
                <p className="text-xs text-[#60A5FA]">Aktifkan perhitungan ongkos kirim otomatis di checkout</p>
                <p className="text-xs text-[#6B6860] mt-1">Butuh API key RajaOngkir di server (env <code>RAJAONGKIR_API_KEY</code>). Tanpa key, ongkir kurir otomatis tidak muncul di checkout.</p>
              </div>
            </div>
            <Toggle checked={rajaongkirEnabled} onChange={() => setRajaongkirEnabled(!rajaongkirEnabled)} />
          </div>

          {rajaongkirEnabled && (
            <div className="space-y-4 animate-in fade-in slide-in-from-top-2 duration-300">
              <div className="bg-white/60 rounded-xl p-4 border border-[#DBEAFE]">
                <p className="text-[11px] font-bold text-[#1E40AF] uppercase tracking-wider mb-3">Pilih Kurir Aktif</p>
                <div className="flex flex-wrap gap-2">
                  {['jne', 'pos', 'tiki', 'jnt', 'sicepat'].map(c => (
                    <div key={c} className="flex flex-col gap-2">
                      <button
                        onClick={() => toggleCourier(c)}
                        className="px-3 py-2 rounded-lg border text-xs font-semibold transition-all flex items-center gap-2"
                        style={{
                          borderColor: selectedCouriers.includes(c) ? '#2563EB' : '#E5E7EB',
                          background: selectedCouriers.includes(c) ? '#EFF6FF' : 'white',
                          color: selectedCouriers.includes(c) ? '#2563EB' : '#6B7280'
                        }}
                      >
                        {selectedCouriers.includes(c) && <DuoIcon name="Check" size={14} color="#2563EB" />}
                        {c.toUpperCase()}
                      </button>
                      
                      {selectedCouriers.includes(c) && LAYANAN_MAP[c] && (
                        <div className="flex flex-wrap gap-1 mt-1 pl-1">
                          {LAYANAN_MAP[c].map(svc => (
                            <button
                              key={svc}
                              onClick={() => toggleService(c, svc)}
                              className="px-2 py-1 rounded-md text-[9px] font-bold border transition-all"
                              style={{
                                borderColor: (selectedServices[c] || []).includes(svc) ? '#2563EB' : '#E5E7EB',
                                background: (selectedServices[c] || []).includes(svc) ? '#2563EB' : 'white',
                                color: (selectedServices[c] || []).includes(svc) ? 'white' : '#9CA3AF'
                              }}
                            >
                              {svc}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {!store.village_code && (
                <div className="flex items-start gap-3 p-3 bg-amber-50 border border-amber-200 rounded-xl">
                  <DuoIcon name="AlertCircle" size={18} color="#D97706" />
                  <p className="text-[11px] text-amber-800 leading-relaxed">
                    <strong>Peringatan:</strong> "Kelurahan Asal" belum diatur. RajaOngkir tidak akan berfungsi sampai alamat asal toko lengkap di <Link href="/settings" className="underline font-bold">Profil Toko</Link>.
                  </p>
                </div>
              )}

              <div className="flex justify-end">
                <button 
                  onClick={saveRO}
                  disabled={savingRO}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-white shadow-sm transition-all flex items-center gap-2"
                  style={{ background: '#2563EB', opacity: savingRO ? 0.7 : 1 }}
                >
                  {savingRO ? 'Menyimpan...' : 'Simpan Pengaturan'}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="font-display font-bold text-lg">Metode Manual / Cadangan</h2>
          <p className="text-sm text-[#6B6860]">{methods.length} metode terdaftar</p>
        </div>
        <button onClick={openNew} className="btn text-sm font-bold px-4 py-2" style={{ background: color, color: onColor }}>
          + Tambah
        </button>
      </div>

      {methods.length === 0 ? (
        <div className="card p-12 text-center text-[#A3A098]">
          <div className="w-14 h-14 rounded-2xl bg-[#F5F4F1] flex items-center justify-center mb-4">
            <DuoIcon name="Truck" size={32} color="#A3A098" />
          </div>
          <p className="font-semibold text-sm mb-1">Belum ada metode pengiriman</p>
          <p className="text-xs">Tambah opsi pengiriman untuk customer kamu</p>
        </div>
      ) : (
        <div className="space-y-2">
          {methods.map(m => (
            <div key={m.id} className="card p-4 flex items-center gap-3">
              <DuoIcon 
                name={m.type === 'pickup' || m.name.toLowerCase().includes('ambil') ? 'Store' 
                  : m.type === 'free' ? 'Gift' : 'Truck'} 
                size={20} 
                color={color} 
              />
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-sm">{m.name}</p>
                <p className="text-xs text-[#6B6860]">
                  {m.type === 'custom' ? 'Ongkir dikonfirmasi penjual'
                    : m.type === 'free' ? 'Gratis ongkir'
                    : m.type === 'flat' ? fmt(m.flat_rate)
                    : ''}
                  {m.estimated_days ? ` · ${m.estimated_days}` : ''}
                </p>
              </div>
              <Toggle checked={m.is_active} onChange={() => toggleActive(m)}/>
              <button onClick={() => openEdit(m)} className="btn-ghost text-xs px-2 py-1">Edit</button>
              <button onClick={() => deleteMethod(m.id)} className="btn-danger text-xs px-2 py-1">Hapus</button>
            </div>
          ))}
        </div>
      )}

      {/* Modal */}
      {modal && typeof document !== 'undefined' && createPortal(
        <div style={{ position: 'fixed', inset: 0, zIndex: 99999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
          <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.5)' }} onClick={closeModal} />
          <div
            style={{ background: '#fff', borderRadius: '20px', width: '100%', maxWidth: '520px', maxHeight: '90vh', display: 'flex', flexDirection: 'column', position: 'relative', boxShadow: '0 25px 50px rgba(0,0,0,0.25)' }}
            onClick={e => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex-shrink-0 sticky top-0 bg-white rounded-t-2xl flex items-center justify-between px-6 pt-5 pb-4 border-b border-[#F3F2EF] z-10">
              <div>
                <h3 className="font-display font-bold text-lg">
                  {isEdit ? 'Edit Pengiriman' : modal.step === 1 ? 'Pilih Ekspedisi' : modal.step === 2 ? 'Pilih Layanan' : 'Atur Tarif'}
                </h3>
              </div>
              <button onClick={closeModal} className="btn-ghost p-1.5 -mr-1">
                <DuoIcon name="X" size={18} color="currentColor" />
              </button>
            </div>

            <div className="overflow-y-auto px-6 pb-6 pt-4 flex-1">
              {/* STEP 1: Pilih Ekspedisi */}
              {!isEdit && modal.step === 1 && (
                <div className="grid grid-cols-3 gap-2">
                  {EKSPEDISI_LIST.map(e => (
                    <button key={e.value} type="button" onClick={() => pickEkspedisi(e.value)}
                      className="p-3 rounded-xl border-2 text-center transition-all hover:border-current flex flex-col items-center justify-center gap-1.5"
                      style={{ borderColor: modal.ekspedisi === e.value ? color : '#E8E6E1', background: modal.ekspedisi === e.value ? color + '12' : 'white' }}>
                      <DuoIcon name={e.icon as any} size={24} color={modal.ekspedisi === e.value ? color : '#A3A098'} />
                      <p className="text-xs font-semibold leading-tight" style={{ color: modal.ekspedisi === e.value ? color : '#1A1916' }}>{e.label}</p>
                    </button>
                  ))}
                </div>
              )}

              {/* STEP 2: Pilih Layanan */}
              {!isEdit && modal.step === 2 && (
                <div className="space-y-4">
                  {modal.ekspedisi === 'custom' ? (
                    <div>
                      <label className="label">Nama Layanan</label>
                      <input className="input" value={modal.customLayanan}
                        onChange={e => up('customLayanan', e.target.value)}
                        placeholder="Contoh: GoSend, Grab Express…" autoFocus />
                    </div>
                  ) : (
                    <>
                      <label className="label">Pilih Layanan</label>
                      <div className="flex flex-wrap gap-2">
                        {layanans.map(l => (
                          <button key={l} type="button" onClick={() => up('layanan', l)}
                            className="px-4 py-2 rounded-xl border-2 text-sm font-semibold transition-all"
                            style={{ borderColor: modal.layanan === l ? color : '#E8E6E1', background: modal.layanan === l ? color + '12' : 'white', color: modal.layanan === l ? color : '#6B6860' }}>
                            {l}
                          </button>
                        ))}
                      </div>
                    </>
                  )}
                  <div className="flex gap-3 pt-2">
                    <button onClick={() => up('step', 1)} className="btn-secondary flex-1 text-sm gap-2">
                      <DuoIcon name="ArrowLeft" size={16} color="#6B6860" /> Kembali
                    </button>
                    <button onClick={() => up('step', 3)}
                      disabled={modal.ekspedisi === 'custom' ? !modal.customLayanan.trim() : !modal.layanan}
                      className="btn flex-1 text-sm font-bold gap-2"
                      style={{ background: color, color: onColor, opacity: (modal.ekspedisi === 'custom' ? !modal.customLayanan.trim() : !modal.layanan) ? 0.5 : 1 }}>
                      Lanjut <DuoIcon name="ArrowRight" size={16} color="currentColor" />
                    </button>
                  </div>
                </div>
              )}

              {/* STEP 3: Atur Tarif (also edit mode) */}
              {(isEdit || modal.step === 3) && (
                <div className="space-y-4">
                  {/* Preview name */}
                  {!isEdit && (
                    <div className="bg-[#F5F4F1] rounded-xl p-3 flex items-center gap-2">
                      <div className="w-10 h-10 rounded-xl bg-white flex items-center justify-center flex-shrink-0 shadow-sm">
                        <DuoIcon name={ekspedisiInfo?.icon as any || 'Truck'} size={20} color={color} />
                      </div>
                      <p className="font-semibold text-sm">{getDisplayName() || '—'}</p>
                    </div>
                  )}

                  {isEdit && (
                    <div>
                      <label className="label">Nama Layanan</label>
                      <input className="input" value={modal.customLayanan}
                        onChange={e => up('customLayanan', e.target.value)} />
                    </div>
                  )}

                  {/* Tipe tarif */}
                  <div>
                    <label className="label">Tipe Tarif</label>
                    <div className="grid grid-cols-3 gap-2">
                      {TYPE_OPTS.map(t => (
                        <button key={t.key} type="button" onClick={() => up('type', t.key)}
                          className="p-3 rounded-xl border-2 text-center transition-all"
                          style={{ borderColor: modal.type === t.key ? color : '#E8E6E1', background: modal.type === t.key ? color + '12' : 'white' }}>
                          <p className="text-sm font-bold" style={{ color: modal.type === t.key ? color : '#1A1916' }}>{t.label}</p>
                          <p className="text-[10px] text-[#A3A098] mt-0.5">{t.desc}</p>
                        </button>
                      ))}
                    </div>
                  </div>

                  {modal.type === 'flat' && (
                    <div>
                      <label className="label">Ongkir (Rp) *</label>
                      <input className="input" type="number" min={0}
                        value={modal.flat_rate}
                        onChange={e => up('flat_rate', Number(e.target.value))}
                        placeholder="15000" />
                    </div>
                  )}

                  {modal.type === 'custom' && (
                    <div className="bg-[#FFF7ED] border border-[#FDE68A] rounded-lg p-3 text-sm text-[#92400E]">
                      Biaya ongkir akan dihitung secara manual dan diinformasikan ke pembeli via WhatsApp setelah pesanan dibuat.
                    </div>
                  )}

                  <div>
                    <label className="label">Estimasi (opsional)</label>
                    <input className="input" value={modal.estimated_days}
                      onChange={e => up('estimated_days', e.target.value)}
                      placeholder="1-3 hari kerja" />
                  </div>

                  <div>
                    <label className="label">Deskripsi (opsional)</label>
                    <input className="input" value={modal.description}
                      onChange={e => up('description', e.target.value)}
                      placeholder="Keterangan tambahan…" />
                  </div>

                  <div className="flex gap-3 pt-1">
                    {!isEdit && (
                      <button onClick={() => up('step', 2)} className="btn-secondary flex-1 text-sm gap-2">
                        <DuoIcon name="ArrowLeft" size={16} color="#6B6860" /> Kembali
                      </button>
                    )}
                    {isEdit && (
                      <button onClick={closeModal} className="btn-secondary flex-1 text-sm">Batal</button>
                    )}
                    <button onClick={saveMethod} disabled={saving}
                      className="btn flex-1 text-sm font-bold"
                      style={{ background: color, color: onColor, opacity: saving ? 0.7 : 1 }}>
                      {saving ? 'Menyimpan…' : isEdit ? 'Simpan' : 'Tambah Pengiriman'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  )
}
