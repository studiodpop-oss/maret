'use client'
import { getStoreUrl, getStoreLabel, STORE_URL_MODE } from '@/lib/constants'
import { useState, useCallback, useEffect, useRef } from 'react'
import { useSearchParams } from 'next/navigation'
import type { Store } from '@/types'
import ProfileSection from '@/components/settings/sections/ProfileSection'
import AppearanceSection from '@/components/settings/sections/AppearanceSection'
import BannerSection from '@/components/settings/sections/BannerSection'
import ShippingSection from '@/components/settings/sections/ShippingSection'
import PaymentSection from '@/components/settings/sections/PaymentSection'
import DiscountSection from '@/components/settings/sections/DiscountSection'
import TaxSection from '@/components/settings/sections/TaxSection'
import Link from 'next/link'
import CopyURLButton from '@/components/ui/CopyURLButton'
import { toast as globalToast } from '@/components/ui/Toast'
import DuoIcon from '@/components/ui/DuoIcon'

type ToastFn = (msg: string, type?: 'success' | 'error') => void

interface Props {
  initialStore: Store
  initialProducts: any[]
  initialBanners: any[]
  initialShippingMethods: any[]
  initialPaymentMethods: any[]
  initialDiscounts: any[]
}

export default function StoreClient({ 
  initialStore, 
  initialProducts, 
  initialBanners, 
  initialShippingMethods,
  initialPaymentMethods,
  initialDiscounts
}: Props) {
  const [store, setStore] = useState(initialStore)

  const searchParams = useSearchParams()
  const tab = searchParams.get('tab') || 'preview'
  
  const color = store.primary_color || '#3D1F0D'
  // Calculate contrast
  const hex = color.replace('#', '')
  const r = parseInt(hex.substr(0, 2), 16)
  const g = parseInt(hex.substr(2, 2), 16)
  const b = parseInt(hex.substr(4, 2), 16)
  const yiq = ((r * 299) + (g * 587) + (b * 114)) / 1000
  const onColor = (yiq >= 128) ? '#1A1916' : '#FFFFFF'

  // Path mode (default): /store-preview/<subdomain>; subdomain mode: https://<subdomain>.<APP_DOMAIN>
  const storeUrl = STORE_URL_MODE === 'subdomain' ? getStoreUrl(store.subdomain) : `/store-preview/${store.subdomain}`

  const toast = useCallback<ToastFn>((msg, type = 'success') => {
    if (type === 'error') {
      globalToast.error('Gagal', msg)
    } else {
      globalToast.success(msg)
    }
  }, [])

  const handleStoreUpdate = (s: Store) => setStore(s)

  const tabs = [
    { key: 'preview', label: 'Preview' },
    { key: 'profile', label: 'Profile' },
    { key: 'tampilan', label: 'Tampilan' },
    { key: 'banner', label: 'Banner' },
    { key: 'pengiriman', label: 'Pengiriman' },
    { key: 'pembayaran', label: 'Pembayaran' },
    { key: 'voucher', label: 'Diskon & Voucher' },
    { key: 'pajak', label: 'Pajak' },
  ]

  return (
    <div className="fade-in w-full flex flex-col items-center">
      <div style={{ width: '100%', maxWidth: 840 }}>
        <div className="flex items-start justify-between mb-6 flex-wrap gap-4">
          <div>
            <h1 className="text-2xl font-display font-bold mb-1">Toko Online</h1>
            <div className="flex items-center gap-2">
              <p className="text-sm text-[#6B6860]">Kelola tampilan tokomu</p>
              <span className="badge badge-success text-[10px]">LIVE</span>
            </div>
          </div>
          <Link href={storeUrl} target="_blank"
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-sm transition-opacity hover:opacity-90 shadow-sm"
            style={{ background: color, color: onColor }}>
            Buka Toko Online <DuoIcon name="ExternalLink" size={14} color={onColor} />
          </Link>
        </div>

        <div className="relative mb-6">
          <div className="overflow-x-auto scrollbar-hide border-b border-[#E8E6E1]" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
            <style>{`
              .scrollbar-hide::-webkit-scrollbar { display: none; }
            `}</style>
            <div className="flex gap-1 min-w-max whitespace-nowrap">
              {tabs.map(t => (
                <Link key={t.key} href={`/store?tab=${t.key}`} scroll={false}
                  className="px-4 py-3 text-sm font-semibold border-b-2 transition-colors flex-shrink-0"
                  style={{
                    borderColor: tab === t.key ? color : 'transparent',
                    color: tab === t.key ? color : '#6B6860',
                    marginBottom: -1
                  }}>
                  {t.label}
                </Link>
              ))}
            </div>
          </div>
        </div>

        <div>
        {tab === 'profile' && <ProfileSection store={store} toast={toast} onStoreUpdate={handleStoreUpdate} />}
        {tab === 'tampilan' && <AppearanceSection store={store} toast={toast} onStoreUpdate={handleStoreUpdate} />}
        {tab === 'banner' && <BannerSection store={store} toast={toast} banners={initialBanners} />}
        {tab === 'pengiriman' && <ShippingSection store={store} toast={toast} shippingMethods={initialShippingMethods} />}
        {tab === 'pembayaran' && <PaymentSection store={store} toast={toast} paymentMethods={initialPaymentMethods} />}
        {tab === 'voucher' && <DiscountSection store={store} toast={toast} discounts={initialDiscounts} />}
        {tab === 'pajak' && <TaxSection store={store} toast={toast} onStoreUpdate={handleStoreUpdate} />}

        {tab === 'preview' && (
          <>
            {/* URL display */}
            <div className="card p-4 mb-6 flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl flex-shrink-0 flex items-center justify-center" style={{ background: color + '15' }}>
                <DuoIcon name="Globe" size={18} color={color} />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs text-[#A3A098] font-semibold uppercase tracking-wide mb-0.5">URL Toko Kamu</p>
                <p className="font-bold text-sm truncate" style={{ color }}>{getStoreLabel(store.subdomain)}</p>
              </div>
              <CopyURLButton url={getStoreUrl(store.subdomain)} />
            </div>

            {/* Browser preview */}
            <div className="rounded-2xl overflow-hidden border border-[#E8E6E1] shadow-sm">
              <div className="bg-[#F5F4F1] px-4 py-3 flex items-center gap-2.5 border-b border-[#E8E6E1]">
                <div className="flex gap-1.5 flex-shrink-0">
                  {['#FF5F57','#FFBB2C','#28C840'].map((c, i) => <div key={i} className="w-3 h-3 rounded-full" style={{ background: c }}/>)}
                </div>
                <div className="flex-1 bg-white rounded-lg px-3 py-1.5 text-xs text-[#A3A098] border border-[#E8E6E1] truncate flex items-center gap-1.5">
                  <DuoIcon name="Lock" size={10} color="#A3A098" /> {getStoreLabel(store.subdomain)}
                </div>
              </div>

              {/* Website mockup */}
              <div className="bg-[#F7F6F3]">
                {/* Navbar */}
                <div className="bg-white border-b border-[#EDECEA] px-4 md:px-6 py-3 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    {store.logo_url
                      ? <img src={store.logo_url} alt={store.name} className="w-7 h-7 rounded-lg object-cover"/>
                      : <div className="w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold flex-shrink-0" style={{ background: color, color: onColor }}>{store.name[0]}</div>
                    }
                    <span className="font-bold text-sm truncate max-w-[100px] md:max-w-none">{store.name}</span>
                  </div>
                  <div className="flex items-center gap-2 md:gap-3">
                    <span className="hidden md:inline text-xs text-[#6B6860]">Beranda</span>
                    <span className="hidden md:inline text-xs text-[#6B6860]">Katalog</span>
                    <span className="text-xs font-bold px-3 py-1.5 rounded-lg flex items-center justify-center" style={{ background: color, color: onColor }}>
                      <DuoIcon name="ShoppingCart" size={14} color={onColor} />
                    </span>
                  </div>
                </div>

                {/* Hero */}
                <div className="py-8 md:py-10 text-center px-4" style={{ background: color, color: onColor }}>
                  {store.logo_url && (
                    <img src={store.logo_url} alt={store.name} className="w-10 h-10 rounded-xl object-cover mx-auto mb-3"/>
                  )}
                  <h2 className="font-bold text-xl mb-1">{store.name}</h2>
                  <p className="text-sm mb-5 max-w-xs mx-auto" style={{ opacity: 0.8 }}>{store.description || 'Selamat berbelanja!'}</p>
                  <button className="px-5 py-2 rounded-xl font-bold text-sm transition-transform hover:scale-105 flex items-center gap-2 mx-auto" style={{ background: 'white', color: '#1A1916', boxShadow: '0 4px 12px rgba(0,0,0,0.15)' }}>
                    Lihat Katalog <DuoIcon name="ArrowRight" size={14} color="#1A1916" />
                  </button>
                </div>

                {/* Products */}
                <div className="px-4 md:px-6 py-6">
                  <p className="font-bold text-sm mb-4">Produk Pilihan</p>
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                    {(initialProducts || []).slice(0, 4).map(p => (
                      <div key={p.id} className="bg-white rounded-2xl overflow-hidden shadow-sm">
                        <div className="h-24 flex items-center justify-center" style={{ background: color + '12' }}>
                          {p.image_url
                            ? <img src={p.image_url} alt={p.name} className="h-full w-full object-cover"/>
                            : <DuoIcon name="Package" size={24} color={color} />
                          }
                        </div>
                        <div className="p-2.5">
                          <p className="font-semibold text-xs mb-1 truncate">{p.name}</p>
                          <p className="font-bold text-xs" style={{ color }}>{new Intl.NumberFormat('id-ID',{style:'currency',currency:'IDR',maximumFractionDigits:0}).format(p.price)}</p>
                        </div>
                      </div>
                    ))}
                    {(!initialProducts || initialProducts.length === 0) && (
                      <div className="col-span-2 lg:col-span-4 p-4 text-center text-sm text-[#A3A098] bg-white rounded-2xl border border-dashed border-[#E8E6E1]">
                        Belum ada produk untuk ditampilkan.
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </>
        )}
        </div>
      </div>
    </div>
  )
}
