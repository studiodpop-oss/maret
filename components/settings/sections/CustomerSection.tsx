'use client'
import { useState, useMemo, useEffect } from 'react'
import { createPortal } from 'react-dom'
import type { Store, Customer } from '@/types'
import { fmt, fmtDate, contrastColor } from '@/lib/utils'
import type { ToastFn } from '../SettingsLayout'
import DuoIcon from '@/components/ui/DuoIcon'

interface Props { store: Store; toast: ToastFn; customers: Customer[] }

export default function CustomerSection({ store, customers }: Props) {
  const [search, setSearch]       = useState('')
  const [selected, setSelected]   = useState<Customer | null>(null)
  
  // Selection state
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [selectAll, setSelectAll] = useState(false)

  useEffect(() => {
    document.body.style.overflow = selected ? 'hidden' : ''
    return () => { document.body.style.overflow = '' }
  }, [selected])

  const color   = store.primary_color || '#2563EB'
  const onColor = contrastColor(color)

  const filtered = useMemo(() =>
    customers.filter(c =>
      !search ||
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.phone?.includes(search)
    )
  , [customers, search])

  // Toggle satu
  function toggleSelect(id: string) {
    setSelectedIds(prev => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })
  }

  // Toggle semua
  function toggleSelectAll() {
    if (selectAll) {
      setSelectedIds(new Set())
      setSelectAll(false)
    } else {
      setSelectedIds(new Set(filtered.map(c => c.id)))
      setSelectAll(true)
    }
  }

  // Export ke CSV
  function exportToCSV(data: Customer[], filename: string) {
    // Header kolom
    const headers = [
      'Nama',
      'No. HP',
      'Email',
      'Alamat',
      'Total Pesanan',
      'Total Belanja (Rp)',
      'Tanggal Daftar',
    ]

    // Rows
    const rows = data.map(c => [
      c.name || '',
      c.phone || '',
      c.email || '',
      c.address || '',
      String(c.total_orders || 0),
      String(c.total_spent || 0),
      new Date(c.created_at).toLocaleDateString('id-ID', {
        day: '2-digit', month: '2-digit', year: 'numeric'
      }),
    ])

    // Build CSV string
    const csvContent = [
      headers.join(','),
      ...rows.map(row => 
        row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(',')
      )
    ].join('\n')

    // Download
    const blob = new Blob(['\uFEFF' + csvContent], { 
      type: 'text/csv;charset=utf-8;' 
    })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `${filename}_${new Date().toISOString().slice(0,10)}.csv`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  // Export yang dipilih
  function handleExportSelected() {
    const selectedCustomers = customers.filter(c => selectedIds.has(c.id))
    exportToCSV(selectedCustomers, 'pelanggan_pilihan')
  }

  // Export semua
  function handleExportAll() {
    exportToCSV(customers, 'semua_pelanggan')
  }

  return (
    <div className="fade-in">
      <div className="mb-4 flex flex-col md:flex-row md:items-end justify-between gap-3">
        <div>
          <h2 className="font-display font-bold text-lg mb-1">Pelanggan</h2>
          <p className="text-sm text-[#6B6860]">{customers.length} pelanggan terdaftar</p>
        </div>
        <button
          onClick={handleExportAll}
          style={{
            padding: '8px 16px', borderRadius: 10,
            background: '#fff', color: '#1A1916',
            border: '1px solid #E8E6E1', fontSize: 13,
            fontWeight: 600, cursor: 'pointer',
            display: 'inline-flex', alignItems: 'center', gap: 6,
            justifyContent: 'center'
          }}
        >
          <DuoIcon name="BarChart3" size={16} color="#1A1916" /> Export Semua CSV
        </button>
      </div>

      {/* Search */}
      <div className="relative mb-4">
        <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#A3A098]">
          <DuoIcon name="Search" size={16} color="#A3A098" />
        </span>
        <input className="input pl-9" value={search} onChange={e => {
          setSearch(e.target.value)
          setSelectAll(false)
          setSelectedIds(new Set())
        }}
          placeholder="Cari nama atau nomor HP…"/>
      </div>

      {/* Toolbar Selected */}
      {selectedIds.size > 0 && (
        <div style={{
          display: 'flex', alignItems: 'center', gap: 12,
          padding: '10px 16px',
          background: '#EFF6FF',
          border: '1px solid #BFDBFE',
          borderRadius: 12,
          marginBottom: 12,
          flexWrap: 'wrap'
        }}>
          <span style={{ fontSize: 13, color: '#1D4ED8', fontWeight: 600, flex: 1 }}>
            {selectedIds.size} pelanggan dipilih
          </span>
          
          <button
            onClick={handleExportSelected}
            style={{
              padding: '6px 14px', borderRadius: 8,
              background: '#1D4ED8', color: '#fff',
              border: 'none', fontSize: 13, fontWeight: 600,
              cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6,
            }}
          >
            <DuoIcon name="Download" size={16} color="#fff" /> Export CSV
          </button>
          
          <button
            onClick={() => { setSelectedIds(new Set()); setSelectAll(false) }}
            style={{
              padding: '6px 14px', borderRadius: 8,
              background: '#fff', color: '#6B6860',
              border: '1px solid #E8E6E1', fontSize: 13,
              cursor: 'pointer',
            }}
          >
            Batal
          </button>
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="card p-12 text-center text-[#A3A098] flex flex-col items-center">
          <div className="w-14 h-14 rounded-2xl bg-[#F5F4F1] flex items-center justify-center mb-4">
            <DuoIcon name="Users" size={32} color="#A3A098" />
          </div>
          <p className="font-semibold text-sm mb-1">{search ? 'Pelanggan tidak ditemukan' : 'Belum ada pelanggan'}</p>
          <p className="text-xs">{search ? 'Coba kata kunci lain' : 'Pelanggan akan muncul setelah ada order dari website'}</p>
        </div>
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[600px]">
            <thead>
              <tr>
                <th className="table-th w-10 text-center">
                  <input 
                    type="checkbox" 
                    checked={selectAll}
                    onChange={toggleSelectAll}
                    style={{ cursor: 'pointer', width: 16, height: 16 }}
                  />
                </th>
                <th className="table-th">Nama</th>
                <th className="table-th">No. HP</th>
                <th className="table-th hidden lg:table-cell">Email</th>
                <th className="table-th hidden lg:table-cell">Total Order</th>
                <th className="table-th">Total Belanja</th>
                <th className="table-th hidden lg:table-cell">Bergabung</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(c => (
                <tr key={c.id} className="hover:bg-[#FAFAF9] cursor-pointer" onClick={() => setSelected(c)}>
                  <td className="table-td text-center" onClick={e => e.stopPropagation()}>
                    <input 
                      type="checkbox"
                      checked={selectedIds.has(c.id)}
                      onChange={() => toggleSelect(c.id)}
                      style={{ cursor: 'pointer', width: 16, height: 16 }}
                    />
                  </td>
                  <td className="table-td">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0"
                        style={{ background: color + '20', color }}>
                        {c.name[0].toUpperCase()}
                      </div>
                      <div>
                        <p className="font-semibold text-sm">{c.name}</p>
                        {c.email && <p className="text-xs text-[#A3A098] lg:hidden">{c.email}</p>}
                      </div>
                    </div>
                  </td>
                  <td className="table-td text-sm text-[#6B6860]">{c.phone ?? '—'}</td>
                  <td className="table-td text-sm text-[#6B6860] hidden lg:table-cell">{c.email ?? '—'}</td>
                  <td className="table-td text-sm hidden lg:table-cell">
                    <span className="badge badge-blue">{c.total_orders}× order</span>
                  </td>
                  <td className="table-td font-semibold text-sm">{fmt(c.total_spent)}</td>
                  <td className="table-td text-xs text-[#A3A098] hidden lg:table-cell">{fmtDate(c.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Detail modal */}
      {selected && typeof document !== 'undefined' && createPortal(
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 transition-opacity" onClick={() => setSelected(null)}>
          <div className="bg-white rounded-2xl w-full max-w-sm shadow-2xl max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            <div className="sticky top-0 bg-white rounded-t-2xl flex items-center justify-between px-6 pt-5 pb-4 border-b border-[#F3F2EF] z-10">
              <h3 className="font-display font-bold text-lg">{selected.name}</h3>
              <button onClick={() => setSelected(null)} className="btn-ghost p-1.5 -mr-1" aria-label="Tutup">
                <DuoIcon name="X" size={18} color="currentColor" />
              </button>
            </div>
            <div className="px-6 pb-6 pt-4">
              {/* Avatar */}
              <div className="w-16 h-16 rounded-2xl flex items-center justify-center text-2xl font-bold mx-auto mb-3"
                style={{ background: color + '20', color }}>
                {selected.name[0].toUpperCase()}
              </div>
              {selected.email && <p className="text-xs text-[#A3A098] text-center mb-4">{selected.email}</p>}

              <div className="space-y-2 mb-5">
                {[
                  { label: 'No. HP',        value: selected.phone     ?? '—' },
                  { label: 'Email',         value: selected.email     ?? '—' },
                  { label: 'Alamat',        value: selected.address   ?? '—' },
                  { label: 'Total Order',   value: `${selected.total_orders}× pesanan` },
                  { label: 'Total Belanja', value: fmt(selected.total_spent) },
                  { label: 'Bergabung',     value: fmtDate(selected.created_at) },
                ].map(({ label, value }) => (
                  <div key={label} className="flex justify-between items-start gap-3 py-2 border-b border-[#F3F2EF] last:border-0">
                    <span className="text-xs font-semibold text-[#A3A098] uppercase tracking-wide">{label}</span>
                    <span className="text-sm text-right">{value}</span>
                  </div>
                ))}
              </div>

              {selected.phone && (
                <a href={`https://wa.me/${selected.phone.replace(/\D/g, '')}`} target="_blank" rel="noopener noreferrer"
                  className="btn w-full text-sm font-bold justify-center gap-2"
                  style={{ background: '#25D366', color: '#fff' }}>
                  <DuoIcon name="MessageCircle" size={18} color="#fff" /> Chat WhatsApp
                </a>
              )}
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  )
}
