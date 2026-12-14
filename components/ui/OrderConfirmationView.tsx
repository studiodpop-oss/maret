'use client'
import { useState } from 'react'
import DuoIcon, { IconName } from '@/components/ui/DuoIcon'

interface OrderItem {
  id: string
  product_name: string
  qty: number
  price: number
}

interface Order {
  id: string
  order_token: string
  status: string
  total: number
  shipping_cost: number | null
  payment_method: string
  payment_status?: 'pending' | 'paid' | 'failed' | 'expired'
  payment_url?: string | null
  paid_at?: string | null
  payment_detail: {
    type: string
    label: string
    account_name?: string
    account_number?: string
    qris_image_url?: string
    instructions?: string
  } | null
  customer_name: string | null
  customer_phone: string | null
  customer_address: string | null
  notes?: string | null
  created_at: string
}

interface Store {
  name: string
  logo_url?: string | null
  primary_color: string
  whatsapp_number?: string | null
  subdomain: string
}

function fmt(n: number) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency', currency: 'IDR', maximumFractionDigits: 0
  }).format(n)
}

function getContrastColor(hex: string): string {
  const h = hex.replace('#', '')
  const r = parseInt(h.slice(0,2), 16)
  const g = parseInt(h.slice(2,4), 16)
  const b = parseInt(h.slice(4,6), 16)
  return (0.299*r + 0.587*g + 0.114*b)/255 > 0.6 ? '#1A1916' : '#FFFFFF'
}

const STATUS_MAP: Record<string, { label: string; color: string; bg: string; icon: IconName }> = {
  pending:   { label: 'Menunggu Konfirmasi', color: '#D97706', bg: '#FEF9C3', icon: 'Clock' },
  confirmed: { label: 'Dikonfirmasi',         color: '#C4622A', bg: '#FFF6F0', icon: 'CheckCircle2' },
  completed: { label: 'Selesai',              color: '#16A34A', bg: '#F0FDF4', icon: 'CheckSquare' },
  cancelled: { label: 'Dibatalkan',           color: '#DC2626', bg: '#FEF2F2', icon: 'XCircle' },
}

const PAYMENT_STATUS_CFG: Record<string, { label: string; color: string; bg: string; icon: IconName }> = {
  pending: { label: 'Menunggu Pembayaran', color: '#D97706', bg: '#FEF9C3', icon: 'Timer' },
  paid:    { label: 'Pembayaran Berhasil', color: '#16A34A', bg: '#F0FDF4', icon: 'CheckCircle2' },
  failed:  { label: 'Pembayaran Gagal',   color: '#DC2626', bg: '#FEF2F2', icon: 'XCircle' },
  expired: { label: 'Pembayaran Expired', color: '#6B6860', bg: '#F5F4F1', icon: 'History' },
}

export default function OrderConfirmationView({
  order, store, items
}: {
  order: Order
  store: Store
  items: OrderItem[]
}) {
  const [copiedNumber, setCopiedNumber] = useState(false)
  const [copiedAmount, setCopiedAmount] = useState(false)

  const subtotal = order.total - (order.shipping_cost || 0)
  const status = STATUS_MAP[order.status] || STATUS_MAP.pending
  const pStatus = order.payment_status ? PAYMENT_STATUS_CFG[order.payment_status] : null
  const pd = order.payment_detail
  const contrastColor = getContrastColor(store.primary_color)

  return (
    <div style={{ minHeight: '100vh', background: '#F5F4F1', fontFamily: 'Plus Jakarta Sans, sans-serif' }}>
      {/* Navbar */}
      <nav style={{
        background: '#fff', borderBottom: '1px solid #E8E6E1',
        padding: '12px 20px', display: 'flex', alignItems: 'center', gap: 10,
        position: 'sticky', top: 0, zIndex: 10,
      }}>
        {store.logo_url
          ? <img src={store.logo_url} style={{ height: 32, width: 32, borderRadius: 8, objectFit: 'cover' }} />
          : <div style={{ height: 32, width: 32, borderRadius: 8, background: store.primary_color, display: 'flex', alignItems: 'center', justifyContent: 'center', color: contrastColor, fontWeight: 700 }}>
              {store.name[0]}
            </div>
        }
        <span style={{ fontWeight: 700, fontSize: 15 }}>{store.name}</span>
      </nav>

      <div style={{ maxWidth: 520, margin: '0 auto', padding: '24px 16px' }}>

        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: 24 }}>
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 12 }}>
            <div style={{ width: 64, height: 64, borderRadius: 20, background: store.primary_color + '15', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <DuoIcon name="PartyPopper" size={32} color={store.primary_color} />
            </div>
          </div>
          <h1 style={{ fontSize: 20, fontWeight: 700, margin: 0 }}>Pesanan Diterima!</h1>
          <p style={{ color: '#6B6860', fontSize: 13, marginTop: 4 }}>
            No. Order: <strong>#{order.id.slice(0,8).toUpperCase()}</strong>
          </p>
          <div style={{ display: 'flex', justifyContent: 'center', gap: 8, flexWrap: 'wrap', marginTop: 12 }}>
            <div style={{
              display: 'flex', alignItems: 'center', gap: 6,
              padding: '6px 14px', borderRadius: 20,
              background: status.bg, color: status.color,
              fontSize: 13, fontWeight: 600,
            }}>
              <DuoIcon name={status.icon} size={14} color={status.color} />
              {status.label}
            </div>
            {pStatus && (
              <div style={{
                display: 'flex', alignItems: 'center', gap: 6,
                padding: '6px 14px', borderRadius: 20,
                background: pStatus.bg, color: pStatus.color,
                fontSize: 13, fontWeight: 600,
              }}>
                <DuoIcon name={pStatus.icon} size={14} color={pStatus.color} />
                {pStatus.label}
              </div>
            )}
          </div>
        </div>



        {/* Ringkasan produk */}
        <div style={{ background: '#fff', borderRadius: 16, padding: 16, marginBottom: 12 }}>
          <h3 style={{ margin: '0 0 12px', fontSize: 14, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
            <DuoIcon name="Package" size={18} color={store.primary_color} /> Produk Dipesan
          </h3>
          {items.map(item => (
            <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
              <span style={{ fontSize: 13 }}>{item.product_name} <span style={{ color: '#6B6860' }}>x{item.qty}</span></span>
              <span style={{ fontSize: 13, fontWeight: 600 }}>{fmt(item.price * item.qty)}</span>
            </div>
          ))}
        </div>

        {/* Rincian Bayar */}
        <div style={{ background: '#fff', borderRadius: 16, padding: 16, marginBottom: 16 }}>
          <h3 style={{ margin: '0 0 14px', fontSize: 14, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
            <DuoIcon name="Receipt" size={18} color={store.primary_color} /> Rincian Bayar
          </h3>
          
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6, fontSize: 13 }}>
            <span style={{ color: '#6B6860' }}>Subtotal</span>
            <span style={{ fontWeight: 500 }}>{fmt(subtotal)}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 14, fontSize: 13 }}>
            <span style={{ color: '#6B6860' }}>Ongkos Kirim</span>
            <span style={{ fontWeight: 500 }}>{(order.shipping_cost || 0) > 0 ? fmt(order.shipping_cost || 0) : 'Gratis'}</span>
          </div>
          
          {/* Detail metode bayar */}
          {pd && (
            <div style={{ 
              background: '#F5F4F1', borderRadius: 12, 
              padding: 14, margin: '8px 0' 
            }}>
              <p style={{ fontWeight: 700, margin: '0 0 8px', fontSize: 13 }}>
                Metode Bayar: {pd.label}
              </p>
              
              {/* Transfer / E-wallet: tampil nomor rekening */}
              {pd.account_number && (
                <div style={{ marginTop: 8 }}>
                  <p style={{ margin: '0 0 4px', fontSize: 12, color: '#6B6860' }}>Nomor Rekening / Akun</p>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div>
                      <p style={{ margin: 0, fontWeight: 800, fontSize: 18, letterSpacing: 1, fontFamily: 'monospace' }}>
                        {pd.account_number}
                      </p>
                      {pd.account_name && (
                        <p style={{ margin: '4px 0 0', fontSize: 13, color: '#6B6860' }}>
                          a/n {pd.account_name}
                        </p>
                      )}
                    </div>
                    <button 
                      onClick={() => {
                        navigator.clipboard.writeText(pd.account_number || '');
                        setCopiedNumber(true);
                        setTimeout(() => setCopiedNumber(false), 2000);
                      }}
                      style={{ padding: '6px 12px', fontSize: 12, fontWeight: 700, borderRadius: 8, border: '1px solid #E5E7EB', background: '#fff', color: copiedNumber ? '#10B981' : '#4B5563', cursor: 'pointer' }}
                    >
                      {copiedNumber ? 'Tersalin!' : 'Salin'}
                    </button>
                  </div>
                </div>
              )}
              
              {/* QRIS: tampil gambar */}
              {pd.type === 'qris' && pd.qris_image_url && (
                <div style={{ textAlign: 'center', marginTop: 12 }}>
                  <img 
                    src={pd.qris_image_url}
                    alt="QRIS"
                    style={{ width: '100%', maxWidth: 200, height: 'auto', objectFit: 'contain', borderRadius: 8 }}
                  />
                </div>
              )}

              {/* Instruksi Tambahan */}
              {pd.instructions && (
                <div style={{ marginTop: 12, paddingTop: 12, borderTop: '1px dashed #DEDAD5' }}>
                  <p style={{ fontSize: 12, fontWeight: 700, color: '#6B6860', margin: '0 0 4px' }}>Catatan Tambahan</p>
                  <p style={{ fontSize: 13, margin: 0, color: '#4B5563', whiteSpace: 'pre-wrap', lineHeight: 1.5 }}>{pd.instructions}</p>
                </div>
              )}
            </div>
          )}
          
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontWeight: 800, fontSize: 16, marginTop: 16, paddingTop: 16, borderTop: '1px solid #E8E6E1' }}>
            <span>Total Akhir</span>
            <span style={{ color: store.primary_color, fontSize: 18 }}>{fmt(order.total)}</span>
          </div>

          {order.payment_status === 'pending' && order.payment_url && (
            <a
              href={order.payment_url}
              style={{
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                width: '100%', padding: 14,
                background: '#16A34A', color: '#fff', textAlign: 'center',
                borderRadius: 12, textDecoration: 'none',
                fontSize: 15, fontWeight: 700, marginTop: 16,
              }}
            >
              <DuoIcon name="CreditCard" size={18} color="#fff" /> Bayar Sekarang
            </a>
          )}
        </div>

        {/* Info pengiriman */}
        <div style={{ background: '#fff', borderRadius: 16, padding: 16, marginBottom: 16 }}>
          <h3 style={{ margin: '0 0 10px', fontSize: 14, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
            <DuoIcon name="Truck" size={18} color={store.primary_color} /> Alamat Pengiriman
          </h3>
          <p style={{ margin: '0 0 2px', fontWeight: 600, fontSize: 14 }}>{order.customer_name}</p>
          <p style={{ margin: '0 0 2px', fontSize: 13, color: '#6B6860' }}>{order.customer_phone}</p>
          <p style={{ margin: 0, fontSize: 13, color: '#6B6860' }}>{order.customer_address}</p>
          {order.notes && <p style={{ margin: '6px 0 0', fontSize: 12, color: '#A3A098' }}>Catatan: {order.notes}</p>}
        </div>

        {/* Tombol WA */}
        {store.whatsapp_number && (
            <a
              href={`https://wa.me/${store.whatsapp_number.replace(/^0/,'62').replace(/\D/g,'')}?text=${encodeURIComponent(
                `Halo kak, saya sudah pesan di ${store.name}.\nNo. Order: #${order.id.slice(0,8).toUpperCase()}\nTotal: ${fmt(order.total)}\nMohon konfirmasinya ya!`
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                width: '100%', padding: 14,
                background: '#16A34A', color: '#fff', textAlign: 'center',
                borderRadius: 14, fontWeight: 600, textDecoration: 'none',
                fontSize: 14, marginBottom: 10,
              }}
            >
              <DuoIcon name="MessageCircle" size={18} color="#fff" /> Konfirmasi Pembayaran via WhatsApp
            </a>
        )}

        {/* Reminder screenshot */}
        <div style={{ background: '#FEF9C3', borderRadius: 12, padding: 12, textAlign: 'center', marginBottom: 20 }}>
          <p style={{ fontSize: 12, color: '#92400E', margin: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
            <DuoIcon name="Lightbulb" size={14} color="#92400E" /> Screenshot halaman ini sebagai bukti pesanan kamu
          </p>
        </div>

        <a
          href={`/store-preview/${store.subdomain}`}
          style={{
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
            width: '100%', padding: 14,
            background: '#fff', color: '#1A1916', textAlign: 'center',
            borderRadius: 14, fontWeight: 600, textDecoration: 'none',
            fontSize: 14, border: '1px solid #E8E6E1',
          }}
        >
          <DuoIcon name="ArrowLeft" size={16} color="#1A1916" /> Kembali ke Toko
        </a>
      </div>
    </div>
  )
}
