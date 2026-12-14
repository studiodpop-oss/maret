'use client'

import { useState, useEffect } from 'react'
import DuoIcon from '@/components/ui/DuoIcon'
import { toast } from '@/components/ui/Toast'
import { createPortal } from 'react-dom'

interface Staff {
  id: string
  name: string
  role: 'manager' | 'cashier' | 'warehouse'
  is_active: boolean
  invite_email: string | null
  branch_id: string | null
  branches?: { name: string } | null
}

export default function StaffSection({ store }: { store: any }) {
  const [staff, setStaff] = useState<Staff[]>([])
  const [branches, setBranches] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'cashier' as Staff['role'],
    branch_id: '',
  })

  useEffect(() => {
    fetchData()
  }, [])

  async function fetchData() {
    const [staffRes, branchRes] = await Promise.all([
      fetch(`/api/staff?store_id=${store.id}`),
      fetch(`/api/branches?store_id=${store.id}`)
    ])
    
    const staffData = await staffRes.json()
    const branchData = await branchRes.json()

    setStaff(staffData || [])
    setBranches(branchData || [])
    setLoading(false)
  }

  async function handleEdit(s: Staff) {
    setEditingId(s.id)
    setForm({
      name: s.name,
      email: s.invite_email || '',
      password: '', 
      role: s.role,
      branch_id: s.branch_id || '',
    })
    setShowModal(true)
  }

  async function handleDelete() {
    if (!editingId) return
    if (!confirm('Apakah Anda yakin ingin menghapus akun staff ini secara permanen? Akses login mereka akan langsung dicabut.')) return

    setIsSubmitting(true)
    try {
      const res = await fetch('/api/staff/create', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ staffId: editingId })
      })

      const result = await res.json()
      if (!res.ok) throw new Error(result.error)

      toast.success('Akun staff berhasil dihapus')
      setShowModal(false)
      fetchData()
    } catch (err: any) {
      toast.error(err.message || 'Gagal menghapus staff')
    } finally {
      setIsSubmitting(false)
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    
    if (editingId) {
      // Update logic (API for email changes, DB for others)
      if (!form.name || !form.role || !form.email) return toast.error('Nama, email, dan role wajib diisi')
      
      setIsSubmitting(true)
      try {
        // Use API for PATCH to handle Email/Auth metadata
        const res = await fetch('/api/staff/create', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ 
            staffId: editingId,
            email: form.email,
            name: form.name,
            role: form.role,
            branch_id: form.branch_id || null
          })
        })

        const result = await res.json()
        if (!res.ok) throw new Error(result.error)

        toast.success('Data staff berhasil diperbarui')
        setShowModal(false)
        fetchData()
      } catch (err: any) {
        toast.error(err.message || 'Gagal memperbarui staff')
      } finally {
        setIsSubmitting(false)
      }
    } else {
      // Creation logic
      if (!form.name || !form.email || (!form.password)) {
        return toast.error('Lengkapi semua data')
      }

      setIsSubmitting(true)
      try {
        const res = await fetch('/api/staff/create', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...form, store_id: store.id })
        })

        const result = await res.json()
        if (!res.ok) throw new Error(result.error)

        toast.success('Staff berhasil ditambahkan')
        setShowModal(false)
        fetchData()
        setForm({ name: '', email: '', password: '', role: 'cashier', branch_id: '' })
      } catch (err: any) {
        toast.error(err.message || 'Gagal menambahkan staff')
      } finally {
        setIsSubmitting(false)
      }
    }
  }

  const roleLabels = {
    manager: { label: 'Manager', color: '#7C3AED', bg: '#F5F3FF' },
    cashier: { label: 'Kasir', color: '#16A34A', bg: '#F0FDF4' },
    warehouse: { label: 'Gudang', color: '#F59E0B', bg: '#FFFBEB' },
  }

  return (
    <div className="fade-in">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-lg font-bold text-[#1A1916]">Tim & Staff</h2>
        <button onClick={() => {
          setEditingId(null)
          setForm({ name: '', email: '', password: '', role: 'cashier', branch_id: '' })
          setShowModal(true)
        }} className="btn text-xs font-bold px-5 py-2.5 rounded-xl flex items-center gap-2 transition-all active:scale-[0.98] shadow-sm" style={{ background: store.primary_color, color: '#fff' }}>
          <DuoIcon name="Plus" size={16} color="#fff" /> Tambah Staff
        </button>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map(i => <div key={i} className="h-16 bg-[#F5F4F1] rounded-xl animate-pulse" />)}
        </div>
      ) : (
        <div className="card overflow-hidden border border-[#E8E6E1] bg-white">
          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#FAFAF9] border-b border-[#F5F4F1]">
                  <th className="px-6 py-4 text-[10px] font-bold text-[#A3A098] uppercase tracking-widest">Nama & Email</th>
                  <th className="px-6 py-4 text-[10px] font-bold text-[#A3A098] uppercase tracking-widest">Role</th>
                  <th className="px-6 py-4 text-[10px] font-bold text-[#A3A098] uppercase tracking-widest">Cabang</th>
                  <th className="px-6 py-4 text-[10px] font-bold text-[#A3A098] uppercase tracking-widest text-center">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F5F4F1]">
                {staff.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-6 py-12 text-center text-[#D1CEC7] text-sm italic">Belum ada staff terdaftar</td>
                  </tr>
                ) : (
                  staff.map(s => (
                    <tr key={s.id} className="hover:bg-[#FAFAF9] transition-colors">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full bg-[#F5F4F1] flex items-center justify-center font-bold text-[#6B6860] border border-[#E8E6E1] uppercase text-xs">
                            {s.name[0]}
                          </div>
                          <div>
                            <p className="font-bold text-[#1A1916] text-xs">{s.name}</p>
                            <p className="text-[10px] text-[#A3A098]">{s.invite_email || '-'}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className="px-2.5 py-1 rounded-full text-[9px] font-bold uppercase tracking-widest border" 
                          style={{ background: roleLabels[s.role].bg + '50', color: roleLabels[s.role].color, borderColor: roleLabels[s.role].bg }}>
                          {roleLabels[s.role].label}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-1.5 text-[11px] text-[#6B6860] font-medium">
                          <DuoIcon name="Store" size={12} color="#A3A098" />
                          {s.branches?.name || 'Semua Cabang'}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-center">
                        <button onClick={() => handleEdit(s)} className="w-8 h-8 flex items-center justify-center rounded-lg border border-[#E8E6E1] bg-white hover:bg-[#F5F4F1] transition-all" title="Edit Staff">
                          <DuoIcon name="Edit2" size={14} color="#6B6860" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Mobile Card View */}
          <div className="md:hidden divide-y divide-[#F5F4F1]">
            {staff.length === 0 ? (
              <div className="px-6 py-12 text-center text-[#D1CEC7] text-sm italic italic">Belum ada staff terdaftar</div>
            ) : staff.map(s => (
              <div key={s.id} className="p-4 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-full bg-[#F5F4F1] flex items-center justify-center font-bold text-[#6B6860] border border-[#E8E6E1] uppercase text-sm shrink-0">
                    {s.name[0]}
                  </div>
                  <div className="min-w-0">
                    <p className="font-bold text-[#1A1916] text-[13px] leading-tight mb-1">{s.name}</p>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="px-2 py-0.5 rounded-md text-[8px] font-black uppercase tracking-widest border" 
                        style={{ background: roleLabels[s.role].bg + '50', color: roleLabels[s.role].color, borderColor: roleLabels[s.role].bg }}>
                        {roleLabels[s.role].label}
                      </span>
                      <span className="text-[10px] text-[#A3A098] font-medium truncate">
                        {s.branches?.name || 'Semua Cabang'}
                      </span>
                    </div>
                  </div>
                </div>
                <button onClick={() => handleEdit(s)} className="w-10 h-10 flex items-center justify-center rounded-xl bg-gray-50 border border-[#E8E6E1] shrink-0 active:scale-95 transition-all">
                  <DuoIcon name="Edit3" size={16} color="#6B6860" />
                </button>
              </div>
            ))}
          </div>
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
                <h3 className="text-lg font-bold text-[#1A1916]">{editingId ? 'Edit Data Staff' : 'Tambah Staff Baru'}</h3>
                <p className="text-xs text-[#6B6860] mt-1">
                  {editingId ? 'Ubah hak akses atau kontak staff' : 'Berikan akses akun kepada tim Anda'}
                </p>
              </div>
              <button onClick={() => setShowModal(false)} className="w-9 h-9 flex items-center justify-center rounded-full border border-[#E8E6E1] bg-white hover:bg-[#F5F4F1] transition-all">
                <DuoIcon name="X" size={18} color="#6B6860" />
              </button>
            </div>
            
            <form onSubmit={handleSubmit} className="p-8 space-y-5">
              <div className="space-y-4">
                {!editingId && (
                  <div className="bg-[#FFF6F0] border border-[#E8E2D8] rounded-2xl p-4 flex gap-3">
                    <DuoIcon name="ShieldCheck" size={18} color="#C4622A" />
                    <p className="text-[10px] text-[#8A7060] leading-relaxed font-medium">
                      Staff hanya bisa melihat menu Pesanan, Produk, dan Kasir. Mereka tidak bisa melihat laporan keuangan atau mengubah pengaturan toko.
                    </p>
                  </div>
                )}

                <div>
                  <label className="label text-[10px] font-bold text-[#A3A098] uppercase tracking-widest mb-2 block">Nama Lengkap</label>
                  <input className="input" value={form.name} onChange={e => setForm({...form, name: e.target.value})} placeholder="Nama Staff" autoFocus />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="label text-[10px] font-bold text-[#A3A098] uppercase tracking-widest mb-2 block">Email Login</label>
                    <input className="input" type="email" value={form.email} onChange={e => setForm({...form, email: e.target.value})} placeholder="staff@email.com" />
                  </div>
                  {!editingId ? (
                    <div>
                      <label className="label text-[10px] font-bold text-[#A3A098] uppercase tracking-widest mb-2 block">Password</label>
                      <input className="input" type="text" value={form.password} onChange={e => setForm({...form, password: e.target.value})} placeholder="Min. 6 Karakt" />
                    </div>
                  ) : (
                    <div className="flex items-end">
                      <div className="bg-[#F5F4F1] p-3 rounded-xl border border-[#E8E6E1] w-full">
                        <p className="text-[9px] text-[#A3A098] leading-tight">Password tidak dapat diubah di sini.</p>
                      </div>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="label text-[10px] font-bold text-[#A3A098] uppercase tracking-widest mb-2 block">Role Akses</label>
                    <select className="input cursor-pointer" value={form.role} onChange={e => setForm({...form, role: e.target.value as any})}>
                      <option value="manager">Manager</option>
                      <option value="cashier">Kasir</option>
                      <option value="warehouse">Gudang</option>
                    </select>
                  </div>
                  <div>
                    <label className="label text-[10px] font-bold text-[#A3A098] uppercase tracking-widest mb-2 block">Penugasan Cabang</label>
                    <select className="input cursor-pointer" value={form.branch_id} onChange={e => setForm({...form, branch_id: e.target.value})}>
                      <option value="">Semua Cabang</option>
                      {branches.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
                    </select>
                  </div>
                </div>
              </div>

              {editingId && (
                <div className="pt-2">
                  <button 
                    type="button" 
                    onClick={handleDelete}
                    disabled={isSubmitting}
                    className="w-full py-3 rounded-xl text-red-600 font-bold text-[11px] hover:bg-red-50 transition-all border border-red-100 flex items-center justify-center gap-2"
                  >
                    <DuoIcon name="Trash2" size={14} color="#EF4444" />
                    Hapus Akun Staff Permanen
                  </button>
                </div>
              )}

              <div className="pt-4 flex gap-3">
                <button type="button" onClick={() => setShowModal(false)} className="flex-1 py-3.5 border border-[#E8E6E1] rounded-xl font-bold text-[#6B6860] bg-white hover:bg-[#F5F4F1] transition-all active:scale-[0.98]">Batal</button>
                <button type="submit" disabled={isSubmitting} className="flex-1 py-3.5 rounded-xl font-bold transition-all active:scale-[0.98] shadow-lg disabled:opacity-50" style={{ background: store.primary_color, color: '#fff' }}>
                  {isSubmitting ? 'Memproses...' : (editingId ? 'Simpan Perubahan' : 'Daftarkan Staff')}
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
