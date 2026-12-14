'use client'

import { getStoreUrl } from '@/lib/constants'
import { useState, useEffect } from 'react'
import DuoIcon from '@/components/ui/DuoIcon'
import { toast } from '@/components/ui/Toast'
import PaymentRequired from '@/components/layout/PaymentRequired'
import Link from 'next/link'

interface Branch {
  id: string
  name: string
  is_main: boolean
}

interface BranchTable {
  id: string
  branch_id: string
  table_name: string
  is_active: boolean
}

interface ActiveOrder {
  id: string
  order_number: string
  customer_name: string
  table_number: string
  total_amount: number
  total: number
  status: string
}

export default function DineInClient({ store, hasAccess, initialBranches = [] }: { store: any, hasAccess: boolean, initialBranches?: Branch[] }) {
  const [branches, setBranches] = useState<Branch[]>(initialBranches)
  const [selectedBranchId, setSelectedBranchId] = useState<string>(initialBranches.length > 0 ? (initialBranches.find(b => b.is_main)?.id || initialBranches[0].id) : '')
  
  const [tables, setTables] = useState<BranchTable[]>([])
  const [activeOrders, setActiveOrders] = useState<ActiveOrder[]>([])
  const [newTableName, setNewTableName] = useState('')
  
  const [loading, setLoading] = useState(true)
  const [isAdding, setIsAdding] = useState(false)
  const [showBulkModal, setShowBulkModal] = useState(false)
  const [bulkCount, setBulkCount] = useState(10)
  const [bulkPrefix, setBulkPrefix] = useState('Meja')
  const [isAddingBulk, setIsAddingBulk] = useState(false)

  useEffect(() => {
    // If branches are empty on mount but we have access, maybe handle it. 
    // But since we use initialBranches, we don't need fetchBranches anymore.
    setLoading(false)
  }, [hasAccess])

  useEffect(() => {
    if (selectedBranchId) {
      fetchBranchTables(selectedBranchId)
      fetchActiveOrders(selectedBranchId)
      
      const interval = setInterval(() => {
        fetchActiveOrders(selectedBranchId)
      }, 10000)
      
      return () => clearInterval(interval)
    }
  }, [selectedBranchId])



  async function fetchBranchTables(branchId: string) {
    try {
      const res = await fetch(`/api/branches/tables?branch_id=${branchId}`)
      const data = await res.json()
      
      if (!res.ok) throw new Error('Gagal memuat meja')
      setTables(data || [])
    } catch (err: any) {
      toast.error('Gagal memuat meja: ' + (err.message || 'Error tidak diketahui'))
    }
  }

  async function fetchActiveOrders(branchId: string) {
    try {
      const res = await fetch(`/api/orders?store_id=${store.id}`)
      if (!res.ok) return
      
      const data = await res.json()
      if (Array.isArray(data)) {
        const active = data.filter(o => 
          (o.status === 'pending' || o.status === 'processing' || o.status === 'ready') && 
          o.branch_id === branchId &&
          o.table_number
        )
        setActiveOrders(active)
      }
    } catch (err: any) {
      console.error('Failed to fetch active orders:', err)
    }
  }

  async function handleAddTable(e?: React.FormEvent) {
    if (e) e.preventDefault()
    
    const activeBranchId = selectedBranchId || (branches.length > 0 ? branches[0].id : null)
    
    if (!newTableName || !activeBranchId) {
      if (!activeBranchId) toast.error('Gagal: Pilih cabang terlebih dahulu')
      return
    }
    
    setIsAdding(true)
    
    let names: string[] = []
    if (newTableName.includes(',')) {
      names = newTableName.split(',').map(s => s.trim()).filter(Boolean)
    } else if (/^\d+$/.test(newTableName.trim())) {
      const count = parseInt(newTableName.trim())
      if (count > 0 && count <= 100) {
        names = Array.from({ length: count }, (_, i) => `Meja ${i + 1}`)
      } else {
        names = [newTableName.trim()]
      }
    } else {
      names = [newTableName.trim()]
    }

    try {
      const res = await fetch('/api/branches/tables', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          store_id: store.id,
          branch_id: activeBranchId,
          table_names: names
        })
      })

      if (!res.ok) throw new Error('Gagal menambah meja')
      
      toast.success(`${names.length} Meja berhasil ditambahkan`)
      setNewTableName('')
      fetchBranchTables(activeBranchId)
    } catch (err: any) {
      toast.error('Gagal menambah meja: ' + (err.message || 'Error tidak diketahui'))
    } finally {
      setIsAdding(false)
    }
  }

  async function handleAddBulkTable(e?: React.FormEvent) {
    if (e) e.preventDefault()
    if (!bulkCount || bulkCount <= 0) return
    
    const activeBranchId = selectedBranchId || (branches.length > 0 ? branches[0].id : null)

    if (!activeBranchId) {
      toast.error('Gagal: Cabang tidak ditemukan. Pastikan Anda memiliki minimal 1 cabang yang aktif.')
      return
    }
    
    setIsAddingBulk(true)
    
    const names = Array.from({ length: bulkCount }, (_, i) => `${bulkPrefix.trim()} ${i + 1}`)

    try {
      const res = await fetch('/api/branches/tables', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          store_id: store.id,
          branch_id: activeBranchId,
          table_names: names
        })
      })

      if (!res.ok) {
        const errData = await res.json().catch(() => null)
        throw new Error(errData?.error || 'Gagal menambah meja massal')
      }
      
      toast.success(`${names.length} Meja berhasil ditambahkan`)
      setShowBulkModal(false)
      fetchBranchTables(activeBranchId)
    } catch (err: any) {
      toast.error(err.message || 'Error tidak diketahui')
    } finally {
      setIsAddingBulk(false)
    }
  }

  async function handleDeleteTable(id: string) {
    if (!confirm('Hapus meja ini? Pemesanan yang terkait dengan meja ini mungkin akan terpengaruh.')) return
    
    try {
      const res = await fetch(`/api/branches/tables?id=${id}`, { method: 'DELETE' })
      if (!res.ok) throw new Error('Gagal menghapus meja')
      
      toast.success('Meja berhasil dihapus')
      if (selectedBranchId) fetchBranchTables(selectedBranchId)
    } catch (err: any) {
      toast.error(err.message)
    }
  }

  if (!hasAccess) {
    return (
      <div className="flex flex-col items-center justify-center py-20 px-6 text-center bg-white rounded-3xl border border-[#E8E6E1] shadow-sm">
        <div className="w-20 h-20 bg-orange-50 rounded-3xl flex items-center justify-center mb-6">
          <DuoIcon name="Lock" size={32} color="#D97706" />
        </div>
        <h2 className="text-xl font-black text-[#1A1916] mb-2">Fitur Dine In Terkunci</h2>
        <p className="text-sm text-[#6B6860] max-w-md mx-auto mb-8">
          Paket langganan Anda saat ini tidak memiliki akses ke fitur Dine In QR Order. Upgrade sekarang untuk mengaktifkan manajemen meja dan pemesanan di tempat.
        </p>
        <Link 
          href="/settings?tab=billing" 
          className="btn px-8 py-3.5 rounded-xl font-bold text-white shadow-sm flex items-center gap-2 hover:opacity-90 transition-all"
          style={{ background: store?.primary_color || '#3D1F0D' }}
        >
          <DuoIcon name="Zap" size={18} color="#fff" /> Upgrade Paket
        </Link>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="grid gap-4">
        {[1, 2, 3].map(i => <div key={i} className="h-20 bg-[#F5F4F1] rounded-2xl animate-pulse" />)}
      </div>
    )
  }

  const selectedBranch = branches.find(b => b.id === selectedBranchId)

  return (
    <div className="fade-in">
      {/* Jika ada lebih dari 1 cabang, tampilkan selector */}
      {branches.length > 1 && (
        <div className="mb-6 bg-white p-4 rounded-2xl border border-[#E8E6E1] shadow-sm flex items-center gap-4">
          <div className="w-10 h-10 rounded-xl bg-orange-50 flex items-center justify-center shrink-0">
            <DuoIcon name="MapPin" size={20} color="#D97706" />
          </div>
          <div className="flex-1">
            <label className="text-[10px] font-bold text-[#A3A098] uppercase tracking-widest block mb-1">Pilih Cabang</label>
            <select 
              value={selectedBranchId}
              onChange={(e) => setSelectedBranchId(e.target.value)}
              className="w-full bg-transparent text-sm font-bold text-[#1A1916] outline-none cursor-pointer"
            >
              {branches.map(b => (
                <option key={b.id} value={b.id}>{b.name} {b.is_main ? '(Utama)' : ''}</option>
              ))}
            </select>
          </div>
        </div>
      )}

      <div className="bg-white rounded-3xl border border-[#E8E6E1] overflow-hidden shadow-sm">
        <div className="p-6 md:p-8 border-b border-[#F5F4F1] bg-[#FAFAF9] flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-[#1A1916]">Daftar Meja {selectedBranch ? `- ${selectedBranch.name}` : ''}</h2>
            <p className="text-xs text-[#6B6860] mt-1">Tambahkan meja untuk di-scan oleh pelanggan Anda.</p>
          </div>

          <div className="flex items-center gap-3">
            {branches.length === 0 ? (
              <div className="bg-red-50 text-red-600 px-4 py-2.5 rounded-xl text-sm font-medium border border-red-100 flex items-center gap-2">
                <DuoIcon name="AlertCircle" size={16} color="#DC2626" />
                Anda belum memiliki cabang. Buat cabang terlebih dahulu di menu Pengaturan.
              </div>
            ) : (
              <>
                <form onSubmit={handleAddTable} className="flex items-center gap-3">
                  <input 
                    type="text"
                    placeholder="Contoh: Meja 01, VIP Room"
                    value={newTableName}
                    onChange={(e) => setNewTableName(e.target.value)}
                    className="input text-sm min-w-[200px]"
                  />
                  <button 
                    type="submit"
                    disabled={isAdding || !newTableName.trim()}
                    className="btn px-6 py-2.5 rounded-xl font-bold transition-all active:scale-[0.98] disabled:opacity-50 text-white flex items-center gap-2 whitespace-nowrap"
                    style={{ background: store.primary_color }}
                  >
                    {isAdding ? (
                      <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    ) : (
                      <><DuoIcon name="Plus" size={18} color="#fff" /> Tambah</>
                    )}
                  </button>
                </form>
                <button 
                  type="button"
                  onClick={() => setShowBulkModal(true)}
                  className="btn px-4 py-2.5 rounded-xl font-bold transition-all active:scale-[0.98] border border-[#E8E6E1] bg-[#FAFAF9] hover:bg-white text-[#1A1916] flex items-center gap-2 whitespace-nowrap shadow-sm"
                  title="Buat Meja Massal"
                >
                  <DuoIcon name="Layers" size={18} color={store.primary_color || "#D97706"} /> Massal
                </button>
              </>
            )}
          </div>
        </div>

        <div className="p-4 md:p-6">
          {tables.length === 0 ? (
            <div className="text-center py-16 bg-[#FAFAF9] rounded-2xl border border-dashed border-[#E8E6E1]">
              <div className="w-16 h-16 mx-auto bg-white rounded-2xl border border-[#E8E6E1] flex items-center justify-center mb-4 shadow-sm">
                <DuoIcon name="LayoutGrid" size={32} color="#DEDAD5" />
              </div>
              <h3 className="text-base font-bold text-[#1A1916] mb-1">Belum Ada Meja</h3>
              <p className="text-sm text-[#A3A098] max-w-sm mx-auto">Tambahkan meja pertama Anda untuk mulai menerima pesanan makan di tempat via QR Code.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {tables.map(t => {
                const activeOrder = activeOrders.find(o => o.table_number === t.table_name)
                
                return (
                  <div key={t.id} className={`group bg-white p-5 rounded-2xl border transition-all flex flex-col justify-between min-h-[160px] ${
                    activeOrder ? `border-[${store.primary_color}] shadow-sm` : 'border-[#E8E6E1] hover:border-[#D97706]/30 hover:shadow-md'
                  }`}>
                    <div className="flex flex-col gap-3 mb-4">
                      <div className="flex items-start justify-between">
                        <div className="flex items-center gap-3">
                          <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-lg font-black border ${
                            activeOrder ? 'border-transparent text-white shadow-sm' : 'border-[#E8E6E1]'
                          }`} style={{ 
                            backgroundColor: activeOrder ? store.primary_color : `${store.primary_color}10`, 
                            color: activeOrder ? '#fff' : store.primary_color 
                          }}>
                            {t.table_name.match(/\d+/)?.[0] || 'T'}
                          </div>
                          <div>
                            <h3 className="font-bold text-[#1A1916] text-lg truncate pr-2 leading-tight">{t.table_name}</h3>
                            <div className="flex items-center mt-1">
                              {activeOrder ? (
                                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-white px-2 py-0.5 rounded-full" style={{ backgroundColor: store.primary_color }}>
                                  <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse"></span>
                                  TERISI
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#A3A098] px-2 py-0.5 rounded-full bg-[#F5F4F1]">
                                  KOSONG
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                        <button 
                          onClick={() => handleDeleteTable(t.id)}
                          className="w-8 h-8 rounded-lg flex items-center justify-center text-[#A3A098] hover:bg-red-50 hover:text-red-500 transition-all opacity-0 group-hover:opacity-100"
                          title="Hapus Meja"
                        >
                          <DuoIcon name="Trash2" size={16} color="currentColor" />
                        </button>
                      </div>

                      {activeOrder && (
                        <div className="bg-[#FAFAF9] rounded-xl p-3 border border-[#E8E6E1]">
                          <div className="flex justify-between items-center mb-1">
                            <span className="text-[10px] font-bold text-[#6B6860] uppercase">{activeOrder.order_number}</span>
                            <span className="text-xs font-bold" style={{ color: store.primary_color }}>
                              Rp {(activeOrder.total_amount || activeOrder.total || 0).toLocaleString('id-ID')}
                            </span>
                          </div>
                          <p className="text-xs text-[#1A1916] font-medium truncate">
                            {activeOrder.customer_name || 'Pelanggan Walk-in'}
                          </p>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-2 mt-auto">
                      {activeOrder ? (
                        <Link 
                          href="/pos"
                          className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-bold transition-all text-white shadow-sm"
                          style={{ background: store.primary_color }}
                        >
                          <DuoIcon name="ArrowUpRight" size={14} color="#fff" /> Lihat Pesanan
                        </Link>
                      ) : (
                        <button 
                          onClick={() => {
                            const url = `${getStoreUrl(store.subdomain)}/?br=${t.branch_id}&table=${encodeURIComponent(t.table_name)}`
                            window.open(`/print/qr?url=${encodeURIComponent(url)}&name=${encodeURIComponent(t.table_name)}&store=${encodeURIComponent(store?.name || '')}`, '_blank')
                          }}
                          className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-bold transition-all border border-[#E8E6E1] bg-[#FAFAF9] hover:bg-white hover:border-[#D97706]/30 text-[#1A1916]"
                        >
                          <DuoIcon name="Printer" size={14} /> Cetak QR
                        </button>
                      )}
                      
                      <button 
                        onClick={() => {
                          const url = `${getStoreUrl(store.subdomain)}/?br=${t.branch_id}&table=${encodeURIComponent(t.table_name)}`
                          window.open(url, '_blank')
                        }}
                        className="w-10 h-10 shrink-0 flex items-center justify-center rounded-xl text-xs font-bold transition-all border border-[#E8E6E1] bg-[#FAFAF9] hover:bg-white hover:border-[#D97706]/30 text-[#6B6860]"
                        title="Buka Link Pemesanan"
                      >
                        <DuoIcon name="ExternalLink" size={14} />
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>

      {showBulkModal && (
        <div className="fixed inset-0 bg-[#1A1916]/40 backdrop-blur-sm flex items-center justify-center z-[100] p-6 fade-in" onClick={() => setShowBulkModal(false)}>
          <div className="bg-white rounded-3xl w-full max-w-md shadow-2xl overflow-hidden scale-in" onClick={e => e.stopPropagation()}>
            <div className="p-6 border-b border-[#F5F4F1] flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-[#1A1916]">Buat Meja Massal</h3>
                <p className="text-sm text-[#6B6860] mt-1">Buat banyak meja sekaligus dalam satu kali klik.</p>
              </div>
              <button onClick={() => setShowBulkModal(false)} className="w-8 h-8 flex items-center justify-center rounded-xl bg-[#F5F4F1] text-[#A3A098] hover:bg-[#E8E6E1] hover:text-[#1A1916] transition-colors">
                <DuoIcon name="X" size={16} />
              </button>
            </div>
            <form onSubmit={handleAddBulkTable} className="p-6">
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-[#1A1916] uppercase tracking-wider mb-2">Jumlah Meja</label>
                  <input 
                    type="number" 
                    min="1" max="100"
                    value={bulkCount}
                    onChange={e => setBulkCount(Number(e.target.value))}
                    className="w-full px-4 py-3 bg-[#FDFCFB] border border-[#E8E6E1] rounded-xl outline-none focus:border-[#C4622A] focus:ring-1 focus:ring-[#C4622A] transition-all"
                  />
                  <p className="text-xs text-[#8A7060] mt-1.5">Maksimal 100 meja dalam satu kali proses.</p>
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#1A1916] uppercase tracking-wider mb-2">Format Nama (Awalan)</label>
                  <input 
                    type="text" 
                    value={bulkPrefix}
                    onChange={e => setBulkPrefix(e.target.value)}
                    placeholder="Contoh: Meja"
                    className="w-full px-4 py-3 bg-[#FDFCFB] border border-[#E8E6E1] rounded-xl outline-none focus:border-[#C4622A] focus:ring-1 focus:ring-[#C4622A] transition-all"
                  />
                  <div className="bg-[#FAFAF9] rounded-xl p-3 mt-3 flex items-center gap-3 border border-[#F5F4F1]">
                    <div className="w-8 h-8 rounded-lg bg-[#F5EBE0] flex items-center justify-center shrink-0">
                      <DuoIcon name="Info" size={16} color={store.primary_color || "#C4622A"} />
                    </div>
                    <p className="text-xs font-medium text-[#6B6860]">
                      Meja yang dihasilkan: <strong className="text-[#1A1916]">{bulkPrefix} 1</strong>, <strong className="text-[#1A1916]">{bulkPrefix} 2</strong>, dst...
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-8">
                <button 
                  type="submit" 
                  disabled={isAddingBulk || bulkCount < 1}
                  className="w-full py-3.5 rounded-xl font-bold transition-all disabled:opacity-50 text-white flex items-center justify-center gap-2"
                  style={{ background: store.primary_color || '#D97706' }}
                >
                  {isAddingBulk ? (
                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  ) : (
                    <><DuoIcon name="Zap" size={18} color="#fff" /> Generate {bulkCount || 0} Meja</>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
