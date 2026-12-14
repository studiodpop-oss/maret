'use client'
import { useState, useEffect, useMemo, useRef } from 'react'
import { useSearchParams } from 'next/navigation'
import { APP_DOMAIN, getOrderUrl } from '@/lib/constants'
import type { Store, Product, PaymentMethod, ShippingMethod, Discount, Order } from '@/types'
import { fmt, contrastColor } from '@/lib/utils'
import { toast } from '@/components/ui/Toast'
import DuoIcon from '@/components/ui/DuoIcon'
import LocationDetector from '@/components/store/LocationDetector'

declare global {
  interface Window {
    snap: {
      pay: (token: string, options: {
        onSuccess?: (result: any) => void
        onPending?: (result: any) => void
        onError?: (result: any) => void
        onClose?: () => void
      }) => void
    }
  }
}

interface CartItem extends Product { qty: number }
type View = 'home' | 'detail' | 'cart' | 'confirm' | 'payment'

interface ShippingOption { courier: string; service: string; description: string; cost: number; etd: string }

interface SuccessData {
  orderId: string
  total: number
  paymentLabel: string
  paymentInstructions: string | null
}

// ─── Helpers ──────────────────────────────────────────────────────────────────
function getPriceColor(hex: string): string {
  const h = hex.replace('#', '')
  if (h.length !== 6) return hex
  const r = parseInt(h.slice(0, 2), 16)
  const g = parseInt(h.slice(2, 4), 16)
  const b = parseInt(h.slice(4, 6), 16)
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255
  return lum > 0.85 ? '#374151' : hex
}

function Ic({ d, size = 18, sw = 2, color }: { d: string; size?: number; sw?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke={color || "currentColor"} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round">
      <path d={d} />
    </svg>
  )
}

const FONT_URLS: Record<string, string> = {
  'Plus Jakarta Sans': 'Plus+Jakarta+Sans:wght@400;600;700;800',
  'Poppins': 'Poppins:wght@400;600;700;800',
  'Nunito': 'Nunito:wght@400;600;700;800',
  'Inter': 'Inter:wght@400;600;700;800',
}


interface Option { label: string; value: string }

function getShippingLabel(method: ShippingMethod): string {
  if (method.type === 'free') return 'Gratis'
  if (method.type === 'pickup') return 'Gratis'
  if (method.type === 'flat' && method.flat_rate === 0) return 'Gratis'
  if (method.type === 'flat' && method.flat_rate > 0) {
    return `Rp ${method.flat_rate.toLocaleString('id-ID')}`
  }
  if (method.type === 'custom') return 'Hubungi penjual'
  return 'Hubungi penjual'
}

// Analytics Tracker Helper
async function logStoreEvent(storeId: string, eventType: string, data: { source?: string; path?: string; visitorId?: string; metadata?: any }) {
  try {
    await fetch('/api/public/traffic', {
      method: 'POST',
      body: JSON.stringify({
        store_id: storeId,
        event_type: eventType,
        visitor_id: data.visitorId || null,
        source: data.source || 'direct',
        path: data.path || '/',
        referrer: typeof document !== 'undefined' ? document.referrer : null,
        metadata: data.metadata || {}
      })
    })
  } catch (e) { console.error('Log fail:', e) }
}

export default function PublicStore({ store, products: raw }: { store: Store; products: Product[] }) {
  const color      = store.primary_color || '#3D1F0D'
  const onColor    = contrastColor(color)
  const priceColor = getPriceColor(color)
  const font       = store.font_family || 'Plus Jakarta Sans'
  const fs         = { fontFamily: `'${font}', sans-serif` }

  const searchParams = useSearchParams()
  const urlBranchId  = searchParams.get('br')
  const urlTable     = searchParams.get('table')

  const [view,            setView]           = useState<View>('home')
  const [products]                           = useState(() => raw.filter(p => p.is_active))
  const [cart,            setCart]           = useState<CartItem[]>([])
  const [selected,        setSelected]       = useState<Product | null>(null)
  const [catFilter,       setCatFilter]      = useState<string | null>(null)
  const [search,          setSearch]         = useState('')
  const [searchOpen,      setSearchOpen]     = useState(false)
  const [mobileMenuOpen,  setMobileMenuOpen] = useState(false)
  const [honeypot,        setHoneypot]       = useState('')
  const [lastSubmit,      setLastSubmit]     = useState(0)
  const [orderMode,       setOrderMode]      = useState<'shipping' | 'dine_in'>(urlTable ? 'dine_in' : 'shipping')
  const [form,            setForm]           = useState({ name: '', phone: '', email: '', address: '', city: '', province: '', postal_code: '', notes: '', table_number: '' })
  const [formErrors,      setFormErrors]     = useState<Record<string, string>>({})
  const [saving,          setSaving]         = useState(false)
  const [currentOrder,    setCurrentOrder]   = useState<any>(null)
  const [paymentMethods,  setPaymentMethods] = useState<PaymentMethod[]>([])
  const [shippingMethods, setShippingMethods]= useState<ShippingMethod[]>([])

  const hasPickupOption = useMemo(() => 
    shippingMethods.some(m => m.type === 'pickup' || m.name.toLowerCase().includes('ambil'))
  , [shippingMethods])
  // Delivery needs a non-pickup shipping option (or RajaOngkir) and a non-cash payment method.
  const canDeliver = useMemo(() =>
    store.rajaongkir_enabled || shippingMethods.some(m => m.type !== 'pickup' && !m.name.toLowerCase().includes('ambil'))
  , [shippingMethods, store.rajaongkir_enabled])
  const hasDeliveryPayment = useMemo(() =>
    (store.active_payment_gateway === 'midtrans' && store.midtrans_enabled) ||
    paymentMethods.length === 0 || paymentMethods.some(m => m.type !== 'cash' && m.type !== 'cod')
  , [paymentMethods, store.active_payment_gateway, store.midtrans_enabled])
  
  // RajaOngkir States
  const [destCitySearch, setDestCitySearch] = useState('')
  const [destCitySuggestions, setDestCitySuggestions] = useState<any[]>([])
  const [selectedDestCity, setSelectedDestCity] = useState<{ id: string; name: string } | null>(null)
  const [roRates, setRoRates] = useState<any[]>([])
  const [loadingRates, setLoadingRates] = useState(false)
  const [destCityOpen, setDestCityOpen] = useState(false)
  const [selRoService, setSelRoService] = useState<any | null>(null)
  const [expandedCouriers, setExpandedCouriers] = useState<string[]>([])
  
  const [isLoaded, setIsLoaded] = useState(false)

  const [selPayment,      setSelPayment]     = useState<PaymentMethod | null>(null)
  const [selShipping,     setSelShipping]    = useState<ShippingMethod | null>(null)
  
  const [copiedAmount,    setCopiedAmount]   = useState(false)
  const [copiedAccount,   setCopiedAccount]  = useState(false)

  const [isMobile,        setIsMobile]       = useState(true) // default true untuk SSR
  const [banners,         setBanners]        = useState<any[]>([])
  const [currentBanner,   setCurrentBanner]  = useState(0)
  const [orderCount,      setOrderCount]     = useState(0)
  const [orderLimitLoading, setOrderLimitLoading] = useState(true)

  // --- TRAFFIC TRACKING ---
  const [visitorId, setVisitorId] = useState('')
  
  useEffect(() => {
    // 1. Get/Set Visitor ID
    let vid = localStorage.getItem(`pos_vid_${store.id}`)
    if (!vid) {
      vid = crypto.randomUUID()
      localStorage.setItem(`pos_vid_${store.id}`, vid)
    }
    setVisitorId(vid)

    // 2. Detect Source
    const utmSource = searchParams.get('utm_source')
    const refSource = document.referrer ? new URL(document.referrer).hostname : null
    let source = 'direct'
    if (utmSource) source = utmSource
    else if (refSource) {
      if (refSource.includes('facebook')) source = 'facebook'
      else if (refSource.includes('instagram')) source = 'instagram'
      else if (refSource.includes('google')) source = 'google'
      else if (refSource.includes('wa.me') || refSource.includes('whatsapp')) source = 'whatsapp'
      else source = refSource
    }

    // 3. Log initial view
    logStoreEvent(store.id, 'view', {
      source,
      visitorId: vid,
      path: window.location.pathname
    })
  }, [store.id, searchParams])

  // Component-scoped logger
  const logEvent = async (eventType: string, metadata: any = {}) => {
    const utmSource = searchParams.get('utm_source')
    const refSource = typeof document !== 'undefined' && document.referrer ? new URL(document.referrer).hostname : null
    let source = 'direct'
    if (utmSource) source = utmSource
    else if (refSource) {
      if (refSource.includes('facebook')) source = 'facebook'
      else if (refSource.includes('instagram')) source = 'instagram'
      else if (refSource.includes('google')) source = 'google'
      else if (refSource.includes('wa.me') || refSource.includes('whatsapp')) source = 'whatsapp'
      else source = refSource
    }

    logStoreEvent(store.id, eventType, {
      source,
      visitorId,
      path: window.location.pathname,
      metadata
    })
  }

  useEffect(() => {
    if (!store.midtrans_enabled) return

    const snapUrl = store.midtrans_mode === 'production'
      ? 'https://app.midtrans.com/snap/snap.js'
      : 'https://app.sandbox.midtrans.com/snap/snap.js'

    // Cek kalau sudah ada
    if (document.querySelector(`script[src="${snapUrl}"]`)) return

    const script = document.createElement('script')
    script.src = snapUrl
    script.setAttribute('data-client-key', store.midtrans_client_key || '')
    script.async = true
    document.head.appendChild(script)

    return () => {
      // Cleanup kalau component unmount
      const existing = document.querySelector(`script[src="${snapUrl}"]`)
      if (existing) document.head.removeChild(existing)
    }
  }, [store.midtrans_enabled, store.midtrans_mode, store.midtrans_client_key])

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 768)
    check()
    window.addEventListener('resize', check)
    
    // Load last submit from localStorage
    const saved = localStorage.getItem(`last_order_${store.id}`)
    if (saved) setLastSubmit(parseInt(saved))

    return () => window.removeEventListener('resize', check)
  }, [store.id])

  // --- PERSISTENCE: Load from LocalStorage ---
  useEffect(() => {
    try {
      const v = localStorage.getItem(`pos_view_${store.id}`)
      if (v) setView(v as View)

      const c = localStorage.getItem(`pos_cart_${store.id}`)
      if (c) setCart(JSON.parse(c))

      const f = localStorage.getItem(`pos_form_${store.id}`)
      if (f) setForm(JSON.parse(f))

      const m = localStorage.getItem(`pos_mode_${store.id}`)
      if (m && (m === 'shipping' || m === 'dine_in')) setOrderMode(m as any)

      const cit = localStorage.getItem(`pos_city_${store.id}`)
      if (cit) {
        const parsed = JSON.parse(cit)
        setSelectedDestCity(parsed)
        setDestCitySearch(parsed.name)
      }

      const p = localStorage.getItem(`pos_payment_${store.id}`)
      if (p) {
        const parsed = JSON.parse(p)
        setSelPayment(parsed)
      }

      const s = localStorage.getItem(`pos_shipping_${store.id}`)
      if (s) {
        const parsed = JSON.parse(s)
        setSelShipping(parsed)
      }

      const ro = localStorage.getItem(`pos_ro_service_${store.id}`)
      if (ro) {
        const parsed = JSON.parse(ro)
        setSelRoService(parsed)
      }
    } catch (e) { console.warn('Fail load persist', e) }
    setIsLoaded(true)
  }, [store.id])

  // --- PERSISTENCE: Save to LocalStorage ---
  useEffect(() => {
    if (!isLoaded) return
    localStorage.setItem(`pos_cart_${store.id}`, JSON.stringify(cart))
  }, [cart, isLoaded, store.id])

  useEffect(() => {
    if (!isLoaded) return
    localStorage.setItem(`pos_view_${store.id}`, view)
  }, [view, isLoaded, store.id])

  useEffect(() => {
    if (!isLoaded) return
    localStorage.setItem(`pos_form_${store.id}`, JSON.stringify(form))
  }, [form, isLoaded, store.id])

  useEffect(() => {
    if (!isLoaded) return
    localStorage.setItem(`pos_mode_${store.id}`, orderMode)
  }, [orderMode, isLoaded, store.id])

  useEffect(() => {
    if (!isLoaded) return
    if (selectedDestCity) {
      localStorage.setItem(`pos_city_${store.id}`, JSON.stringify(selectedDestCity))
    }
  }, [selectedDestCity, isLoaded, store.id])

  useEffect(() => {
    if (!isLoaded) return
    if (selPayment) localStorage.setItem(`pos_payment_${store.id}`, JSON.stringify(selPayment))
  }, [selPayment, isLoaded, store.id])

  useEffect(() => {
    if (!isLoaded) return
    if (selShipping) localStorage.setItem(`pos_shipping_${store.id}`, JSON.stringify(selShipping))
    else localStorage.removeItem(`pos_shipping_${store.id}`)
  }, [selShipping, isLoaded, store.id])

  useEffect(() => {
    if (!isLoaded) return
    if (selRoService) localStorage.setItem(`pos_ro_service_${store.id}`, JSON.stringify(selRoService))
    else localStorage.removeItem(`pos_ro_service_${store.id}`)
  }, [selRoService, isLoaded, store.id])

  // --- Enforcement: No Cash/COD for Shipping ---
  useEffect(() => {
    if (orderMode === 'shipping' && selPayment) {
      if (selPayment.type === 'cash' || selPayment.type === 'cod') {
        setSelPayment(null)
      }
    }
  }, [orderMode, selPayment])

  // --- Auto-detect Branch & Table from URL ---
  const [selectedBranchId, setSelectedBranchId] = useState<string | null>(null)
  const [branchInfo, setBranchInfo] = useState<any>(null)

  useEffect(() => {
    if (urlBranchId) {
      setSelectedBranchId(urlBranchId)
      // Fetch branch name to show to customer
      fetch(`/api/branches?id=${urlBranchId}`)
        .then(res => res.json())
        .then(data => {
          if (Array.isArray(data)) setBranchInfo(data[0])
          else if (data && !data.error) setBranchInfo(data)
        })
    }
    
    if (urlTable) {
      setOrderMode('dine_in')
      setForm(prev => ({ ...prev, table_number: urlTable }))
    }
  }, [urlBranchId, urlTable])

  // --- Auto-adjust shipping selection when tab changes ---
  useEffect(() => {
    if (orderMode === 'dine_in') {
      const pm = shippingMethods.find(m => m.type === 'pickup' || m.name.toLowerCase().includes('ambil'))
      if (pm) {
        setSelShipping(pm)
        setSelRoService(null)
      }
    } else if (orderMode === 'shipping') {
      // If was in pickup, clear it
      if (selShipping?.type === 'pickup') {
        setSelShipping(null)
      }
    }
  }, [orderMode, shippingMethods])

  // --- Force pickup if the store has not set up delivery yet ---
  // (once, after the store's methods are loaded; the customer can still switch tabs and sees why delivery is unavailable)
  const autoModeDone = useRef(false)
  useEffect(() => {
    if (autoModeDone.current || shippingMethods.length === 0) return
    autoModeDone.current = true
    if (hasPickupOption && orderMode === 'shipping' && !urlTable && (!canDeliver || !hasDeliveryPayment)) {
      setOrderMode('dine_in')
    }
  }, [hasPickupOption, canDeliver, hasDeliveryPayment, orderMode, shippingMethods.length, urlTable])

  // --- Force shipping if no pickup available ---
  useEffect(() => {
    if (!hasPickupOption && orderMode === 'dine_in' && !urlTable) {
      setOrderMode('shipping')
    }
  }, [hasPickupOption, urlTable])

  useEffect(() => {
    const fetchStoreData = async () => {
      const res = await fetch(`/api/public/store-data?store_id=${store.id}`)
      const data = await res.json()
      if (!res.ok) return

      setBanners(data.banners || [])
      setOrderCount(data.orderCount || 0)
      setPaymentMethods(data.paymentMethods || [])
      setShippingMethods(data.shippingMethods || [])
      
      if (data.paymentMethods?.length > 0 && !selPayment) {
        setSelPayment(data.paymentMethods[0])
      }
      if (data.shippingMethods?.length > 0 && !selShipping) {
        setSelShipping(data.shippingMethods[0])
      }
      
      setOrderLimitLoading(false)
    }
    fetchStoreData()
  }, [store.id])

  useEffect(() => {
    if (banners.length <= 1) return
    const timer = setInterval(() => setCurrentBanner(p => (p + 1) % banners.length), 4000)
    return () => clearInterval(timer)
  }, [banners.length])

  // Voucher states
  const [voucherCode, setVoucherCode] = useState('')
  const [voucherError, setVoucherError] = useState('')
  const [appliedDiscount, setAppliedDiscount] = useState<Discount | null>(null)
  const [applyingVoucher, setApplyingVoucher] = useState(false)

  async function handleApplyVoucher() {
    setApplyingVoucher(true)
    setVoucherError('')
    
    try {
      const res = await fetch(`/api/public/discounts?store_id=${store.id}&code=${voucherCode.trim()}`)
      const discount = await res.json()
      
      if (!res.ok) {
        setVoucherError('Kode voucher tidak valid atau sudah tidak aktif')
        setApplyingVoucher(false)
        return
      }
      
      // Cek expired
      if (discount.expires_at && new Date(discount.expires_at) < new Date()) {
        setVoucherError('Kode voucher sudah kadaluarsa')
        setApplyingVoucher(false)
        return
      }
      
      // Cek max uses
      if (discount.max_uses && discount.uses_count >= discount.max_uses) {
        setVoucherError('Kode voucher sudah mencapai batas penggunaan')
        setApplyingVoucher(false)
        return
      }
      
      // Cek min purchase
      const currentSubtotal = cart.reduce((s, i) => s + i.price * i.qty, 0)
      if (discount.min_purchase && currentSubtotal < discount.min_purchase) {
        setVoucherError(`Minimum pembelian ${fmt(discount.min_purchase)} untuk voucher ini`)
        setApplyingVoucher(false)
        return
      }
      
      setAppliedDiscount(discount)
    } catch (e) {
      setVoucherError('Terjadi kesalahan')
    } finally {
      setApplyingVoucher(false)
    }
  }

  // Hitung diskon
  function getDiscountAmount(subtotal: number): number {
    if (!appliedDiscount) return 0
    if (appliedDiscount.type === 'percent') {
      return Math.floor(subtotal * appliedDiscount.value / 100)
    }
    return appliedDiscount.value
  }

  // Load font
  useEffect(() => {
    const url = FONT_URLS[font]
    if (!url) return
    const id = `gf-${font.replace(/\\s+/g, '')}`
    if (document.getElementById(id)) return
    const link = Object.assign(document.createElement('link'), {
      id, rel: 'stylesheet',
      href: `https://fonts.googleapis.com/css2?family=${url}&display=swap`,
    })
    document.head.appendChild(link)
  }, [font])


  // RajaOngkir Search
  useEffect(() => {
    if (!destCitySearch || destCitySearch.length < 3) {
      setDestCitySuggestions([])
      return
    }
    // Optimization: Skip search if name already matches current selection
    if (selectedDestCity && destCitySearch === selectedDestCity.name) {
      return
    }
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/shipping/cities?search=${destCitySearch}`)
        const json = await res.json()
        setDestCitySuggestions(json || [])
        setDestCityOpen(true)
      } catch (e) {
        setDestCitySuggestions({ error: 'Limit exceeded' } as any)
      }
    }, 500)
    return () => clearTimeout(timer)
  }, [destCitySearch, selectedDestCity])

  // RajaOngkir Rates
  useEffect(() => {
    if (!selectedDestCity || !store.rajaongkir_enabled || !store.rajaongkir_origin_city_id) return
    const fetchRates = async () => {
      setLoadingRates(true)
      const weight = cart.reduce((s, i) => s + ((i as any).weight_gram || 500) * i.qty, 0)
      const couriers = store.rajaongkir_couriers || ['jne']
      
      const all: any[] = []
      const activeServices = store.rajaongkir_services || {}
      
      for (const c of couriers) {
        try {
          const res = await fetch('/api/shipping/cost', {
            method: 'POST',
            body: JSON.stringify({
              origin: store.rajaongkir_origin_city_id,
              destination: selectedDestCity.id,
              weight: weight,
              courier: c
            })
          })
          const services = await res.json()
          if (Array.isArray(services)) {
            services.forEach(s => {
              const courierCode = s.code.toLowerCase()
              const allowedServices = activeServices[courierCode]
              
              const filteredCosts = allowedServices && allowedServices.length > 0
                ? s.costs?.filter((cost: any) => allowedServices.includes(cost.service))
                : s.costs

              filteredCosts?.forEach((cost: any) => {
                all.push({
                  id: `ro-${s.code}-${cost.service}`,
                  courier: s.code.toUpperCase(),
                  name: `${s.code.toUpperCase()} ${cost.service}`,
                  description: cost.description,
                  price: cost.cost[0].value,
                  etd: cost.cost[0].etd,
                  source: 'rajaongkir'
                })
              })
            })
          }
        } catch (e) {}
      }
      setRoRates(all)
      setLoadingRates(false)
    }
    fetchRates()
  }, [selectedDestCity, store.rajaongkir_enabled, store.rajaongkir_origin_city_id, store.rajaongkir_couriers, cart])

  const cartQty   = cart.reduce((s, i) => s + i.qty, 0)
  const subtotal  = cart.reduce((s, i) => s + i.price * i.qty, 0)
  const discountAmount = getDiscountAmount(subtotal)
  const subtotalAfterDiscount = subtotal - discountAmount
  
  const shipping = orderMode === 'dine_in' ? 0 : (
    selRoService 
      ? (selRoService.price || 0)
      : (selShipping ? (selShipping.type === 'custom' ? 0 : (selShipping.flat_rate ?? 0)) : 0)
  )

  const taxAmount = store.tax_enabled 
    ? Math.floor(subtotalAfterDiscount * (store.tax_percent || 11) / 100)
    : 0
  const grandTotal = subtotalAfterDiscount + shipping + taxAmount
  const orderLimitReached = !orderLimitLoading && store.max_orders_per_month != null && orderCount >= store.max_orders_per_month

  const categories = useMemo(() =>
    [...new Set(products.map(p => p.category).filter(Boolean))] as string[]
  , [products])

  const catCounts = useMemo(() => {
    const m: Record<string, number> = {}
    products.forEach(p => { if (p.category) m[p.category] = (m[p.category] || 0) + 1 })
    return m
  }, [products])

  const visible = useMemo(() => products.filter(p => {
    if (catFilter && p.category !== catFilter) return false
    if (search && !p.name.toLowerCase().includes(search.toLowerCase())) return false
    return true
  }), [products, catFilter, search])

  function addCart(product: Product) {
    if (saving) return
    logEvent('add_to_cart', { product_id: product.id, product_name: product.name })
    setCart(c => c.find(x => x.id === product.id)
      ? c.map(x => x.id === product.id ? { ...x, qty: x.qty + 1 } : x)
      : [...c, { ...product, qty: 1 }])
  }

  function updateQty(id: string, d: number) {
    setCart(c => c.map(x => x.id === id ? { ...x, qty: x.qty + d } : x).filter(x => x.qty > 0))
  }

  function removeItem(id: string) {
    setCart(c => c.filter(x => x.id !== id))
  }

  function validateForm(): Record<string, string> {
    const errors: Record<string, string> = {}
    
    if (!form.name?.trim()) errors.name = 'Nama lengkap wajib diisi'
    if (!form.phone?.trim()) errors.phone = 'Nomor HP wajib diisi'
    else if (!/^(\+62|62|0)8[1-9][0-9]{6,10}$/.test(form.phone.replace(/\s/g,''))) {
      errors.phone = 'Format nomor HP tidak valid'
    }
    if (!form.email?.trim()) errors.email = 'Email wajib diisi'
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
      errors.email = 'Format email tidak valid'
    }
    if (orderMode === 'shipping') {
      if (!form.address?.trim()) errors.address = 'Alamat lengkap wajib diisi'
      if (!form.city?.trim()) errors.city = 'Kota/kabupaten wajib diisi'
      if (!form.province?.trim()) errors.province = 'Provinsi wajib diisi'
      if (!canDeliver) {
        errors.shipping = 'Toko belum mengatur pengiriman ke alamat. Pilih "Ambil Sendiri".'
      } else if (!selShipping && !selRoService) {
        errors.shipping = 'Pilih metode pengiriman'
      }
      if (!hasDeliveryPayment) {
        errors.payment = 'Toko belum menyediakan pembayaran non-tunai untuk pengiriman. Pilih "Ambil Sendiri".'
      }
    } else {
      // Table number comes from the dine-in QR; for pickup orders it is optional.
      if (urlTable && !form.table_number?.trim()) errors.table_number = 'Nomor meja wajib diisi'
    }

    const hasAutoGateway = store.active_payment_gateway === 'midtrans' && store.midtrans_enabled

    if (!hasAutoGateway && paymentMethods.length > 0 && !selPayment && !errors.payment) {
      errors.payment = 'Pilih metode pembayaran'
    }
    
    return errors
  }

  function proceedToConfirm() {
    if (orderLimitReached) {
      toast.error('Limit Tercapai', 'Batas pesanan bulan ini telah tercapai.')
      return
    }
    const errors = validateForm()
    if (Object.keys(errors).length > 0) {
      setFormErrors(errors)
      const firstError = Object.keys(errors)[0]
      document.getElementById(firstError)?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      return
    }
    setFormErrors({})
    setView('confirm')
  }

  async function handleSubmitOrder() {
    if (honeypot) {
      console.log('Bot detected via honeypot')
      return
    }

    const now = Date.now()
    const savedLast = localStorage.getItem(`last_order_${store.id}`)
    const lastTime = savedLast ? parseInt(savedLast) : lastSubmit
    
    if (now - lastTime < 60000) { // 60s cooldown
      const remaining = Math.ceil((60000 - (now - lastTime)) / 1000)
      toast.error('Gagal', `Tunggu ${remaining} detik lagi untuk memesan kembali.`)
      return
    }

    if (orderLimitReached) {
      toast.error('Gagal', 'Toko ini sedang mencapai batas pesanan bulanan. Silakan coba lagi nanti.')
      return
    }
    setSaving(true)
    let shouldResetSaving = true
    
    // Create detailed snapshot
    const paymentDetail = selPayment ? {
      type: selPayment.type,
      label: selPayment.label,
      account_name: selPayment.account_name,
      account_number: selPayment.account_number,
      qris_image_url: selPayment.qris_image_url,
      instructions: selPayment.instructions,
    } : null

    const fullAddress = [
      form.address,
      form.city,
      form.province,
      form.postal_code,
    ].filter(Boolean).join(', ')

    try {
      const res = await fetch('/api/public/checkout', {
        method: 'POST',
        body: JSON.stringify({
          order: {
            store_id: store.id,
            branch_id: selectedBranchId || null,
            order_token: crypto.randomUUID().replace(/-/g, ''),
            total: grandTotal,
            source: 'ONLINE',
            status: 'pending',
            customer_name: form.name,
            customer_phone: form.phone,
            customer_email: form.email.trim() || null,
            customer_address: orderMode === 'dine_in' ? (form.table_number?.trim() ? `Eat-in (Meja: ${form.table_number})` : 'Ambil di toko') : fullAddress,
            notes: form.notes.trim() || null,
            discount: discountAmount,
            discount_id: appliedDiscount?.id || null,
            discount_amount: discountAmount,
            payment_method: selPayment?.label || 'cash',
            payment_detail: paymentDetail,
            shipping_cost: orderMode === 'dine_in' ? 0 : shipping,
            shipping_method_id: orderMode === 'dine_in' ? null : (selShipping?.id || null),
            shipping_courier: selRoService ? selRoService.courier : (selShipping?.name || null),
            shipping_service: selRoService ? selRoService.name : null,
            is_dine_in: orderMode === 'dine_in',
            table_number: orderMode === 'dine_in' ? form.table_number : null,
          },
          items: cart.map(i => ({
            product_id: i.id,
            product_name: i.name,
            qty: i.qty,
            price: i.price,
          })),
          discount_id: appliedDiscount?.id || null,
          customer: {
            name: form.name,
            phone: form.phone,
            email: form.email || null,
            address: orderMode === 'dine_in' ? (form.table_number?.trim() ? `Eat-in (Meja: ${form.table_number})` : 'Ambil di toko') : [form.address, form.city, form.province].filter(Boolean).join(', '),
          }
        })
      })

      const order = await res.json()
      if (!res.ok) throw new Error(order.error || 'Gagal membuat pesanan')

      setLastSubmit(now)
      localStorage.setItem(`last_order_${store.id}`, now.toString())
      
      if (store.midtrans_enabled && (store as any).midtrans_configured) {
        try {
          // The server builds the Midtrans transaction from the stored order (server key never leaves the server).
          const res = await fetch('/api/payment/midtrans-snap', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ order_token: order.order_token }),
          })

          const midtransData = await res.json()

          if (midtransData.token) {
            if (typeof window !== 'undefined' && window.snap) {
              shouldResetSaving = false // Jangan mereset state loading kalau popup terbuka
              window.snap.pay(midtransData.token, {
                onSuccess: function(result: any) {
                  console.log('Midtrans success:', result)
                  window.location.href = getOrderUrl(store.subdomain, order.order_token)
                },
                onPending: function(result: any) {
                  console.log('Midtrans pending:', result)
                  window.location.href = getOrderUrl(store.subdomain, order.order_token)
                },
                onError: function(result: any) {
                  console.error('Midtrans error:', result)
                  toast.error('Gagal', 'Pembayaran gagal. Silakan coba lagi.')
                  setSaving(false)
                },
                onClose: function() {
                  console.log('Midtrans popup ditutup')
                  setSaving(false)
                }
              })
              return // Jangan lanjut ke screen payment
            } else {
              if (midtransData.redirect_url) {
                window.location.href = midtransData.redirect_url
                return
              }
            }
          }
        } catch (e) {
          console.error('Midtrans error, fallback to manual:', e)
        }
      }
      
      setCurrentOrder(order)
      // Clear persistence on success
      localStorage.removeItem(`pos_view_${store.id}`)
      localStorage.removeItem(`pos_cart_${store.id}`)
      localStorage.removeItem(`pos_form_${store.id}`)
      localStorage.removeItem(`pos_city_${store.id}`)
      
      setCart([])
      setView('payment')
    } catch (err: any) {
      console.error(err)
      toast.error('Gagal', err.message || 'Gagal membuat pesanan')
    } finally {
      if (shouldResetSaving) {
        setSaving(false)
      }
    }
  }

  function goHome() { setView('home'); setCatFilter(null); setSearch(''); setSearchOpen(false) }

  // ─── Navbar ────────────────────────────────────────────────────────────────

  const Navbar = () => (
    <nav style={{ background: '#fff', position: 'sticky', top: 0, zIndex: 50, borderBottom: '1px solid #EDECEA', boxShadow: '0 1px 4px rgba(0,0,0,0.04)' }}>
      <div className="ps-nav-inner">
        {/* Logo */}
        <button onClick={goHome}
          style={{ display: 'flex', alignItems: 'center', gap: 10, background: 'none', border: 'none', cursor: 'pointer', padding: 0, flexShrink: 0 }}>
          {store.logo_url
            ? <img src={store.logo_url} alt={store.name}
                style={{ width: 36, height: 36, borderRadius: 10, objectFit: 'cover', border: '1px solid #EDECEA' }} />
            : <div style={{ width: 36, height: 36, borderRadius: 10, background: color, display: 'flex', alignItems: 'center', justifyContent: 'center', color: onColor, fontWeight: 800, fontSize: 16, flexShrink: 0, ...fs }}>
                {store.name[0]}
              </div>
          }
          <span style={{ fontWeight: 800, fontSize: 15, color: '#1A1916', ...fs }}>{store.name}</span>
          {branchInfo && (
            <span style={{ fontSize: 12, color: color, fontWeight: 700, padding: '2px 8px', borderRadius: 6, background: `${color}15`, ...fs }}>
              {branchInfo.name}
            </span>
          )}
        </button>

        {/* Center nav & Right icons — HANYA desktop */}
        {!isMobile && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, flex: 1, justifySelf: 'center', maxWidth: 400, margin: '0 20px' }}>
            <div style={{ position: 'relative', width: '100%' }}>
              <div style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', display: 'flex' }}>
                <DuoIcon name="Search" size={14} color="#A3A098" />
              </div>
              <input value={search} onChange={e => setSearch(e.target.value)}
                placeholder="Cari produk..."
                style={{ width: '100%', height: 36, padding: '0 12px 0 32px', borderRadius: 10, border: '1.5px solid #EDECEA', fontSize: 13, outline: 'none', background: '#F9F8F6', ...fs }} />
            </div>
          </div>
        )}

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {!isMobile && (
            <button onClick={() => setView('cart')}
              style={{ width: 44, height: 44, borderRadius: 12, background: '#FAFAF9', border: '1px solid #EDECEA', cursor: 'pointer', color: '#1A1916', display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative', transition: 'all 0.15s' }}>
              <DuoIcon name="ShoppingCart" size={20} color="#1A1916" />
              {cartQty > 0 && (
                <span style={{ position: 'absolute', top: -4, right: -4, background: color, color: onColor, fontSize: 10, fontWeight: 800, padding: '2px 6px', borderRadius: 10, border: '2px solid #fff' }}>
                  {cartQty}
                </span>
              )}
            </button>
          )}

          {isMobile && (
            <button onClick={() => setMobileMenuOpen(o => !o)}
              style={{ width: 40, height: 40, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'none', border: 'none', cursor: 'pointer', color: '#1A1916' }}>
              <DuoIcon name={mobileMenuOpen ? "X" : "Menu"} size={22} color="#1A1916" />
            </button>
          )}
        </div>
      </div>

      {/* Mobile dropdown menu */}
      {mobileMenuOpen && (
        <div style={{ borderTop: '1px solid #EDECEA', background: '#fff', padding: '8px 24px 16px' }}>
          <button onClick={() => { goHome(); setMobileMenuOpen(false) }}
            style={{ display: 'block', width: '100%', padding: '10px 0', textAlign: 'left', background: 'none', border: 'none', cursor: 'pointer', fontSize: 15, fontWeight: 700, color: '#1A1916', ...fs }}>
            Beranda
          </button>
          <button onClick={() => { setView('home'); setCatFilter(null); setMobileMenuOpen(false); setTimeout(() => document.getElementById('product-grid')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100) }}
            style={{ display: 'block', width: '100%', padding: '10px 0', textAlign: 'left', background: 'none', border: 'none', cursor: 'pointer', fontSize: 15, fontWeight: 500, color: '#6B6860', ...fs }}>
            Katalog
          </button>
          <div style={{ marginTop: 8 }}>
            <input value={search} onChange={e => setSearch(e.target.value)}
              placeholder="Cari produk..."
              style={{ width: '100%', height: 40, padding: '0 12px', borderRadius: 8, border: '1.5px solid #DEDAD5', fontSize: 13, outline: 'none', ...fs }} />
          </div>
        </div>
      )}
    </nav>
  );

  // ─── Sidebar Kategori ──────────────────────────────────────────────────────
  const Sidebar = () => (
    <aside style={{ position: 'sticky', top: 80 }}>
      <div style={{ background: '#fff', borderRadius: 16, padding: '18px 16px', border: '1px solid #EDECEA' }}>
        <p style={{ fontSize: 13, fontWeight: 800, color: '#1A1916', marginBottom: 12, ...fs }}>Kategori</p>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          <button onClick={() => setCatFilter(null)}
            style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 12px', borderRadius: 10, border: 'none', cursor: 'pointer', background: catFilter === null ? color : 'transparent', color: catFilter === null ? onColor : '#6B6860', fontWeight: catFilter === null ? 700 : 500, fontSize: 13, ...fs, transition: 'all 0.15s' }}>
            <span>Semua</span>
            <span style={{ fontSize: 11, fontWeight: 700, background: catFilter === null ? 'rgba(255,255,255,0.25)' : '#F3F2EF', color: catFilter === null ? onColor : '#9CA3AF', padding: '1px 7px', borderRadius: 20 }}>{products.length}</span>
          </button>
          {categories.map(cat => (
            <button key={cat} onClick={() => setCatFilter(cat)}
              style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 12px', borderRadius: 10, border: 'none', cursor: 'pointer', background: catFilter === cat ? color : 'transparent', color: catFilter === cat ? onColor : '#6B6860', fontWeight: catFilter === cat ? 700 : 500, fontSize: 13, ...fs, transition: 'all 0.15s' }}>
              <span>{cat}</span>
              <span style={{ fontSize: 11, fontWeight: 700, background: catFilter === cat ? 'rgba(255,255,255,0.25)' : '#F3F2EF', color: catFilter === cat ? onColor : '#9CA3AF', padding: '1px 7px', borderRadius: 20 }}>{catCounts[cat] || 0}</span>
            </button>
          ))}
        </div>
      </div>
    </aside>
  );

  // ─── Mobile Category Chips ─────────────────────────────────────────────────
  const MobileCategoryChips = () => {
    if (categories.length === 0) return null
    return (
      <div className="ps-chip-scroll" style={{ marginBottom: 16 }}>
        <button onClick={() => setCatFilter(null)}
          style={{ flexShrink: 0, padding: '6px 14px', borderRadius: 20, fontSize: 12, fontWeight: 700, cursor: 'pointer', border: `1.5px solid ${catFilter === null ? color : '#E8E6E1'}`, background: catFilter === null ? color : '#fff', color: catFilter === null ? onColor : '#6B6860', ...fs }}>
          Semua ({products.length})
        </button>
        {categories.map(cat => (
          <button key={cat} onClick={() => setCatFilter(cat)}
            style={{ flexShrink: 0, padding: '6px 14px', borderRadius: 20, fontSize: 12, fontWeight: 700, cursor: 'pointer', border: `1.5px solid ${catFilter === cat ? color : '#E8E6E1'}`, background: catFilter === cat ? color : '#fff', color: catFilter === cat ? onColor : '#6B6860', ...fs }}>
            {cat} ({catCounts[cat] || 0})
          </button>
        ))}
      </div>
    )
  }

  // ─── Product Card ──────────────────────────────────────────────────────────
  function ProductCard({ p }: { p: Product }) {
    const inCart = cart.find(x => x.id === p.id)
    return (
      <div
        className="ps-card-hover"
        style={{ background: '#fff', borderRadius: 16, overflow: 'hidden', border: '1px solid #EDECEA', cursor: 'pointer', position: 'relative' }}
        onClick={() => { 
          logEvent('product_click', { product_id: p.id, product_name: p.name });
          setSelected(p); 
          setView('detail') 
        }}>
        {/* Image */}
        <div style={{ aspectRatio: '1/1', background: '#F3F2EF', position: 'relative', overflow: 'hidden' }}>
          {p.image_url
            ? <img src={p.image_url} alt={p.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            : <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <DuoIcon name="Package" size={40} color="#A3A098" strokeWidth={1} />
              </div>
          }
          {/* Category badge */}
          {p.category && (
            <span style={{ position: 'absolute', top: 8, right: 8, background: 'rgba(255,255,255,0.92)', color: '#374151', fontSize: 10, fontWeight: 700, padding: '3px 8px', borderRadius: 20, backdropFilter: 'blur(4px)', ...fs }}>
              {p.category}
            </span>
          )}
        </div>
        {/* Info */}
        <div style={{ padding: '12px 12px 14px' }}>
          <p style={{ fontSize: 13, fontWeight: 700, lineHeight: 1.4, marginBottom: 4, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden', color: '#1A1916', ...fs }}>{p.name}</p>
          <p style={{ fontSize: 15, fontWeight: 800, color: priceColor, marginBottom: 4, ...fs }}>{fmt(p.price)}</p>
          <p style={{ fontSize: 11, color: p.stock < 5 ? '#EF4444' : '#9CA3AF', marginBottom: 10, ...fs }}>
            {p.is_digital ? 'Produk Digital' : `Stok: ${p.stock}`}
          </p>
          {/* Buttons */}
          <div style={{ display: 'flex', gap: 6 }}>
            <button onClick={e => { e.stopPropagation(); addCart(p) }}
              style={{ flex: 1, height: 34, borderRadius: 8, background: 'transparent', border: `1.5px solid ${color}`, color: priceColor, fontSize: 12, fontWeight: 700, cursor: 'pointer', ...fs, transition: 'background 0.15s' }}
              onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.background = color + '12' }}
              onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.background = 'transparent' }}>
              {inCart ? `+ (${inCart.qty})` : 'Keranjang'}
            </button>
            <button onClick={e => { e.stopPropagation(); addCart(p); setView('cart') }}
              style={{ flex: 1, height: 34, borderRadius: 8, background: color, border: 'none', color: onColor, fontSize: 12, fontWeight: 700, cursor: 'pointer', ...fs }}>
              Beli
            </button>
          </div>
        </div>
      </div>
    )
  }

  // ─── Hero Slider ───────────────────────────────────────────────────────────
  function HeroSlider() {
    if (banners.length === 0) return null
    return (
      <div style={{
        position: 'relative', width: '100%',
        aspectRatio: isMobile ? '2/1' : '4/1',
        borderRadius: 16, overflow: 'hidden',
        marginBottom: 24, background: '#F5F4F1',
      }}>
        {banners.map((b, i) => (
          <div key={b.id || i}
            onClick={() => b.link_url && window.open(b.link_url, '_blank')}
            style={{ position: 'absolute', inset: 0, opacity: i === currentBanner ? 1 : 0, transition: 'opacity 0.5s ease', cursor: b.link_url ? 'pointer' : 'default' }}>
            <img src={b.image_url} alt={b.title || `Banner ${i}`} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            {(b.title || b.subtitle) && (
              <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to right, rgba(0,0,0,0.5) 0%, transparent 60%)', display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '0 32px' }}>
                {b.title && <h2 style={{ color: '#fff', fontSize: isMobile ? 18 : 28, fontWeight: 700, margin: '0 0 8px', textShadow: '0 2px 4px rgba(0,0,0,0.3)', ...fs }}>{b.title}</h2>}
                {b.subtitle && <p style={{ color: 'rgba(255,255,255,0.85)', fontSize: isMobile ? 12 : 15, margin: 0, ...fs }}>{b.subtitle}</p>}
              </div>
            )}
          </div>
        ))}
        {banners.length > 1 && (
          <div style={{ position: 'absolute', bottom: 12, left: '50%', transform: 'translateX(-50%)', display: 'flex', gap: 6 }}>
            {banners.map((_, i) => (
              <button key={i} onClick={() => setCurrentBanner(i)} style={{ width: i === currentBanner ? 20 : 6, height: 6, borderRadius: 3, background: i === currentBanner ? '#fff' : 'rgba(255,255,255,0.5)', border: 'none', cursor: 'pointer', padding: 0, transition: 'width 0.3s' }}></button>
            ))}
          </div>
        )}
        {!isMobile && banners.length > 1 && (
          <>
            <button onClick={() => setCurrentBanner(p => (p - 1 + banners.length) % banners.length)} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', width: 36, height: 36, borderRadius: '50%', background: 'rgba(255,255,255,0.8)', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <DuoIcon name="ChevronLeft" size={20} color="#1A1916" />
            </button>
            <button onClick={() => setCurrentBanner(p => (p + 1) % banners.length)} style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', width: 36, height: 36, borderRadius: '50%', background: 'rgba(255,255,255,0.8)', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <DuoIcon name="ChevronRight" size={20} color="#1A1916" />
            </button>
          </>
        )}
      </div>
    )
  }

  // ─── Footer ────────────────────────────────────────────────────────────────
  const Footer = () => (
    <footer style={{ background: '#1A1916', color: '#fff', marginTop: 'auto' }}>
      <div className="ps-inner" style={{ padding: '40px 24px 28px', display: 'flex', flexWrap: 'wrap', gap: 32, justifyContent: 'space-between', alignItems: 'flex-start' }}>
        {/* Brand */}
        <div style={{ flex: 1, minWidth: 200 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
            {store.logo_url
              ? <img src={store.logo_url} alt={store.name} style={{ width: 32, height: 32, borderRadius: 8, objectFit: 'cover' }} />
              : <div style={{ width: 32, height: 32, borderRadius: 8, background: color, display: 'flex', alignItems: 'center', justifyContent: 'center', color: onColor, fontWeight: 800, fontSize: 14, ...fs }}>{store.name[0]}</div>
            }
            <span style={{ fontWeight: 800, fontSize: 15, ...fs }}>{store.name}</span>
          </div>
          {store.description && (
            <p style={{ fontSize: 13, color: '#9CA3AF', lineHeight: 1.6, maxWidth: 280, ...fs }}>{store.description}</p>
          )}
        </div>
        {/* Contact */}
        <div>
          <p style={{ fontSize: 12, fontWeight: 700, color: '#6B7280', textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: 12, ...fs }}>Hubungi Kami</p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {store.whatsapp_number && (
              <a href={`https://wa.me/${store.whatsapp_number.replace(/\D/g, '')}`}
                target="_blank" rel="noopener noreferrer"
                style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#D1FAE5', textDecoration: 'none', fontSize: 13, fontWeight: 600, ...fs }}>
                <svg width={16} height={16} viewBox="0 0 24 24" fill="#25D366"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/><path d="M12 0C5.373 0 0 5.373 0 12c0 2.096.541 4.06 1.492 5.77L0 24l6.395-1.677A11.946 11.946 0 0012 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm0 21.818a9.808 9.808 0 01-5.056-1.4l-.362-.216-3.799.996.998-3.703-.235-.378A9.812 9.812 0 012.182 12C2.182 6.578 6.578 2.182 12 2.182S21.818 6.578 21.818 12 17.422 21.818 12 21.818z"/></svg>
                {store.whatsapp_number}
              </a>
            )}
            {store.instagram_url && (
              <a href={store.instagram_url.startsWith('http') ? store.instagram_url : `https://instagram.com/${store.instagram_url.replace('@', '')}`}
                target="_blank" rel="noopener noreferrer"
                style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#FDE68A', textDecoration: 'none', fontSize: 13, fontWeight: 600, ...fs }}>
                <svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="2" width="20" height="20" rx="5" ry="5"></rect><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"></path><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"></line></svg>
                {store.instagram_url.replace(/https?:\/\/(www\.)?instagram\.com\/?/, '').replace(/\/$/, '') || store.instagram_url}
              </a>
            )}
          </div>
        </div>
      </div>
      <div style={{ borderTop: '1px solid #2D2C29', padding: '14px 24px', textAlign: 'center' }}>
        <p style={{ fontSize: 11, color: '#6B7280', ...fs }}>© {new Date().getFullYear()} {store.name} | Powered by Maret</p>
      </div>
    </footer>
  );

  // ─── RENDER ────────────────────────────────────────────────────────────────
  return (
    <div className="ps-wrap" style={{ ...fs, paddingBottom: isMobile ? 80 : 0 }}>
      <Navbar />

      {/* ── HOME ── */}
      {view === 'home' && (
        <div className="ps-inner" style={{ paddingTop: 28, paddingBottom: 48, flex: 1, display: 'flex', flexDirection: 'column' }}>
          <div className="ps-home-layout" style={{ flex: 1 }}>
            {/* Sidebar — HANYA desktop */}
            {!isMobile && (
              <div className="ps-sidebar">
                <Sidebar />
              </div>
            )}

            {/* Main content */}
            <div id="product-grid" style={{ flex: 1, minWidth: 0 }}>
              <HeroSlider />
              
              {/* Chips — HANYA mobile */}
              {isMobile && <MobileCategoryChips />}

              {/* Section header */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <p style={{ fontWeight: 800, fontSize: 16, color: '#1A1916', ...fs }}>
                  {catFilter || 'Semua Produk'} <span style={{ fontWeight: 500, fontSize: 13, color: '#9CA3AF' }}>({visible.length})</span>
                </p>
                {catFilter && (
                  <button onClick={() => setCatFilter(null)} style={{ fontSize: 12, fontWeight: 600, color: priceColor, background: 'none', border: 'none', cursor: 'pointer', ...fs }}>
                    Lihat semua
                  </button>
                )}
              </div>

              {/* Grid */}
              {visible.length > 0
                ? <div className="ps-grid">{visible.map(p => <ProductCard key={p.id} p={p} />)}</div>
                : <div style={{ textAlign: 'center', padding: '60px 0', color: '#9CA3AF' }}>
                    <DuoIcon name="Search" size={40} color="#E8E6E1" />
                    <p style={{ marginTop: 12, fontSize: 14, ...fs }}>{products.length === 0 ? 'Belum ada produk' : 'Produk tidak ditemukan'}</p>
                  </div>
              }
            </div>
          </div>
        </div>
      )}

      {/* ── DETAIL ── */}
      {view === 'detail' && selected && (
        <div className="ps-inner" style={{ paddingTop: 24, paddingBottom: 48 }}>
          <button onClick={() => setView('home')}
            style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 24, background: 'none', border: 'none', cursor: 'pointer', color: priceColor, fontWeight: 700, fontSize: 13, ...fs }}>
            <DuoIcon name="ArrowLeft" size={15} color={priceColor} /> Kembali
          </button>
          <div className="ps-detail-layout">
            {/* Image */}
            <div style={{ borderRadius: 20, overflow: 'hidden', background: '#F3F2EF', aspectRatio: '1/1', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              {selected.image_url
                ? <img src={selected.image_url} alt={selected.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                : <DuoIcon name="Package" size={64} color="#A3A098" strokeWidth={1} />
              }
            </div>
            {/* Info */}
            <div style={{ paddingTop: 4 }}>
              {selected.category && (
                <span style={{ display: 'inline-block', background: color + '18', color: priceColor, fontSize: 11, fontWeight: 700, padding: '4px 12px', borderRadius: 20, marginBottom: 12, ...fs }}>
                  {selected.category}
                </span>
              )}
              <h1 style={{ fontSize: 26, fontWeight: 900, lineHeight: 1.2, marginBottom: 10, color: '#1A1916', ...fs }}>{selected.name}</h1>
              <p style={{ fontSize: 30, fontWeight: 900, color: priceColor, marginBottom: 12, ...fs }}>{fmt(selected.price)}</p>
              <p style={{ fontSize: 13, color: selected.stock < 5 ? '#EF4444' : '#6B7280', marginBottom: 16, ...fs }}>
                {selected.is_digital ? 'Produk Digital' : `Stok: ${selected.stock}`}
              </p>
              {selected.description && (
                <p style={{ fontSize: 14, color: '#6B6860', lineHeight: 1.75, marginBottom: 28, ...fs }}>{selected.description}</p>
              )}
              <div style={{ display: 'flex', gap: 12 }}>
                <button onClick={() => { addCart(selected); setView('cart') }}
                  style={{ flex: 2, height: 52, borderRadius: 14, background: color, color: onColor, border: 'none', fontSize: 15, fontWeight: 800, cursor: 'pointer', ...fs }}>
                  Beli Sekarang
                </button>
                <button onClick={() => addCart(selected)}
                  style={{ flex: 1, height: 52, borderRadius: 14, background: 'transparent', color: priceColor, border: `2px solid ${color}`, fontSize: 14, fontWeight: 700, cursor: 'pointer', ...fs }}>
                  + Keranjang
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Floating cart bar — mobile only, muncul kalau ada item di cart */}
      {isMobile && cart.length > 0 && (view === 'home' || view === 'detail') && (
        <div
          onClick={() => setView('cart')}
          style={{
            position: 'fixed',
            bottom: 65, // di atas bottom nav (60px) + gap
            left: 16, right: 16,
            background: color,
            color: onColor,
            borderRadius: 16,
            padding: '14px 20px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            cursor: 'pointer',
            zIndex: 999,
            boxShadow: '0 4px 20px rgba(0,0,0,0.2)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ width: 32, height: 32, borderRadius: 8, background: 'rgba(255,255,255,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <DuoIcon name="ShoppingCart" size={18} color="#fff" />
            </div>
            <span style={{ fontWeight: 600, fontSize: 14, ...fs }}>
              {cartQty} item
            </span>
          </div>
          <div style={{ textAlign: 'right' }}>
            <p style={{ margin: 0, fontSize: 12, opacity: 0.8, ...fs }}>Lihat Keranjang</p>
            <p style={{ margin: 0, fontWeight: 700, fontSize: 15, ...fs }}>
              {fmt(subtotalAfterDiscount)}
            </p>
          </div>
        </div>
      )}

      {/* ── CART ── */}
      {view === 'cart' && (
        <div className="ps-inner" style={{ paddingTop: 28, paddingBottom: 120 }}>
          <button onClick={goHome}
            style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 20, background: 'none', border: 'none', cursor: 'pointer', color: '#6B7280', fontWeight: 600, fontSize: 13, ...fs }}>
            <DuoIcon name="ArrowLeft" size={14} color="#6B7280" /> Lanjut Belanja
          </button>
          <p style={{ fontWeight: 800, fontSize: 24, marginBottom: 24, color: '#1A1916', ...fs }}>Checkout</p>

          {cart.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '80px 0', color: '#9CA3AF' }}>
              <DuoIcon name="ShoppingBag" size={52} color="#E8E6E1" strokeWidth={1} />
              <p style={{ marginTop: 16, fontSize: 16, fontWeight: 600, marginBottom: 6, ...fs }}>Keranjangmu kosong</p>
              <p style={{ fontSize: 13, marginBottom: 24, ...fs }}>Yuk pilih produk dulu!</p>
              <button onClick={goHome}
                style={{ padding: '12px 32px', borderRadius: 12, background: color, color: onColor, border: 'none', fontSize: 14, fontWeight: 700, cursor: 'pointer', ...fs }}>
                Lihat Produk
              </button>
            </div>
          ) : (
            <div className="ps-cart-layout">
              {/* KOLOM KIRI (Kiri 58% desktop) */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                

                {/* Info Lokasi (Dine-in via QR) */}
                {orderMode === 'dine_in' && urlTable && (
                  <div style={{ 
                    background: `${color}08`, 
                    border: `1.5px dashed ${color}40`, 
                    borderRadius: 16, 
                    padding: '16px 20px', 
                    marginBottom: 4,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 16,
                    ...fs
                  }}>
                    <div style={{ 
                      width: 48, height: 48, borderRadius: 12, 
                      background: color, display: 'flex', 
                      alignItems: 'center', justifyContent: 'center',
                      boxShadow: `0 4px 12px ${color}30`
                    }}>
                      <DuoIcon name="Utensils" size={24} color={onColor} />
                    </div>
                    <div>
                      <p style={{ fontSize: 11, fontWeight: 800, color: color, textTransform: 'uppercase', letterSpacing: 1, marginBottom: 2 }}>Pesanan Makan di Tempat</p>
                      <h4 style={{ fontSize: 16, fontWeight: 800, color: '#1A1916', margin: 0 }}>
                        {branchInfo?.name || 'Cabang'} — <span style={{ color: priceColor }}>{form.table_number}</span>
                      </h4>
                    </div>
                  </div>
                )}
                
                {/* 1. Daftar Pesanan */}
                <div className="ps-mobile-card" style={{ padding: 0, overflow: 'hidden' }}>
                  <div style={{ padding: '20px 20px 10px' }}>
                    <p style={{ fontWeight: 800, fontSize: 16, color: '#1A1916', ...fs }}>Pesanan Anda</p>
                  </div>
                  {cart.map((item, i) => (
                    <div key={item.id} style={{ display: 'flex', gap: 14, padding: '16px 20px', borderBottom: i < cart.length - 1 ? '1px solid #F3F2EF' : 'none' }}>
                      {/* Thumbnail Bento Image */}
                      <div style={{ width: 80, height: 80, borderRadius: 12, background: '#F3F2EF', overflow: 'hidden', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        {item.image_url
                          ? <img src={item.image_url} alt={item.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                          : <DuoIcon name="Package" size={28} color="#A3A098" strokeWidth={1} />
                        }
                      </div>
                      {/* Info & Harga */}
                      <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
                        {item.category && (
                          <span style={{ alignSelf: 'flex-start', background: color + '18', color: priceColor, fontSize: 10, fontWeight: 700, padding: '2px 8px', borderRadius: 12, marginBottom: 6, ...fs }}>
                            {item.category}
                          </span>
                        )}
                        <p style={{ fontSize: 14, fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', color: '#1A1916', lineHeight: 1.3, marginBottom: 'auto', ...fs }}>{item.name}</p>
                        
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 10 }}>
                           <p style={{ fontSize: 14, fontWeight: 800, color: '#1A1916', ...fs }}>{fmt(item.price * item.qty)}</p>
                           {/* Quantities */}
                           <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                             {item.qty === 1 ? (
                               <button onClick={() => removeItem(item.id)}
                                 style={{ width: 28, height: 28, borderRadius: 8, background: '#FEF2F2', color: '#EF4444', border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}>
                                 <DuoIcon name="Trash2" size={14} color="#EF4444" />
                               </button>
                             ) : (
                               <button onClick={() => updateQty(item.id, -1)}
                                 style={{ width: 28, height: 28, borderRadius: 8, background: '#F5F4F1', border: '1px solid #E8E6E1', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#1A1916' }}>
                                 <DuoIcon name="Minus" size={14} color="#1A1916" />
                               </button>
                             )}
                             <span style={{ width: 28, textAlign: 'center', fontWeight: 800, fontSize: 13, color: '#1A1916', ...fs }}>{item.qty}</span>
                             <button onClick={() => updateQty(item.id, +1)}
                               style={{ width: 28, height: 28, borderRadius: 8, background: color, border: 'none', color: onColor, fontSize: 16, fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>+</button>
                           </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* 2. Data Pemesan */}
                <div className="ps-mobile-card">
                  <p style={{ fontWeight: 800, fontSize: 16, marginBottom: 16, color: '#1A1916', ...fs }}>Informasi Pemesan</p>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    {([
                      { key: 'name',  label: 'Nama Lengkap *',      placeholder: 'Masukkan nama',   type: 'text' },
                      { key: 'phone', label: 'No. HP WhatsApp * (untuk struk digital)',  placeholder: '08xx-xxxx-xxxx', type: 'tel' },
                      { key: 'email', label: 'Email *',             placeholder: 'untuk konfirmasi pesanan', type: 'email' },
                    ] as { key: 'name' | 'phone' | 'email'; label: string; placeholder: string; type: string }[]).map(f => (
                      <div key={f.key}>
                        <label style={{ fontSize: 12, fontWeight: 700, color: '#6B6860', display: 'block', marginBottom: 6, ...fs }}>{f.label}</label>
                        <input id={f.key} type={f.type} placeholder={f.placeholder} value={form[f.key]}
                          onChange={e => { setForm(p => ({ ...p, [f.key]: e.target.value })); setFormErrors(p => ({ ...p, [f.key]: '' })) }}
                          style={{ width: '100%', height: 44, padding: '0 14px', borderRadius: 12, border: `1.5px solid ${formErrors[f.key] ? '#DC2626' : '#E8E6E1'}`, fontSize: 14, outline: 'none', fontFamily: 'inherit', transition: 'border-color 0.2s' }} />
                        {formErrors[f.key] && <p style={{ fontSize: 12, color: '#DC2626', marginTop: 4, display: 'flex', alignItems: 'center', gap: 4, ...fs }}><DuoIcon name="AlertCircle" size={12} color="#DC2626" /> {formErrors[f.key]}</p>}
                      </div>
                    ))}
                    
                    {/* Honeypot Field — Bots will fill this, humans won't see it */}
                    <div style={{ position: 'absolute', opacity: 0, zIndex: -1, pointerEvents: 'none', height: 0, width: 0, overflow: 'hidden' }}>
                      <label htmlFor="website">Website (Leave blank)</label>
                      <input id="website" type="text" value={honeypot} onChange={e => setHoneypot(e.target.value)} tabIndex={-1} />
                    </div>

                    <div>
                      <label style={{ fontSize: 12, fontWeight: 700, color: '#6B6860', display: 'block', marginBottom: 6, ...fs }}>Catatan (opsional)</label>
                      <input value={form.notes} onChange={e => setForm(p => ({ ...p, notes: e.target.value }))}
                        placeholder="Catatan tambahan untuk pesanan ini..."
                        style={{ width: '100%', height: 44, padding: '0 14px', borderRadius: 12, border: '1.5px solid #E8E6E1', fontSize: 14, outline: 'none', fontFamily: 'inherit' }} />
                    </div>

                    {!urlTable && orderMode === 'dine_in' && (
                      <div className="fade-in">
                        <label style={{ fontSize: 12, fontWeight: 700, color: '#6B6860', display: 'block', marginBottom: 6, ...fs }}>Nomor Meja (opsional, jika makan di tempat)</label>
                        <input id="table_number" value={form.table_number} onChange={e => { setForm(p => ({ ...p, table_number: e.target.value })); setFormErrors(p => ({ ...p, table_number: '' })) }}
                          placeholder="Contoh: Meja 05"
                          style={{ width: '100%', height: 44, padding: '0 14px', borderRadius: 12, border: `1.5px solid ${formErrors.table_number ? '#DC2626' : '#E8E6E1'}`, fontSize: 14, outline: 'none', fontFamily: 'inherit' }} />
                        {formErrors.table_number && <p style={{ fontSize: 12, color: '#DC2626', marginTop: 4, display: 'flex', alignItems: 'center', gap: 4, ...fs }}><DuoIcon name="AlertCircle" size={12} color="#DC2626" /> {formErrors.table_number}</p>}
                      </div>
                    )}
                  </div>
                </div>

                {/* 3. Tipe Pengiriman (Segmented Control) */}
                {hasPickupOption && !urlTable && (
                  <div style={{ display: 'flex', background: '#F5F4F1', padding: 4, borderRadius: 14, marginBottom: 4 }}>
                    <button 
                      onClick={() => setOrderMode('shipping')}
                      style={{ 
                        flex: 1, padding: '10px 0', borderRadius: 12, border: 'none', 
                        background: orderMode === 'shipping' ? '#fff' : 'transparent',
                        color: orderMode === 'shipping' ? color : '#6B6860',
                        fontWeight: 700, fontSize: 13, cursor: 'pointer',
                        display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                        boxShadow: orderMode === 'shipping' ? '0 2px 8px rgba(0,0,0,0.05)' : 'none',
                        transition: 'all 0.2s', ...fs
                      }}
                    >
                      <DuoIcon name="Truck" size={16} color={orderMode === 'shipping' ? color : '#6B6860'} />
                      Kirim ke Alamat
                    </button>
                    <button 
                      onClick={() => setOrderMode('dine_in')}
                      style={{ 
                        flex: 1, padding: '10px 0', borderRadius: 12, border: 'none', 
                        background: orderMode === 'dine_in' ? '#fff' : 'transparent',
                        color: orderMode === 'dine_in' ? color : '#6B6860',
                        fontWeight: 700, fontSize: 13, cursor: 'pointer',
                        display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                        boxShadow: orderMode === 'dine_in' ? '0 2px 8px rgba(0,0,0,0.05)' : 'none',
                        transition: 'all 0.2s', ...fs
                      }}
                    >
                      <DuoIcon name="Store" size={16} color={orderMode === 'dine_in' ? color : '#6B6860'} />
                      Ambil Sendiri
                    </button>
                  </div>
                )}

                {/* 4. Lokasi Pengiriman */}
                {orderMode === 'shipping' && (
                  <div className="ps-mobile-card fade-in" style={{ marginTop: 0 }}>
                  <p style={{ fontWeight: 800, fontSize: 16, marginBottom: 16, color: '#1A1916', ...fs }}>Alamat Pengiriman</p>
                  
                  {/* Automatic Location Detection */}
                  <LocationDetector
                    onDetected={async (detected) => {
                      setForm(prev => ({
                        ...prev,
                        address: detected.full,
                        city: detected.city,
                        province: detected.province,
                        postal_code: detected.postal_code
                      }))
                      setFormErrors(prev => ({ 
                        ...prev, 
                        address: '', 
                        city: '', 
                        province: '' 
                      }))

                      // Integration: Auto-map to RajaOngkir City ID
                      if (store.rajaongkir_enabled && detected.city) {
                        try {
                          const res = await fetch(`/api/shipping/cities?search=${encodeURIComponent(detected.city)}`)
                          const cities = await res.json()
                          if (Array.isArray(cities) && cities.length > 0) {
                            const match = cities[0]
                            setSelectedDestCity({ id: match.city_id, name: match.label || `${match.city_name}, ${match.province}` })
                            setDestCitySearch(match.label || match.city_name)
                            // Update province too just in case
                            setForm(prev => ({ ...prev, province: match.province }))
                            toast.success('Kota Berhasil Dipetakan', `Ongkir otomatis diatur ke ${match.city_name}`)
                          }
                        } catch (e) {
                          console.error('Failed to auto-map city:', e)
                        }
                      } else {
                        toast.success('Lokasi Ditemukan', 'Alamat telah terisi otomatis.')
                      }
                    }}
                  />

                  {/* Divider */}
                  <div style={{
                    display:'flex', alignItems:'center', gap:'8px',
                    margin:'0 0 20px', fontSize:'12px', color:'#B4A898', ...fs
                  }}>
                    <div style={{flex:1, height:'1px', background:'#E8E2D8'}}/>
                    <span style={{fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', opacity: 0.8}}>Atau isi manual</span>
                    <div style={{flex:1, height:'1px', background:'#E8E2D8'}}/>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <div>
                      <label style={{ fontSize: 12, fontWeight: 700, color: '#6B6860', display: 'block', marginBottom: 6, ...fs }}>Jalan / Alamat Lengkap *</label>
                      <textarea id="address" value={form.address} onChange={e => { setForm(p => ({ ...p, address: e.target.value })); setFormErrors(p => ({ ...p, address: '' })) }}
                        placeholder="Jl., No. Rumah, RT/RW, Patokan..." rows={3}
                        style={{ width: '100%', padding: '12px 14px', borderRadius: 12, border: `1.5px solid ${formErrors.address ? '#DC2626' : '#E8E6E1'}`, fontSize: 14, fontFamily: 'inherit', outline: 'none', resize: 'none' }}></textarea>
                      {formErrors.address && <p style={{ fontSize: 12, color: '#DC2626', marginTop: 4, display: 'flex', alignItems: 'center', gap: 4, ...fs }}><DuoIcon name="AlertCircle" size={12} color="#DC2626" /> {formErrors.address}</p>}
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                      <div>
                        <label style={{ fontSize: 12, fontWeight: 700, color: '#6B6860', display: 'block', marginBottom: 6, ...fs }}>Kota / Kabupaten *</label>
                        {store.rajaongkir_enabled ? (
                          <div style={{ position: 'relative' }}>
                            <input
                              id="city"
                              value={destCitySearch}
                              onChange={e => { setDestCitySearch(e.target.value); setSelectedDestCity(null); setSelRoService(null) }}
                              onFocus={() => { if (destCitySuggestions.length > 0) setDestCityOpen(true) }}
                              onBlur={() => setTimeout(() => setDestCityOpen(false), 180)}
                              placeholder="Cari Kota Tujuan..."
                              style={{ width: '100%', height: 44, padding: '0 14px', borderRadius: 12, border: `1.5px solid ${formErrors.city ? '#DC2626' : '#E8E6E1'}`, fontSize: 14, outline: 'none', fontFamily: 'inherit' }}
                            />
                            {destCityOpen && (
                              <div style={{ position: 'absolute', top: '100%', left: 0, right: 0, background: 'white', border: '1.5px solid #E8E6E1', borderRadius: 12, boxShadow: '0 8px 24px rgba(0,0,0,0.1)', zIndex: 50, maxHeight: 200, overflowY: 'auto', marginTop: 4 }}>
                                {Array.isArray(destCitySuggestions) && destCitySuggestions.length > 0 ? (
                                  destCitySuggestions.map(c => (
                                    <button key={c.city_id} type="button"
                                      onMouseDown={() => {
                                        setSelectedDestCity({ id: c.city_id, name: c.label || c.city_name })
                                        setDestCitySearch(c.label || c.city_name)
                                        setForm(p => ({ ...p, city: c.city_name, province: c.province }))
                                        setDestCityOpen(false)
                                      }}
                                      style={{ display: 'block', width: '100%', textAlign: 'left', padding: '10px 14px', background: 'none', border: 'none', cursor: 'pointer', borderBottom: '1px solid #F5F4F1', fontFamily: 'inherit' }}>
                                      <p style={{ fontSize: 13, fontWeight: 600 }}>{c.type} {c.city_name}</p>
                                      <p style={{ fontSize: 11, color: '#6B6860' }}>{c.province}</p>
                                    </button>
                                  ))
                                ) : (
                                  <div style={{ padding: '20px', textAlign: 'center' }}>
                                    <DuoIcon name="Search" size={24} color="#E8E6E1" />
                                    <p style={{ fontSize: 13, color: '#6B6860', marginTop: 8 }}>
                                      {(destCitySuggestions as any)?.error === 'Limit exceeded' 
                                        ? 'Kuota harian pencarian habis, hubungi admin.' 
                                        : 'Kota tidak ditemukan'}
                                    </p>
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        ) : (
                          <input id="city" value={form.city} onChange={e => { setForm(p => ({ ...p, city: e.target.value })); setFormErrors(p => ({ ...p, city: '' })) }}
                            placeholder="Jakarta Selatan"
                            style={{ width: '100%', height: 44, padding: '0 14px', borderRadius: 12, border: `1.5px solid ${formErrors.city ? '#DC2626' : '#E8E6E1'}`, fontSize: 14, outline: 'none', fontFamily: 'inherit' }} />
                        )}
                        {formErrors.city && <p style={{ fontSize: 12, color: '#DC2626', marginTop: 4, display: 'flex', alignItems: 'center', gap: 4, ...fs }}><DuoIcon name="AlertCircle" size={12} color="#DC2626" /> {formErrors.city}</p>}
                      </div>
                      <div>
                        <label style={{ fontSize: 12, fontWeight: 700, color: '#6B6860', display: 'block', marginBottom: 6, ...fs }}>Provinsi *</label>
                        <input id="province" value={form.province} onChange={e => { setForm(p => ({ ...p, province: e.target.value })); setFormErrors(p => ({ ...p, province: '' })) }}
                          placeholder="DKI Jakarta"
                          style={{ width: '100%', height: 44, padding: '0 14px', borderRadius: 12, border: `1.5px solid ${formErrors.province ? '#DC2626' : '#E8E6E1'}`, fontSize: 14, outline: 'none', fontFamily: 'inherit' }} />
                        {formErrors.province && <p style={{ fontSize: 12, color: '#DC2626', marginTop: 4, ...fs }}>{formErrors.province}</p>}
                      </div>
                    </div>
                    <div style={{ width: '50%' }}>
                      <label style={{ fontSize: 12, fontWeight: 700, color: '#6B6860', display: 'block', marginBottom: 6, ...fs }}>Kode Pos (ops.)</label>
                      <input value={form.postal_code} onChange={e => setForm(p => ({ ...p, postal_code: e.target.value }))}
                        placeholder="12345"
                        style={{ width: '100%', height: 44, padding: '0 14px', borderRadius: 12, border: '1.5px solid #E8E6E1', fontSize: 14, outline: 'none', fontFamily: 'inherit' }} />
                    </div>
                  </div>
                </div>
              )}
            </div>

              {/* KOLOM KANAN (Kanan 42% pada grid bento desktop) */}
              <div style={{ position: 'sticky', top: 80, display: 'flex', flexDirection: 'column', gap: 16 }}>
                
                {/* 4. Voucher Code */}
                <div className="ps-mobile-card">
                  <h3 style={{ fontSize: 15, fontWeight: 800, margin: '0 0 12px', color: '#1A1916', display: 'flex', alignItems: 'center', gap: 8, ...fs }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <DuoIcon name="Ticket" size={18} color="#A3A098" />
                      <span>Makin Hemat Pakai Promo</span>
                    </div>
                  </h3>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <input
                      type="text"
                      value={voucherCode}
                      onChange={e => {
                        setVoucherCode(e.target.value.toUpperCase())
                        setVoucherError('')
                        setAppliedDiscount(null)
                      }}
                      placeholder="Masukkan kode voucher"
                      style={{
                        flex: 1, padding: '10px 14px', border: '1.5px solid #E8E6E1',
                        borderRadius: 12, fontSize: 14, outline: 'none',
                        fontFamily: 'monospace', letterSpacing: 1,
                      }}
                    />
                    <button
                      onClick={handleApplyVoucher}
                      disabled={applyingVoucher || !voucherCode.trim()}
                      style={{
                        padding: '10px 18px', borderRadius: 12, border: 'none',
                        background: color, color: onColor,
                        fontWeight: 700, fontSize: 14, cursor: 'pointer',
                        opacity: applyingVoucher || !voucherCode.trim() ? 0.5 : 1,
                        ...fs
                      }}
                    >
                      {applyingVoucher ? '...' : 'Terapkan'}
                    </button>
                  </div>
                  {voucherError && <p style={{ fontSize: 12, color: '#DC2626', marginTop: 8, display: 'flex', alignItems: 'center', gap: 4, ...fs }}><DuoIcon name="XCircle" size={12} color="#DC2626" /> {voucherError}</p>}
                  {appliedDiscount && (
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 12, padding: '10px 12px', background: '#F0FDF4', borderRadius: 8, border: '1px solid #BBF7D0' }}>
                      <p style={{ fontSize: 12, fontWeight: 700, color: '#166534', margin: 0 }}>Voucher Terpakai: {appliedDiscount.code}</p>
                      <button onClick={() => setAppliedDiscount(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#166534' }}><DuoIcon name="X" size={14} /></button>
                    </div>
                  )}
                </div>

                {/* 5. Ekspedisi */}
                {orderMode === 'shipping' && (shippingMethods.length > 0 || store.rajaongkir_enabled) && (
                  <div id="shipping" className="ps-mobile-card">
                    <p style={{ fontWeight: 800, fontSize: 15, marginBottom: 12, color: '#1A1916', ...fs }}>Kurir & Ekspedisi</p>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                      {/* RajaOngkir dynamic rates grouped by Courier */}
                      {store.rajaongkir_enabled && (
                        <>
                          {!selectedDestCity && <p style={{ fontSize: 12, color: '#6B6860', textAlign: 'center', padding: '10px 0', border: '1px dashed #E8E6E1', borderRadius: 12, ...fs }}>Pilih kota tujuan untuk melihat ongkir otomatis</p>}
                          {loadingRates && <p style={{ fontSize: 12, color: '#6B6860', textAlign: 'center', padding: '10px 0', ...fs }}>Mencari ongkir...</p>}
                          
                          {Array.isArray(roRates) && (() => {
                            // Group rates by Courier
                            const grouped: Record<string, any[]> = {}
                            roRates.forEach(r => {
                              const c = r.courier || 'LAINNYA'
                              if (!grouped[c]) grouped[c] = []
                              grouped[c].push(r)
                            })

                            return Object.keys(grouped).map(courier => {
                              const services = grouped[courier]
                              const isExpanded = expandedCouriers.includes(courier) || services.some(s => s.id === selRoService?.id)
                              
                              return (
                                <div key={courier} style={{ border: '1.5px solid #E8E6E1', borderRadius: 12, overflow: 'hidden', background: '#fff' }}>
                                  {/* Courier Header / Toggle */}
                                  <button
                                    onClick={() => {
                                      setExpandedCouriers(prev => 
                                        prev.includes(courier) ? prev.filter(c => c !== courier) : [...prev, courier]
                                      )
                                    }}
                                    style={{
                                      width: '100%', padding: '12px 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                                      background: '#F9FAFB', border: 'none', borderBottom: isExpanded ? '1.5px solid #E8E6E1' : 'none',
                                      cursor: 'pointer', textAlign: 'left'
                                    }}
                                  >
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                      <div style={{ padding: '6px 10px', background: '#fff', borderRadius: 8, border: '1px solid #E5E7EB', fontWeight: 800, fontSize: 11, color: '#374151' }}>
                                        {courier}
                                      </div>
                                      <p style={{ fontWeight: 700, fontSize: 13, color: '#1A1916', margin: 0, ...fs }}>{services.length} Layanan Tersedia</p>
                                    </div>
                                    <DuoIcon name={isExpanded ? "ChevronUp" : "ChevronDown"} size={16} color="#9CA3AF" />
                                  </button>

                                  {/* Services List */}
                                  {isExpanded && (
                                    <div style={{ display: 'flex', flexDirection: 'column' }}>
                                      {services.map(rate => (
                                        <label 
                                          key={rate.id} 
                                          style={{ 
                                            display: 'flex', alignItems: 'center', gap: 12, padding: '14px 16px', 
                                            background: selRoService?.id === rate.id ? color + '08' : 'transparent',
                                            borderBottom: '1px solid #F3F4F6', cursor: 'pointer', transition: 'all 0.15s' 
                                          }}
                                        >
                                          <input 
                                            type="radio" name="shipping" checked={selRoService?.id === rate.id}
                                            onChange={() => { setSelRoService(rate); setSelShipping(null); setFormErrors(p => ({ ...p, shipping: '' })) }} 
                                            style={{ accentColor: color }} 
                                          />
                                          <div style={{ flex: 1 }}>
                                            <p style={{ fontWeight: 700, fontSize: 13, marginBottom: 2, ...fs }}>{rate.name}</p>
                                            <p style={{ fontSize: 11, color: '#6B6860', ...fs }}>{rate.description || 'Pengiriman reguler'}</p>
                                            {rate.etd && <p style={{ fontSize: 10, color: '#10B981', fontWeight: 600, marginTop: 4, ...fs }}>Estimasi: {rate.etd} hari</p>}
                                          </div>
                                          <p style={{ fontWeight: 800, fontSize: 13, color: '#1A1916', ...fs }}>{fmt(rate.price)}</p>
                                        </label>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              )
                            })
                          })()}
                        </>
                      )}

                      {/* Manual / Flat rates */}
                      {shippingMethods.filter(m => {
                        if ((orderMode as string) === 'dine_in') return m.type === 'pickup' || m.name.toLowerCase().includes('ambil')
                        return m.type !== 'pickup' && !m.name.toLowerCase().includes('ambil')
                      }).map(method => (
                        <label key={method.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '14px 16px', border: `1.5px solid ${selShipping?.id === method.id ? color : '#E8E6E1'}`, borderRadius: 12, cursor: 'pointer', background: selShipping?.id === method.id ? color + '08' : '#fff', transition: 'all 0.15s' }}>
                          <input type="radio" name="shipping" checked={selShipping?.id === method.id}
                            onChange={() => { 
                              logEvent('shipping_method_selected', { method_id: method.id, method_name: method.name });
                              setSelShipping(method); setSelRoService(null); setFormErrors(p => ({ ...p, shipping: '' })) 
                            }} style={{ accentColor: color }} />
                          <div style={{ flex: 1 }}>
                            <p style={{ fontWeight: 700, fontSize: 14, marginBottom: 2, ...fs }}>{method.name}</p>
                            {method.estimated_days && <p style={{ fontSize: 12, color: '#6B6860', ...fs }}>Estimasi: {method.estimated_days}</p>}
                            {method.type === 'custom' && <p style={{ fontSize: 11, color: '#D97706', marginTop: 4, ...fs }}>*Ongkir diverifikasi toko setelah checkout</p>}
                          </div>
                          <p style={{ fontWeight: 800, fontSize: 14, color: method.type === 'custom' ? '#D97706' : (method.flat_rate === 0 ? '#16A34A' : '#1A1916'), ...fs }}>
                            {getShippingLabel(method)}
                          </p>
                        </label>
                      ))}
                    </div>
                    {formErrors.shipping && <p style={{ fontSize: 12, color: '#DC2626', marginTop: 8, display: 'flex', alignItems: 'center', gap: 4, ...fs }}><DuoIcon name="AlertCircle" size={12} color="#DC2626" /> {formErrors.shipping}</p>}
                  </div>
                )}

                {/* 6. Payment */}
                {paymentMethods.length > 0 && (
                  <div id="payment" className="ps-mobile-card">
                    <p style={{ fontWeight: 800, fontSize: 15, marginBottom: 12, color: '#1A1916', ...fs }}>Pilihan Pembayaran</p>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                      {paymentMethods
                        .filter(m => {
                          if (orderMode === 'shipping') return m.type !== 'cash' && m.type !== 'cod'
                          return true
                        })
                        .map(m => (
                        <label key={m.id} style={{ display: 'flex', alignItems: 'center', gap: 12, cursor: 'pointer', padding: '14px 16px', borderRadius: 12, border: `1.5px solid ${selPayment?.id === m.id ? color : '#E8E6E1'}`, background: selPayment?.id === m.id ? color + '08' : '#fff', transition: 'all 0.15s' }}>
                          <input type="radio" name="payment" checked={selPayment?.id === m.id}
                            onChange={() => setSelPayment(m)} style={{ accentColor: color }} />
                          <div style={{ flex: 1 }}>
                            <p style={{ fontSize: 14, fontWeight: 700, color: '#1A1916', ...fs }}>{m.label}</p>
                            {m.account_number && (
                              <p style={{ fontSize: 12, color: '#6B6860', marginTop: 2, ...fs }}>{m.account_number}{m.account_name ? ` a/n ${m.account_name}` : ''}</p>
                            )}
                          </div>
                          {m.qris_image_url && selPayment?.id === m.id && (
                            <img src={m.qris_image_url} alt="QRIS" style={{ width: 44, height: 44, objectFit: 'contain', borderRadius: 6 }} />
                          )}
                        </label>
                      ))}
                    </div>
                    {formErrors.payment && <p style={{ fontSize: 12, color: '#DC2626', marginTop: 8, display: 'flex', alignItems: 'center', gap: 4, ...fs }}><DuoIcon name="AlertCircle" size={12} color="#DC2626" /> {formErrors.payment}</p>}
                  </div>
                )}
                {paymentMethods.length === 0 && (
                  <div className="ps-mobile-card" style={{ background: '#FFF7ED', border: '1px solid #FED7AA', display: 'flex', alignItems: 'center', gap: 10 }}>
                    <DuoIcon name="CreditCard" size={18} color="#C2410C" />
                    <p style={{ fontSize: 13, color: '#C2410C', fontWeight: 700, margin: 0, ...fs }}>Hubungi penjual untuk info pembayaran</p>
                  </div>
                )}

                {/* 7. Summary (Desktop Layout) */}
                <div className="ps-mobile-card" style={{ padding: 24, background: '#FAFAF9', border: '1px solid #E8E6E1' }}>
                  <p style={{ fontWeight: 800, fontSize: 16, marginBottom: 16, color: '#1A1916', ...fs }}>Ringkasan Pesanan</p>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14, color: '#6B6860', ...fs }}>
                      <span>Subtotal Produk</span><span style={{ fontWeight: 600 }}>{fmt(subtotal)}</span>
                    </div>
                    {appliedDiscount && discountAmount > 0 && (
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14, color: '#16A34A', ...fs }}>
                        <span>Diskon Voucher</span><span style={{ fontWeight: 700 }}>-{fmt(discountAmount)}</span>
                      </div>
                    )}
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14, color: '#6B6860', ...fs }}>
                      <span>Ongkos Kirim</span>
                      <span style={{ fontWeight: 600, color: (selShipping?.type === 'custom' || (!selShipping && !selRoService)) ? '#D97706' : (shipping === 0 ? '#16A34A' : '#6B6860') }}>
                        {selRoService ? fmt(shipping) : (selShipping ? (selShipping.type === 'custom' ? 'Menunggu Konfirmasi' : (shipping === 0 ? 'Gratis' : fmt(shipping))) : '-')}
                      </span>
                    </div>
                    {store.tax_enabled && taxAmount > 0 && (
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14, color: '#6B6860', ...fs }}>
                        <span>Pajak ({store.tax_percent || 11}%)</span><span style={{ fontWeight: 600 }}>{fmt(taxAmount)}</span>
                      </div>
                    )}
                    
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '2px dashed #E8E6E1', paddingTop: 16, marginTop: 8 }}>
                      <span style={{ fontSize: 16, fontWeight: 800, color: '#1A1916', ...fs }}>Total Bayar</span>
                      <span style={{ fontSize: 22, fontWeight: 900, color: priceColor, ...fs }}>{fmt(grandTotal)}</span>
                    </div>
                  </div>

                  {/* Tombol Lanjut (Hanya tampil di Desktop, Mobile disembunyikan pakai CSS .ps-cart-desktop-btn) */}
                  <div className="ps-cart-desktop-btn" style={{ marginTop: 24 }}>
                    <button onClick={proceedToConfirm}
                      style={{ width: '100%', height: 54, borderRadius: 14, background: color, color: onColor, border: 'none', fontSize: 16, fontWeight: 800, cursor: 'pointer', ...fs, boxShadow: '0 8px 16px rgba(0,0,0,0.06)' }}>
                      Lanjut Konfirmasi
                    </button>
                  </div>
                </div>

              </div>
            </div>
          )}
        </div>
      )}

      {/* Floating Action Bar khusus Mobile Checkout */}
      {view === 'cart' && cart.length > 0 && (
        <div className="ps-cart-mobile-bar">
          <div>
            <p style={{ fontSize: 12, fontWeight: 700, color: '#6B6860', marginBottom: 2, ...fs }}>Total Bayar</p>
            <p style={{ fontSize: 18, fontWeight: 900, color: priceColor, ...fs }}>{fmt(grandTotal)}</p>
          </div>
          <button onClick={proceedToConfirm}
            style={{ padding: '0 24px', height: 48, borderRadius: 14, background: color, color: onColor, border: 'none', fontSize: 14, fontWeight: 800, cursor: 'pointer', ...fs, boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}>
            Lanjut Konfirmasi
          </button>
        </div>
      )}

      {/* ── CONFIRM ── */}
      {view === 'confirm' && (
        <div className="ps-inner" style={{ paddingTop: 28, paddingBottom: 48 }}>
          <button onClick={() => setView('cart')}
            style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 20, background: 'none', border: 'none', cursor: 'pointer', color: '#6B7280', fontWeight: 600, fontSize: 13, ...fs }}>
            <DuoIcon name="ArrowLeft" size={14} color="#6B7280" /> Kembali Edit
          </button>
          <div style={{ maxWidth: 600, margin: '0 auto' }}>
            <p style={{ fontWeight: 800, fontSize: 20, marginBottom: 20, color: '#1A1916', ...fs }}>Konfirmasi Pesanan</p>
            
            <div style={{ background: '#fff', borderRadius: 16, padding: '20px', border: '1px solid #EDECEA', marginBottom: 16 }}>
              <p style={{ fontWeight: 800, fontSize: 14, marginBottom: 12, borderBottom: '1px solid #F3F2EF', paddingBottom: 8, ...fs }}>Daftar Pesanan</p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {cart.map(item => (
                  <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, ...fs }}>
                    <span>{item.qty}x {item.name}</span>
                    <span style={{ fontWeight: 600 }}>{fmt(item.price * item.qty)}</span>
                  </div>
                ))}
              </div>
            </div>

            <div style={{ background: '#fff', borderRadius: 16, padding: '20px', border: '1px solid #EDECEA', marginBottom: 16 }}>
              <p style={{ fontWeight: 800, fontSize: 14, marginBottom: 12, borderBottom: '1px solid #F3F2EF', paddingBottom: 8, ...fs }}>
                {orderMode === 'dine_in' ? 'Informasi Makan di Tempat' : 'Data Pengiriman'}
              </p>
              <div style={{ fontSize: 13, color: '#4B5563', lineHeight: 1.6, ...fs }}>
                <p><strong style={{ color: '#1A1916' }}>Nama:</strong> {form.name}</p>
                <p><strong style={{ color: '#1A1916' }}>No. HP:</strong> {form.phone}</p>
                {orderMode === 'dine_in' ? (
                  <p><strong style={{ color: '#1A1916' }}>Nomor Meja:</strong> <span style={{ color: color, fontWeight: 800 }}>{form.table_number}</span></p>
                ) : (
                  <>
                    <p><strong style={{ color: '#1A1916' }}>Alamat:</strong> {form.address}, {form.city}, {form.province} {form.postal_code}</p>
                    <p style={{ marginTop: 8 }}><strong style={{ color: '#1A1916' }}>Ekspedisi:</strong> {selShipping?.name} {selShipping?.type === 'custom' ? '(Ongkir menyusul)' : ''}</p>
                  </>
                )}
                {form.notes && <p style={{ marginTop: 8 }}><strong style={{ color: '#1A1916' }}>Catatan:</strong> {form.notes}</p>}
              </div>
            </div>

            <div style={{ background: '#fff', borderRadius: 16, padding: '20px', border: '1px solid #EDECEA', marginBottom: 24 }}>
              <p style={{ fontWeight: 800, fontSize: 14, marginBottom: 12, borderBottom: '1px solid #F3F2EF', paddingBottom: 8, ...fs }}>Rincian Bayar</p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 13, color: '#4B5563', ...fs }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Subtotal</span><span>{fmt(subtotal)}</span>
                </div>
                {orderMode === 'shipping' && (
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>Ongkos Kirim</span><span>{selShipping?.type === 'custom' ? 'Menunggu konfirmasi' : (shipping === 0 ? 'Gratis' : fmt(shipping))}</span>
                  </div>
                )}
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Metode Bayar</span><span style={{ fontWeight: 600, color: '#1A1916' }}>{selPayment?.label}</span>
                </div>
                <div style={{ borderTop: '1px solid #F3F2EF', paddingTop: 10, marginTop: 4, display: 'flex', justifyContent: 'space-between', fontSize: 16, fontWeight: 900, color: '#1A1916', ...fs }}>
                  <span>Total Akhir</span><span style={{ color: priceColor }}>{fmt(grandTotal)}</span>
                </div>
              </div>
            </div>

            {/* Badge payment gateway */}

            {store.active_payment_gateway === 'midtrans' && store.midtrans_enabled && (
              <div style={{
                background: '#EFF6FF', border: '1px solid #BFDBFE',
                borderRadius: 10, padding: '10px 14px',
                display: 'flex', alignItems: 'center', gap: 8,
                marginBottom: 12,
              }}>
                <DuoIcon name="CreditCard" size={18} color="#1D4ED8" />
                <div>
                  <p style={{ fontSize: 13, fontWeight: 600, color: '#1D4ED8', margin: 0 }}>
                    Pembayaran via Midtrans
                  </p>
                  <p style={{ fontSize: 11, color: '#6B6860', margin: 0 }}>
                    Transfer bank, QRIS, kartu kredit — otomatis terkonfirmasi
                  </p>
                </div>
              </div>
            )}

            <button onClick={handleSubmitOrder} disabled={saving}
              style={{ width: '100%', padding: '14px', borderRadius: 12, background: saving ? '#E8E6E1' : color, color: saving ? '#A3A098' : onColor, border: 'none', fontSize: 15, fontWeight: 700, cursor: saving ? 'not-allowed' : 'pointer', ...fs, transition: 'all 0.2s' }}>
               {saving ? 'Memproses...' : 
                (store.active_payment_gateway === 'midtrans' && store.midtrans_enabled) ? (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, justifyContent: 'center' }}>
                    <DuoIcon name="CreditCard" size={18} color="#fff" /> Bayar via Midtrans
                  </div>
                ) :
                'Selesaikan Pesanan'}
            </button>
          </div>
        </div>
      )}

      {/* ── PAYMENT / INVOICE ── */}
      {view === 'payment' && currentOrder && (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '70vh', padding: 24 }}>
          <div style={{ textAlign: 'center', maxWidth: 480, width: '100%' }}>
            <div style={{ width: 64, height: 64, borderRadius: '50%', background: '#F0FDF4', border: '3px solid #22C55E', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 20px' }}>
              <svg width={32} height={32} viewBox="0 0 24 24" fill="none" stroke="#22C55E" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round"><path d="M20 6L9 17l-5-5" /></svg>
            </div>
            <h2 style={{ fontSize: 24, fontWeight: 900, marginBottom: 8, color: '#1A1916', ...fs }}>Pesanan Dibuat!</h2>
            <p style={{ fontSize: 13, color: '#6B7280', marginBottom: 24, ...fs }}>Kode Pesanan: <strong style={{ color: '#1A1916', fontFamily: 'monospace', fontSize: 14 }}>{currentOrder.id.slice(0,8).toUpperCase()}</strong></p>

            {/* Rincian Bayar */}
            <div style={{ background: '#fff', borderRadius: 16, padding: '20px', border: '1px solid #EDECEA', textAlign: 'left', marginBottom: 24, boxShadow: '0 4px 20px rgba(0,0,0,0.04)' }}>
              <h3 style={{ margin: '0 0 16px', fontSize: 15, fontWeight: 800, color: '#1A1916', ...fs }}>Rincian Bayar</h3>
              
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, fontSize: 13, color: '#6B7280', ...fs }}>
                <span>Subtotal</span>
                <span>{fmt(Number(currentOrder.subtotal ?? subtotal))}</span>
              </div>
              {!currentOrder.is_dine_in && (
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16, fontSize: 13, color: '#6B7280', ...fs }}>
                  <span>Ongkos Kirim</span>
                  <span>{currentOrder.shipping_cost > 0 ? fmt(currentOrder.shipping_cost) : 'Gratis'}</span>
                </div>
              )}
              
              {/* Detail metode bayar */}
              {currentOrder.payment_detail && (
                <div style={{ 
                  background: '#F5F4F1', borderRadius: 12, 
                  padding: 16, marginBottom: 16
                }}>
                  <p style={{ fontWeight: 700, margin: '0 0 8px', fontSize: 13, color: '#1A1916', ...fs }}>
                    Metode Bayar: {currentOrder.payment_detail.label}
                  </p>
                  
                  {/* Transfer / E-wallet: tampil nomor rekening */}
                  {currentOrder.payment_detail.account_number && (
                    <div style={{ marginTop: 8 }}>
                      <p style={{ margin: '0 0 4px', fontSize: 12, color: '#6B7280', ...fs }}>Nomor Rekening / Akun</p>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <div>
                          <p style={{ margin: 0, fontWeight: 800, fontSize: 18, letterSpacing: 1, color: '#1A1916', fontFamily: 'monospace' }}>
                            {currentOrder.payment_detail.account_number}
                          </p>
                          {currentOrder.payment_detail.account_name && (
                            <p style={{ margin: '4px 0 0', fontSize: 13, color: '#4B5563', ...fs }}>
                              a/n {currentOrder.payment_detail.account_name}
                            </p>
                          )}
                        </div>
                        <button 
                          onClick={() => {
                            navigator.clipboard.writeText(currentOrder.payment_detail.account_number);
                            setCopiedAccount(true);
                            setTimeout(() => setCopiedAccount(false), 2000);
                          }}
                          style={{ padding: '6px 12px', fontSize: 12, fontWeight: 700, borderRadius: 8, border: '1px solid #E5E7EB', background: '#fff', color: copiedAccount ? '#10B981' : '#4B5563', cursor: 'pointer', ...fs }}
                        >
                          {copiedAccount ? 'Tersalin!' : 'Salin'}
                        </button>
                      </div>
                    </div>
                  )}
                  
                  {/* QRIS: tampil gambar */}
                  {currentOrder.payment_detail.type === 'qris' && currentOrder.payment_detail.qris_image_url && (
                    <div style={{ textAlign: 'center', marginTop: 12 }}>
                      <img 
                        src={currentOrder.payment_detail.qris_image_url}
                        alt="QRIS"
                        style={{ width: '100%', maxWidth: 200, height: 'auto', objectFit: 'contain', borderRadius: 8, border: '1px solid #E8E6E1' }}
                      />
                    </div>
                  )}

                  {/* Instruksi Tambahan */}
                  {currentOrder.payment_detail.instructions && (
                    <div style={{ marginTop: 12, paddingTop: 12, borderTop: '1px dashed #DEDAD5' }}>
                      <p style={{ fontSize: 12, fontWeight: 700, color: '#6B7280', margin: '0 0 4px', ...fs }}>Catatan Tambahan</p>
                      <p style={{ fontSize: 13, margin: 0, color: '#4B5563', whiteSpace: 'pre-wrap', lineHeight: 1.5, ...fs }}>{currentOrder.payment_detail.instructions}</p>
                    </div>
                  )}
                </div>
              )}
              
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontWeight: 900, fontSize: 16, marginTop: 4, paddingTop: 16, borderTop: '1px solid #F3F2EF', ...fs }}>
                <span style={{ color: '#1A1916' }}>Total Akhir</span>
                <span style={{ color: priceColor, fontSize: 24, letterSpacing: '-0.02em', fontFamily: 'Sora, sans-serif' }}>{fmt(currentOrder.total)}</span>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {store.whatsapp_number && (
                <a href={'https://wa.me/' + store.whatsapp_number.replace(/\D/g, '') + '?text=' + encodeURIComponent('Halo ' + store.name + ', saya baru membuat pesanan (ID: ' + currentOrder.id.slice(0,8).toUpperCase() + '). Mohon diproses ya!')}
                  target="_blank" rel="noopener noreferrer"
                  style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, width: '100%', height: 48, borderRadius: 14, background: '#25D366', color: '#fff', fontSize: 14, fontWeight: 800, textDecoration: 'none', ...fs }}>
                  <svg width={18} height={18} viewBox="0 0 24 24" fill="white"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/><path d="M12 0C5.373 0 0 5.373 0 12c0 2.096.541 4.06 1.492 5.77L0 24l6.395-1.677A11.946 11.946 0 0012 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm0 21.818a9.808 9.808 0 01-5.056-1.4l-.362-.216-3.799.996.998-3.703-.235-.378A9.812 9.812 0 012.182 12C2.182 6.578 6.578 2.182 12 2.182S21.818 6.578 21.818 12 17.422 21.818 12 21.818z"/></svg>
                  Konfirmasi Pembayaran via WhatsApp
                </a>
              )}
              <button onClick={() => {
                  if (currentOrder?.order_token) {
                    const isLocal = typeof window !== 'undefined' && window.location.hostname.includes('localhost')
                    const orderPath = isLocal 
                      ? `/store-preview/${store.subdomain}/order/${currentOrder.order_token}`
                      : `/order/${currentOrder.order_token}`
                    window.location.href = orderPath
                  } else {
                    setView('home'); setCurrentOrder(null)
                  }
                }}
                style={{ width: '100%', height: 46, borderRadius: 14, background: '#F5F4F1', color: '#1A1916', border: 'none', fontSize: 14, fontWeight: 700, cursor: 'pointer', ...fs }}>
                Lihat Status Pesanan
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bottom Nav mobile (< 768px) */}
      {isMobile && view !== 'cart' && (
        <nav style={{
          position: 'fixed',
          bottom: 0, left: 0, right: 0,
          background: '#fff',
          borderTop: '1px solid #E8E6E1',
          display: 'flex',
          zIndex: 1000,
          paddingBottom: 'env(safe-area-inset-bottom)',
        }}>
          {[
            { icon: 'Home', label: 'Beranda', action: () => { setView('home'); window.scrollTo(0,0); } },
            { 
              icon: 'ShoppingCart', label: 'Keranjang', 
              action: () => cart.length > 0 && setView('cart'),
              badge: cartQty
            },
          ].map(item => (
            <button key={item.label}
              onClick={item.action}
              style={{
                flex: 1, padding: '10px 0 8px',
                background: 'none', border: 'none',
                display: 'flex', flexDirection: 'column',
                alignItems: 'center', gap: 2,
                cursor: 'pointer', position: 'relative',
              }}
            >
              {(item.badge || 0) > 0 && (
                <span style={{
                  position: 'absolute', top: 4, right: '25%',
                  background: '#DC2626', color: '#fff',
                  borderRadius: '50%', width: 16, height: 16,
                  fontSize: 9, fontWeight: 700,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>{item.badge}</span>
              )}
              <DuoIcon name={item.icon as any} size={20} color="#1A1916" />
              <span style={{ fontSize: 10, color: '#6B6860', fontWeight: 500, ...fs }}>
                {item.label}
              </span>
            </button>
          ))}
        </nav>
      )}

      <Footer />
    </div>
  )
}
