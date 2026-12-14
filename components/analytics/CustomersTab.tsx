'use client'

import { fmt, fmtCompact } from '@/lib/utils'
import DuoIcon from '@/components/ui/DuoIcon'
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer } from 'recharts'

interface Props {
  stats: any
  growthData: any[]
  topCustomers: any[]
  retentionSegments: any[]
  loading: boolean
  colors: any
  fs: any
}

export default function CustomersTab({ stats, growthData, topCustomers, retentionSegments, loading, colors, fs }: Props) {
  if (loading) return <TabSkeleton />

  const totalRevenue = Number(stats?.total_period_revenue || 0)
  const totalWithEmail = retentionSegments.reduce((acc, s) => acc + Number(s.customers), 0) || 1
  
  const overviewCards = [
    { label: 'Total Pelanggan', value: stats?.total_customers, icon: 'Users', color: colors.primary },
    { label: 'Pelanggan Baru', value: stats?.new_customers, icon: 'UserPlus', color: '#2D6A4F' },
    { label: 'Repeat Customer', value: stats?.repeat_customers, icon: 'RefreshCw', color: colors.accent, sub: `${Math.round((stats?.repeat_customers / (stats?.total_customers || 1)) * 100)}% dari total` },
    { label: 'Revenue/Pelanggan', value: fmt(Math.round(totalRevenue / (stats?.total_customers || 1))), icon: 'Zap', color: '#0891B2' },
  ]

  return (
    <div className="space-y-6">
      {/* Overview Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
        {overviewCards.map((c, i) => (
          <div key={i} className="bg-white border border-[#E8E2D8] rounded-2xl p-4 md:p-5 shadow-sm">
            <div className="flex items-center gap-2 md:gap-3 mb-2 md:mb-3">
              <div className="w-8 h-8 md:w-10 md:h-10 rounded-lg md:rounded-xl flex items-center justify-center" style={{ background: c.color + '15' }}>
                <DuoIcon name={c.icon as any} size={16} color={c.color} />
              </div>
              <p className="text-[10px] md:text-[11px] font-bold text-[#8A7060] uppercase tracking-wider" style={fs}>{c.label}</p>
            </div>
            <p className="text-lg md:text-2xl font-black text-[#3D1F0D] truncate" style={fs}>{c.value || '0'}</p>
            {c.sub && <p className="text-[9px] md:text-[10px] text-[#2D6A4F] font-bold mt-1 uppercase tracking-tight truncate">{c.sub}</p>}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Growth Chart */}
        <div className="lg:col-span-2 bg-white border border-[#E8E2D8] rounded-2xl p-6 shadow-sm">
          <h3 className="mb-6 font-bold text-[#3D1F0D]" style={{ fontSize: 16, ...fs }}>Pertumbuhan Pelanggan Baru</h3>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={growthData}>
                <defs>
                  <linearGradient id="colorCust" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2D6A4F" stopOpacity={0.1}/>
                    <stop offset="95%" stopColor="#2D6A4F" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F0EFEC" />
                <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#8A7060' }} dy={10} />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#8A7060' }} />
                <RechartsTooltip 
                  contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)', ...fs }}
                />
                <Area type="monotone" dataKey="new_customers" stroke="#2D6A4F" strokeWidth={3} fillOpacity={1} fill="url(#colorCust)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Retention Cohort */}
        <div className="bg-white border border-[#E8E2D8] rounded-2xl p-6 shadow-sm">
          <h3 className="mb-6 font-bold text-[#3D1F0D]" style={{ fontSize: 16, ...fs }}>Loyalitas Pelanggan</h3>
          <p className="text-xs text-[#8A7060] mb-8" style={fs}>Frekuensi belanja pelanggan Anda (berdasarkan email)</p>
          <div className="space-y-6">
            {['1x', '2-3x', '4x+'].map((seg) => {
              const data = retentionSegments.find(s => s.segment === seg) || { customers: 0 }
              const pct = Math.round((Number(data.customers) / totalWithEmail) * 100)
              const color = seg === '1x' ? '#8A7060' : seg === '2-3x' ? '#C4622A' : '#2D6A4F'
              
              return (
                <div key={seg} className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-[#3D1F0D]" style={fs}>Beli {seg}</span>
                    <span className="font-bold text-[#3D1F0D]">{data.customers} orang <span className="text-[#8A7060] ml-1">({pct}%)</span></span>
                  </div>
                  <div className="h-2.5 bg-gray-100 rounded-full overflow-hidden">
                    <div className="h-full transition-all duration-1000" style={{ width: `${pct}%`, background: color }} />
                  </div>
                </div>
              )
            })}
          </div>
          <div className="mt-10 p-4 bg-gray-50 rounded-xl border border-dashed border-[#E8E2D8]">
             <p className="text-[10px] text-[#8A7060] leading-relaxed uppercase font-bold tracking-tight" style={fs}>
                Pelanggan dengan 2x+ pembelian adalah kunci pertumbuhan jangka panjang Anda.
             </p>
          </div>
        </div>
      </div>

      {/* Top Customers Table */}
      <div className="bg-white border border-[#E8E2D8] rounded-2xl shadow-sm overflow-hidden">
        <div className="p-6 border-b border-[#F0EFEC]">
          <h3 style={{ fontSize: 16, fontWeight: 800, color: colors.primary, ...fs }}>Top Pelanggan</h3>
        </div>
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-gray-50/50">
                <th className="px-6 py-4 text-[11px] font-bold text-[#8A7060] uppercase tracking-wider">#</th>
                <th className="px-6 py-4 text-[11px] font-bold text-[#8A7060] uppercase tracking-wider">Pelanggan</th>
                <th className="px-6 py-4 text-[11px] font-bold text-[#8A7060] uppercase tracking-wider text-right">Total Order</th>
                <th className="px-6 py-4 text-[11px] font-bold text-[#8A7060] uppercase tracking-wider text-right">Total Belanja</th>
                <th className="px-6 py-4 text-[11px] font-bold text-[#8A7060] uppercase tracking-wider text-right">Rata-rata</th>
                <th className="px-6 py-4 text-[11px] font-bold text-[#8A7060] uppercase tracking-wider text-right">Terakhir Order</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0EFEC]">
              {topCustomers.length === 0 ? (
                <tr>
                   <td colSpan={6} className="px-6 py-12 text-center text-[#8A7060]" style={fs}>Belum ada data pelanggan tercatat</td>
                </tr>
              ) : topCustomers.map((c, i) => (
                <tr key={i} className={`hover:bg-gray-50/30 transition-colors ${i < 3 ? 'bg-[#FFF8F4]/20' : ''}`}>
                  <td className="px-6 py-4 text-xs font-bold text-[#8A7060]">{i + 1}</td>
                  <td className="px-6 py-4">
                    <p className="font-bold text-sm text-[#3D1F0D]" style={fs}>{c.name}</p>
                    <p className="text-[10px] text-[#8A7060]">{c.email || c.phone || '-'}</p>
                  </td>
                  <td className="px-6 py-4 text-right font-bold text-sm" style={fs}>{c.total_orders}</td>
                  <td className="px-6 py-4 text-right font-bold text-sm text-[#3D1F0D]" style={fs}>{fmt(Number(c.total_spent))}</td>
                  <td className="px-6 py-4 text-right text-xs text-[#8A7060] font-semibold">{fmt(Number(c.avg_order))}</td>
                  <td className="px-6 py-4 text-right text-xs text-[#8A7060]">
                    {new Date(c.last_order).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Mobile Card View */}
        <div className="md:hidden divide-y divide-[#F0EFEC]">
          {topCustomers.length === 0 ? (
            <div className="px-6 py-12 text-center text-[#8A7060]" style={fs}>Belum ada data pelanggan tercatat</div>
          ) : topCustomers.map((c, i) => (
            <div key={i} className={`p-4 space-y-3 ${i < 3 ? 'bg-[#FFF8F4]/10' : ''}`}>
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  <span className="shrink-0 text-xs font-bold text-[#8A7060] mt-0.5">{i + 1}</span>
                  <div className="min-w-0">
                    <p className="font-bold text-[#3D1F0D] text-[13px] leading-tight mb-0.5" style={fs}>{c.name}</p>
                    <p className="text-[10px] text-[#8A7060] truncate">{c.email || c.phone || '-'}</p>
                  </div>
                </div>
                <div className="shrink-0 text-right">
                   <p className="text-[10px] text-[#8A7060] font-bold mb-0.5">Orders</p>
                   <p className="font-bold text-[#3D1F0D] text-sm">{c.total_orders}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 p-3 bg-gray-50 rounded-xl">
                 <div>
                    <p className="text-[9px] font-bold text-gray-400 uppercase tracking-widest mb-0.5">Total Spent</p>
                    <p className="font-bold text-[#C4622A] text-sm" style={fs}>{fmtCompact(Number(c.total_spent))}</p>
                 </div>
                 <div className="text-right">
                    <p className="text-[9px] font-bold text-gray-400 uppercase tracking-widest mb-0.5">Last Order</p>
                    <p className="font-bold text-[#3D1F0D] text-sm" style={fs}>
                      {new Date(c.last_order).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })}
                    </p>
                 </div>
              </div>
            </div>
          ))}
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
        <div className="col-span-2 h-[350px] bg-gray-100 rounded-2xl"></div>
        <div className="h-[350px] bg-gray-100 rounded-2xl"></div>
      </div>
      <div className="h-64 bg-gray-100 rounded-2xl"></div>
    </div>
  )
}
