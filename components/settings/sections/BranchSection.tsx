'use client'

import { useState, useEffect } from 'react'
import DuoIcon from '@/components/ui/DuoIcon'
import { toast } from '@/components/ui/Toast'
import { createPortal } from 'react-dom'

interface Branch {
  id: string
  name: string
  address: string | null
  city: string | null
  phone: string | null
  is_main: boolean
  is_active: boolean
  store_staff?: { count: number }[]
  branch_billing?: { status: string; period_end: string }[]
}


export default function BranchSection({ store }: { store: any }) {
  const [branches, setBranches] = useState<Branch[]>([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [agreedToBilling, setAgreedToBilling] = useState(false)
  
  const [form, setForm] = useState({
    id: '',
    name: '',
    address: '',
    city: '',
    phone: '',
  })


  useEffect(() => {
    fetchBranches()
  }, [])

  async function fetchBranches() {
    const res = await fetch(`/api/branches?store_id=${store.id}`)
    const data = await res.json()

    if (!res.ok) toast.error('Gagal memuat cabang')
    else setBranches(data || [])
    setLoading(false)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!form.name) return toast.error('Nama cabang wajib diisi')
    
    const isNew = !form.id
    if (isNew && !agreedToBilling) return toast.error('Harap setujui biaya tambahan')

    setIsSubmitting(true)

    try {
      if (isNew) {
        // 1. Create Branch
        const res = await fetch('/api/branches', {
          method: 'POST',
          body: JSON.stringify({
            store_id: store.id,
            name: form.name,
            address: form.address || null,
            city: form.city || null,
            phone: form.phone || null
          })
        })

        if (!res.ok) throw new Error('Gagal menambahkan cabang')
        
        toast.success('Cabang berhasil ditambahkan')
      } else {
        const res = await fetch('/api/branches', {
          method: 'PATCH',
          body: JSON.stringify({
            id: form.id,
            name: form.name,
            address: form.address || null,
            city: form.city || null,
            phone: form.phone || null
          })
        })

        if (!res.ok) throw new Error('Gagal update cabang')
        toast.success('Cabang berhasil diupdate')
      }

      setShowModal(false)
      fetchBranches()
    } catch (err: any) {
      toast.error(err.message || 'Terjadi kesalahan')
    } finally {
      setIsSubmitting(false)
    }
  }


  const openEdit = (b: Branch) => {
    setForm({
      id: b.id,
      name: b.name,
      address: b.address || '',
      city: b.city || '',
      phone: b.phone || '',
    })
    setAgreedToBilling(true) // Already exists
    setShowModal(true)
  }

  return (
    <div className="fade-in">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-lg font-bold text-[#1A1916]">Daftar Cabang</h2>
        <button onClick={() => { 
          setForm({ id: '', name: '', address: '', city: '', phone: '' }); 
          setAgreedToBilling(false);
          setShowModal(true); 
        }} className="btn text-xs font-bold px-5 py-2.5 rounded-xl flex items-center gap-2 transition-all active:scale-[0.98] shadow-sm" style={{ background: store.primary_color, color: '#fff' }}>
          <DuoIcon name="Plus" size={16} color="#fff" /> Tambah Cabang
        </button>
      </div>

      {loading ? (
        <div className="grid gap-4">
          {[1, 2].map(i => <div key={i} className="h-32 bg-[#F5F4F1] rounded-2xl animate-pulse" />)}
        </div>
      ) : (
        <div className="grid gap-4">
          {branches.map(b => (
            <div key={b.id} className="card p-5 transition-all hover:shadow-md border border-[#E8E6E1] bg-white">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex gap-4">
                  <div className="w-12 h-12 rounded-xl bg-[#F5F4F1] flex items-center justify-center shrink-0 border border-[#E8E6E1]">
                    <DuoIcon name="Store" size={24} color={b.is_main ? store.primary_color : '#8A7060'} />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-bold text-[#1A1916]">{b.name}</h3>
                      {b.is_main && <span className="text-[9px] bg-amber-50 text-amber-600 px-2 py-0.5 rounded-full font-bold uppercase tracking-widest border border-amber-100">UTAMA</span>}
                    </div>
                    <p className="text-xs text-[#6B6860] mb-1">{b.address || 'Alamat belum diatur'}, {b.city || ''}</p>
                    <p className="text-[11px] text-[#A3A098] flex items-center gap-1.5 font-medium">
                      <DuoIcon name="Phone" size={12} color="#A3A098" /> {b.phone || '-'}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <div className="text-left md:text-right px-4 py-2 bg-[#F5F4F1] rounded-xl border border-[#E8E6E1]">
                    <p className="text-[9px] font-bold text-[#A3A098] uppercase tracking-widest mb-0.5">Staff</p>
                    <p className="text-xs font-bold text-[#1A1916]">{(b as any).store_staff?.[0]?.count || 0} Orang</p>
                  </div>

                  {!b.is_main && b.branch_billing?.[0] && (
                    <div className={`px-4 py-2 rounded-xl border ${
                      b.branch_billing[0].status === 'paid' ? 'bg-green-50 border-green-100' : 'bg-orange-50 border-orange-100'
                    }`}>
                      <p className="text-[9px] font-bold text-[#A3A098] uppercase tracking-widest mb-0.5">Billing</p>
                      <p className={`text-xs font-bold ${
                        b.branch_billing[0].status === 'paid' ? 'text-green-600' : 'text-orange-600'
                      }`}>
                        {b.branch_billing[0].status === 'paid' ? 'Aktif' : 'Belum Bayar'}
                      </p>
                    </div>
                  )}

                  <div className="flex gap-2 ml-2">
                    <button onClick={() => openEdit(b)} className="w-9 h-9 flex items-center justify-center rounded-xl border border-[#E8E6E1] hover:bg-[#F5F4F1] transition-all bg-white" title="Edit Cabang">
                      <DuoIcon name="Edit2" size={16} color="#6B6860" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal - Portaled to Body */}
      {showModal && typeof document !== 'undefined' && createPortal(
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[999] flex items-center justify-center p-4 transition-all duration-300" 
          onClick={() => setShowModal(false)}>
          <div className="bg-white rounded-[2rem] w-full max-w-md shadow-2xl overflow-hidden scale-in"
            onClick={e => e.stopPropagation()}>
            <div className="p-8 border-b border-[#F5F4F1] flex justify-between items-center bg-[#FDFDFD]">
              <div>
                <h3 className="text-lg font-bold text-[#1A1916]">{form.id ? 'Edit Cabang' : 'Tambah Cabang'}</h3>
                <p className="text-xs text-[#6B6860] mt-1">Lengkapi informasi lokasi operasional baru</p>
              </div>
              <button onClick={() => setShowModal(false)} className="w-9 h-9 flex items-center justify-center rounded-full border border-[#E8E6E1] bg-white hover:bg-[#F5F4F1] transition-all">
                <DuoIcon name="X" size={18} color="#6B6860" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-8 space-y-5">
              <div>
                <label className="label text-[10px] font-bold text-[#A3A098] uppercase tracking-widest mb-2 block">Nama Cabang</label>
                <input className="input" value={form.name} onChange={e => setForm({...form, name: e.target.value})} placeholder="Contoh: Kopi Senja Thamrin" autoFocus />
              </div>
              <div>
                <label className="label text-[10px] font-bold text-[#A3A098] uppercase tracking-widest mb-2 block">Alamat Lengkap</label>
                <textarea className="input resize-none" rows={3} value={form.address} onChange={e => setForm({...form, address: e.target.value})} placeholder="Jl. Raya No. 1..." />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label text-[10px] font-bold text-[#A3A098] uppercase tracking-widest mb-2 block">Kota</label>
                  <input className="input" value={form.city} onChange={e => setForm({...form, city: e.target.value})} placeholder="Jakarta" />
                </div>
                <div>
                  <label className="label text-[10px] font-bold text-[#A3A098] uppercase tracking-widest mb-2 block">No. Telepon</label>
                  <input className="input" value={form.phone} onChange={e => setForm({...form, phone: e.target.value})} placeholder="0812..." />
                </div>
              </div>

              {!form.id && (
                <div className="bg-orange-50 border border-orange-100 rounded-2xl p-4 space-y-4">
                  <div className="flex gap-3">
                    <div className="w-8 h-8 rounded-lg bg-orange-100 flex items-center justify-center shrink-0">
                      <DuoIcon name="Info" size={16} color="#C2410C" />
                    </div>
                    <div className="flex-1">
                      <p className="text-xs font-bold text-orange-900 mb-0.5">Biaya Cabang Tambahan</p>
                      <p className="text-[10px] text-orange-700 leading-relaxed font-medium">Cabang tambahan dikenakan biaya langganan bulanan sebesar Rp 25.000 / bulan.</p>
                    </div>
                  </div>
                  <label className="flex items-center gap-3 cursor-pointer p-3 bg-white border border-orange-100 rounded-xl hover:shadow-sm transition-all">
                    <input type="checkbox" checked={agreedToBilling} onChange={e => setAgreedToBilling(e.target.checked)} className="w-4 h-4 rounded border-orange-200 text-orange-600 focus:ring-orange-500" />
                    <span className="text-[11px] font-bold text-[#6B6860]">Saya setuju dengan biaya di atas</span>
                  </label>
                </div>
              )}

              <div className="pt-4 flex gap-3">
                <button type="button" onClick={() => setShowModal(false)} className="flex-1 py-3.5 border border-[#E8E6E1] rounded-xl font-bold text-[#6B6860] bg-white hover:bg-[#F5F4F1] transition-all active:scale-[0.98]">Batal</button>
                <button type="submit" disabled={isSubmitting} className="flex-1 py-3.5 rounded-xl font-bold transition-all active:scale-[0.98] shadow-lg disabled:opacity-50" style={{ background: store.primary_color, color: '#fff' }}>
                  {isSubmitting ? 'Menyimpan...' : 'Simpan Cabang'}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}


    </div>
  )
}
