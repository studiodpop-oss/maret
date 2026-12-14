'use client'
import { useState, useMemo } from 'react'
import type { Store } from '@/types'
import DuoIcon from '@/components/ui/DuoIcon'
import Link from 'next/link'

function formatDate(dateStr: string | null, formatType?: string) {
  if (!dateStr) return '—'
  const d = new Date(dateStr)
  if (formatType === 'MMMM yyyy') {
    return d.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })
  }
  if (formatType === 'dd MMM yyyy') {
    return d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' })
  }
  return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })
}

interface BillingData {
  plans: any[]
  features: any[]
  bills: any[]
  productCount: number
  orderCount: number
}

interface Props {
  store: Store
  billingData: BillingData
}

export default function BillingSection({ store, billingData }: Props) {
  const { plans, features, bills, productCount, orderCount } = billingData
  const [isYearly, setIsYearly] = useState(false)
  const [loadingPlan, setLoadingPlan] = useState<string | null>(null)
  const [activatingTrial, setActivatingTrial] = useState(false)

  const isTrialActive = store?.trial_expires_at && new Date(store.trial_expires_at) > new Date()
  const currentPlan = isTrialActive ? 'pro' : (store?.plan || 'trial')

  async function handleUpgrade(plan: any) {
    if (plan.name === 'enterprise' || plan.name === 'lifetime') {
      window.open(`https://wa.me/6289628147748?text=Halo+Maret,+saya+ingin+tanya+paket+Akses+Selamanya+untuk+toko+${store.name}`, '_blank')
      return
    }

    setLoadingPlan(plan.id)
    try {
      const res = await fetch('/api/billing/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ plan_id: plan.id, store_id: store.id })
      })
      const data = await res.json()
      if (data.redirect_url) {
        window.location.href = data.redirect_url
      } else {
        alert(data.error || 'Terjadi kesalahan saat memulai pembayaran')
      }
    } catch (e) {
      console.error(e)
      alert('Gagal menghubungkan ke sistem pembayaran')
    } finally {
      setLoadingPlan(null)
    }
  }
  
  async function handleActivateTrial() {
    if (!confirm('Aktifkan akses PRO Gratis selama 3 hari? Nikmati semua fitur tanpa batas sekarang.')) return
    setActivatingTrial(true)
    try {
      const res = await fetch('/api/stores/activate-trial', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ storeId: store.id })
      })
      if (res.ok) {
        window.location.reload()
      } else {
        const data = await res.json()
        alert(data.error || 'Gagal mengaktifkan trial')
      }
    } catch (e) {
      console.error(e)
    } finally {
      setActivatingTrial(false)
    }
  }

  const mappedPlans = useMemo(() => plans.map(p => ({
    ...p,
    items: features.filter(f => f.plan_name === p.name)
  })), [plans, features])

  const isLifetime = ['lifetime', 'enterprise'].includes(store?.plan?.toLowerCase() || '')
  
  const currentPlanData = useMemo(() => {
    const pData = mappedPlans.find(p => p.name.toLowerCase() === currentPlan.toLowerCase())
    
    // Normalize 0 to 999999 for unlimited
    const normalize = (val: number) => (val === 0 || val >= 999999) ? 999999 : val

    if (pData) {
      return {
        ...pData,
        max_products: normalize(pData.max_products),
        max_orders_per_month: normalize(pData.max_orders_per_month)
      }
    }
    
    // Fallback for known high-tier plans not in mappedPlans
    if (isLifetime || currentPlan.toLowerCase() === 'pro') {
      return {
        display_name: isLifetime ? 'Akses Selamanya' : 'PRO',
        max_products: 999999,
        max_orders_per_month: 999999,
        price: 0
      }
    }
    
    return {
      display_name: currentPlan,
      max_products: 10,
      max_orders_per_month: 50,
      price: 0
    }
  }, [mappedPlans, currentPlan, isLifetime])

  const primaryColor = store.primary_color || '#2563EB'

  const COMPARISON_FEATURES = [
    { key: 'max_products', label: 'Batas Produk Aktif' },
    { key: 'max_orders_per_month', label: 'Batas Transaksi/Bulan' },
    { key: 'pos', label: 'Akses Kasir Digital' },
    { key: 'online_store', label: 'Akses Toko Online' },
    { key: 'dine_in_qr', label: 'Dine-in QR Order' },
    { key: 'analytics_pro', label: 'Dashboard Analitik Pro' },
    { key: 'inventory_pro', label: 'Manajemen Stok Lanjutan' },
    { key: 'staff_management', label: 'Manajemen Staff & Akses' },
    { key: 'multi_branch', label: 'Manajemen Multi-Cabang' },
    { key: 'payment_midtrans', label: 'Integrasi Midtrans (Otomatis)' },
    { key: 'printer_auto', label: 'Auto-Print Struk' },
    { key: 'unlimited_banners', label: 'Batas Banner Toko' }
  ]

  return (
    <div className="space-y-12 fade-in pb-10">
      
      <div className="grid grid-cols-2 md:grid-cols-2 gap-3 md:gap-6 mb-10 max-w-5xl">
        {[
          { label: 'Produk', val: productCount, max: currentPlanData.max_products >= 999999 ? 'Tanpa Batas' : (currentPlanData.max_products || 0), icon: 'Package' as const, color: '#8B5CF6' },
          { label: 'Order/Bln', val: orderCount, max: currentPlanData.max_orders_per_month >= 999999 ? 'Tanpa Batas' : (currentPlanData.max_orders_per_month || 0), icon: 'ShoppingCart' as const, color: '#10B981' }
        ].map(stat => (
          <div key={stat.label} className="bg-white rounded-2xl p-4 md:p-6 border border-[#E8E6E1] flex flex-col md:flex-row gap-3 md:gap-5 items-start md:items-center shadow-sm">
            <div className="w-10 h-10 md:w-14 md:h-14 rounded-xl flex items-center justify-center shrink-0" style={{ backgroundColor: `${stat.color}15` }}>
              <DuoIcon name={stat.icon} size={20} color={stat.color} className="md:hidden" />
              <DuoIcon name={stat.icon} size={28} color={stat.color} className="hidden md:block" />
            </div>
            <div className="flex-1 w-full">
              <p className="text-[10px] md:text-xs font-bold text-[#A3A098] uppercase tracking-wider md:tracking-widest mb-1">{stat.label}</p>
              <div className="flex items-baseline gap-1 md:gap-2 mb-2">
                <span className="text-xl md:text-3xl font-black text-[#1A1916]">{stat.val}</span>
                <span className="text-[10px] md:text-sm font-bold text-[#A3A098]">/ {stat.max}</span>
              </div>
              <div className="h-1.5 md:h-2 bg-[#F5F4F1] rounded-full overflow-hidden">
                <div className="h-full rounded-full transition-all" style={{ width: `${Math.min(100, (Number(stat.val)/Number(stat.max === 'Tanpa Batas' ? 1 : stat.max || 1))*100)}%`, backgroundColor: stat.color }} />
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="flex flex-col items-center text-center gap-6 mb-8 pt-8 border-t border-[#E8E6E1]">
        <div className="max-w-2xl">
          <h2 className="text-2xl font-black text-[#1A1916] mb-2 tracking-tight">Pilih Paket Langganan</h2>
          <p className="text-sm text-[#6B6860]">Upgrade toko Anda untuk mendapatkan fitur lanjutan, notifikasi otomatis, dan analisis mendalam.</p>
        </div>

        {!isTrialActive && currentPlan !== 'pro' && currentPlan !== 'lifetime' && (
          <div className="w-full max-w-4xl bg-[#1A0F08] rounded-3xl p-6 md:p-8 flex flex-col md:flex-row items-center justify-between gap-6 shadow-xl relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-32 h-32 bg-[#C4622A] blur-[80px] opacity-20" />
            <div className="relative z-10 flex items-center gap-6">
              <div className="w-14 h-14 rounded-2xl bg-[#C4622A] flex items-center justify-center shrink-0 shadow-lg shadow-[#C4622A33]">
                <DuoIcon name="Zap" size={32} color="white" />
              </div>
              <div className="text-left">
                <h3 className="text-xl font-black text-white mb-1">Coba PRO Gratis 3 Hari!</h3>
                <p className="text-sm text-[#8A7060]">Buka semua fitur premium tanpa biaya dan rasakan kemudahannya.</p>
              </div>
            </div>
            <button 
              onClick={handleActivateTrial}
              disabled={activatingTrial}
              className="relative z-10 bg-white text-[#1A0F08] px-8 py-3.5 rounded-xl font-bold text-sm transition-all hover:scale-[1.05] active:scale-95 shadow-lg flex items-center gap-2"
            >
              {activatingTrial ? 'Mengaktifkan...' : 'Aktifkan Trial Sekarang'}
              <DuoIcon name="ArrowRight" size={16} />
            </button>
          </div>
        )}

        {isTrialActive && (
          <div className="w-full max-w-4xl bg-green-50 border border-green-100 rounded-2xl p-4 flex items-center justify-between gap-4">
             <div className="flex items-center gap-3 text-green-700">
               <div className="w-8 h-8 rounded-full bg-green-100 flex items-center justify-center">
                 <DuoIcon name="Clock" size={18} />
               </div>
               <span className="text-sm font-bold">
                 PRO TRIAL AKTIF — Berakhir dalam {Math.ceil((new Date(store.trial_expires_at!).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24))} hari
               </span>
             </div>
             <DuoIcon name="CheckCircle" size={20} color="#10B981" />
          </div>
        )}
        
        {isLifetime ? (
          <div className="w-full max-w-4xl bg-gradient-to-br from-[#1A1916] to-[#3D1F0D] rounded-3xl p-8 md:p-12 text-center relative overflow-hidden shadow-2xl border border-amber-900/30">
             <div className="absolute top-0 left-0 w-full h-full bg-[url('https://www.transparenttextures.com/patterns/dark-matter.png')] opacity-10 pointer-events-none" />
             <div className="absolute -top-24 -right-24 w-64 h-64 bg-amber-500/10 blur-[80px]" />
             
             <div className="relative z-10">
               <div className="w-20 h-20 bg-gradient-to-tr from-amber-400 to-amber-600 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-xl shadow-amber-900/40">
                 <DuoIcon name="Crown" size={40} color="white" />
               </div>
               <h3 className="text-3xl font-black text-white mb-3 tracking-tight">Status Paket: Akses Selamanya</h3>
               <p className="text-amber-100/60 max-w-lg mx-auto leading-relaxed mb-8">
                 Selamat! Toko Anda telah memiliki akses penuh tanpa batas ke semua fitur Maret. Tidak ada tagihan bulanan atau tahunan lagi.
               </p>
               <div className="inline-flex items-center gap-2 px-4 py-2 bg-amber-500/10 border border-amber-500/20 rounded-full">
                 <div className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
                 <span className="text-[11px] font-bold text-amber-200 uppercase tracking-widest">Premium Active Forever</span>
               </div>
             </div>
          </div>
        ) : (
          <>
            <div className="inline-flex items-center p-1.5 bg-[#F5F4F1] rounded-2xl border border-[#E8E6E1] mb-2">
              <button 
                onClick={() => setIsYearly(false)}
                className={`px-6 py-2 rounded-xl text-sm font-bold transition-all ${!isYearly ? 'bg-white shadow-sm text-[#1A1916]' : 'text-[#A3A098] hover:text-[#6B6860]'}`}
              >
                Bulanan
              </button>
              <button 
                onClick={() => setIsYearly(true)}
                className={`px-6 py-2 rounded-xl text-sm font-bold transition-all flex items-center gap-2 ${isYearly ? 'bg-white shadow-sm text-[#1A1916]' : 'text-[#A3A098] hover:text-[#6B6860]'}`}
              >
                Tahunan
                {isYearly && <span className="bg-green-100 text-green-700 text-[9px] px-2 py-0.5 rounded-full uppercase tracking-wider">Hemat 2 Bulan</span>}
                {!isYearly && <span className="bg-green-50 border border-green-100 text-green-600 text-[9px] px-2 py-0.5 rounded-full uppercase tracking-wider">Hemat 17%</span>}
              </button>
            </div>
          </>
        )}
      </div>

      <div className="flex flex-col gap-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {mappedPlans.filter(p => !['lifetime', 'enterprise'].includes(p.name)).map((p) => {
            const isActive = currentPlan.toLowerCase() === p.name.toLowerCase()
            const isPopular = p.name === 'pro' || p.name === 'premium'
            
            let displayPrice = p.price
            if (isYearly && p.price > 0) {
              displayPrice = p.price * 10
            }

            return (
              <div key={p.id} className="relative bg-white rounded-3xl p-1 shadow-sm border border-[#E8E6E1] transition-all hover:shadow-md flex flex-col h-full" style={isActive ? { borderColor: 'transparent' } : {}}>
                {isActive && (
                  <div className="absolute inset-0 rounded-3xl p-[2px] pointer-events-none" style={{ background: `linear-gradient(135deg, ${primaryColor}, #8B5CF6)`, opacity: 0.8 }} />
                )}
                
                <div className="relative bg-white rounded-[22px] p-8 z-10 flex flex-col h-full">
                  <div className="flex items-center justify-between mb-6">
                    <div className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0 border border-[#E8E6E1] bg-[#FAFAF9]">
                      <DuoIcon name={p.name === 'trial' ? 'User' : p.name === 'starter' ? 'Users' : 'Briefcase'} size={24} color={isActive ? primaryColor : '#8A7060'} />
                    </div>
                    {isPopular && !isActive && (
                      <span className="text-[9px] font-black uppercase tracking-widest text-[#C4622A] bg-[#FFF6F0] px-2 py-1 rounded-full border border-[#FFE4D1]">Populer</span>
                    )}
                    {isActive && (
                      <span className="text-[9px] font-black uppercase tracking-widest px-2 py-1 rounded-full border" style={{ backgroundColor: `${primaryColor}10`, color: primaryColor, borderColor: `${primaryColor}20` }}>Aktif</span>
                    )}
                  </div>

                  <div className="mb-6">
                    <h3 className="text-xl font-black text-[#1A1916] capitalize tracking-tight mb-2">{p.display_name}</h3>
                    <p className="text-sm text-[#6B6860] font-medium leading-relaxed min-h-[40px]">
                      {p.name === 'trial' ? "Kasir dasar gratis selamanya." :
                       p.name === 'starter' ? "Manajemen stok & laporan UMKM." :
                       p.name === 'pro' ? "Multi-cabang & bisnis skala besar." :
                       p.description || "Solusi tepat bisnis Anda."}
                    </p>
                  </div>

                  <div className="mt-auto pt-6 border-t border-[#F5F4F1]">
                    <div className="flex items-baseline gap-1 mb-6">
                      <span className="text-xs font-bold text-[#6B6860]">Rp</span>
                      <span className="text-3xl font-black text-[#1A1916] tracking-tight">
                        {displayPrice === 0 ? '0' : Number(displayPrice).toLocaleString('id')}
                      </span>
                      <span className="text-xs font-bold text-[#A3A098] ml-1">/{isYearly ? 'tahun' : 'bulan'}</span>
                    </div>
                    
                    <button 
                      onClick={() => !isActive && handleUpgrade(p)}
                      disabled={isActive || loadingPlan === p.id}
                      className={`px-6 py-3.5 rounded-xl text-center text-sm font-bold transition-all w-full flex items-center justify-center gap-2 ${
                        isActive 
                          ? 'bg-[#F5F4F1] border border-[#E8E6E1] text-[#A3A098] cursor-default' 
                          : 'bg-[#1A1916] text-white hover:opacity-90 active:scale-[0.98] shadow-sm hover:shadow-[#1A191620]'
                      }`}
                    >
                      {loadingPlan === p.id && <DuoIcon name="Loader2" size={16} className="animate-spin" />}
                      {isActive ? 'Paket Aktif' : 'Pilih Paket'}
                    </button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>

        {/* Akses Selamanya Full-Width Banner */}
        {mappedPlans.filter(p => ['lifetime', 'enterprise'].includes(p.name)).map((p) => (
          <div key={p.id} className={`relative rounded-3xl p-1 shadow-xl border transition-all overflow-hidden group ${isLifetime ? 'border-amber-500 ring-2 ring-amber-500/20' : 'border-[#D97706]/30'}`} style={{ background: isLifetime ? 'linear-gradient(135deg, #1A1916 0%, #2D1B08 100%)' : '#1A1916' }}>
            {isLifetime && (
              <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-br from-amber-500/5 to-transparent pointer-events-none" />
            )}
            <div className="absolute top-0 right-0 w-64 h-64 bg-[#D97706]/20 blur-[100px] opacity-20 -mr-32 -mt-32 transition-all group-hover:opacity-40" />
            
            <div className="relative rounded-[22px] p-8 lg:p-10 z-10">
              <div className="flex flex-col lg:flex-row lg:items-center gap-8 lg:justify-between">
                <div className="flex items-start lg:items-center gap-8 flex-1">
                  <div className="w-16 h-16 lg:w-20 lg:h-20 rounded-2xl flex items-center justify-center shrink-0 border border-[#D97706]/30 bg-[#252421] shadow-inner text-white">
                    <DuoIcon name="Crown" size={32} color="#FDE68A" />
                  </div>
                  <div>
                    <div className="flex items-center gap-3 mb-2 flex-wrap">
                      <h3 className="text-2xl font-black text-white capitalize tracking-tight">Akses Selamanya (Pionir)</h3>
                      <span className="text-[10px] font-black uppercase tracking-widest text-[#FDE68A] bg-[#B48404]/20 px-3 py-1 rounded-full border border-[#B48404]/30">
                        {isLifetime ? 'PAKET AKTIF' : 'Sekali Bayar'}
                      </span>
                    </div>
                    <p className="text-base text-[#A3A098] font-medium leading-relaxed max-w-2xl">
                      {isLifetime 
                        ? 'Terima kasih telah menjadi bagian dari pionir Maret! Anda memiliki akses penuh selamanya tanpa biaya tambahan.'
                        : 'Miliki akses penuh ke semua fitur Pro produktivitas Maret selamanya tanpa biaya berlangganan bulanan.'}
                    </p>
                  </div>
                </div>

                <div className="shrink-0 flex flex-col sm:flex-row lg:flex-col gap-4 items-start sm:items-center lg:items-end min-w-[220px]">
                  {!isLifetime && (
                    <div className="flex items-baseline gap-1 lg:justify-end text-white">
                       <span className="text-xs font-bold text-[#A3A098] mr-1">Rp</span>
                       <span className="text-3xl font-black tracking-tight">3.000.000</span>
                    </div>
                  )}
                  
                  <button 
                    onClick={() => !isLifetime && handleUpgrade(p)}
                    disabled={loadingPlan === p.id || isLifetime}
                    className={`px-8 py-4 rounded-xl text-center text-sm font-bold transition-all w-full lg:w-auto min-w-[200px] flex items-center justify-center gap-2 ${
                      isLifetime 
                        ? 'bg-amber-500/10 border border-amber-500/30 text-amber-400 cursor-default'
                        : 'bg-[#D97706] text-white hover:bg-[#F59E0B] active:scale-[0.98] shadow-lg shadow-amber-900/20'
                    }`}
                  >
                    {loadingPlan === p.id && <DuoIcon name="Loader2" size={16} className="animate-spin" />}
                    {isLifetime ? (
                      <>
                        <DuoIcon name="Check" size={16} />
                        Miliki Selamanya
                      </>
                    ) : 'Amankan Slot Sekarang'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>


      <div className="pt-8 mb-16">
        <div className="mb-6">
          <h3 className="text-lg font-black text-[#1A1916]">Bandingkan Fitur</h3>
          <p className="text-xs text-[#6B6860]">Lihat perbandingan lengkap fitur dari setiap paket langganan secara mendetail.</p>
        </div>
        
        <div className="bg-white rounded-3xl border border-[#E8E6E1] overflow-hidden shadow-sm overflow-x-auto">
          <table className="w-full text-left align-middle border-collapse min-w-[700px]">
            <thead>
              <tr className="border-b border-[#F5F4F1] bg-[#FAFAF9]">
                <th className="px-6 py-4 text-[13px] font-bold text-[#A3A098] uppercase tracking-widest w-1/3">Fitur Utama</th>
                {mappedPlans.filter(p => !['lifetime', 'enterprise'].includes(p.name)).map(p => (
                  <th key={p.id} className="px-6 py-4 text-[14px] font-black text-[#1A1916] text-center bg-[#F9F8F6]">
                    {p.display_name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F5F4F1]">
              {COMPARISON_FEATURES.map(feat => (
                <tr key={feat.key} className="hover:bg-[#FCFCFC] transition-colors border-b border-[#F5F4F1]">
                  <td className="px-6 py-3.5 text-[13px] font-bold text-[#1A1916]">{feat.label}</td>
                  {mappedPlans.filter(p => !['lifetime', 'enterprise'].includes(p.name)).map(p => {
                    const featData = p.items.find((i: any) => i.feature_key === feat.key)
                    const isUnlimited = featData?.limit_value && featData.limit_value >= 999999
                    
                    return (
                      <td key={p.id} className="px-6 py-3.5 text-center bg-[#F9F8F6]">
                        {!featData || !featData.enabled ? (
                          <div className="flex justify-center -ml-1">
                            <div className="w-5 h-[2px] bg-[#E8E6E1] rounded" />
                          </div>
                        ) : isUnlimited ? (
                          <span className="text-[10px] font-black uppercase tracking-widest text-[#065F46] bg-[#D1FAE5] px-4 py-1.5 rounded-full border border-[#A7F3D0] shadow-xs">
                            Unlimited
                          </span>
                        ) : featData.limit_value ? (
                          <span className="text-[11px] font-extrabold text-[#065F46] bg-[#D1FAE5] px-3 py-1 rounded-full border border-[#A7F3D0] whitespace-nowrap">
                            {featData.limit_value} Maks
                          </span>
                        ) : (
                          <div className="flex justify-center">
                            <div className="w-6 h-6 rounded-full bg-[#D1FAE5] flex items-center justify-center border border-[#A7F3D0] shadow-sm">
                              <DuoIcon name="Check" size={14} color="#059669" />
                            </div>
                          </div>
                        )}
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-white rounded-3xl border border-[#E8E6E1] overflow-hidden shadow-sm mt-10">
        <div className="px-6 py-5 border-b border-[#F5F4F1] flex items-center justify-between bg-[#FAFAF9]">
          <div>
            <h2 className="text-base font-bold text-[#1A1916] mb-0.5">Riwayat Tagihan</h2>
            <p className="text-xs text-[#A3A098]">Daftar transaksi dan invoice pembayaran</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-white border border-[#E8E6E1] flex items-center justify-center shadow-sm">
            <DuoIcon name="FileText" size={18} color="#A3A098" />
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="text-xs font-bold text-[#A3A098] uppercase tracking-widest border-b border-[#F5F4F1] bg-white">
                <th className="px-6 py-5">Periode Tagihan</th>
                <th className="px-6 py-5">Paket</th>
                <th className="px-6 py-5 text-right">Total Tagihan</th>
                <th className="px-6 py-5 text-center">Status</th>
                <th className="px-6 py-5 text-right">Tanggal Bayar</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F5F4F1]">
              {bills.length > 0 ? bills.map((bill: any) => (
                <tr key={bill.id} className="hover:bg-[#FAFAF9] transition-colors group">
                  <td className="px-6 py-5 text-sm font-bold text-[#1A1916]">
                    {formatDate(bill.period_start, 'MMMM yyyy')}
                  </td>
                  <td className="px-6 py-5 text-xs capitalize font-bold text-[#6B6860] flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full" style={{ backgroundColor: primaryColor }} />
                    {store.plan}
                  </td>
                  <td className="px-6 py-5 text-sm font-black text-right text-[#1A1916]">
                    Rp {(bill.amount || 0).toLocaleString('id')}
                  </td>
                  <td className="px-6 py-5 text-center">
                    <span className={`inline-flex items-center gap-1.5 text-[10px] px-3 py-1.5 rounded-full font-bold uppercase tracking-widest ${
                      bill.status === 'paid' 
                        ? 'bg-green-50 text-green-600 border border-green-100'
                        : bill.status === 'overdue'
                        ? 'bg-red-50 text-red-600 border border-red-100'  
                        : 'bg-orange-50 text-orange-600 border border-orange-100'
                    }`}>
                      {bill.status === 'paid' && <DuoIcon name="CheckCircle" size={10} color="currentColor" />}
                      {bill.status === 'paid' ? 'Disetujui' : bill.status === 'overdue' ? 'Overdue' : 'Pending'}
                    </span>
                  </td>
                  <td className="px-6 py-5 text-right text-xs font-medium text-[#A3A098]">
                    {bill.payment_date ? formatDate(bill.payment_date, 'dd MMM yyyy') : '—'}
                  </td>
                </tr>
              )) : (
                <tr>
                  <td colSpan={5} className="px-6 py-16 text-center bg-white">
                    <div className="mx-auto w-12 h-12 bg-[#F5F4F1] rounded-xl flex items-center justify-center mb-3">
                      <DuoIcon name="Inbox" size={20} color="#D1CEC7" />
                    </div>
                    <p className="text-sm font-bold text-[#1A1916] mb-1">Belum ada tagihan</p>
                    <p className="text-xs text-[#A3A098]">Riwayat transaksi langganan Anda akan muncul di sini.</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  )
}
