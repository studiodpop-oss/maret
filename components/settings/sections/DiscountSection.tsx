'use client'
import { useState, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { fmt, contrastColor } from '@/lib/utils'
import type { ToastFn } from '../SettingsLayout'
import DuoIcon from '@/components/ui/DuoIcon'
import type { Store, Discount } from '@/types'

const EMPTY: Omit<Discount, 'id' | 'store_id' | 'uses_count'> = {
  code: '', type: 'percent', value: 10,
  min_purchase: 0, max_uses: null, is_active: true, expires_at: null,
}

function genCode() {
  return 'HEMAT' + Math.random().toString(36).slice(2, 6).toUpperCase()
}

interface Props { store: Store; toast: ToastFn; discounts: Discount[] }

function Toggle({ checked, onChange }: { checked: boolean; onChange: () => void }) {
  return (
    <button type="button" onClick={onChange} className="toggle flex-shrink-0"
      style={{ background: checked ? '#22C55E' : '#D1CEC7' }}>
      <span className="toggle-thumb" style={{ transform: checked ? 'translateX(20px)' : 'translateX(0)' }}/>
    </button>
  )
}

export default function DiscountSection({ store, toast, discounts: initial }: Props) {
  const [discounts, setDiscounts] = useState<Discount[]>(initial)
  const [modal, setModal]         = useState<(Partial<Discount> & { uses_count?: number }) | null>(null)
  const [saving, setSaving]       = useState(false)
  const color   = store.primary_color || '#2563EB'
  const onColor = contrastColor(color)
  const isNew   = !modal?.id

  useEffect(() => {
    if (modal) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = ''
    }
    return () => { document.body.style.overflow = '' }
  }, [modal])

  const upModal = (k: string, v: string | boolean | number | null) => setModal(m => m ? { ...m, [k]: v } : m)

  async function saveDiscount() {
    if (!modal?.code?.trim()) return toast('Kode voucher wajib diisi', 'error')
    if ((modal.value ?? 0) <= 0) return toast('Nilai diskon harus > 0', 'error')
    if (modal.type === 'percent' && (modal.value ?? 0) > 100) return toast('Diskon persen maksimal 100', 'error')
    setSaving(true)
    const payload = {
      store_id: store.id,
      code: modal.code.trim().toUpperCase(),
      type: modal.type || 'percent',
      value: Number(modal.value) || 0,
      min_purchase: Number(modal.min_purchase) || 0,
      max_uses: modal.max_uses ? Number(modal.max_uses) : null,
      is_active: modal.is_active ?? true,
      expires_at: modal.expires_at || null,
    }
    try {
      if (isNew) {
        const res = await fetch('/api/discounts', {
          method: 'POST',
          body: JSON.stringify(payload)
        })
        const data = await res.json()
        if (!res.ok) throw new Error(data.error)
        setDiscounts(prev => [data, ...prev])
      } else {
        const res = await fetch(`/api/discounts/${modal.id}`, {
          method: 'PATCH',
          body: JSON.stringify(payload)
        })
        const data = await res.json()
        if (!res.ok) throw new Error(data.error)
        setDiscounts(prev => prev.map(d => d.id === modal.id ? { ...d, ...payload } : d))
      }
      toast(isNew ? 'Voucher dibuat!' : 'Voucher diperbarui!')
      setModal(null)
    } catch (err: any) {
      toast('Gagal: ' + err.message, 'error')
    } finally {
      setSaving(false)
    }
  }

  async function deleteDiscount(id: string) {
    if (!confirm('Hapus voucher ini?')) return
    try {
      const res = await fetch(`/api/discounts/${id}`, { method: 'DELETE' })
      if (!res.ok) throw new Error('Gagal menghapus')
      setDiscounts(prev => prev.filter(d => d.id !== id))
      toast('Voucher dihapus')
    } catch (err: any) {
      toast(err.message, 'error')
    }
  }

  async function toggleDiscount(d: Discount) {
    try {
      const res = await fetch(`/api/discounts/${d.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ is_active: !d.is_active })
      })
      if (!res.ok) throw new Error('Gagal update')
      setDiscounts(prev => prev.map(x => x.id === d.id ? { ...x, is_active: !x.is_active } : x))
    } catch (err: any) {
      toast(err.message, 'error')
    }
  }

  return (
    <div className="fade-in">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="font-display font-bold text-lg">Diskon & Voucher</h2>
          <p className="text-sm text-[#6B6860]">{discounts.filter(d => d.is_active).length} voucher aktif</p>
        </div>
        <button onClick={() => setModal({ ...EMPTY, uses_count: 0 })}
          className="btn text-sm font-bold px-4 py-2" style={{ background: color, color: onColor }}>
          + Buat Voucher
        </button>
      </div>

      {discounts.length === 0 ? (
        <div className="card p-12 text-center text-[#A3A098] flex flex-col items-center">
          <div className="w-14 h-14 rounded-2xl bg-[#F5F4F1] flex items-center justify-center mb-4">
            <DuoIcon name="Tag" size={32} color="#A3A098" />
          </div>
          <p className="font-semibold text-sm mb-1">Belum ada voucher</p>
          <p className="text-xs">Buat kode diskon untuk menarik customer</p>
        </div>
      ) : (
        <div className="card overflow-hidden">
          <table className="w-full">
            <thead>
              <tr>
                <th className="table-th">Kode</th>
                <th className="table-th">Nilai</th>
                <th className="table-th hidden md:table-cell">Min. Belanja</th>
                <th className="table-th hidden md:table-cell">Digunakan</th>
                <th className="table-th">Status</th>
                <th className="table-th"></th>
              </tr>
            </thead>
            <tbody>
              {discounts.map(d => {
                const expired = d.expires_at && new Date(d.expires_at) < new Date()
                return (
                  <tr key={d.id} className="hover:bg-[#FAFAF9]">
                    <td className="table-td">
                      <code className="font-bold text-sm bg-[#F5F4F1] px-2 py-0.5 rounded-lg">{d.code}</code>
                    </td>
                    <td className="table-td font-semibold text-sm">
                      {d.type === 'percent' ? `${d.value}%` : fmt(d.value)}
                    </td>
                    <td className="table-td text-sm text-[#6B6860] hidden md:table-cell">
                      {d.min_purchase > 0 ? fmt(d.min_purchase) : '—'}
                    </td>
                    <td className="table-td text-sm text-[#6B6860] hidden md:table-cell">
                      {d.uses_count}{d.max_uses ? `/${d.max_uses}` : ''} kali
                    </td>
                    <td className="table-td">
                      {expired
                        ? <span className="badge badge-danger">Kadaluarsa</span>
                        : <Toggle checked={d.is_active} onChange={() => toggleDiscount(d)}/>
                      }
                    </td>
                    <td className="table-td">
                      <div className="flex gap-1.5">
                        <button onClick={() => setModal({ ...d })} className="btn-ghost text-xs px-2 py-1">Edit</button>
                        <button onClick={() => deleteDiscount(d.id)} className="btn-danger text-xs px-2 py-1">Hapus</button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Modal */}
      {modal && typeof document !== 'undefined' && createPortal(
        <div
          style={{ position: 'fixed', inset: 0, zIndex: 99999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}
        >
          <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.5)' }} onClick={() => setModal(null)} />
          <div
            style={{ background: '#fff', borderRadius: '20px', width: '100%', maxWidth: '480px', maxHeight: '85vh', overflowY: 'auto', position: 'relative', boxShadow: '0 25px 50px rgba(0,0,0,0.25)' }}
            onClick={e => e.stopPropagation()}
          >
            <div className="sticky top-0 bg-white rounded-t-2xl flex items-center justify-between px-6 pt-5 pb-4 border-b border-[#F3F2EF] z-10">
              <h3 className="font-display font-bold text-lg">{isNew ? 'Buat Voucher' : 'Edit Voucher'}</h3>
              <button onClick={() => setModal(null)} className="btn-ghost p-1.5 -mr-1" aria-label="Tutup">
                <DuoIcon name="X" size={18} color="currentColor" />
              </button>
            </div>
            <div className="px-6 pb-6 pt-4">
            <div className="space-y-3">
              <div>
                <label className="label">Kode Voucher</label>
                <div className="flex gap-2">
                  <input className="input flex-1 uppercase font-mono"
                    value={modal.code ?? ''}
                    onChange={e => upModal('code', e.target.value.toUpperCase().replace(/\s/g, ''))}
                    placeholder="HEMAT10"/>
                  <button onClick={() => upModal('code', genCode())} className="btn-secondary text-xs px-3">Auto</button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label">Tipe</label>
                  <div className="flex gap-2">
                    {(['percent', 'fixed'] as const).map(t => (
                      <button key={t} type="button" onClick={() => upModal('type', t)}
                        className="flex-1 py-2 rounded-xl border-2 text-xs font-semibold transition-all"
                        style={{ borderColor: modal.type === t ? color : '#E8E6E1', background: modal.type === t ? color + '12' : 'white', color: modal.type === t ? color : '#6B6860' }}>
                        {t === 'percent' ? '%' : 'Rp'}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="label">Nilai {modal.type === 'percent' ? '(%)' : '(Rp)'}</label>
                  <input type="number" min={0} className="input"
                    value={modal.value ?? 0} onChange={e => upModal('value', Number(e.target.value))}/>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label">Min. Pembelian (Rp)</label>
                  <input type="number" min={0} className="input"
                    value={modal.min_purchase ?? 0} onChange={e => upModal('min_purchase', Number(e.target.value))}/>
                </div>
                <div>
                  <label className="label">Maks. Penggunaan</label>
                  <input type="number" min={1} className="input"
                    value={modal.max_uses ?? ''} onChange={e => upModal('max_uses', e.target.value ? Number(e.target.value) : null)}
                    placeholder="∞ (tak terbatas)"/>
                </div>
              </div>

              <div>
                <label className="label">Kadaluarsa (opsional)</label>
                <input type="date" className="input"
                  value={modal.expires_at ? modal.expires_at.slice(0, 10) : ''}
                  onChange={e => upModal('expires_at', e.target.value ? new Date(e.target.value).toISOString() : null)}/>
              </div>
            </div>

            <div className="flex gap-3 mt-5">
              <button onClick={() => setModal(null)} className="btn-secondary flex-1 text-sm">Batal</button>
              <button onClick={saveDiscount} disabled={saving} className="btn flex-1 text-sm font-bold"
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
