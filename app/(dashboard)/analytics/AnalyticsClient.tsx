'use client'

import { useState, useEffect, useMemo } from 'react'
import { rpc } from '@/lib/analytics-client'
import { fmt, fmtDate, fmtCompact, contrastColor } from '@/lib/utils'
import DuoIcon from '@/components/ui/DuoIcon'
import { 
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Area, AreaChart,
  PieChart, Pie, Cell, 
  BarChart, Bar, Legend
} from 'recharts'
import { toast } from '@/components/ui/Toast'
import Link from 'next/link'
import ProFeatureLock from '@/components/ui/ProFeatureLock'

// New Tab Components
import ProductsTab from '@/components/analytics/ProductsTab'
import CustomersTab from '@/components/analytics/CustomersTab'
import InventoryTab from '@/components/analytics/InventoryTab'
import TrafficTab from '@/components/analytics/TrafficTab'
import ExportDropdown from '@/components/analytics/ExportDropdown'

type Period = '7d' | '30d' | '90d' | 'year'
type Tab = 'ringkasan' | 'produk' | 'pelanggan' | 'inventori' | 'reach'

const PERIOD_OPTIONS = [
  { label: '7 Hari Terakhir', value: '7d' },
  { label: '30 Hari Terakhir', value: '30d' },
  { label: '3 Bulan Terakhir', value: '90d' },
  { label: 'Tahun Ini', value: 'year' },
]

const COLORS = {
  primary: '#3D1F0D', // Brown
  accent: '#C4622A',  // Orange
  online: '#22C55E', // Green (for Online)
  pos: '#3D1F0D',    // Brown (for POS)
  muted: '#8A7060',
  grid: '#E8E2D8',
  bg: '#FAFAF7'
}

export default function AnalyticsClient({ store }: { store: any }) {
  const isPro = ['pro', 'premium', 'lifetime'].includes(store?.plan || '')
  const isLocked = !isPro
  const [period, setPeriod] = useState<Period>('7d')
  const [activeTab, setActiveTab] = useState<Tab>('ringkasan')
  const [loading, setLoading] = useState(!isLocked)
  const [tabLoading, setTabLoading] = useState(false)
  
  // Tab 1: Ringkasan
  const [stats, setStats] = useState<any>(null)
  const [prevStats, setPrevStats] = useState<any>(null)
  const [chartData, setChartData] = useState<any[]>([])
  const [channels, setChannels] = useState<any[]>([])
  const [payments, setPayments] = useState<any[]>([])
  const [topProductsSummary, setTopProductsSummary] = useState<any[]>([])
  const [hourlyData, setHourlyData] = useState<any[]>([])

  // Tab 2: Produk
  const [topProductsDetailed, setTopProductsDetailed] = useState<any[]>([])
  const [categoriesDetailed, setCategoriesDetailed] = useState<any[]>([])
  const [slowProducts, setSlowProducts] = useState<any[]>([])
  const [lowStock, setLowStock] = useState<any[]>([])

  // Tab 3: Pelanggan
  const [customerStats, setCustomerStats] = useState<any>(null)
  const [customerGrowth, setCustomerGrowth] = useState<any[]>([])
  const [topCustomers, setTopCustomers] = useState<any[]>([])
  const [retentionSegments, setRetentionSegments] = useState<any[]>([])

  // Tab 4: Inventori
  const [inventorySummary, setInventorySummary] = useState<any>(null)
  const [stockDistribution, setStockDistribution] = useState<any[]>([])
  const [fullInventory, setFullInventory] = useState<any[]>([])
  const [stockMovements, setStockMovements] = useState<any[]>([])

  // Tab 5: Reach & Traffic
  const [trafficSources, setTrafficSources] = useState<any[]>([])
  const [dailyTraffic, setDailyTraffic] = useState<any[]>([])

  const fs = { fontFamily: "'Plus Jakarta Sans', sans-serif" }

  const getDates = (p: Period) => {
    const now = new Date()
    let start = new Date()
    let prev = new Date()
    switch (p) {
      case '7d': start.setDate(now.getDate() - 7); prev.setDate(now.getDate() - 14); break
      case '30d': start.setDate(now.getDate() - 30); prev.setDate(now.getDate() - 60); break
      case '90d': start.setDate(now.getDate() - 90); prev.setDate(now.getDate() - 180); break
      case 'year': start = new Date(now.getFullYear(), 0, 1); prev = new Date(now.getFullYear() - 1, 0, 1); break
    }
    return { start, prev }
  }

  // Fetch Summary Data (Tab 1)
  useEffect(() => {
    if (isLocked) return 
    const fetchSummary = async () => {
      setLoading(true)
      const { start, prev } = getDates(period)
      try {
        const [
          { data: curStats },
          { data: oldStatsRange },
          { data: chart },
          { data: chan },
          { data: pay },
          { data: top },
          { data: hour }
        ] = await Promise.all([
          rpc('get_order_stats', { p_store_id: store.id, p_start_date: start.toISOString() }),
          rpc('get_order_stats_range', { p_store_id: store.id, p_start_date: prev.toISOString(), p_end_date: start.toISOString() }),
          rpc('get_revenue_chart_data', { p_store_id: store.id, p_start_date: start.toISOString() }),
          rpc('get_source_breakdown', { p_store_id: store.id, p_start_date: start.toISOString() }),
          rpc('get_payment_breakdown', { p_store_id: store.id, p_start_date: start.toISOString() }),
          rpc('get_top_products', { p_store_id: store.id, p_start_date: start.toISOString() }),
          rpc('get_hourly_stats', { p_store_id: store.id, p_start_date: start.toISOString() }),
        ])
        setStats(curStats?.[0] || {})
        setPrevStats(oldStatsRange?.[0] || {})
        setChartData(chart || [])
        setChannels(chan || [])
        setPayments(pay || [])
        setTopProductsSummary(top || [])
        setHourlyData(hour || [])
      } catch (err) {
        console.error('Analytics Loading Error:', err)
      } finally {
        setLoading(false)
      }
    }
    fetchSummary()
  }, [period, store.id, isLocked])

  // Fetch Specialized Tab Data
  useEffect(() => {
    if (isLocked || activeTab === 'ringkasan') return
    const fetchTabData = async () => {
      setTabLoading(true)
      const { start } = getDates(period)
      try {
        if (activeTab === 'produk') {
          const [{ data: topD }, { data: catD }, { data: slow }, { data: low }] = await Promise.all([
            rpc('get_analytics_top_products_detailed', { p_store_id: store.id, p_start_date: start.toISOString() }),
            rpc('get_analytics_category_performance', { p_store_id: store.id, p_start_date: start.toISOString() }),
            rpc('get_analytics_slow_moving_products', { p_store_id: store.id, p_start_date: start.toISOString() }),
            rpc('get_analytics_low_stock', { p_store_id: store.id }),
          ])
          setTopProductsDetailed(topD || [])
          setCategoriesDetailed(catD || [])
          setSlowProducts(slow || [])
          setLowStock(low || [])
        } else if (activeTab === 'pelanggan') {
          const [{ data: cStats }, { data: cGrowth }, { data: cTop }, { data: cSeg }] = await Promise.all([
            rpc('get_analytics_customer_stats', { p_store_id: store.id, p_start_date: start.toISOString() }),
            rpc('get_analytics_customer_growth', { p_store_id: store.id, p_start_date: start.toISOString() }),
            rpc('get_analytics_top_customers', { p_store_id: store.id, p_start_date: start.toISOString() }),
            rpc('get_analytics_customer_segments', { p_store_id: store.id }),
          ])
          setCustomerStats(cStats || {})
          setCustomerGrowth(cGrowth || [])
          setTopCustomers(cTop || [])
          setRetentionSegments(cSeg || [])
        } else if (activeTab === 'inventori') {
          const [{ data: iSum }, { data: iDist }, { data: iFull }, { data: iMov }] = await Promise.all([
            rpc('get_analytics_inventory_summary', { p_store_id: store.id }),
            rpc('get_analytics_stock_distribution', { p_store_id: store.id }),
            rpc('get_analytics_inventory_full', { p_store_id: store.id }),
            rpc('get_analytics_stock_movements_summary', { p_store_id: store.id, p_start_date: start.toISOString() }),
          ])
          setInventorySummary(iSum || {})
          setStockDistribution(iDist || [])
          setFullInventory(iFull || [])
          setStockMovements(iMov || [])
        } else if (activeTab === 'reach') {
          const [{ data: tSources }, { data: tDaily }] = await Promise.all([
            rpc('get_store_traffic_sources', { p_store_id: store.id, p_start_date: start.toISOString(), p_end_date: new Date().toISOString() }),
            rpc('get_store_traffic_daily', { p_store_id: store.id, p_start_date: start.toISOString(), p_end_date: new Date().toISOString() }),
          ])
          setTrafficSources(tSources || [])
          setDailyTraffic(tDaily || [])
        }
      } catch (err) {
        console.error('Tab Data Error:', err)
      } finally {
        setTabLoading(false)
      }
    }
    fetchTabData()
  }, [activeTab, period, store.id, isLocked])

  const exportToCSV = (data: any[], filename: string) => {
    if (!data.length) return toast.error('Oops', 'Tidak ada data untuk diekspor')
    const headers = Object.keys(data[0]).join(',')
    const rows = data.map(row => 
      Object.values(row).map(val => typeof val === 'string' ? `"${val.replace(/"/g, '""')}"` : val).join(',')
    ).join('\n')
    const csv = `${headers}\n${rows}`
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${filename}-${period}-${new Date().toISOString().split('T')[0]}.csv`
    a.click()
    URL.revokeObjectURL(url)
    toast.success('Berhasil', 'File CSV berhasil diunduh')
  }

  const handleExport = (type: string) => {
    if (type === 'summary') exportToCSV([stats], 'analytics-summary')
    else if (type === 'products') exportToCSV(topProductsDetailed.length ? topProductsDetailed : topProductsSummary, 'analytics-products')
    else if (type === 'customers') exportToCSV(topCustomers, 'analytics-customers')
    else if (type === 'inventory') exportToCSV(fullInventory, 'analytics-inventory')
  }

  if (loading) return <AnalyticsSkeleton />
  if (isLocked) {
    return (
      <div className="py-10">
        <ProFeatureLock tabName="Advanced Analytics" color={COLORS.accent} />
      </div>
    )
  }

  const calculatePct = (curr: any, prev: any) => {
    const c = Number(curr || 0), p = Number(prev || 0)
    if (!p || p === 0) return 0
    return Math.round(((c - p) / p) * 100)
  }

  const overviewCards = [
    { label: 'Revenue (Lunas)', value: fmt(Number(stats?.paid_revenue || 0)), icon: 'DollarSign', pct: calculatePct(stats?.paid_revenue, prevStats?.paid_revenue) },
    { label: 'Total Pesanan', value: stats?.total_orders, icon: 'ShoppingBag', pct: calculatePct(stats?.total_orders, prevStats?.total_orders) },
    { label: 'Item Terjual', value: stats?.items_sold, icon: 'Package', pct: calculatePct(stats?.items_sold, prevStats?.items_sold) },
    { label: 'Rata-rata Order', value: fmt(Number(stats?.avg_order_value || 0)), icon: 'BarChart', pct: calculatePct(stats?.avg_order_value, prevStats?.avg_order_value) },
    { label: 'Pesanan Lunas', value: stats?.paid_orders, icon: 'CheckCircle', color: '#16A34A' },
    { label: 'Belum Dibayar', value: stats?.unpaid_orders, icon: 'Clock', color: '#B45309' },
  ]

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 style={{ fontSize: 24, fontWeight: 800, color: COLORS.primary, ...fs }}>Analytics</h1>
          <p style={{ fontSize: 13, color: COLORS.muted, ...fs }}>Insight performa bisnismu di {store.name}</p>
        </div>
        <div className="flex items-center gap-3">
          <ExportDropdown onExport={handleExport} fs={fs} />
          <div className="relative">
            <select 
              value={period} 
              onChange={(e) => setPeriod(e.target.value as Period)}
              className="appearance-none bg-white border border-[#E8E2D8] rounded-xl px-4 py-2 text-xs font-bold outline-none focus:ring-2 focus:ring-[#C4622A30] transition-all cursor-pointer min-w-[150px]"
              style={fs}
            >
              {PERIOD_OPTIONS.map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
            </select>
            <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none opacity-50">
              <DuoIcon name="ChevronDown" size={14} />
            </div>
          </div>
        </div>
      </div>

      {/* Tabs Navigation - Scrollable on mobile */}
      <div className="overflow-x-auto scrollbar-hide -mx-4 px-4 md:mx-0 md:px-0">
        <style>{`
          .scrollbar-hide::-webkit-scrollbar { display: none; }
          .scrollbar-hide { -ms-overflow-style: none; scrollbar-width: none; }
        `}</style>
        <div className="flex items-center gap-1 bg-[#E8E2D8] p-1 rounded-2xl w-fit min-w-full md:min-w-0">
          {[
            { key: 'ringkasan', label: 'Ringkasan', icon: 'Layout' },
            { key: 'produk', label: 'Produk', icon: 'ShoppingBag' },
            { key: 'pelanggan', label: 'Pelanggan', icon: 'Users' },
            { key: 'inventori', label: 'Inventori', icon: 'Package' },
            { key: 'reach', label: 'Reach & Traffic', icon: 'ChartBar' },
          ].map(t => (
            <button
              key={t.key}
              onClick={() => setActiveTab(t.key as Tab)}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold transition-all flex-shrink-0 ${
                activeTab === t.key 
                  ? 'bg-white shadow-sm text-[#C4622A]' 
                  : 'text-[#8A7060] hover:text-[#3D1F0D]'
              }`}
              style={fs}
            >
              <DuoIcon name={t.icon as any} size={14} color="currentColor" fillOpacity={activeTab === t.key ? 0.2 : 0} />
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Tab Content */}
      <div className="fade-in">
        {activeTab === 'ringkasan' && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 md:gap-4">
              {overviewCards.map((c, i) => (
                <div key={i} className="bg-white border border-[#E8E2D8] rounded-2xl p-4 md:p-5 shadow-sm hover:shadow-md transition-shadow">
                  <div className="flex items-center justify-between mb-2 md:mb-3">
                    <div className="w-8 h-8 md:w-10 md:h-10 rounded-lg md:rounded-xl flex items-center justify-center" style={{ background: (c.color || COLORS.primary) + '10' }}>
                      <DuoIcon name={c.icon as any} size={16} color={c.color || COLORS.primary} />
                    </div>
                    {c.pct !== undefined && (
                      <div className={`flex items-center gap-1 text-[10px] md:text-xs font-bold px-1.5 py-0.5 md:px-2 md:py-1 rounded-full ${c.pct >= 0 ? 'bg-green-50 text-green-600' : 'bg-red-50 text-red-600'}`}>
                         <DuoIcon name={c.pct >= 0 ? 'ArrowUp' : 'ArrowDown'} size={10} color="currentColor" />
                         {Math.abs(c.pct)}%
                      </div>
                    )}
                  </div>
                  <p style={{ fontSize: 10, fontWeight: 700, color: COLORS.muted, marginBottom: 2, textTransform: 'uppercase', letterSpacing: '0.025em', ...fs }} className="md:text-xs">{c.label}</p>
                  <p style={{ fontWeight: 800, color: COLORS.primary, ...fs }} className="text-base md:text-2xl truncate">{c.value || '0'}</p>
                </div>
              ))}
            </div>

            <div className="bg-white border border-[#E8E2D8] rounded-2xl p-6 shadow-sm">
              <div className="flex items-center justify-between mb-6">
                <h3 style={{ fontSize: 16, fontWeight: 800, color: COLORS.primary, ...fs }}>Tren Penjualan & Order</h3>
                <div className="flex items-center gap-4 text-xs font-semibold">
                  <div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded-full" style={{ background: COLORS.primary }} /> Revenue</div>
                  <div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded-full" style={{ background: COLORS.accent }} /> Pesanan</div>
                </div>
              </div>
              <div className="h-[300px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData}>
                    <defs>
                      <linearGradient id="colorRev" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor={COLORS.primary} stopOpacity={0.1}/>
                        <stop offset="95%" stopColor={COLORS.primary} stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F0EFEC" />
                    <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: COLORS.muted }} dy={10} 
                      tickFormatter={(val) => {
                         const d = new Date(val)
                         return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })
                      }}
                    />
                    <YAxis yAxisId="left" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: COLORS.muted }} tickFormatter={(val) => fmtCompact(val)} />
                    <YAxis yAxisId="right" orientation="right" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: COLORS.muted }} />
                    <Tooltip 
                       contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)', ...fs }}
                       formatter={(value: any, name: any) => [name === 'revenue' ? fmt(Number(value || 0)) : value, name === 'revenue' ? 'Revenue' : 'Pesanan']}
                    />
                    <Area yAxisId="left" type="monotone" dataKey="revenue" stroke={COLORS.primary} strokeWidth={3} fillOpacity={1} fill="url(#colorRev)" />
                    <Line yAxisId="right" type="monotone" dataKey="orders" stroke={COLORS.accent} strokeWidth={3} dot={{ r: 4, fill: COLORS.accent, strokeWidth: 2, stroke: '#fff' }} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white border border-[#E8E2D8] rounded-2xl p-6 shadow-sm overflow-hidden">
                <h3 style={{ fontSize: 16, fontWeight: 800, color: COLORS.primary, marginBottom: 20, ...fs }}>Top Produk (Summary)</h3>
                <div className="space-y-4">
                  {topProductsSummary.slice(0, 5).map((p, i) => (
                    <div key={i} className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <span className="text-xs font-bold text-[#8A7060] w-4">{i + 1}</span>
                        <p className="text-sm font-bold text-[#3D1F0D]" style={fs}>{p.product_name}</p>
                      </div>
                      <p className="text-sm font-bold text-[#C4622A]">{p.qty_sold} terjual</p>
                    </div>
                  ))}
                </div>
              </div>
              <div className="bg-white border border-[#E8E2D8] rounded-2xl p-6 shadow-sm">
                <h3 style={{ fontSize: 16, fontWeight: 800, color: COLORS.primary, marginBottom: 20, ...fs }}>Jam Sibuk</h3>
                <div className="h-[200px] flex items-end gap-1">
                  {hourlyData.map((h, i) => {
                    const max = Math.max(...hourlyData.map(d => d.orders), 1)
                    const height = (h.orders / max) * 100
                    return (
                      <div key={i} className="flex-1 group relative">
                        <div 
                          className="w-full bg-[#E8E2D8] rounded-t-sm transition-all hover:bg-[#C4622A]" 
                          style={{ height: `${height}%`, minHeight: '4px' }}
                        />
                        <div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 bg-black text-white text-[9px] px-1.5 py-0.5 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-10">
                           Jam {h.hour}: {h.orders} ord
                        </div>
                      </div>
                    )
                  })}
                </div>
                <div className="flex justify-between mt-2 text-[9px] font-bold text-[#8A7060] uppercase">
                   <span>00:00</span>
                   <span>12:00</span>
                   <span>23:00</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'produk' && (
          <ProductsTab 
            topProducts={topProductsDetailed} 
            categories={categoriesDetailed}
            slowProducts={slowProducts}
            lowStock={lowStock}
            loading={tabLoading}
            colors={COLORS}
            fs={fs}
          />
        )}

        {activeTab === 'pelanggan' && (
          <CustomersTab 
            stats={customerStats}
            growthData={customerGrowth}
            topCustomers={topCustomers}
            retentionSegments={retentionSegments}
            loading={tabLoading}
            colors={COLORS}
            fs={fs}
          />
        )}

        {activeTab === 'inventori' && (
          <InventoryTab 
            summary={inventorySummary}
            distribution={stockDistribution}
            fullInventory={fullInventory}
            movements={stockMovements}
            loading={tabLoading}
            colors={COLORS}
            fs={fs}
          />
        )}

        {activeTab === 'reach' && (
          <TrafficTab 
            sources={trafficSources}
            daily={dailyTraffic}
          />
        )}
      </div>
    </div>
  )
}

function LockedAnalyticsView({ fs }: { fs: any }) {
  return (
    <div className="relative min-h-[80vh] flex flex-col items-center pt-8 overflow-hidden">
      <div className="absolute inset-0 z-0 opacity-20 pointer-events-none filter blur-md transform scale-105">
        <div className="space-y-6 max-w-5xl mx-auto py-10">
          <div className="grid grid-cols-3 gap-4">
             {[1,2,3].map(i => <div key={i} className="h-24 bg-gray-300 rounded-2xl" />)}
          </div>
          <div className="h-64 bg-gray-300 rounded-3xl" />
        </div>
      </div>
      <div className="relative z-10 w-full max-w-xl text-center px-4">
        <div className="inline-flex items-center justify-center w-20 h-20 rounded-3xl bg-white shadow-xl mb-8 border border-[#F0EFEC]">
           <DuoIcon name="Lock" size={32} color={COLORS.accent} />
        </div>
        <h2 style={{ fontSize: 32, fontWeight: 900, color: COLORS.primary, lineHeight: 1.1, marginBottom: 16, ...fs }}>
            Tingkatkan Strategi Bisnis <br /> <span style={{ color: COLORS.accent }}>Dengan Data Akurat</span>
        </h2>
        <p style={{ fontSize: 16, color: COLORS.muted, lineHeight: 1.6, marginBottom: 32, ...fs }}>
          Fitur Analytics eksklusif hadir untuk membantu Anda mengambil keputusan terbaik. <br />
          Pahami tren penjualan, temukan produk favorit pelanggan, dan kembangkan bisnis Anda lebih pasti dengan data real-time.
        </p>
        <div className="bg-[#FFF8F4] border border-[#FFE7DB] rounded-2xl p-6 mb-8 text-left">
           <h4 style={{ fontSize: 14, fontWeight: 800, color: '#9A4A1C', marginBottom: 8, ...fs }}>Fitur Premium yang Didapat:</h4>
           <div className="grid grid-cols-1 md:grid-cols-2 gap-y-2">
              {['Laporan Produk Terlaris & Profit', 'Analisis Perilaku Pelanggan', 'Manajemen Stok & Inventori', 'Export Data CSV'].map((f, i) => (
                <div key={i} className="flex items-center gap-2 text-[13px] font-bold text-[#3D1F0D]">
                   <DuoIcon name="CheckCircle2" size={14} color="#22C55E" /> {f}
                </div>
              ))}
           </div>
        </div>
        <Link href="/billing" className="inline-flex items-center justify-center gap-3 w-full py-4 rounded-2xl text-white font-bold text-lg shadow-lg hover:shadow-xl transition-all hover:scale-[1.02] active:scale-95 mb-4" style={{ background: `linear-gradient(135deg, ${COLORS.accent}, #A55021)` }}>
          <DuoIcon name="Crown" size={20} color="white" /> Upgrade Sekarang
        </Link>
        <div className="flex items-center justify-center gap-2">
            <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
            <p className="text-[11px] font-bold text-red-600 uppercase tracking-widest" style={fs}>Promo Terbatas: Diskon 20% Berakhir Hari Ini!</p>
        </div>
      </div>
    </div>
  )
}

function AnalyticsSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="flex justify-between items-center">
        <div className="h-8 w-48 bg-gray-200 rounded-lg"></div>
        <div className="h-10 w-40 bg-gray-200 rounded-xl"></div>
      </div>
      <div className="h-12 w-96 bg-gray-200 rounded-2xl"></div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[1,2,3,4,5,6].map(i => <div key={i} className="h-32 bg-gray-200 rounded-2xl"></div>)}
      </div>
      <div className="h-[400px] bg-gray-200 rounded-2xl"></div>
    </div>
  )
}
