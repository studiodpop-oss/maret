'use client'

import { fmt, fmtCompact } from '@/lib/utils'
import DuoIcon from '@/components/ui/DuoIcon'
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip as RechartsTooltip, Legend } from 'recharts'
import Link from 'next/link'

interface Props {
  topProducts: any[]
  categories: any[]
  slowProducts: any[]
  lowStock: any[]
  loading: boolean
  colors: any
  fs: any
}

export default function ProductsTab({ topProducts, categories, slowProducts, lowStock, loading, colors, fs }: Props) {
  if (loading) return <TabSkeleton />

  const maxRevenue = Math.max(...topProducts.map(p => Number(p.revenue)), 1)
  
  const COLORS_LIST = [colors.primary, colors.accent, '#2D6A4F', '#B45309', '#0891B2', '#4F46E5', '#7C3AED']

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Top Products Table */}
        <div className="lg:col-span-2 bg-white border border-[#E8E2D8] rounded-2xl shadow-sm overflow-hidden">
          <div className="p-6 border-b border-[#F0EFEC] flex items-center justify-between">
            <h3 style={{ fontSize: 16, fontWeight: 800, color: colors.primary, ...fs }}>Produk Terlaris</h3>
            <DuoIcon name="TrendingUp" size={18} color={colors.accent} />
          </div>
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-gray-50/50">
                  <th className="px-6 py-4 text-[11px] font-bold text-[#8A7060] uppercase tracking-wider">#</th>
                  <th className="px-6 py-4 text-[11px] font-bold text-[#8A7060] uppercase tracking-wider">Produk</th>
                  <th className="px-6 py-4 text-[11px] font-bold text-[#8A7060] uppercase tracking-wider text-right">Terjual</th>
                  <th className="px-6 py-4 text-[11px] font-bold text-[#8A7060] uppercase tracking-wider text-right">Revenue</th>
                  <th className="px-6 py-4 text-[11px] font-bold text-[#8A7060] uppercase tracking-wider text-right">Profit</th>
                  <th className="px-6 py-4 text-[11px] font-bold text-[#8A7060] uppercase tracking-wider text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0EFEC]">
                {topProducts.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-12 text-center text-[#8A7060]" style={fs}>Belum ada data produk terjual</td>
                  </tr>
                ) : topProducts.map((p, i) => (
                  <tr key={i} className="hover:bg-gray-50/30 transition-colors">
                    <td className="px-6 py-4">
                      {i < 3 ? (
                        <span className="text-xl">{i === 0 ? '🥇' : i === 1 ? '🥈' : '🥉'}</span>
                      ) : (
                        <span className="text-xs font-bold text-[#8A7060] ml-1">{i + 1}</span>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <p className="font-bold text-sm text-[#3D1F0D]" style={fs}>{p.product_name}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-[10px] bg-gray-100 px-1.5 py-0.5 rounded text-[#6B6860] font-bold">Stok: {p.current_stock ?? '—'}</span>
                        <div className="h-1 bg-gray-100 rounded-full flex-1 w-12 overflow-hidden">
                           <div className="h-full bg-[#C4622A]" style={{ width: `${(Number(p.revenue) / maxRevenue) * 100}%` }} />
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right font-bold text-sm" style={fs}>{p.qty_sold}</td>
                    <td className="px-6 py-4 text-right">
                      <p className="font-bold text-sm text-[#3D1F0D]" style={fs}>{fmt(Number(p.revenue))}</p>
                    </td>
                    <td className="px-6 py-4 text-right">
                      {p.gross_profit ? (
                        <p className="font-bold text-sm text-green-600" style={fs}>{fmt(Number(p.gross_profit))}</p>
                      ) : (
                        <span className="text-[#A3A098] cursor-help" title="Isi HPP produk untuk melihat profit">—</span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <Link href={`/products?edit=${p.product_id}`} className="text-xs font-bold text-[#C4622A] hover:underline">Edit</Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Card View */}
          <div className="md:hidden divide-y divide-[#F0EFEC]">
            {topProducts.length === 0 ? (
              <div className="px-6 py-12 text-center text-[#8A7060]" style={fs}>Belum ada data produk terjual</div>
            ) : topProducts.map((p, i) => (
              <div key={i} className="p-4 space-y-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <div className="shrink-0 w-8 h-8 rounded-lg bg-gray-50 flex items-center justify-center font-bold text-gray-400">
                      {i < 3 ? (
                        <span className="text-base">{i === 0 ? '🥇' : i === 1 ? '🥈' : '🥉'}</span>
                      ) : (
                        <span className="text-[10px]">{i + 1}</span>
                      )}
                    </div>
                    <div>
                      <h4 className="font-bold text-[#3D1F0D] leading-tight mb-1" style={fs}>{p.product_name}</h4>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] text-[#6B6860] font-bold bg-gray-100 px-1.5 py-0.5 rounded">Stok: {p.current_stock ?? '—'}</span>
                        {p.gross_profit && (
                          <span className="text-[10px] text-green-600 font-bold bg-green-50 px-1.5 py-0.5 rounded">Profit Margin OK</span>
                        )}
                      </div>
                    </div>
                  </div>
                  <Link href={`/products?edit=${p.product_id}`} className="shrink-0 p-2 rounded-lg bg-gray-50 text-[#C4622A]">
                    <DuoIcon name="Edit3" size={16} />
                  </Link>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-[#FAFAF7] p-3 rounded-xl border border-[#EEEDE9]">
                    <p className="text-[9px] font-bold text-gray-400 uppercase tracking-widest mb-1">Terjual</p>
                    <p className="font-display font-black text-lg text-[#3D1F0D]" style={fs}>{p.qty_sold}</p>
                  </div>
                  <div className="bg-[#FAFAF7] p-3 rounded-xl border border-[#EEEDE9]">
                    <p className="text-[9px] font-bold text-gray-400 uppercase tracking-widest mb-1">Revenue</p>
                    <p className="font-display font-black text-lg text-[#C4622A]" style={fs}>{fmtCompact(Number(p.revenue))}</p>
                  </div>
                </div>

                {p.gross_profit && (
                  <div className="flex items-center justify-between text-xs px-1">
                    <span className="text-gray-400 font-medium">Potential Profit</span>
                    <span className="font-bold text-green-600">{fmt(Number(p.gross_profit))}</span>
                  </div>
                )}
                
                <div className="h-1.5 bg-gray-50 rounded-full w-full overflow-hidden">
                  <div className="h-full bg-[#C4622A]" style={{ width: `${(Number(p.revenue) / maxRevenue) * 100}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Category breakdown */}
        <div className="bg-white border border-[#E8E2D8] rounded-2xl shadow-sm p-6 flex flex-col">
          <h3 className="mb-6 font-bold text-[#3D1F0D]" style={{ fontSize: 16, ...fs }}>Performa Kategori</h3>
          <div className="h-[250px] w-full shrink-0">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={categories}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="revenue"
                  nameKey="category"
                >
                  {categories.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS_LIST[index % COLORS_LIST.length]} />
                  ))}
                </Pie>
                <RechartsTooltip 
                  contentStyle={{ borderRadius: '12px', border: 'none', shadow: 'none', ...fs }}
                  formatter={(val: any) => fmt(Number(val))}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="space-y-3 mt-4 overflow-y-auto max-h-[160px] pr-2 scrollbar-thin">
            {categories.map((c, i) => (
              <div key={i} className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full" style={{ background: COLORS_LIST[i % COLORS_LIST.length] }} />
                  <span className="font-bold text-[#3D1F0D]" style={fs}>{c.category}</span>
                </div>
                <div className="text-right">
                  <span className="font-bold text-[#3D1F0D]" style={fs}>{fmtCompact(Number(c.revenue))}</span>
                  <span className="text-[10px] text-[#8A7060] ml-1">({c.orders} ord)</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Slow Moving Products */}
        <div className="bg-[#FFF8F4] border border-[#FFE7DB] rounded-2xl p-6">
          <div className="flex items-center gap-3 mb-4">
             <div className="w-10 h-10 rounded-xl bg-orange-100 flex items-center justify-center">
                <DuoIcon name="AlertTriangle" size={20} color="#C4622A" />
             </div>
             <div>
                <h4 className="font-bold text-[#3D1F0D] text-sm" style={fs}>Produk Tidak Laku</h4>
                <p className="text-xs text-[#8A7060]" style={fs}>{slowProducts.length} produk aktif tanpa pesanan di periode ini</p>
             </div>
          </div>
          <div className="bg-white/50 rounded-xl overflow-hidden border border-[#FFE7DB]">
            {/* Desktop Table */}
            <table className="hidden md:table w-full text-left text-xs">
              <thead className="bg-[#FFF8F4]">
                <tr>
                   <th className="px-4 py-2 font-bold text-[#8A7060]">Nama</th>
                   <th className="px-4 py-2 font-bold text-[#8A7060] text-right">Harga</th>
                   <th className="px-4 py-2 font-bold text-[#8A7060] text-right">Stok</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#FFE7DB]">
                {slowProducts.map((p, i) => (
                  <tr key={i}>
                    <td className="px-4 py-2 font-bold text-[#3D1F0D]">{p.name}</td>
                    <td className="px-4 py-2 text-right">{fmt(p.price)}</td>
                    <td className="px-4 py-2 text-right">{p.stock}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Mobile List */}
            <div className="md:hidden divide-y divide-[#FFE7DB]">
              {slowProducts.map((p, i) => (
                <div key={i} className="px-4 py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-bold text-[#3D1F0D] truncate text-[13px]">{p.name}</p>
                    <p className="text-[11px] text-[#8A7060]">{fmt(p.price)}</p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-[10px] text-[#8A7060] font-bold uppercase tracking-wider">Stok</p>
                    <p className="font-bold text-[#3D1F0D]">{p.stock}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Low Stock Alerts */}
        <div className="bg-[#FEF2F2] border border-[#FEE2E2] rounded-2xl p-6">
          <div className="flex items-center gap-3 mb-4">
             <div className="w-10 h-10 rounded-xl bg-red-100 flex items-center justify-center">
                <DuoIcon name="AlertCircle" size={20} color="#DC2626" />
             </div>
             <div>
                <h4 className="font-bold text-[#3D1F0D] text-sm" style={fs}>Stok Menipis</h4>
                <p className="text-xs text-[#8A7060]" style={fs}>{lowStock.length} produk memerlukan restock segera</p>
             </div>
          </div>
          <div className="bg-white/50 rounded-xl overflow-hidden border border-[#FEE2E2]">
            {/* Desktop Table */}
            <table className="hidden md:table w-full text-left text-xs">
              <thead className="bg-[#FEF2F2]">
                <tr>
                   <th className="px-4 py-2 font-bold text-[#8A7060]">Produk</th>
                   <th className="px-4 py-2 font-bold text-[#8A7060] text-right">Stok</th>
                   <th className="px-4 py-2 font-bold text-[#8A7060] text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#FEE2E2]">
                {lowStock.map((p, i) => (
                  <tr key={i}>
                    <td className="px-4 py-2 font-bold text-[#3D1F0D]">{p.name}</td>
                    <td className="px-4 py-2 text-right font-bold text-red-600">{p.stock}/{p.min_stock}</td>
                    <td className="px-4 py-2 text-right text-[10px] font-black uppercase text-red-600 tracking-tighter">
                       {p.stock === 0 ? 'HABIS' : p.stock <= 3 ? 'KRITIS' : 'RENDAH'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Mobile List */}
            <div className="md:hidden divide-y divide-[#FEE2E2]">
              {lowStock.map((p, i) => (
                <div key={i} className="px-4 py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-bold text-[#3D1F0D] truncate text-[13px]">{p.name}</p>
                    <p className="text-[11px] text-red-600 font-bold">Stok: {p.stock} (Min: {p.min_stock})</p>
                  </div>
                  <div className="shrink-0 text-right">
                    <div className={`px-2 py-1 rounded-md text-[9px] font-black uppercase tracking-tighter ${p.stock === 0 ? 'bg-red-600 text-white' : 'bg-red-50 text-red-600 border border-red-100'}`}>
                      {p.stock === 0 ? 'HABIS' : p.stock <= 3 ? 'KRITIS' : 'RENDAH'}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function TabSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 h-[400px] bg-gray-100 rounded-2xl"></div>
        <div className="h-[400px] bg-gray-100 rounded-2xl"></div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="h-64 bg-gray-100 rounded-2xl"></div>
        <div className="h-64 bg-gray-100 rounded-2xl"></div>
      </div>
    </div>
  )
}
