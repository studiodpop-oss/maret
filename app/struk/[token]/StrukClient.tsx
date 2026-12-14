'use client'

interface Props {
  order: any
}

export default function StrukClient({ order }: Props) {
  const store = order.stores
  const items = order.order_items ?? []
  const brandColor = store?.primary_color ?? '#3D1F0D'

  // Hitung total
  const subtotal = items.reduce((sum: number, item: any) =>
    sum + (item.qty * item.price), 0
  )
  const discount = order.discount_amount ?? order.discount ?? 0
  const shipping = order.shipping_cost ?? 0
  const total = order.total ?? order.total_amount ?? (subtotal - discount + shipping)

  // Format Rupiah
  const rp = (n: number) => `Rp ${n.toLocaleString('id-ID')}`

  // Format tanggal
  const tgl = new Date(order.created_at).toLocaleDateString('id-ID', {
    weekday: 'long', day: 'numeric',
    month: 'long', year: 'numeric'
  })
  const jam = new Date(order.created_at).toLocaleTimeString('id-ID', {
    hour: '2-digit', minute: '2-digit'
  })

  // Source label
  const sourceLabel = order.is_dine_in
    ? `Dine-in | Meja ${order.table_number}`
    : order.source === 'POS' ? 'Kasir' : 'Toko Online'

  // Status label
  const isPaid = order.payment_status === 'paid' || order.status === 'completed'

  return (
    <>
      {/* Print styles */}
      <style>{`
        @media print {
          .no-print { display: none !important; }
          body { background: white !important; }
          .struk-card {
            box-shadow: none !important;
            border: none !important;
            max-width: 100% !important;
            margin: 0 !important;
            padding: 16px !important;
          }
        }
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(8px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .struk-card { animation: fadeIn .3s ease; }
      `}</style>

      {/* Background */}
      <div style={{
        minHeight: '100vh',
        background: '#F5F5F0',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        padding: '24px 16px 40px',
        fontFamily: store?.font_family
          ? `'${store.font_family}', sans-serif`
          : 'system-ui, sans-serif',
      }}>

        {/* Struk Card */}
        <div className="struk-card" style={{
          background: '#fff',
          borderRadius: '16px',
          width: '100%',
          maxWidth: '400px',
          overflow: 'hidden',
          boxShadow: '0 4px 24px rgba(0,0,0,0.08)',
        }}>

          {/* Header toko — pakai brand color */}
          <div style={{
            background: brandColor,
            padding: '24px 20px',
            textAlign: 'center',
          }}>
            {store?.logo_url ? (
              <img
                src={store.logo_url}
                alt={store.name}
                style={{
                  height: '48px', maxWidth: '160px',
                  objectFit: 'contain', marginBottom: '8px',
                  filter: 'brightness(0) invert(1)',
                }}
              />
            ) : (
              <div style={{
                fontSize: '22px', fontWeight: 700,
                color: '#fff', marginBottom: '4px',
              }}>
                {store?.name}
              </div>
            )}
            {store?.logo_url && (
              <div style={{fontSize: '14px', color: 'rgba(255,255,255,0.85)', fontWeight: 500}}>
                {store.name}
              </div>
            )}
            {store?.address && (
              <div style={{fontSize: '12px', color: 'rgba(255,255,255,0.65)', marginTop: '4px'}}>
                {store.address}
              </div>
            )}
            {store?.phone && (
              <div style={{fontSize: '12px', color: 'rgba(255,255,255,0.65)'}}>
                {store.phone}
              </div>
            )}
          </div>

          {/* Status badge */}
          <div style={{
            background: isPaid ? '#D8F3DC' : '#FEF3C7',
            padding: '10px 20px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '6px',
            fontSize: '13px',
            fontWeight: 600,
            color: isPaid ? '#2D6A4F' : '#92400E',
          }}>
            {isPaid ? (
              <>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
                  stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                  <circle cx="12" cy="12" r="10"/>
                  <path d="m9 12 2 2 4-4"/>
                </svg>
                Lunas
              </>
            ) : (
              <>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
                  stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  <circle cx="12" cy="12" r="10"/>
                  <path d="M12 8v4M12 16h.01"/>
                </svg>
                Belum Lunas
              </>
            )}
          </div>

          {/* Info order */}
          <div style={{padding: '16px 20px 0'}}>
            <div style={{
              display: 'flex', justifyContent: 'space-between',
              alignItems: 'flex-start', marginBottom: '4px',
            }}>
              <span style={{
                fontSize: '12px', fontWeight: 600,
                color: '#8A7060', textTransform: 'uppercase',
                letterSpacing: '.06em',
              }}>
                Struk Digital
              </span>
              <span style={{
                fontSize: '11px',
                background: '#F5EBE0', color: brandColor,
                padding: '2px 8px', borderRadius: '20px',
                fontWeight: 600,
              }}>
                {sourceLabel}
              </span>
            </div>
            {order.order_number && (
              <div style={{fontSize: '18px', fontWeight: 700, color: '#1A0F08', marginBottom: '2px'}}>
                #{order.order_number}
              </div>
            )}
            <div style={{fontSize: '13px', color: '#8A7060'}}>
              {tgl} | {jam}
            </div>

            {/* Info pembeli */}
            {order.customer_name && (
              <div style={{
                marginTop: '12px', padding: '10px 12px',
                background: '#FAFAF7', borderRadius: '8px',
                fontSize: '13px',
              }}>
                <div style={{fontWeight: 600, color: '#1A0F08'}}>
                  {order.customer_name}
                </div>
                {order.customer_phone && (
                  <div style={{color: '#8A7060', marginTop: '1px'}}>
                    {order.customer_phone}
                  </div>
                )}
                {order.customer_address &&
                  !order.is_dine_in &&
                  order.source !== 'POS' && (
                  <div style={{color: '#8A7060', marginTop: '1px', fontSize: '12px'}}>
                    {order.customer_address}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Divider garis putus */}
          <div style={{
            margin: '16px 20px',
            borderTop: '2px dashed #E8E2D8',
          }} />

          {/* Daftar produk */}
          <div style={{padding: '0 20px'}}>
            {items.map((item: any) => (
              <div key={item.id} style={{
                display: 'flex', justifyContent: 'space-between',
                alignItems: 'flex-start', marginBottom: '10px',
                gap: '12px',
              }}>
                <div style={{flex: 1}}>
                  <div style={{fontSize: '14px', color: '#1A0F08', fontWeight: 500}}>
                    {item.product_name}
                  </div>
                  <div style={{fontSize: '12px', color: '#8A7060', marginTop: '1px'}}>
                    {item.qty} x {rp(item.price)}
                  </div>
                </div>
                <div style={{
                  fontSize: '14px', fontWeight: 600,
                  color: '#1A0F08', flexShrink: 0,
                }}>
                  {rp(item.qty * item.price)}
                </div>
              </div>
            ))}
          </div>

          {/* Divider garis putus */}
          <div style={{
            margin: '12px 20px',
            borderTop: '2px dashed #E8E2D8',
          }} />

          {/* Ringkasan harga */}
          <div style={{padding: '0 20px'}}>
            <div style={{display: 'flex', justifyContent: 'space-between', marginBottom: '6px'}}>
              <span style={{fontSize: '13px', color: '#8A7060'}}>Subtotal</span>
              <span style={{fontSize: '13px', color: '#1A0F08'}}>{rp(subtotal)}</span>
            </div>
            {discount > 0 && (
              <div style={{display: 'flex', justifyContent: 'space-between', marginBottom: '6px'}}>
                <span style={{fontSize: '13px', color: '#2D6A4F'}}>Diskon</span>
                <span style={{fontSize: '13px', color: '#2D6A4F'}}>- {rp(discount)}</span>
              </div>
            )}
            {shipping > 0 && (
              <div style={{display: 'flex', justifyContent: 'space-between', marginBottom: '6px'}}>
                <span style={{fontSize: '13px', color: '#8A7060'}}>Ongkir</span>
                <span style={{fontSize: '13px', color: '#1A0F08'}}>{rp(shipping)}</span>
              </div>
            )}

            {/* Total */}
            <div style={{
              display: 'flex', justifyContent: 'space-between',
              alignItems: 'center',
              padding: '10px 0',
              borderTop: `2px solid ${brandColor}`,
              marginTop: '6px',
            }}>
              <span style={{fontSize: '15px', fontWeight: 700, color: '#1A0F08'}}>
                TOTAL
              </span>
              <span style={{fontSize: '18px', fontWeight: 700, color: brandColor}}>
                {rp(total)}
              </span>
            </div>

            {/* Metode bayar */}
            <div style={{
              display: 'flex', justifyContent: 'space-between',
              marginBottom: '16px',
              fontSize: '13px',
            }}>
              <span style={{color: '#8A7060'}}>Pembayaran</span>
              <span style={{color: '#1A0F08', fontWeight: 500}}>
                {order.payment_method ?? 'Manual'}
              </span>
            </div>
          </div>

          {/* Divider garis putus */}
          <div style={{
            margin: '0 20px 16px',
            borderTop: '2px dashed #E8E2D8',
          }} />

          {/* Footer text toko */}
          {store?.printer_footer_text && (
            <div style={{
              padding: '0 20px 16px',
              textAlign: 'center',
              fontSize: '12px',
              color: '#8A7060',
              lineHeight: 1.7,
              whiteSpace: 'pre-line',
            }}>
              {store.printer_footer_text}
            </div>
          )}

          {/* Powered by Maret */}
          <div style={{
            padding: '12px 20px',
            background: '#FAFAF7',
            borderTop: '1px solid #E8E2D8',
            textAlign: 'center',
            fontSize: '11px',
            color: '#B4A898',
          }}>
            Struk digital by{' '}
            <a href="https://maret.in" target="_blank"
              style={{color: '#C4622A', fontWeight: 600, textDecoration: 'none'}}>
              maret.in
            </a>
          </div>
        </div>

        {/* Tombol aksi — tidak ikut terprint */}
        <div className="no-print" style={{
          width: '100%', maxWidth: '400px',
          marginTop: '16px',
          display: 'flex', flexDirection: 'column', gap: '10px',
        }}>
          {/* Print / Save PDF */}
          <button
            onClick={() => window.print()}
            style={{
              display: 'flex', alignItems: 'center',
              justifyContent: 'center', gap: '8px',
              width: '100%', padding: '14px',
              background: brandColor, color: '#fff',
              border: 'none', borderRadius: '12px',
              fontSize: '14px', fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none"
              stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M6 9V2h12v7"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/>
              <rect x="6" y="14" width="12" height="8" rx="1"/>
            </svg>
            Print / Simpan PDF
          </button>

          {/* Hubungi toko via WA — kalau ada nomor toko */}
          {store?.whatsapp_number && (
            <a
              href={`https://wa.me/${store.whatsapp_number.replace(/^0/, '62').replace(/\D/g, '')}`}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                display: 'flex', alignItems: 'center',
                justifyContent: 'center', gap: '8px',
                width: '100%', padding: '14px',
                background: '#25D366', color: '#fff',
                border: 'none', borderRadius: '12px',
                fontSize: '14px', fontWeight: 600,
                textDecoration: 'none',
              }}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none"
                stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07
                  19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67
                  A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81
                  a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27
                  a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7
                  A2 2 0 0 1 22 16.92z"/>
              </svg>
              Hubungi {store.name}
            </a>
          )}
        </div>

      </div>
    </>
  )
}
