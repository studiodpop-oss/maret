'use client'
import { useState } from 'react'
import DuoIcon from '@/components/ui/DuoIcon'

export default function TaxSection({ store, toast, onStoreUpdate }: { store: any, toast: any, onStoreUpdate: (s: any) => void }) {
  const [taxEnabled, setTaxEnabled] = useState(store.tax_enabled || false)
  const [taxPercent, setTaxPercent] = useState(store.tax_percent || 11)
  const [saving, setSaving] = useState(false)

  async function handleSave() {
    setSaving(true)
    const updateData = {
      tax_enabled: taxEnabled,
      tax_percent: taxPercent,
    }
    try {
      const res = await fetch(`/api/stores/${store.id}`, {
        method: 'PATCH',
        body: JSON.stringify(updateData)
      })
      if (!res.ok) throw new Error('Gagal menyimpan')
      toast('Tersimpan', 'Pengaturan pajak berhasil diperbarui')
      onStoreUpdate({ ...store, ...updateData })
    } catch (err: any) {
      toast('Gagal', err.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fade-in space-y-6">
      <div className="card p-8 border border-[#E8E6E1] bg-white">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h3 className="text-lg font-bold text-[#1A1916] mb-1">Pajak Penjualan (PPN)</h3>
            <p className="text-sm text-[#6B6860]">
              Tambahkan pajak otomatis ke setiap transaksi pelanggan
            </p>
          </div>
          <button
            onClick={() => setTaxEnabled(!taxEnabled)}
            className={`w-14 h-7 rounded-full transition-all relative overflow-hidden ring-1 ring-inset ${
              taxEnabled ? 'ring-transparent shadow-inner' : 'ring-gray-200'
            }`}
            style={{ background: taxEnabled ? store.primary_color : '#F5F4F1' }}
          >
            <div className={`absolute top-1 w-5 h-5 rounded-full bg-white shadow-md transition-all duration-300 transform ${
              taxEnabled ? 'left-8' : 'left-1'
            }`} />
          </button>
        </div>

        {taxEnabled && (
          <div className="space-y-6 pt-4 border-t border-[#F5F4F1] animate-in slide-in-from-top-2">
            <div>
              <label className="label text-[10px] font-bold text-[#A3A098] uppercase tracking-widest mb-3 block">
                Persentase Pajak
              </label>
              <div className="flex flex-wrap gap-3 items-center">
                {[5, 10, 11, 12].map(pct => (
                  <button key={pct}
                    onClick={() => setTaxPercent(pct)}
                    className={`px-5 py-2.5 rounded-xl text-xs font-bold border transition-all active:scale-[0.98] ${
                      taxPercent === pct 
                      ? 'border-[#1A1916] bg-[#F5F4F1] text-[#1A1916] shadow-sm' 
                      : 'border-[#E8E6E1] bg-white text-[#6B6860] hover:bg-[#FAFAF9]'
                    }`}
                  >
                    {pct}%
                  </button>
                ))}
                <div className="flex items-center gap-2 ml-2">
                  <div className="relative group">
                    <input
                      type="number"
                      value={taxPercent}
                      onChange={e => setTaxPercent(Number(e.target.value))}
                      min={0} max={100}
                      className="input w-24 text-center font-bold text-[#1A1916] pr-8"
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-[#A3A098]">%</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-[#FAFAF9] rounded-2xl p-5 border border-[#E8E6E1] flex gap-4 items-center">
              <div className="w-10 h-10 rounded-xl bg-white flex items-center justify-center shrink-0 border border-[#E8E6E1]">
                <DuoIcon name="Calculator" size={18} color={store.primary_color} />
              </div>
              <div>
                <p className="text-[11px] font-bold text-[#A3A098] uppercase tracking-widest mb-1">Simulasi Perhitungan</p>
                <p className="text-xs text-[#1A1916] font-medium leading-relaxed">
                  Produk <span className="text-[#6B6860]">Rp 100.000</span> + pajak <span className="text-[#6B6860]">{taxPercent}%</span> = 
                  <strong className="ml-1 text-lg" style={{ color: store.primary_color }}> Rp {(100000 * (1 + taxPercent/100)).toLocaleString('id-ID')}</strong>
                </p>
              </div>
            </div>
          </div>
        )}

        <div className="mt-10 flex justify-end pt-8 border-t border-[#F5F4F1]">
          <button
            onClick={handleSave}
            disabled={saving}
            className="px-8 py-3.5 rounded-xl font-bold flex items-center justify-center gap-3 transition-all active:scale-[0.98] shadow-lg disabled:opacity-50 text-sm"
            style={{ background: store.primary_color, color: '#fff' }}
          >
            {saving ? 'Menyimpan...' : 'Simpan Perubahan'}
          </button>
        </div>
      </div>
    </div>
  )
}
