'use client'
import { useState, useCallback, useEffect, Suspense } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import type { Store, PaymentMethod, NotificationSettings, ShippingMethod, Category, Discount, Customer, Banner } from '@/types'
import PrinterSection from './sections/PrinterSection'
import NotificationSection from './sections/NotificationSection'
import SupportSection from './sections/SupportSection'
import BillingSection from './sections/BillingSection'
import BranchSection from './sections/BranchSection'
import StaffSection from './sections/StaffSection'
import Link from 'next/link'
import DuoIcon from '@/components/ui/DuoIcon'
import ProFeatureLock from '@/components/ui/ProFeatureLock'
import { toast } from '@/components/ui/Toast'
import { ArrowLeft, ChevronRight, LogOut } from 'lucide-react'

export type ToastFn = (msg: string, type?: 'success' | 'error') => void

type Tab = 'billing' | 'printer' | 'notifikasi' | 'cabang' | 'staff' | 'bantuan'

interface Props {
  store: Store
  paymentMethods: PaymentMethod[]
  notificationSettings: NotificationSettings | null
  shippingMethods: ShippingMethod[]
  categories: Category[]
  discounts: Discount[]
  customers: Customer[]
  banners: Banner[]
  billingData: any
}

const TABS = [
  { key: 'billing',    label: 'Billing',          icon: 'CreditCard' },
  { key: 'printer',    label: 'Printer',          icon: 'Printer' },
  { key: 'notifikasi', label: 'Notification',     icon: 'Bell' },
  { key: 'cabang',     label: 'Cabang & Lokasi',  icon: 'MapPin', proRequired: true },
  { key: 'staff',      label: 'Staff & Akses',    icon: 'Users', proRequired: true },
  { key: 'bantuan',    label: 'Bantuan & Feedback', icon: 'MessageCircle' },
]

function SettingsContent({ store: initialStore, notificationSettings, billingData }: Props) {
  const [store, setStore] = useState(initialStore)
  const [activeTab, setActiveTab] = useState<Tab | string>('billing')
  
  const searchParams = useSearchParams()
  const router = useRouter()
  const color = store.primary_color || '#3D1F0D'
  
  const isPro = ['pro', 'premium', 'lifetime'].includes(store.plan || '')

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' })
    router.push('/login')
  }

  useEffect(() => {
    const tabStr = searchParams.get('tab') || ''
    if (!tabStr) {
      setActiveTab('billing')
      return
    }

    const tabMapping: Record<string, string> = {
      'billing':     'billing',
      'printer':     'printer',
      'notifikasi':  'notifikasi',
      'notification':'notifikasi',
      'cabang':      'cabang',
      'branch':      'cabang',
      'staff':       'staff',
      'user':        'staff',
      'bantuan':     'bantuan',
      'support':     'bantuan',
    }

    const mapped = tabMapping[tabStr]
    if (mapped) {
      setActiveTab(mapped)
      setTimeout(() => {
        window.scrollTo({ top: 0, behavior: 'smooth' })
      }, 50)
    }
  }, [searchParams])

  const toastFn = useCallback<ToastFn>((msg, type = 'success') => {
    if (type === 'error') toast.error(msg)
    else toast.success(msg)
  }, [])

  const sectionProps = { store, toast: toastFn, onStoreUpdate: setStore }

  const tabInfo: Record<string, { title: string; desc: string }> = {
    billing:    { title: 'Billing & Langganan', desc: 'Kelola paket, kuota, dan riwayat pembayaran Anda' },
    notifikasi: { title: 'Notifikasi',          desc: 'Pengaturan notifikasi pesanan dan stok' },
    printer:    { title: 'Pengaturan Printer',  desc: 'Sesuaikan output struk dengan printer thermal kamu' },
    cabang:     { title: 'Cabang & Lokasi',     desc: 'Kelola operasional di berbagai lokasi toko kamu' },
    staff:      { title: 'Staff & Akses',       desc: 'Kelola hak akses dan penugasan tim per cabang' },
    bantuan:    { title: 'Bantuan & Feedback',  desc: 'Kirim masukan, permintaan fitur, atau laporan masalah' },
  }

  const isMobileRoot = !searchParams.get('tab')

  // Mobile Directory / Hub
  if (isMobileRoot) {
    return (
      <div className="md:hidden pb-10 px-4 pt-4">
        <h1 className="text-2xl font-display font-bold mb-1">Pengaturan</h1>
        <p className="text-sm text-[#6B6860] mb-6">Kelola fitur dan operasional toko kamu</p>

        <div className="grid gap-3">
          {[
            { label: 'Toko Online', desc: 'Preview, Profile, Tampilan', icon: 'Globe', color: '#7C3AED', href: '/store?tab=preview' },
            { label: 'Analytics', desc: 'Laporan & Statistik', icon: 'BarChart2', color: '#0EA5E9', href: '/analytics' },
          ].map((item, i) => (
            <Link key={i} href={item.href} className="flex items-center gap-4 p-4 bg-white rounded-2xl border border-[#EEEDE9] shadow-sm active:scale-[0.98] transition-all no-underline">
              <div className="w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: item.color + '10' }}>
                <DuoIcon name={item.icon as any} size={24} color={item.color} />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-bold text-[#1A1916] m-0">{item.label}</p>
                <p className="text-xs text-gray-400 m-0 truncate">{item.desc}</p>
              </div>
              <ChevronRight size={18} className="text-gray-300" />
            </Link>
          ))}
        </div>

        <div className="mt-8">
          <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-3">System Settings</p>
          <div className="grid grid-cols-2 gap-3">
            {TABS.map((t, i) => (
              <Link key={i} href={`/settings?tab=${t.key}`} className="flex flex-col gap-3 p-4 bg-white rounded-2xl border border-[#EEEDE9] shadow-sm no-underline active:scale-[0.95] transition-all">
                <div className="flex items-start justify-between">
                  <DuoIcon name={t.icon as any} size={18} color="#A3A098" />
                  {t.proRequired && !isPro && <DuoIcon name="Lock" size={12} color="#D1CEC7" />}
                </div>
                <span className="text-xs font-bold text-[#111]">{t.label}</span>
              </Link>
            ))}
          </div>
        </div>

        {/* Logout Section */}
        <div className="mt-8 flex justify-center">
          <button 
            onClick={handleLogout}
            className="flex items-center gap-2.5 px-6 py-2.5 bg-white rounded-full border border-red-100 text-red-500 font-semibold text-sm active:scale-[0.95] transition-all cursor-pointer shadow-sm hover:bg-red-50"
          >
            <LogOut size={16} />
            <span>Sign out / Logout</span>
          </button>
        </div>
        <p className="text-center text-[10px] text-gray-400 mt-6 uppercase tracking-widest px-4">Version 1.0.4 • Maret.in POS</p>
      </div>
    )
  }

  const currentInfo = tabInfo[activeTab] || tabInfo['billing']

  return (
    <div className="fade-in w-full flex flex-col items-center">
      <div className="w-full px-4 md:px-0 transition-all duration-300" style={{ maxWidth: 840 }}>
        
        {/* Back button (Mobile only) */}
        <div className="flex items-center gap-2 mb-4 md:hidden">
          <button onClick={() => router.push('/settings')} className="p-1 hover:bg-gray-100 rounded-lg border-none bg-transparent cursor-pointer text-gray-400">
            <ArrowLeft size={20} />
          </button>
          <span className="text-sm font-bold text-gray-900">Kembali</span>
        </div>

        {/* Header Section */}
        <div className="flex items-start justify-between mb-6 flex-wrap gap-4 pt-4 md:pt-8">
          <div>
            <h1 className="text-2xl font-display font-bold mb-1">{currentInfo.title}</h1>
            <p className="text-sm text-[#6B6860]">{currentInfo.desc}</p>
          </div>
          {activeTab === 'billing' && (
             <div className="flex items-center gap-2 px-3 py-1.5 rounded-full border border-[#E8E6E1] bg-white shadow-sm">
              <div className="w-1.5 h-1.5 rounded-full animate-pulse bg-green-500" />
              <span className="text-[10px] font-bold uppercase tracking-widest text-[#6B6860]">System Active</span>
            </div>
          )}
        </div>

        {/* Horizontal Navigation Bar */}
        <div className="relative mb-8">
          <div className="overflow-x-auto scrollbar-hide border-b border-[#E8E6E1]" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
            <style>{`
              .scrollbar-hide::-webkit-scrollbar { display: none; }
            `}</style>
            <div className="flex gap-1 min-w-max whitespace-nowrap">
              {TABS.map(t => (
                <Link key={t.key} href={`/settings?tab=${t.key}`} scroll={false}
                  className="px-4 py-3 text-sm font-semibold border-b-2 transition-colors flex-shrink-0 flex items-center gap-2"
                  style={{
                    borderColor: activeTab === t.key ? color : 'transparent',
                    color: activeTab === t.key ? color : '#6B6860',
                    marginBottom: -1
                  }}>
                  {t.label}
                  {t.proRequired && !isPro && <DuoIcon name="Lock" size={12} color={activeTab === t.key ? color : '#D1CEC7'} />}
                </Link>
              ))}
            </div>
          </div>
        </div>

        {/* Content Section */}
        <div className="pb-20">
          {activeTab === 'billing'    && <BillingSection     store={store} billingData={billingData} />}
          {activeTab === 'printer'    && <PrinterSection     {...sectionProps} notificationSettings={notificationSettings} />}
          {activeTab === 'notifikasi' && <NotificationSection {...sectionProps} notificationSettings={notificationSettings} />}
          
          {(activeTab === 'cabang' || activeTab === 'staff') && !isPro ? (
            <ProFeatureLock tabName={tabInfo[activeTab]?.title} color={color} />
          ) : (
            <>
              {activeTab === 'cabang' && <BranchSection {...sectionProps} />}
              {activeTab === 'staff' && <StaffSection {...sectionProps} />}
            </>
          )}

          {activeTab === 'bantuan'    && <SupportSection      {...sectionProps} />}
        </div>
      </div>
    </div>
  )
}

export default function SettingsLayout(props: Props) {
  return (
    <Suspense fallback={<div className="p-8 text-center text-sm text-[#A3A098]">Memuat pengaturan...</div>}>
      <SettingsContent {...props} />
    </Suspense>
  )
}
