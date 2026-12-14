'use client'

import { useState, useMemo } from 'react'
import { fmt, fmtCompact } from '@/lib/utils'
import DuoIcon from '@/components/ui/DuoIcon'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, Cell } from 'recharts'

interface Props {
  summary: any
  distribution: any[]
  fullInventory: any[]
  movements: any[]
  loading: boolean
  colors: any
  fs: any
}

export default function InventoryTab({ summary, distribution, fullInventory, movements, loading, colors, fs }: Props) {
  const [search, setSearch] = useState('')
  const [filterStatus, setFilterStatus] = useState<'Semua' | 'Habis' | 'Menipis' | 'Normal'>('Semua')
  const [sortConfig, setSortConfig] = useState<{ key: string, direction: 'asc' | 'desc' }>({ key: 'stock', direction: 'asc' })

  const filteredData = useMemo(() => {
    return fullInventory
      .filter(p => {
        const matchesSearch = p.name.toLowerCase().includes(search.toLowerCase()) || (p.sku && p.sku.toLowerCase().includes(search.toLowerCase()))
        const matchesStatus = filterStatus === 'Semua' || p.stock_status === filterStatus
        return matchesSearch && matchesStatus
      })
      .sort((a, b) => {
        const valA = a[sortConfig.key]
        const valB = b[sortConfig.key]
        if (valA < valB) return sortConfig.direction === 'asc' ? -1 : 1
        if (valA > valB) return sortConfig.direction === 'asc' ? 1 : -1
        return 0
      })
  }, [fullInventory, search, filterStatus, sortConfig])

  if (loading) return <TabSkeleton />

  const DIST_COLORS = {
    'Habis': '#DC2626',
    'Kritis': '#EF4444',
    'Rendah': '#F59E0B',
    'Normal': '#10B981',
    'Aman': '#059669'
  }

  const overviewCards = [
    { label: 'Total Produk Aktif', value: summary?.total_active, icon: 'Package', color: colors.primary },
    { label: 'Stok Menipis', value: summary?.low_stock, icon: 'AlertTriangle', color: '#F59E0B', highlight: summary?.low_stock > 0 },
    { label: 'Stok Habis', value: summary?.out_of_stock, icon: 'AlertCircle', color: '#DC2626', highlight: summary?.out_of_stock > 0 },
    { label: 'Nilai Inventori', value: fmt(Number(summary?.inventory_value || 0)), icon: 'DollarSign', color: '#0891B2', tooltip: 'Berdasarkan produk yang sudah diisi HPP' },
  ]

  const handleSort = (key: string) => {
    setSortConfig(prev => ({
      key,
      direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc'
    }))
  }

  return (
    <div className="space-y-6">
      {/* Overview Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
        {overviewCards.map((c, i) => (
          <div key={i} className={`bg-white border border-[#E8E2D8] rounded-2xl p-4 md:p-5 shadow-sm ${c.highlight ? 'ring-1 ring-offset-0 ring-opacity-50 ring-' + (c.color === '#DC2626' ? 'red-500' : 'amber-500') : ''}`}>
            <div className="flex items-center justify-between mb-2 md:mb-3">
              <div className="w-8 h-8 md:w-10 md:h-10 rounded-lg md:rounded-xl flex items-center justify-center" style={{ background: c.color + '15' }}>
                <DuoIcon name={c.icon as any} size={16} color={c.color} />
              </div>
              {c.tooltip && <span title={c.tooltip} className="cursor-help"><DuoIcon name="Info" size={14} color="#8A7060" /></span>}
            </div>
            <p className="text-[10px] md:text-[11px] font-bold text-[#8A7060] uppercase tracking-wider mb-1" style={fs}>{c.label}</p>
            <p className={`text-lg md:text-2xl font-black truncate ${c.highlight ? 'text-' + (c.color === '#DC2626' ? 'red' : 'amber') + '-600' : 'text-[#3D1F0D]'}`} style={fs}>{c.value || '0'}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Stock Distribution Chart */}
        <div className="bg-white border border-[#E8E2D8] rounded-2xl p-6 shadow-sm">
          <h3 className="mb-6 font-bold text-[#3D1F0D]" style={{ fontSize: 16, ...fs }}>Distribusi Stok</h3>
          <div className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={distribution} layout="vertical" margin={{ left: -10, right: 20 }}>
                <XAxis type="number" hide />
                <YAxis dataKey="status" type="category" axisLine={false} tickLine={false} tick={{ fontSize: 12, fontWeight: 'bold', fill: '#3D1F0D' }} width={80} />
                <RechartsTooltip 
                  cursor={{ fill: 'transparent' }}
                  contentStyle={{ borderRadius: '12px', border: 'none', shadow: 'none', ...fs }}
                />
                <Bar dataKey="count" radius={[0, 4, 4, 0]} barSize={20}>
                  {distribution.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={(DIST_COLORS as any)[entry.status] || '#E8E2D8'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Inventory Inventory Value Per Category */}
        <div className="lg:col-span-2 bg-white border border-[#E8E2D8] rounded-2xl p-6 shadow-sm">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
            <h3 className="font-bold text-[#3D1F0D]" style={{ fontSize: 16, ...fs }}>Daftar Inventori</h3>
            
            <div className="flex items-center gap-2">
              <div className="relative">
                 <DuoIcon name="Search" size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                 <input 
                   type="text" 
                   value={search}
                   onChange={e => setSearch(e.target.value)}
                   placeholder="Cari produk..." 
                   className="pl-9 pr-4 py-2 bg-gray-50 border border-[#EDEEE9] rounded-xl text-xs outline-none focus:ring-1 focus:ring-[#C4622A] w-full md:w-48"
                 />
              </div>
              <select 
                value={filterStatus}
                onChange={e => setFilterStatus(e.target.value as any)}
                className="px-3 py-2 bg-gray-50 border border-[#EDEEE9] rounded-xl text-xs outline-none focus:ring-1 focus:ring-[#C4622A]"
              >
                <option value="Semua">Semua Status</option>
                <option value="Habis">Habis</option>
                <option value="Menipis">Menipis</option>
                <option value="Normal">Normal</option>
              </select>
            </div>
          </div>

          <div className="hidden md:block overflow-x-auto border border-[#F0EFEC] rounded-xl">
            <table className="w-full text-left text-xs">
              <thead className="bg-gray-50 border-b border-[#F0EFEC]">
                <tr>
                  <th className="px-4 py-3 cursor-pointer select-none" onClick={() => handleSort('name')}>Nama {sortConfig.key === 'name' ? (sortConfig.direction === 'asc' ? '↑' : '↓') : ''}</th>
                  <th className="px-4 py-3 cursor-pointer select-none text-right" onClick={() => handleSort('stock')}>Stok {sortConfig.key === 'stock' ? (sortConfig.direction === 'asc' ? '↑' : '↓') : ''}</th>
                  <th className="px-4 py-3 text-right">Harga</th>
                  <th className="px-4 py-3 text-right">Nilai</th>
                  <th className="px-4 py-3 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0EFEC]">
                {filteredData.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-12 text-center text-[#8A7060]">Tidak ada produk ditemukan</td>
                  </tr>
                ) : filteredData.map((p, i) => (
                  <tr key={i} className={`hover:bg-gray-50/50 ${p.stock === 0 ? 'bg-red-50/30' : ''}`}>
                    <td className="px-4 py-3">
                      <p className="font-bold text-[#3D1F0D]" style={fs}>{p.name}</p>
                      <p className="text-[10px] text-[#8A7060]">{p.sku || '-'}</p>
                    </td>
                    <td className="px-4 py-3 text-right font-bold text-[#3D1F0D]">{p.stock}</td>
                    <td className="px-4 py-3 text-right text-gray-400">{fmtCompact(p.price)}</td>
                    <td className="px-4 py-3 text-right font-bold">{fmtCompact(Number(p.inventory_value))}</td>
                    <td className="px-4 py-3 text-center">
                      <span className={`inline-block px-2 py-1 rounded-full text-[9px] font-black uppercase tracking-tighter ${
                        p.stock_status === 'Habis' ? 'bg-red-100 text-red-600' :
                        p.stock_status === 'Menipis' ? 'bg-amber-100 text-amber-600' :
                        'bg-green-100 text-green-600'
                      }`}>
                        {p.stock_status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Card View */}
          <div className="md:hidden divide-y divide-[#F0EFEC]">
            {filteredData.length === 0 ? (
              <div className="px-4 py-12 text-center text-[#8A7060]">Tidak ada produk ditemukan</div>
            ) : filteredData.map((p, i) => (
              <div key={i} className={`p-4 space-y-3 ${p.stock === 0 ? 'bg-red-50/20' : ''}`}>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-bold text-[#3D1F0D] text-[13px] leading-tight mb-0.5" style={fs}>{p.name}</p>
                    <p className="text-[10px] text-[#8A7060]">{p.sku || '-'}</p>
                  </div>
                  <span className={`shrink-0 px-2 py-0.5 rounded-full text-[8px] font-black uppercase tracking-tighter ${
                    p.stock_status === 'Habis' ? 'bg-red-100 text-red-600' :
                    p.stock_status === 'Menipis' ? 'bg-amber-100 text-amber-600' :
                    'bg-green-100 text-green-600'
                  }`}>
                    {p.stock_status}
                  </span>
                </div>
                
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="p-2 bg-gray-50 rounded-lg">
                    <p className="text-[9px] font-bold text-gray-400 uppercase tracking-widest mb-0.5">Stok</p>
                    <p className="font-bold text-[#3D1F0D]" style={fs}>{p.stock}</p>
                  </div>
                  <div className="p-2 bg-gray-50 rounded-lg">
                    <p className="text-[9px] font-bold text-gray-400 uppercase tracking-widest mb-0.5">Nilai Stok</p>
                    <p className="font-bold text-[#3D1F0D]" style={fs}>{fmtCompact(Number(p.inventory_value))}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

function TabSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="grid grid-cols-4 gap-4">
        {[1,2,3,4].map(i => <div key={i} className="h-28 bg-gray-100 rounded-2xl"></div>)}
      </div>
      <div className="grid grid-cols-3 gap-6">
        <div className="h-[350px] bg-gray-100 rounded-2xl"></div>
        <div className="col-span-2 h-[350px] bg-gray-100 rounded-2xl"></div>
      </div>
    </div>
  )
}
