'use client'
import { useState, useRef, useEffect } from 'react'
import { createPortal } from 'react-dom'
import type { Product, Store, Order } from '@/types'
import { fmt, contrastColor } from '@/lib/utils'
import { toast } from '@/components/ui/Toast'
import DuoIcon, { IconName } from '@/components/ui/DuoIcon'
import ReceiptView from '@/components/pos/ReceiptView'
import { getWAStrukLink } from '@/lib/struk'

// ─── Types ────────────────────────────────────────────────────────────────────
interface CartItem extends Product { qty: number }
type PayMethod = 'cash' | 'transfer' | 'qris'
type DiscountType = 'nominal' | 'pct'
type Receipt = {
  order: Order; items: CartItem[]
  subtotal: number; discount: number; grandTotal: number
  paid: number; change: number; payMethod: PayMethod; notes: string
}

// ─── Constants ────────────────────────────────────────────────────────────────
const CAT_COLORS = [
  { bg: '#EFF6FF', text: '#1D4ED8', accent: '#3B82F6' },
  { bg: '#F0FDF4', text: '#15803D', accent: '#22C55E' },
  { bg: '#FFF7ED', text: '#C2410C', accent: '#F97316' },
  { bg: '#FDF4FF', text: '#7E22CE', accent: '#A855F7' },
  { bg: '#FFFBEB', text: '#B45309', accent: '#F59E0B' },
  { bg: '#FFF1F2', text: '#BE123C', accent: '#F43F5E' },
  { bg: '#F0FDFA', text: '#0F766E', accent: '#14B8A6' },
]
const DEFAULT_CAT = { bg: '#F5F4F1', text: '#6B6860', accent: '#A3A098' }

const ICON_MAP: Record<string, IconName> = {
  kopi: 'Coffee', coffee: 'Coffee', teh: 'Coffee', tea: 'Coffee', susu: 'Milk',
  makanan: 'Utensils', food: 'Utensils', minuman: 'CupSoda', drink: 'CupSoda', jus: 'Citrus',
  snack: 'Cookie', kue: 'Cake', roti: 'Croissant', bakso: 'Soup', mie: 'Soup',
  nasi: 'Soup', ayam: 'Drumstick', ikan: 'Fish', daging: 'Bone', soto: 'Soup',
  buah: 'Apple', sayur: 'Leaf', digital: 'Cpu', pakaian: 'Shirt', baju: 'Shirt',
  aksesoris: 'Gem', elektronik: 'Smartphone', obat: 'Pill',
}
function catIcon(cat: string | null): IconName {
  if (!cat) return 'Package'
  const l = cat.toLowerCase()
  for (const [k, e] of Object.entries(ICON_MAP)) if (l.includes(k)) return e
  return 'Tag'
}

const PAY_METHODS: { key: PayMethod; label: string; icon: IconName }[] = [
  { key: 'cash',     label: 'Tunai',    icon: 'Banknote' },
  { key: 'transfer', label: 'Transfer', icon: 'Landmark' },
  { key: 'qris',     label: 'QRIS',     icon: 'QrCode' },
]

// ─── Helpers ──────────────────────────────────────────────────────────────────

// ─── Receipt Screen ───────────────────────────────────────────────────────────
function ReceiptScreen({ receipt, store, color, onNext, showWAPopup, waPhone, setShowWAPopup, setWAPhone, createdOrderId }: {
  receipt: Receipt; store: Store; color: string; onNext: () => void;
  showWAPopup: boolean; waPhone: string; setShowWAPopup: (v: boolean) => void; setWAPhone: (v: string) => void;
  createdOrderId: string;
}) {
  const onColor = contrastColor(color)
  function handlePrint() { window.print() }
  
  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24, background: '#FAFAF9' }}>
      <div style={{ maxWidth: 420, width: '100%', animation: 'pop 0.3s ease' }}>
        
        {/* On-screen Preview */}
        <ReceiptView store={store} receipt={{ ...receipt, items: receipt.items as any }} isPreview={true} />

        {/* The Actual Portal for Printing (Hidden on screen) */}
        {typeof document !== 'undefined' && createPortal(
          <div id="print-receipt-portal">
            <ReceiptView store={store} receipt={{ ...receipt, items: receipt.items as any }} />
          </div>,
          document.body
        )}

        {/* Action Buttons (Not Printed) */}
        <div className="no-print" style={{ display: 'flex', gap: 10, marginTop: 24 }}>
          <button onClick={handlePrint}
            style={{ flex: 1, height: 46, borderRadius: 14, background: '#F5F4F1', color: '#1A1916', border: '1.5px solid #E8E6E1', fontSize: 14, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
            <DuoIcon name="Printer" size={15} color="#1A1916" />
            Print
          </button>
          <button onClick={onNext}
            style={{ 
              flex: 2, height: 46, borderRadius: 14, background: color, color: onColor, 
              border: 'none', fontSize: 15, fontWeight: 800, cursor: 'pointer', 
              fontFamily: 'Sora, sans-serif', display: 'flex', alignItems: 'center', 
              justifyContent: 'center', gap: 8 
            }}>
            <span>Transaksi Berikutnya</span>
            <DuoIcon name="ArrowRight" size={16} color={onColor} />
          </button>
        </div>
      </div>
      {/* WhatsApp Receipt Popup */}
      {showWAPopup && (
        <div style={{
          position: 'fixed', inset: 0,
          background: 'rgba(0,0,0,0.5)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          zIndex: 9999, padding: '16px'
        }}>
          <div style={{
            background: '#fff', borderRadius: '24px',
            padding: '32px', width: '100%', maxWidth: '340px',
            boxShadow: '0 20px 50px rgba(0,0,0,0.3)',
            animation: 'pop 0.3s ease'
          }}>
             <div style={{ 
               width: 56, height: 56, background: '#EFF6FF', 
               borderRadius: 16, display: 'flex', alignItems: 'center', 
               justifyContent: 'center', marginBottom: 20
             }}>
               <DuoIcon name="Share2" size={24} color="#3B82F6" />
             </div>
            <div style={{ fontSize: '18px', fontWeight: 800, color: '#1A0F08', marginBottom: '8px' }}>
              Kirim Struk Digital?
            </div>
            <div style={{ fontSize: '14px', color: '#8A7060', marginBottom: '24px', lineHeight: 1.5 }}>
              Opsional — masukkan nomor HP pembeli untuk kirim struk via WhatsApp.
            </div>
            <input
              type="tel"
              value={waPhone}
              onChange={(e) => setWAPhone(e.target.value)}
              placeholder="08xx-xxxx-xxxx"
              style={{
                width: '100%', padding: '14px 16px',
                border: '2px solid #F1F5F9', borderRadius: '12px',
                fontSize: '15px', marginBottom: '24px',
                outline: 'none', background: '#F8FAFC',
                fontWeight: 600
              }}
              autoFocus
            />
            <div style={{ display: 'flex', gap: '12px' }}>
              <button
                onClick={() => {
                  setShowWAPopup(false)
                  setWAPhone('')
                }}
                style={{
                  flex: 1, padding: '14px',
                  background: '#F1F5F9', color: '#64748B',
                  border: 'none', borderRadius: '12px',
                  fontSize: '14px', fontWeight: 700, cursor: 'pointer',
                }}
              >
                Skip
              </button>
              <button
                onClick={async () => {
                  if (!waPhone) return
                  // Update nomor HP di order dulu
                  await fetch('/api/orders', {
                    method: 'PATCH',
                    body: JSON.stringify({ id: createdOrderId, customer_phone: waPhone })
                  })
                  
                  // Open WhatsApp (wa.me) with the digital receipt link. No paid WA gateway needed.
                  const link = getWAStrukLink({ ...receipt.order, customer_phone: waPhone }, store.name)
                  if (link) window.open(link, '_blank', 'noopener')
                  setShowWAPopup(false)
                  setWAPhone('')
                }}
                disabled={!waPhone}
                style={{
                  flex: 1.5, padding: '14px',
                  background: waPhone ? '#25D366' : '#E2E8F0',
                  color: '#fff',
                  border: 'none', borderRadius: '12px',
                  fontSize: '14px', fontWeight: 800,
                  cursor: waPhone ? 'pointer' : 'not-allowed',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8
                }}
              >
                <DuoIcon name="MessageSquare" size={16} color="#fff" />
                Kirim
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

// ─── Main POS Component ───────────────────────────────────────────────────────
export default function POSClient({ 
  store, 
  initialProducts, 
  planFeatures 
}: { 
  store: Store; 
  initialProducts: Product[]; 
  planFeatures: any[] 
}) {
  const color      = store.primary_color || '#3D1F0D'
  const onColor = contrastColor(color)

  // Dynamic order limit enforcement
  const orderLimitFeature = planFeatures.find(f => f.feature_key === 'max_orders_per_month')
  const maxOrders = orderLimitFeature?.enabled ? (orderLimitFeature.limit_value || 999999) : 50

  const [products, setProducts]     = useState<Product[]>(initialProducts)
  const [cart, setCart]             = useState<CartItem[]>([])
  const [cartLoaded, setCartLoaded] = useState(false)
  const [search, setSearch]         = useState('')
  const [category, setCategory]     = useState<string | null>(null)
  const [payment, setPayment]       = useState('')
  const [payMethod, setPayMethod]   = useState<PayMethod>('cash')
  const [discountType, setDiscountType] = useState<DiscountType>('nominal')
  const [discountVal, setDiscountVal]   = useState('')
  const [notes, setNotes]           = useState('')
  const [saving, setSaving]         = useState(false)
  const [receipt, setReceipt]       = useState<Receipt | null>(null)
  const [addedIds, setAddedIds]     = useState<Set<string>>(new Set())
  const [mobileTab, setMobileTab]   = useState<'products' | 'cart'>('products')
  const [isMobile, setIsMobile]     = useState(false)
  const [showScanner, setShowScanner] = useState(false)
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null)
  const [modalQty, setModalQty]       = useState(1)
  const [modalNotes, setModalNotes]   = useState('')
  const [orderCount, setOrderCount]   = useState(0)
  
  // Customer Stats
  const [custName, setCustName]       = useState('')
  const [custPhone, setCustPhone]     = useState('')
  const [saveCust, setSaveCust]       = useState(false)
  const [isSearchingCust, setIsSearchingCust] = useState(false)

  // WhatsApp Struk Popup
  const [showWAPopup, setShowWAPopup] = useState(false)
  const [waPhone, setWAPhone] = useState('')
  const [createdOrderId, setCreatedOrderId] = useState('')

  const searchRef = useRef<HTMLInputElement>(null)
  const canPayRef = useRef(false)
  const handlePayRef = useRef<() => void>(() => {})
  const numpadPressRef = useRef<(v: string) => void>(() => {})

  // ── Mobile detection ──
  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 768)
    check()
    window.addEventListener('resize', check)
    return () => window.removeEventListener('resize', check)
  }, [])

  // ── Persistence ──
  useEffect(() => {
    const saved = localStorage.getItem(`pos_cart_${store.id}`)
    if (saved) {
      try {
        const parsed = JSON.parse(saved)
        if (Array.isArray(parsed)) setCart(parsed)
      } catch (e) { console.error(e) }
    }
    const savedNotes = localStorage.getItem(`pos_notes_${store.id}`)
    if (savedNotes) setNotes(savedNotes)
    setCartLoaded(true)

    // Fetch order count for the month
    const fetchOrderCount = async () => {
      const startOfMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString()
      const res = await fetch(`/api/orders?store_id=${store.id}&count=true&start_of_month=${startOfMonth}`)
      const { count } = await res.json()
      setOrderCount(count || 0)
    }
    fetchOrderCount()
  }, [store.id])

  useEffect(() => {
    if (!cartLoaded) return
    localStorage.setItem(`pos_cart_${store.id}`, JSON.stringify(cart))
    localStorage.setItem(`pos_notes_${store.id}`, notes)
  }, [cart, notes, store.id, cartLoaded])

  // ── Category map ──
  const categories = Array.from(new Set(products.map(p => p.category).filter(Boolean) as string[]))
  const catColorMap = new Map(categories.map((c, i) => [c, CAT_COLORS[i % CAT_COLORS.length]]))
  const activeProducts = products.filter(p => p.is_active)
  const filtered = activeProducts.filter(p => {
    const ms = !search || p.name.toLowerCase().includes(search.toLowerCase()) || (p.category || '').toLowerCase().includes(search.toLowerCase())
    return ms && (!category || p.category === category)
  })

  // ── Find Customer ──
  async function findCustomer(phone: string) {
    if (phone.length < 9) return
    setIsSearchingCust(true)
    const res = await fetch(`/api/customers?store_id=${store.id}&phone=${phone}`)
    const data = await res.json()
    
    if (data && !custName) {
      setCustName(data.name || '')
      toast.success('Penerandai', `Pelanggan ditemukan: ${data.name}`)
    }
    setIsSearchingCust(false)
  }

  // ── Totals ──
  const subtotal = cart.reduce((s, i) => s + i.price * i.qty, 0)
  const cartQty  = cart.reduce((s, i) => s + i.qty, 0)
  const discountAmt = (() => {
    const v = parseInt(discountVal) || 0
    if (discountType === 'pct') return Math.min(Math.round(subtotal * v / 100), subtotal)
    return Math.min(v, subtotal)
  })()
  const grandTotal = subtotal - discountAmt
  const payAmt  = parseInt(payment) || 0
  const change  = Math.max(0, payAmt - grandTotal)
  const canPay  = cart.length > 0 && (
    payMethod !== 'cash' ? true : (payAmt >= grandTotal && payAmt > 0)
  )
  const orderLimitReached = orderCount >= maxOrders
  canPayRef.current = canPay && !orderLimitReached

  // ── Numpad ──
  function numpadPress(val: string) {
    if (val === 'C') { setPayment(''); return }
    if (val === '⌫') { setPayment(p => p.slice(0, -1)); return }
    if (payment.length >= 11) return
    setPayment(p => p + val)
  }
  numpadPressRef.current = numpadPress

  const quickAmounts = [
    { label: 'Pas', value: String(grandTotal) },
    { label: '+10rb', value: String(payAmt + 10000) },
    { label: '+20rb', value: String(payAmt + 20000) },
    { label: '+50rb', value: String(payAmt + 50000) },
  ]

  // ── Cart ops ──
  function addToCart(p: Product, qty = 1, itemNotes = '') {
    if (!p.is_digital && p.stock <= 0) return
    setCart(c => {
      const ex = c.find(x => x.id === p.id)
      if (ex) {
        if (!p.is_digital && ex.qty + qty > p.stock) {
          toast.error('Stok Terbatas', `Hanya tersisa ${p.stock} item`);
          return c
        }
        return c.map(x => x.id === p.id ? { ...x, qty: x.qty + qty } : x)
      }
      return [...c, { ...p, qty }]
    })
    
    if (itemNotes) {
      setNotes(prev => prev ? prev + '\n' + itemNotes : itemNotes)
    }

    setAddedIds(ids => new Set(Array.from(ids).concat(p.id)))
    setTimeout(() => setAddedIds(ids => { const n = new Set(ids); n.delete(p.id); return n }), 280)
  }

  const updateQty = (id: string, delta: number) =>
    setCart(c => c.map(x => x.id === id ? { ...x, qty: x.qty + delta } : x).filter(x => x.qty > 0))

  function clearCart() {
    setCart([]); setPayment(''); setDiscountVal(''); setNotes('')
  }

  function handleQuickInput(code: string) {
    const p = activeProducts.find(x => x.sku === code)
    if (p) {
      addToCart(p)
      setSearch('')
    } else {
      toast.error('Batal', 'Produk tidak ditemukan')
    }
  }

  // ── Pay ──
  async function handlePay() {
    if (!canPayRef.current || saving) {
      if (orderLimitReached) {
        toast.error('Limit Pesanan', 'Kuota pesanan bulan ini telah tercapai. Silakan upgrade plan Anda.')
      }
      return
    }
    setSaving(true)
    const paid = payMethod === 'cash' ? payAmt : grandTotal

    // 1. Generate Order Number
    const dateStr = new Date().toLocaleDateString('sv-SE').replace(/-/g, '') // local date (YYYYMMDD)
    const rand = Math.floor(1000 + Math.random() * 9000)
    const orderNum = `INV/${dateStr}/${rand}`

    // 2. Handle Customer Persistence
    if (saveCust && custPhone) {
      await fetch('/api/customers', {
        method: 'PUT',
        body: JSON.stringify({ store_id: store.id, phone: custPhone, name: custName })
      })
    }

    // 3. Insert Order
    const res = await fetch('/api/orders', {
      method: 'POST',
      body: JSON.stringify({
        store_id: store.id, 
        total: grandTotal, 
        source: 'POS', 
        status: 'completed',
        discount: discountAmt, 
        payment_method: payMethod,
        notes: notes.trim() || null,
        order_number: orderNum,
        order_token: crypto.randomUUID().replace(/-/g, ''),
        customer_name: custName || null,
        customer_phone: custPhone || null,
        total_amount: grandTotal,
        discount_amount: discountAmt,
        // Items are saved in the same DB transaction as the order (stock decrement + stock movement too);
        // the server re-reads prices from the products table.
        items: cart.map(i => ({ product_id: i.id, qty: i.qty })),
      })
    })

    const order = await res.json()
    if (!res.ok) { setSaving(false); toast.error('Gagal', order.error); return }

    setProducts(prev => prev.map(p => {
      const sold = cart.find(c => c.id === p.id)
      return sold && !p.is_digital ? { ...p, stock: Math.max(0, p.stock - sold.qty) } : p
    }))

    const okReceipt = { order, items: [...cart], subtotal, discount: discountAmt, grandTotal, paid, change: Math.max(0, paid - grandTotal), payMethod, notes: notes.trim() }
    setReceipt(okReceipt)
    setOrderCount(prev => prev + 1)
    clearCart()
    setCustName(''); setCustPhone(''); setSaveCust(false)
    setSaving(false)

    setCreatedOrderId(order.id)
    setWAPhone(custPhone || '')
    setShowWAPopup(true)

    if (store.printer_auto_print) {
      setTimeout(() => { window.print() }, 600)
    }
  }
  handlePayRef.current = handlePay

  // ── Keyboard shortcuts ──
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const inInput = e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement
      if (e.key === '/' && !inInput) { e.preventDefault(); searchRef.current?.focus() }
      if (e.key === 'Escape') { setSearch(''); searchRef.current?.blur() }
      if (e.key === 'Enter' && !inInput && canPayRef.current) handlePayRef.current()
      if (!inInput && payMethod === 'cash' && /^\d$/.test(e.key)) numpadPressRef.current(e.key)
      if (!inInput && payMethod === 'cash' && e.key === 'Backspace') { e.preventDefault(); numpadPressRef.current('⌫') }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [payMethod])

  if (receipt) return (
    <ReceiptScreen 
      receipt={receipt} 
      store={store} 
      color={color}
      onNext={() => { setReceipt(null); setTimeout(() => searchRef.current?.focus(), 100) }}
      showWAPopup={showWAPopup}
      waPhone={waPhone}
      setShowWAPopup={setShowWAPopup}
      setWAPhone={setWAPhone}
      createdOrderId={createdOrderId}
    />
  )

  // ── numpad btn style helper ──
  const numBtnBg = (k: string) => k === 'C' ? '#FEF2F2' : k === '⌫' ? '#F5F4F1' : 'white'
  const numBtnColor = (k: string) => k === 'C' ? '#DC2626' : '#1A1916'

  // ───────────────────────── Products Panel ─────────────────────────────────
  const ProductsPanel = (
    <div style={{ 
      flex: 1, 
      display: 'flex', 
      flexDirection: 'column',
      overflow: 'hidden',
      borderRight: isMobile ? 'none' : '1px solid #EEEDE9',
    }}>
      {/* Header */}
      <div style={{ padding: '12px 14px 10px', borderBottom: '1px solid #E8E6E1', background: 'white', flexShrink: 0 }}>
        <div style={{ display: 'flex', gap: 8, marginBottom: 10 }}>
          <div style={{ position: 'relative', flex: 1 }}>
            <div style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)', color: '#A3A098', pointerEvents: 'none', display: 'flex' }}>
              <DuoIcon name="Search" size={16} color="#A3A098" />
            </div>
            <input ref={searchRef} value={search} onChange={e => setSearch(e.target.value)}
              placeholder="Cari produk..."
              onKeyDown={e => {
                if (e.key === 'Enter' && search.trim()) {
                  handleQuickInput(search.trim())
                }
              }}
              style={{ width: '100%', height: 40, paddingLeft: 36, paddingRight: 48, border: '1.5px solid #E8E6E1', borderRadius: 12, fontSize: 14, fontFamily: 'inherit', background: '#FAFAF9', outline: 'none', transition: 'border-color 0.12s, background 0.12s', boxSizing: 'border-box' }}
              onFocus={e => { e.target.style.borderColor = color; e.target.style.background = 'white' }}
              onBlur={e => { e.target.style.borderColor = '#E8E6E1'; e.target.style.background = '#FAFAF9' }}
            />
            <kbd style={{ position: 'absolute', right: 11, top: '50%', transform: 'translateY(-50%)', fontSize: 11, color: '#A3A098', background: '#F5F4F1', border: '1px solid #E8E6E1', borderRadius: 5, padding: '1px 6px', lineHeight: 1.6 }}>/</kbd>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 6, overflowX: 'auto', paddingBottom: 2, scrollbarWidth: 'none' }}>
          <button onClick={() => setCategory(null)}
            style={{ padding: '5px 13px', borderRadius: 20, fontSize: 12, fontWeight: 600, border: `1.5px solid ${!category ? color : '#E8E6E1'}`, background: !category ? color : 'white', color: !category ? onColor : '#6B6860', cursor: 'pointer', fontFamily: 'inherit', whiteSpace: 'nowrap', flexShrink: 0, transition: 'all 0.12s' }}>
            Semua <span style={{ opacity: 0.7 }}>({activeProducts.length})</span>
          </button>
          {categories.map(cat => {
            const cc = catColorMap.get(cat) || DEFAULT_CAT
            const active = category === cat
            return (
              <button key={cat} onClick={() => setCategory(active ? null : cat)}
                style={{ padding: '5px 13px', borderRadius: 20, fontSize: 12, fontWeight: 600, border: `1.5px solid ${active ? cc.text : '#E8E6E1'}`, background: active ? cc.text : cc.bg, color: active ? 'white' : cc.text, cursor: 'pointer', fontFamily: 'inherit', whiteSpace: 'nowrap', flexShrink: 0, transition: 'all 0.12s' }}>
                {cat}
              </button>
            )
          })}
        </div>
      </div>

      {/* Grid */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '12px 16px', position: 'relative' }}>
        {/* Floating Cart Bar (Mobile Only) */}
        {isMobile && cart.length > 0 && (
          <div style={{ position: 'fixed', bottom: 76, left: 16, right: 16, zIndex: 100, animation: 'slide-up 0.3s ease' }}>
            <button onClick={() => setMobileTab('cart')}
              style={{ width: '100%', height: 54, background: '#1A1916', borderRadius: 16, border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 20px', boxShadow: '0 12px 40px rgba(0,0,0,0.4)', cursor: 'pointer' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{ background: color, color: 'white', borderRadius: 8, height: 24, padding: '0 8px', fontSize: 13, fontWeight: 900, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  {cartQty}
                </div>
                <div style={{ textAlign: 'left' }}>
                  <p style={{ fontSize: 11, fontWeight: 700, color: '#A3A098', margin: 0, textTransform: 'uppercase', letterSpacing: '0.04em' }}>KERANJANG</p>
                  <p style={{ fontSize: 15, fontWeight: 800, color: 'white', margin: 0 }}>{fmt(grandTotal)}</p>
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'white', fontWeight: 800 }}>
                <span>BAYAR</span>
                <DuoIcon name="ChevronRight" size={18} color="#fff" />
              </div>
            </button>
          </div>
        )}

        <div style={{ 
          display: 'grid', 
          gridTemplateColumns: 'repeat(auto-fill, minmax(130px, 1fr))', 
          gap: 10,
          alignContent: 'start',
          paddingBottom: isMobile && cart.length > 0 ? 80 : 0
        }}>
          {filtered.map(p => {
            const cc = p.category ? (catColorMap.get(p.category) || DEFAULT_CAT) : DEFAULT_CAT
            const inCart = cart.find(c => c.id === p.id)
            const isAdded = addedIds.has(p.id)
            const outOfStock = !p.is_digital && p.stock <= 0
            
            const handleItemClick = () => {
              if (outOfStock) return
              if (isMobile) {
                setSelectedProduct(p)
                setModalQty(1)
                setModalNotes('')
              } else {
                addToCart(p, 1)
              }
            }

            return (
              <button key={p.id} onClick={handleItemClick} disabled={outOfStock}
                className={isAdded ? 'pos-tile-added' : ''}
                style={{ padding: '10px 10px 12px', borderRadius: 16, textAlign: 'left', background: outOfStock ? '#F5F4F1' : cc.bg, border: `2px solid ${inCart ? cc.text : 'transparent'}`, cursor: outOfStock ? 'not-allowed' : 'pointer', opacity: outOfStock ? 0.5 : 1, position: 'relative', boxShadow: inCart ? `0 0 0 2px ${cc.accent}40` : '0 1px 3px rgba(0,0,0,0.04)', fontFamily: 'inherit', transition: 'border-color 0.12s' }}>
                {inCart && (
                  <div style={{ 
                    position: 'absolute', top: -6, right: -6, width: 24, height: 24, 
                    borderRadius: '50%', background: '#DC2626', color: 'white', 
                    fontSize: 12, fontWeight: 900, display: 'flex', alignItems: 'center', 
                    justifyContent: 'center', zIndex: 50, boxShadow: '0 4px 8px rgba(0,0,0,0.15)',
                    border: '2px solid white'
                  }}>
                    {inCart.qty}
                  </div>
                )}
                <div style={{ width: '100%', aspectRatio: '1', borderRadius: 12, marginBottom: 9, display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', background: `${cc.accent}18`, position: 'relative' }}>
                  {p.image_url
                    // eslint-disable-next-line @next/next/no-img-element
                    ? <img src={p.image_url} alt={p.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    : <DuoIcon name={catIcon(p.category)} size={28} color={cc.accent} />}
                  
                  {/* Quick Minus Button (Desktop Only) */}
                  {!isMobile && inCart && (
                    <div 
                      onClick={(e) => {
                        e.stopPropagation();
                        updateQty(p.id, -1);
                      }}
                      style={{
                        position: 'absolute',
                        left: -6,
                        top: -6,
                        width: 24,
                        height: 24,
                        borderRadius: '50%',
                        background: 'white',
                        border: '2px solid #E8E6E1',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: 16,
                        fontWeight: 900,
                        color: '#DC2626',
                        cursor: 'pointer',
                        boxShadow: '0 4px 8px rgba(0,0,0,0.1)',
                        zIndex: 51,
                        transition: 'all 0.1s'
                      }}
                      onPointerDown={e => { e.currentTarget.style.transform = 'scale(0.85)' }}
                      onPointerUp={e => { e.currentTarget.style.transform = 'scale(1)' }}
                    >
                      <DuoIcon name="Minus" size={14} color="#DC2626" />
                    </div>
                  )}
                </div>
                <p style={{ fontSize: 12, fontWeight: 600, color: outOfStock ? '#A3A098' : cc.text, lineHeight: 1.3, marginBottom: 5, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{p.name}</p>
                <p style={{ fontSize: 14, fontWeight: 800, color: outOfStock ? '#A3A098' : cc.text }}>{fmt(p.price)}</p>
                {p.is_digital
                  ? <p style={{ fontSize: 10, color: cc.accent, marginTop: 2, fontWeight: 700 }}>∞ Digital</p>
                  : <p style={{ fontSize: 10, color: outOfStock ? '#DC2626' : p.stock < 5 ? '#D97706' : cc.accent, marginTop: 2, fontWeight: 600 }}>{outOfStock ? '• Habis' : `Stok ${p.stock}`}</p>}
              </button>
            )
          })}
          {filtered.length === 0 && (
            <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '60px 20px', color: '#A3A098' }}>
              <div style={{ marginBottom: 12, opacity: 0.5 }}>
                <DuoIcon name="Search" size={40} color="#A3A098" strokeWidth={1.5} />
              </div>
              <p style={{ fontSize: 14 }}>Produk tidak ditemukan</p>
              {search && <button onClick={() => setSearch('')} style={{ marginTop: 10, fontSize: 13, color, background: 'none', border: 'none', cursor: 'pointer', fontWeight: 600, fontFamily: 'inherit' }}>Reset</button>}
            </div>
          )}
        </div>
      </div>
    </div>
  )

  // ───────────────────────── Cart Panel ─────────────────────────────────────
  const CartPanel = (
    <div style={{ 
      width: isMobile ? '100%' : 320, 
      flexShrink: 0,
      display: 'flex', 
      flexDirection: 'column',
      background: '#fff',
      overflow: 'hidden',
    }}>

      {/* ── Header ── */}
      <div style={{ padding: '13px 16px', borderBottom: '1px solid #E8E6E1', display: 'flex', alignItems: 'center', gap: 12, flexShrink: 0 }}>
        {isMobile && (
          <button onClick={() => setMobileTab('products')} 
            style={{ width: 32, height: 32, borderRadius: '50%', background: '#F5F4F1', border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}>
            <DuoIcon name="ChevronLeft" size={18} color="#6B6860" />
          </button>
        )}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flex: 1 }}>
          <span style={{ fontSize: 15, fontWeight: 800 }}>Keranjang</span>
          {cartQty > 0 && <span style={{ background: color, color: onColor, borderRadius: 12, padding: '1px 9px', fontSize: 12, fontWeight: 800 }}>{cartQty}</span>}
        </div>
        {cart.length > 0 && (
          <button onClick={clearCart} style={{ fontSize: 12, color: '#DC2626', background: 'none', border: 'none', cursor: 'pointer', fontWeight: 600, fontFamily: 'inherit' }}>Hapus Semua</button>
        )}
      </div>

      {/* ── Items ── */}
      <div style={{ maxHeight: 180, overflowY: 'auto', flexShrink: 0 }}>
        {cart.length === 0 ? (
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '40px 20px', color: '#A3A098', textAlign: 'center' }}>
            <div style={{ width: 64, height: 64, borderRadius: '50%', background: '#FAFAF9', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 12 }}>
              <DuoIcon name="ShoppingBag" size={32} color="#D1CEC7" strokeWidth={1.5} />
            </div>
            <p style={{ fontSize: 13, fontWeight: 500, maxWidth: 180, lineHeight: 1.5 }}>Klik produk untuk tambah ke keranjang</p>
          </div>
        ) : cart.map(item => (
          <div key={item.id} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 14px', borderBottom: '1px solid #F5F4F1' }}>
            <div style={{ flex: 1, minWidth: 0 }}>
              <p style={{ fontSize: 13, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.name}</p>
              <p style={{ fontSize: 11, color: '#6B6860' }}>{fmt(item.price)}</p>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
              <button onClick={() => updateQty(item.id, -1)} style={{ width: 26, height: 26, borderRadius: 7, background: '#F5F4F1', border: '1px solid #E8E6E1', fontSize: 15, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', fontFamily: 'inherit' }}>
                <DuoIcon name="Minus" size={12} color="#1A1916" />
              </button>
              <span style={{ width: 22, textAlign: 'center', fontWeight: 800, fontSize: 14 }}>{item.qty}</span>
              <button onClick={() => updateQty(item.id, 1)} style={{ width: 26, height: 26, borderRadius: 7, background: color, color: onColor, border: 'none', fontSize: 15, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', fontFamily: 'inherit' }}>
                <DuoIcon name="Plus" size={12} color="#fff" />
              </button>
            </div>
            <p style={{ fontSize: 13, fontWeight: 700, width: 68, textAlign: 'right', flexShrink: 0 }}>{fmt(item.price * item.qty)}</p>
          </div>
        ))}
      </div>

      {/* ── Scrollable middle section ── */}
      <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column' }}>
        {cart.length > 0 && (
          <>
            {/* Notes */}
            <div style={{ padding: '10px 14px 0' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: '#FAFAF9', border: '1.5px solid #E8E6E1', borderRadius: 10, padding: '6px 10px', transition: 'border-color 0.12s' }}
                onFocusCapture={e => (e.currentTarget as HTMLDivElement).style.borderColor = color}
                onBlurCapture={e => (e.currentTarget as HTMLDivElement).style.borderColor = '#E8E6E1'}>
                <DuoIcon name="FileText" size={14} color="#A3A098" />
                <input value={notes} onChange={e => setNotes(e.target.value)}
                  placeholder="Catatan pesanan... (opsional)"
                  style={{ flex: 1, border: 'none', background: 'transparent', fontSize: 12, fontFamily: 'inherit', outline: 'none', color: '#1A1916' }}
                />
              </div>
            </div>

            {/* Discount */}
            <div style={{ padding: '8px 14px 0' }}>
              <div style={{ background: '#F5F4F1', borderRadius: 10, padding: '8px 10px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
                  <DuoIcon name="Tag" size={12} color="#6B6860" />
                  <span style={{ fontSize: 12, fontWeight: 700, color: '#6B6860' }}>Diskon</span>
                </div>
                  {/* Toggle nominal / % */}
                  <div style={{ display: 'flex', background: '#E8E6E1', borderRadius: 6, padding: 2, gap: 2, marginLeft: 'auto' }}>
                    {(['nominal', 'pct'] as const).map(t => (
                      <button key={t} onClick={() => { setDiscountType(t); setDiscountVal('') }}
                        style={{ padding: '2px 8px', borderRadius: 4, fontSize: 11, fontWeight: 700, border: 'none', cursor: 'pointer', fontFamily: 'inherit', transition: 'all 0.1s', background: discountType === t ? 'white' : 'transparent', color: discountType === t ? '#1A1916' : '#A3A098', boxShadow: discountType === t ? '0 1px 3px rgba(0,0,0,0.1)' : 'none' }}>
                        {t === 'nominal' ? 'Rp' : '%'}
                      </button>
                    ))}
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <div style={{ display: 'flex', alignItems: 'center', flex: 1, background: 'white', border: '1.5px solid #E8E6E1', borderRadius: 8, overflow: 'hidden' }}>
                    <span style={{ padding: '0 8px', fontSize: 12, color: '#6B6860', background: '#F5F4F1', height: 32, display: 'flex', alignItems: 'center', borderRight: '1px solid #E8E6E1', flexShrink: 0 }}>
                      {discountType === 'pct' ? '%' : 'Rp'}
                    </span>
                    <input
                      type="number" value={discountVal} onChange={e => setDiscountVal(e.target.value)}
                      placeholder={discountType === 'pct' ? 'Contoh: 10' : 'Contoh: 5000'}
                      min="0" max={discountType === 'pct' ? '100' : undefined}
                      style={{ flex: 1, height: 32, border: 'none', fontSize: 13, fontFamily: 'inherit', outline: 'none', padding: '0 8px' }}
                    />
                  </div>
                  {discountAmt > 0 && (
                    <span style={{ fontSize: 12, fontWeight: 700, color: '#16A34A', whiteSpace: 'nowrap' }}>− {fmt(discountAmt)}</span>
                  )}
                </div>
              </div>

            {/* Customer Info */}
            <div style={{ padding: '8px 14px 0' }}>
              <div style={{ background: '#fff', border: '1.5px solid #E8E6E1', borderRadius: 12, padding: '12px' }}>
                <p style={{ fontSize: 11, fontWeight: 700, color: '#A3A098', letterSpacing: '0.06em', marginBottom: 8 }}>DATA PELANGGAN (OPSIONAL)</p>
                <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
                  <div style={{ position: 'relative', flex: 1 }}>
                    <input
                      value={custPhone} 
                      onChange={e => {
                        const val = e.target.value.replace(/\D/g, '')
                        setCustPhone(val)
                      }}
                      onBlur={() => findCustomer(custPhone)}
                      placeholder="No. WhatsApp (62812...)"
                      style={{ width: '100%', height: 36, paddingLeft: 10, paddingRight: 36, border: '1.5px solid #E8E6E1', borderRadius: 8, fontSize: 13, fontFamily: 'inherit', outline: 'none' }}
                    />
                    <button 
                      onClick={() => findCustomer(custPhone)}
                      disabled={isSearchingCust || custPhone.length < 9}
                      style={{ position: 'absolute', right: 4, top: 4, bottom: 4, width: 28, background: '#F5F4F1', border: 'none', borderRadius: 6, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                    >
                      {isSearchingCust ? <div className="spinner-small" /> : <DuoIcon name="Search" size={14} color="#6B6860" />}
                    </button>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <input
                    value={custName} 
                    onChange={e => setCustName(e.target.value)}
                    placeholder="Nama Pelanggan"
                    style={{ flex: 1, height: 36, padding: '0 10px', border: '1.5px solid #E8E6E1', borderRadius: 8, fontSize: 13, fontFamily: 'inherit', outline: 'none' }}
                  />
                  <label style={{ display: 'flex', alignItems: 'center', gap: 4, cursor: 'pointer', userSelect: 'none' }}>
                    <input type="checkbox" checked={saveCust} onChange={e => setSaveCust(e.target.checked)} style={{ width: 14, height: 14, cursor: 'pointer' }} />
                    <span style={{ fontSize: 11, fontWeight: 700, color: '#6B6860' }}>Simpan Akun?</span>
                  </label>
                </div>
              </div>
            </div>

            {/* Summary */}
            <div style={{ padding: '10px 14px 0' }}>
              <div style={{ background: '#FAFAF9', border: '1.5px solid #E8E6E1', borderRadius: 12, padding: '10px 14px' }}>
                {discountAmt > 0 && (
                  <>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, color: '#6B6860', marginBottom: 4 }}>
                      <span>Subtotal</span><span>{fmt(subtotal)}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, color: '#16A34A', fontWeight: 700, marginBottom: 6 }}>
                      <span>Diskon</span><span>− {fmt(discountAmt)}</span>
                    </div>
                    <div style={{ borderTop: '1px solid #E8E6E1', paddingTop: 6 }} />
                  </>
                )}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontWeight: 700, fontSize: 14, color: '#6B6860' }}>Total</span>
                  <span style={{ fontWeight: 900, fontSize: 24, color, fontFamily: 'Sora, sans-serif', letterSpacing: '-0.02em' }}>{fmt(grandTotal)}</span>
                </div>
              </div>
            </div>

            {/* Metode Bayar */}
            <div style={{ padding: '10px 14px 0' }}>
              <p style={{ fontSize: 11, fontWeight: 700, color: '#A3A098', letterSpacing: '0.06em', marginBottom: 6 }}>METODE PEMBAYARAN</p>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 6 }}>
                {PAY_METHODS.map(m => {
                  const active = payMethod === m.key
                  return (
                    <button key={m.key} onClick={() => { setPayMethod(m.key); setPayment('') }}
                      style={{ padding: '8px 4px', borderRadius: 10, fontSize: 12, fontWeight: 700, border: `2px solid ${active ? color : '#E8E6E1'}`, background: active ? `${color}12` : 'white', color: active ? color : '#6B6860', cursor: 'pointer', fontFamily: 'inherit', transition: 'all 0.12s', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3 }}>
                      <DuoIcon name={m.icon} size={18} color={active ? color : '#6B6860'} />
                      <span>{m.label}</span>
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Cash: numpad section */}
            {payMethod === 'cash' ? (
              <div style={{ padding: '10px 12px 0', display: 'flex', flexDirection: 'column', gap: 8 }}>
                {/* Payment display */}
                <div style={{ background: '#F5F4F1', borderRadius: 12, padding: '10px 14px', textAlign: 'center' }}>
                  <p style={{ fontSize: 10, color: '#A3A098', fontWeight: 700, letterSpacing: '0.08em', marginBottom: 4 }}>UANG BAYAR</p>
                  <p style={{ fontSize: 26, fontWeight: 900, color: payment ? '#1A1916' : '#D1CEC7', fontFamily: 'Sora, sans-serif', letterSpacing: '-0.02em', lineHeight: 1 }}>
                    {payment ? fmt(parseInt(payment)) : 'Rp 0'}
                  </p>
                  {payAmt >= grandTotal && payAmt > 0 && (
                    <div style={{ marginTop: 7, display: 'inline-flex', alignItems: 'center', gap: 6, background: '#F0FDF4', border: '1px solid #86EFAC', borderRadius: 8, padding: '3px 12px' }}>
                      <span style={{ fontSize: 12, fontWeight: 700, color: '#16A34A' }}>Kembalian {fmt(change)}</span>
                    </div>
                  )}
                  {payAmt > 0 && payAmt < grandTotal && (
                    <p style={{ marginTop: 5, fontSize: 12, fontWeight: 600, color: '#DC2626' }}>Kurang {fmt(grandTotal - payAmt)}</p>
                  )}
                </div>

                {/* Quick amounts */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: 5 }}>
                  {quickAmounts.map(qa => {
                    const active = qa.value === payment
                    return (
                      <button key={qa.label} onClick={() => setPayment(qa.value)}
                        style={{ padding: '6px 4px', borderRadius: 8, fontSize: 11, fontWeight: 700, border: `1.5px solid ${active ? color : '#E8E6E1'}`, background: active ? `${color}12` : '#FAFAF9', color: active ? color : '#6B6860', cursor: 'pointer', fontFamily: 'inherit', whiteSpace: 'nowrap', textAlign: 'center', transition: 'all 0.1s' }}>
                        {qa.label}
                      </button>
                    )
                  })}
                </div>

                {/* Numpad */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 6 }}>
                  {(['7','8','9','4','5','6','1','2','3','C','0','⌫'] as const).map(k => (
                    <button key={k} onClick={() => numpadPress(k)}
                      style={{ height: 52, borderRadius: 11, fontSize: k === 'C' || k === '⌫' ? 13 : 20, fontWeight: k === 'C' || k === '⌫' ? 700 : 800, border: '1.5px solid #E8E6E1', background: numBtnBg(k), color: numBtnColor(k), cursor: 'pointer', fontFamily: 'inherit', display: 'flex', alignItems: 'center', justifyContent: 'center', userSelect: 'none', transition: 'transform 0.06s' }}
                      onPointerDown={e => { e.currentTarget.style.transform = 'scale(0.92)'; e.currentTarget.style.background = k === 'C' ? '#FEE2E2' : '#F0EEE9' }}
                      onPointerUp={e => { e.currentTarget.style.transform = 'scale(1)'; e.currentTarget.style.background = numBtnBg(k) }}
                      onPointerLeave={e => { e.currentTarget.style.transform = 'scale(1)'; e.currentTarget.style.background = numBtnBg(k) }}>
                      {k}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              /* Transfer / QRIS confirmation */
              <div style={{ padding: '10px 14px 0' }}>
                <div style={{ background: payMethod === 'qris' ? '#F0FDF4' : '#EFF6FF', border: `1.5px solid ${payMethod === 'qris' ? '#86EFAC' : '#BFDBFE'}`, borderRadius: 12, padding: '14px 16px', textAlign: 'center' }}>
                  <div style={{ marginBottom: 6 }}>
                    <DuoIcon name={payMethod === 'qris' ? 'QrCode' : 'Landmark'} size={28} color={payMethod === 'qris' ? '#15803D' : '#1D4ED8'} />
                  </div>
                  <p style={{ fontSize: 13, fontWeight: 700, color: payMethod === 'qris' ? '#15803D' : '#1D4ED8', marginBottom: 3 }}>
                    {payMethod === 'qris' ? 'Scan QRIS' : 'Transfer Bank'}
                  </p>
                  <p style={{ fontSize: 22, fontWeight: 900, color: payMethod === 'qris' ? '#15803D' : '#1D4ED8', fontFamily: 'Sora, sans-serif' }}>{fmt(grandTotal)}</p>
                  <p style={{ fontSize: 11, color: '#6B6860', marginTop: 4 }}>Konfirmasi setelah pembayaran diterima</p>
                </div>
              </div>
            )}
            {/* bottom spacing */}
            <div style={{ height: 12 }} />
          </>
        )}
      </div>

      {/* ── Pay button ── */}
      <div style={{ padding: '0 12px 12px', flexShrink: 0 }}>
        <button onClick={handlePay} disabled={!canPay || saving}
          style={{ width: '100%', height: 56, borderRadius: 16, background: canPay ? '#16A34A' : '#D1CEC7', color: 'white', border: 'none', fontSize: 17, fontWeight: 900, cursor: canPay && !saving ? 'pointer' : 'not-allowed', fontFamily: 'Sora, sans-serif', letterSpacing: '-0.01em', transition: 'background 0.15s, transform 0.08s', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}
          onPointerDown={e => { if (canPay && !saving) e.currentTarget.style.transform = 'scale(0.98)' }}
          onPointerUp={e => { e.currentTarget.style.transform = 'scale(1)' }}
          onPointerLeave={e => { e.currentTarget.style.transform = 'scale(1)' }}>
          {saving
            ? <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><DuoIcon name="Loader2" size={20} color="#fff" className="animate-spin" /> Memproses...</div>
            : orderLimitReached
              ? <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><DuoIcon name="Lock" size={20} color="#fff" /> Limit Pesanan!</div>
              : canPay
                ? <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><DuoIcon name="CheckCircle2" size={20} color="#fff" /> Bayar {fmt(grandTotal)}</div>
                : cart.length > 0
                  ? payMethod === 'cash' ? 'Masukkan Nominal' : `Konfirmasi ${fmt(grandTotal)}`
                  : 'Pilih Produk Dulu'}
        </button>
      </div>
    </div>
  )

  // ── Layout ──
  return (
    <>
      <style>{`
        @keyframes pos-tile-added {
          0%   { transform: scale(1); }
          35%  { transform: scale(0.91); }
          65%  { transform: scale(1.05); }
          100% { transform: scale(1); }
        }
        @keyframes slide-up {
          from { transform: translateY(100%); opacity: 0; }
          to   { transform: translateY(0); opacity: 1; }
        }
        .pos-tile-added { animation: pos-tile-added 0.26s ease; }
        ::-webkit-scrollbar { display: none; }
      `}</style>

      {isMobile ? (
        <div style={{ display: 'flex', flexDirection: 'column', flex: 1, height: '100%', overflow: 'hidden' }}>
          <div style={{ flex: 1, overflow: 'hidden', display: 'flex' }}>
            <div style={{ width: '100%', display: mobileTab === 'products' ? 'flex' : 'none', flexDirection: 'column', overflow: 'hidden' }}>{ProductsPanel}</div>
            <div style={{ width: '100%', display: mobileTab === 'cart' ? 'flex' : 'none', flexDirection: 'column', overflow: 'hidden' }}>{CartPanel}</div>
          </div>
        </div>
      ) : (
        <div style={{ display: 'flex', flex: 1, height: '100%', overflow: 'hidden', background: '#FAFAF9' }}>
          {ProductsPanel}
          {CartPanel}
        </div>
      )}

      {/* Quantity Modal */}
      {selectedProduct && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', zIndex: 10000, display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}
          onClick={e => e.target === e.currentTarget && setSelectedProduct(null)}>
          <div style={{ background: 'white', borderTopLeftRadius: 28, borderTopRightRadius: 28, width: '100%', maxWidth: 500, padding: '24px 24px 40px', animation: 'slide-up 0.3s ease', boxSizing: 'border-box' }}>
            <div style={{ display: 'flex', gap: 16, marginBottom: 24 }}>
              <div style={{ width: 80, height: 80, borderRadius: 16, background: '#FAFAF9', overflow: 'hidden', flexShrink: 0 }}>
                {selectedProduct.image_url ? <img src={selectedProduct.image_url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><DuoIcon name={catIcon(selectedProduct.category)} size={32} color={color} /></div>}
              </div>
              <div style={{ flex: 1 }}>
                <h3 style={{ fontSize: 18, fontWeight: 800, margin: '0 0 4px', color: '#1A1916' }}>{selectedProduct.name}</h3>
                <p style={{ fontSize: 13, color: '#6B6860', margin: '0 0 8px' }}>{selectedProduct.category || 'Tanpa Kategori'}</p>
                <p style={{ fontSize: 18, fontWeight: 900, margin: 0, color }}>{fmt(selectedProduct.price)}</p>
              </div>
            </div>

            <div style={{ marginBottom: 24 }}>
              <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: '#A3A098', letterSpacing: '0.06em', marginBottom: 10 }}>JUMLAH PESANAN</label>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 24, padding: '16px 0', background: '#FAFAF9', borderRadius: 20 }}>
                <button onClick={() => setModalQty(q => Math.max(1, q - 1))}
                  style={{ width: 44, height: 44, borderRadius: 14, background: 'white', border: '1.5px solid #E8E6E1', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}>
                  <DuoIcon name="Minus" size={20} color="#1A1916" />
                </button>
                <span style={{ fontSize: 32, fontWeight: 900, minWidth: 40, textAlign: 'center' }}>{modalQty}</span>
                <button onClick={() => setModalQty(q => {
                    const max = selectedProduct.is_digital ? 999 : selectedProduct.stock;
                    return Math.min(max, q + 1);
                  })}
                  style={{ width: 44, height: 44, borderRadius: 14, background: color, color: 'white', border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}>
                  <DuoIcon name="Plus" size={20} color="#fff" />
                </button>
              </div>
              {!selectedProduct.is_digital && (
                 <p style={{ textAlign: 'center', fontSize: 11, color: '#6B6860', marginTop: 10 }}>Stok tersedia: <b>{selectedProduct.stock}</b></p>
              )}
            </div>

            <div style={{ marginBottom: 24 }}>
              <label style={{ display: 'block', fontSize: 11, fontWeight: 700, color: '#A3A098', letterSpacing: '0.06em', marginBottom: 10 }}>CATATAN (OPSIONAL)</label>
              <textarea 
                value={modalNotes}
                onChange={e => setModalNotes(e.target.value)}
                placeholder="Contoh: Kurangi gula, es dipisah, dsb."
                style={{ width: '100%', height: 80, padding: 14, background: '#FAFAF9', border: '1.5px solid #E8E6E1', borderRadius: 16, fontSize: 14, fontFamily: 'inherit', outline: 'none', resize: 'none', boxSizing: 'border-box' }}
              />
            </div>

            <div style={{ display: 'flex', gap: 12 }}>
              <button onClick={() => setSelectedProduct(null)}
                style={{ flex: 1, height: 54, borderRadius: 16, background: '#F5F4F1', color: '#1A1916', border: 'none', fontSize: 15, fontWeight: 700, cursor: 'pointer' }}>Batal</button>
              <button onClick={() => {
                  addToCart(selectedProduct, modalQty, modalNotes)
                  setSelectedProduct(null)
                }}
                style={{ flex: 2, height: 54, borderRadius: 16, background: color, color: 'white', border: 'none', fontSize: 15, fontWeight: 800, cursor: 'pointer' }}>
                Tambah ke Keranjang • {fmt(selectedProduct.price * modalQty)}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
