'use client'
import { useState, useEffect } from 'react'
import type { Store, Category } from '@/types'
import { contrastColor } from '@/lib/utils'
import type { ToastFn } from '../SettingsLayout'
import DuoIcon from '@/components/ui/DuoIcon'

interface Props {
  store: Store
  toast: ToastFn
  categories: Category[]
  onStoreUpdate: (s: Store) => void
  /** Render only the category manager (used inside the Products page). */
  hideTax?: boolean
  onCategoriesChange?: (cats: Category[]) => void
}

function Toggle({ checked, onChange, color }: { checked: boolean; onChange: () => void; color: string }) {
  return (
    <button type="button" onClick={onChange} className="toggle flex-shrink-0"
      style={{ background: checked ? color : '#D1CEC7' }}>
      <span className="toggle-thumb" style={{ transform: checked ? 'translateX(20px)' : 'translateX(0)' }}/>
    </button>
  )
}

export default function ProductSettingsSection({ store, toast, categories: initialCats, onStoreUpdate, hideTax, onCategoriesChange }: Props) {
  const [taxEnabled, setTaxEnabled]   = useState(store.tax_enabled ?? false)
  const [taxPercent, setTaxPercent]   = useState(store.tax_percent ?? 11)
  const [cats, setCats]               = useState<Category[]>(initialCats)
  useEffect(() => { onCategoriesChange?.(cats) }, [cats]) // eslint-disable-line react-hooks/exhaustive-deps
  const [newCatName, setNewCatName]   = useState('')
  const [editCat, setEditCat]         = useState<Category | null>(null)
  const [saving, setSaving]           = useState(false)
  const [addingCat, setAddingCat]     = useState(false)
  const [savingEdit, setSavingEdit]     = useState(false)
  const color   = store.primary_color || '#2563EB'
  const onColor = contrastColor(color)

  async function saveTaxSettings() {
    setSaving(true)
    try {
      const res = await fetch(`/api/stores/${store.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          tax_enabled: taxEnabled,
          tax_percent: taxPercent,
        })
      })
      if (!res.ok) throw new Error('Gagal menyimpan')
      toast('Pengaturan pajak tersimpan!')
      onStoreUpdate({ ...store, tax_enabled: taxEnabled, tax_percent: taxPercent })
    } catch (err: any) {
      toast('Gagal: ' + err.message, 'error')
    } finally {
      setSaving(false)
    }
  }

  async function addCategory() {
    if (!newCatName.trim()) return
    setAddingCat(true)
    try {
      const res = await fetch('/api/categories', {
        method: 'POST',
        body: JSON.stringify({
          store_id: store.id,
          name: newCatName.trim(),
          description: null,
          image_url: null,
          sort_order: cats.length,
          is_active: true,
        })
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Gagal menambahkan')
      setCats(prev => [...prev, data])
      setNewCatName('')
      toast('Kategori ditambahkan!')
    } catch (err: any) {
      toast('Gagal: ' + err.message, 'error')
    } finally {
      setAddingCat(false)
    }
  }

  async function saveEditCat() {
    if (!editCat) return
    setSavingEdit(true)
    try {
      const res = await fetch(`/api/categories/${editCat.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ name: editCat.name })
      })
      if (!res.ok) throw new Error('Gagal update')
      setCats(prev => prev.map(c => c.id === editCat.id ? { ...c, name: editCat.name } : c))
      setEditCat(null)
      toast('Kategori diperbarui!')
    } catch (err: any) {
      toast('Gagal: ' + err.message, 'error')
    } finally {
      setSavingEdit(false)
    }
  }

  async function deleteCategory(id: string) {
    if (!confirm('Hapus kategori ini? Produk yang menggunakan kategori ini tidak akan terhapus.')) return
    try {
      const res = await fetch(`/api/categories/${id}`, { method: 'DELETE' })
      if (!res.ok) throw new Error('Gagal menghapus')
      setCats(prev => prev.filter(c => c.id !== id))
      toast('Kategori dihapus')
    } catch (err: any) {
      toast(err.message, 'error')
    }
  }

  async function toggleCat(c: Category) {
    try {
      const res = await fetch(`/api/categories/${c.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ is_active: !c.is_active })
      })
      if (!res.ok) throw new Error('Gagal update')
      setCats(prev => prev.map(x => x.id === c.id ? { ...x, is_active: !x.is_active } : x))
    } catch (err: any) {
      toast(err.message, 'error')
    }
  }

  return (
    <div className="space-y-4 fade-in">

      {/* Pajak */}
      {!hideTax && <div className="card p-6">
        <h3 className="font-display font-bold text-base mb-4">Pajak</h3>
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-semibold text-sm">Aktifkan Pajak</p>
              <p className="text-xs text-[#6B6860]">Ditampilkan di struk dan halaman checkout</p>
            </div>
            <Toggle checked={taxEnabled} onChange={() => setTaxEnabled(v => !v)} color={color}/>
          </div>
          {taxEnabled && (
            <div className="flex items-center gap-3">
              <div className="flex-1">
                <label className="label">Persentase Pajak</label>
                <input type="number" min={0} max={100} className="input"
                  value={taxPercent} onChange={e => setTaxPercent(Number(e.target.value))}/>
              </div>
              <span className="text-2xl font-bold text-[#A3A098] mt-5">%</span>
            </div>
          )}
        </div>
        <button onClick={saveTaxSettings} disabled={saving}
          className="btn text-sm font-bold px-5 py-2 mt-4"
          style={{ background: color, color: onColor, opacity: saving ? 0.7 : 1 }}>
          {saving ? 'Menyimpan…' : 'Simpan Pajak'}
        </button>
      </div>}

      {/* Kategori */}
      <div className="card p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-display font-bold text-base">Kategori Produk</h3>
          <span className="badge badge-muted">{cats.length} kategori</span>
        </div>

        {/* Add new */}
        {cats.length >= (store.max_categories || 5) ? (
          <div className="flex items-center gap-2 p-3 bg-orange-50 rounded-xl border border-orange-100 mb-4">
            <DuoIcon name="Lock" size={16} color="#C4622A" />
            <p className="text-xs text-orange-800 font-medium">Batas kategori tercapai ({store.max_categories || 5}). Silakan upgrade plan untuk menambah kategori.</p>
          </div>
        ) : (
          <div className="flex gap-2 mb-4">
            <input className="input flex-1" value={newCatName} onChange={e => setNewCatName(e.target.value)}
              placeholder="Nama kategori baru…"
              onKeyDown={e => e.key === 'Enter' && addCategory()}/>
            <button onClick={addCategory} disabled={addingCat || !newCatName.trim()}
              className="btn text-sm font-bold px-4 py-2"
              style={{ background: color, color: onColor, opacity: (addingCat || !newCatName.trim()) ? 0.5 : 1 }}>
              {addingCat ? '…' : '+ Tambah'}
            </button>
          </div>
        )}

        {cats.length === 0 ? (
          <p className="text-sm text-[#A3A098] text-center py-6">Belum ada kategori</p>
        ) : (
          <div className="space-y-2">
            {cats.map(c => (
              <div key={c.id} className="flex items-center gap-3 p-3 bg-[#F5F4F1] rounded-xl">
                {editCat?.id === c.id ? (
                  <>
                    <input className="input flex-1 py-1.5 text-sm"
                      value={editCat.name}
                      onChange={e => setEditCat(ec => ec ? { ...ec, name: e.target.value } : ec)}
                      onKeyDown={e => e.key === 'Enter' && !savingEdit && saveEditCat()}
                      disabled={savingEdit}
                      autoFocus/>
                    <button onClick={saveEditCat} disabled={savingEdit || !editCat.name.trim()} className="btn text-xs px-3 py-1.5"
                      style={{ background: color, color: onColor, opacity: (savingEdit || !editCat.name.trim()) ? 0.5 : 1 }}>
                      {savingEdit ? '…' : 'Simpan'}
                    </button>
                    <button onClick={() => setEditCat(null)} className="btn-ghost text-xs">Batal</button>
                  </>
                ) : (
                  <>
                    <span className="flex-1 text-sm font-semibold">{c.name}</span>
                    <Toggle checked={c.is_active} onChange={() => toggleCat(c)} color={color}/>
                    <button onClick={() => setEditCat(c)} className="btn-ghost text-xs px-2 py-1">
                      <DuoIcon name="Edit3" size={14} color="#6B6860" />
                    </button>
                    <button onClick={() => deleteCategory(c.id)} className="btn-danger text-xs px-2 py-1">Hapus</button>
                  </>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
