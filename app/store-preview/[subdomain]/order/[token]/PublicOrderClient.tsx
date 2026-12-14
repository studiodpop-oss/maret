'use client'

import { useState, useEffect } from 'react'
import { Store } from '@/types'

const FONT_URLS: Record<string, string> = {
  'Inter': 'Inter:wght@400;500;600;700;800;900',
  'Plus Jakarta Sans': 'Plus+Jakarta+Sans:wght@400;500;600;700;800',
  'Outfit': 'Outfit:wght@400;500;600;700;800;900',
  'DM Sans': 'DM+Sans:wght@400;500;700',
  'Nunito': 'Nunito:wght@400;600;700;800;900',
  'Quicksand': 'Quicksand:wght@500;600;700',
  'Space Grotesk': 'Space+Grotesk:wght@400;500;600;700',
}

function fmt(n: number) {
  return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(n)
}

function contrastColor(hex: string) {
  if (!hex) return '#FFFFFF'
  const r = parseInt(hex.slice(1, 3), 16)
  const g = parseInt(hex.slice(3, 5), 16)
  const b = parseInt(hex.slice(5, 7), 16)
  return (r * 0.299 + g * 0.587 + b * 0.114) > 186 ? '#000000' : '#FFFFFF'
}

export default function PublicOrderClient({ store, order }: { store: Store, order: any }) {
  const [copiedAccount, setCopiedAccount] = useState(false)
  const [copiedAmount, setCopiedAmount] = useState(false)

  const font = store.font_family || 'Inter'
  const color = store.primary_color || '#1A1A1A'
  const onColor = contrastColor(color)
  const fs = { fontFamily: `"${font}", sans-serif` }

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

  return (
    <div style={{ ...fs, minHeight: '100vh', background: '#FAFAFA', padding: '24px 20px', color: '#1A1916' }}>
      <div style={{ maxWidth: 480, margin: '0 auto' }}>
        
        {/* BRAND ROW */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 24, paddingBottom: 16, borderBottom: '1px solid #E5E7EB' }}>
          {store.logo_url 
             ? <img src={store.logo_url} alt={store.name} style={{ width: 32, height: 32, borderRadius: 8, objectFit: 'cover' }} />
             : <div style={{ width: 32, height: 32, borderRadius: 8, background: color, display: 'flex', alignItems: 'center', justifyContent: 'center', color: onColor, fontWeight: 800, fontSize: 14 }}>{store.name[0]}</div>
          }
          <span style={{ fontWeight: 800, fontSize: 16, flex: 1 }}>{store.name}</span>
          <a href={`/${store.subdomain}`} style={{ fontSize: 13, textDecoration: 'none', color: '#6B7280', fontWeight: 600 }}>Ke Toko</a>
        </div>

        {/* ORDER STATUS */}
        <div style={{ textAlign: 'center', marginBottom: 24 }}>
          {order.status === 'pending' && (
             <div style={{ width: 64, height: 64, borderRadius: '50%', background: '#FFF7ED', border: '3px solid #F97316', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
                <svg width={30} height={30} viewBox="0 0 24 24" fill="none" stroke="#F97316" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round"><circle cx={12} cy={12} r={10}/><path d="M12 6v6l4 2"/></svg>
             </div>
          )}
          {order.status === 'processing' && (
             <div style={{ width: 64, height: 64, borderRadius: '50%', background: '#EFF6FF', border: '3px solid #3B82F6', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
                <svg width={30} height={30} viewBox="0 0 24 24" fill="none" stroke="#3B82F6" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round"><path d="M21 16V8a2 2 0 00-1-1.73l-7-4a2 2 0 00-2 0l-7 4A2 2 0 003 8v8a2 2 0 001 1.73l7 4a2 2 0 002 0l7-4A2 2 0 0021 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1={12} y1={22.08} x2={12} y2={12}/></svg>
             </div>
          )}
          {order.status === 'completed' && (
             <div style={{ width: 64, height: 64, borderRadius: '50%', background: '#F0FDF4', border: '3px solid #22C55E', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
                <svg width={32} height={32} viewBox="0 0 24 24" fill="none" stroke="#22C55E" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round"><path d="M20 6L9 17l-5-5" /></svg>
             </div>
          )}
          {order.status === 'cancelled' && (
             <div style={{ width: 64, height: 64, borderRadius: '50%', background: '#FEF2F2', border: '3px solid #EF4444', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
                <svg width={32} height={32} viewBox="0 0 24 24" fill="none" stroke="#EF4444" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round"><path d="M18 6L6 18M6 6l12 12" /></svg>
             </div>
          )}
          
          <h2 style={{ fontSize: 24, fontWeight: 900, marginBottom: 8 }}>
            {order.status === 'pending' && 'Menunggu Pembayaran'}
            {order.status === 'processing' && 'Pesanan Diproses'}
            {order.status === 'completed' && 'Pesanan Selesai'}
            {order.status === 'cancelled' && 'Pesanan Dibatalkan'}
          </h2>
          <p style={{ fontSize: 13, color: '#6B7280' }}>Kode Pesanan: <strong style={{ color: '#1A1916', fontFamily: 'monospace', fontSize: 14 }}>{order.id.slice(0,8).toUpperCase()}</strong></p>
        </div>

        {/* PAYMENT / INVOICE CARD */}
        <div style={{ background: '#fff', borderRadius: 16, border: '1px solid #EDECEA', overflow: 'hidden', textAlign: 'left', marginBottom: 24, boxShadow: '0 4px 20px rgba(0,0,0,0.04)' }}>
          <div style={{ padding: '20px', background: '#FAFAFA', borderBottom: '1px solid #EDECEA' }}>
            <p style={{ fontSize: 13, color: '#6B7280', marginBottom: 4 }}>Tagihan Pembayaran</p>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <p style={{ fontSize: 28, fontWeight: 900, color: color }}>{fmt(order.total)}</p>
              {order.status === 'pending' && (
                <button 
                  onClick={() => {
                    navigator.clipboard.writeText(order.total.toString());
                    setCopiedAmount(true);
                    setTimeout(() => setCopiedAmount(false), 2000);
                  }}
                  style={{ padding: '4px 10px', fontSize: 11, fontWeight: 700, borderRadius: 6, border: '1px solid #E5E7EB', background: '#fff', color: copiedAmount ? '#10B981' : '#4B5563', cursor: 'pointer' }}
                >
                  {copiedAmount ? 'Tersalin' : 'Salin nominal'}
                </button>
              )}
            </div>
          </div>

          <div style={{ padding: '20px' }}>
            <p style={{ fontSize: 14, fontWeight: 800, marginBottom: 12 }}>Instruksi {order.payment_detail?.label || order.payment_method}</p>
            
            {order.status === 'cancelled' ? (
              <p style={{ fontSize: 13, color: '#EF4444' }}>Pesanan ini telah dibatalkan.</p>
            ) : order.payment_detail?.type === 'qris' ? (
              <div style={{ textAlign: 'center' }}>
                {order.payment_detail?.qris_image_url ? (
                  <img src={order.payment_detail.qris_image_url} alt="QRIS" style={{ width: '100%', maxWidth: 280, borderRadius: 12, border: '1px solid #EDECEA', marginBottom: 16 }} />
                ) : (
                  <div style={{ padding: 20, background: '#F3F4F6', borderRadius: 12, marginBottom: 16 }}>
                    <p style={{ fontSize: 13, color: '#6B7280' }}>QRIS tidak tersedia.</p>
                  </div>
                )}
                <p style={{ fontSize: 13, color: '#4B5563' }}>Scan QRIS di atas menggunakan aplikasi M-Banking atau E-Wallet Anda.</p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {order.payment_detail?.account_number ? (
                  <div style={{ background: '#F9FAFB', padding: 12, borderRadius: 8, border: '1px solid #EEF2F6', position: 'relative' }}>
                    <p style={{ fontSize: 11, color: '#6B7280', marginBottom: 4 }}>Nomor Rekening / Target</p>
                    <p style={{ fontSize: 16, fontWeight: 800, color: '#1A1916', fontFamily: 'monospace' }}>{order.payment_detail.account_number}</p>
                    {order.payment_detail.account_name && (
                        <p style={{ fontSize: 12, color: '#4B5563', marginTop: 4 }}>a/n {order.payment_detail.account_name}</p>
                    )}
                    <button 
                      onClick={() => {
                        navigator.clipboard.writeText(order.payment_detail.account_number);
                        setCopiedAccount(true);
                        setTimeout(() => setCopiedAccount(false), 2000);
                      }}
                      style={{ position: 'absolute', top: 12, right: 12, padding: '4px 10px', fontSize: 11, fontWeight: 700, borderRadius: 6, border: '1px solid #E5E7EB', background: '#fff', color: copiedAccount ? '#10B981' : '#4B5563', cursor: 'pointer' }}
                    >
                      {copiedAccount ? 'Tersalin' : 'Salin rekening'}
                    </button>
                  </div>
                ) : (
                  <p style={{ fontSize: 13, color: '#4B5563' }}>Metode bayar {order.payment_method}.</p>
                )}
              </div>
            )}

            {order.payment_detail?.instructions && (
              <div style={{ marginTop: 16, paddingTop: 16, borderTop: '1px dashed #E5E7EB' }}>
                <p style={{ fontSize: 12, fontWeight: 700, color: '#6B7280', marginBottom: 6 }}>Catatan Tambahan</p>
                <p style={{ fontSize: 13, color: '#4B5563', lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>{order.payment_detail.instructions}</p>
              </div>
            )}
          </div>
        </div>

        {/* ITEMS & ADDRESS */}
        <div style={{ background: '#fff', borderRadius: 16, padding: '20px', border: '1px solid #EDECEA', marginBottom: 24 }}>
          <p style={{ fontWeight: 800, fontSize: 14, marginBottom: 16, borderBottom: '1px solid #F3F2EF', paddingBottom: 8 }}>Rincian Pesanan</p>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 20 }}>
            {(order.items || []).map((item: any) => (
              <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                <span style={{ color: '#4B5563' }}>{item.qty}x {item.product_name}</span>
                <span style={{ fontWeight: 600 }}>{fmt(item.price * item.qty)}</span>
              </div>
            ))}
          </div>

          <div style={{ borderTop: '1px dashed #E5E7EB', paddingTop: 16, paddingBottom: 16, fontSize: 13, color: '#4B5563', lineHeight: 1.6 }}>
            <p><strong style={{ color: '#1A1916' }}>Dikirim ke:</strong><br/>{order.customer_name} ({order.customer_phone})<br/>{order.customer_address}</p>
          </div>

          <div style={{ borderTop: '1px solid #E5E7EB', paddingTop: 16, display: 'flex', flexDirection: 'column', gap: 8, fontSize: 13, color: '#4B5563' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>Subtotal Produk</span><span>{fmt(order.total - (order.shipping_cost || 0))}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>Ongkos Kirim</span><span>{order.shipping_cost === null || order.shipping_cost === 0 ? '-' : fmt(order.shipping_cost)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14, fontWeight: 900, color: '#1A1916', marginTop: 4 }}>
              <span>Total Akhir</span><span style={{ color: color }}>{fmt(order.total)}</span>
            </div>
          </div>
        </div>

        {/* ACTIONS */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {store.whatsapp_number && (
            <a href={'https://wa.me/' + store.whatsapp_number.replace(/\D/g, '') + '?text=' + encodeURIComponent('Halo ' + store.name + ', ini order saya (ID: ' + order.id.slice(0,8).toUpperCase() + '). Mohon diproses ya!')}
              target="_blank" rel="noopener noreferrer"
              style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, width: '100%', height: 48, borderRadius: 14, background: '#25D366', color: '#fff', fontSize: 14, fontWeight: 800, textDecoration: 'none' }}>
              <svg width={18} height={18} viewBox="0 0 24 24" fill="white"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/><path d="M12 0C5.373 0 0 5.373 0 12c0 2.096.541 4.06 1.492 5.77L0 24l6.395-1.677A11.946 11.946 0 0012 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm0 21.818a9.808 9.808 0 01-5.056-1.4l-.362-.216-3.799.996.998-3.703-.235-.378A9.812 9.812 0 012.182 12C2.182 6.578 6.578 2.182 12 2.182S21.818 6.578 21.818 12 17.422 21.818 12 21.818z"/></svg>
              Konfirmasi via WhatsApp
            </a>
          )}
        </div>

      </div>
    </div>
  )
}
