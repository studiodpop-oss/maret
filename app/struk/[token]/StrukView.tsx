'use client'

export default function StrukView({ order }: { order: any }) {
  const store = order.stores as any
  const items: any[] = order.order_items ?? []
  const brand = store?.primary_color ?? '#0060AF' // BCA Blue fallback

  // Kalkulasi
  const subtotal = items.reduce(
    (s: number, i: any) => s + i.qty * i.price, 0
  )
  const disc = order.discount_amount ?? order.discount ?? 0
  const ship = order.shipping_cost ?? 0
  const total = order.total ?? order.total_amount
    ?? (subtotal - disc + ship)

  // Format Banking Style
  const fmtIDR = (n: number) =>
    'IDR ' + Math.round(n).toLocaleString('id-ID', { minimumFractionDigits: 2 })

  const tgl = new Date(order.created_at).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
  const jam = new Date(order.created_at).toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false
  })

  const isPaid =
    order.payment_status === 'paid' ||
    order.status === 'completed'

  const storeWA = store?.whatsapp_number
    ?.replace(/^0/, '62').replace(/\D/g, '')

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');
        
        * { box-sizing: border-box; margin: 0; padding: 0; }
        
        body { 
          background: #F4F7FA; 
          font-family: 'Plus Jakarta Sans', sans-serif;
          color: #1A1D21;
        }

        .watermark {
          position: fixed;
          top: 0; left: 0; right: 0; bottom: 0;
          pointer-events: none;
          z-index: 0;
          opacity: 0.03;
          background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='100' height='100' viewBox='0 0 100 100'%3E%3Ctext x='0' y='50' font-family='Arial' font-size='14' transform='rotate(-45 50 50)' fill='%23000'%3E${encodeURIComponent(store?.name || 'maret.in')}%3C/text%3E%3C/svg%3E");
          background-repeat: repeat;
        }

        .receipt-container {
          position: relative;
          z-index: 1;
          display: flex;
          flex-direction: column;
          align-items: center;
          padding: 20px 16px 60px;
          min-height: 100vh;
        }

        .header-nav {
          width: 100%;
          max-width: 480px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 12px 4px;
          margin-bottom: 20px;
          color: ${brand};
        }

        .receipt-card {
          background: #fff;
          width: 100%;
          max-width: 480px;
          border-radius: 16px;
          box-shadow: 0 10px 40px rgba(0,0,0,0.06);
          overflow: hidden;
          position: relative;
        }

        .success-indicator {
          padding: 40px 24px 24px;
          display: flex;
          flex-direction: column;
          align-items: center;
          text-align: center;
        }

        .check-circle {
          width: 72px;
          height: 72px;
          background: #10B981;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          margin-bottom: 20px;
          box-shadow: 0 8px 16px rgba(16, 185, 129, 0.2);
        }

        .status-text {
          font-size: 20px;
          font-weight: 800;
          color: ${brand};
          margin-bottom: 6px;
        }

        .timestamp {
          font-size: 13px;
          color: #6B7280;
          font-weight: 500;
        }

        .main-amount {
          padding: 10px 24px 32px;
          text-align: center;
          font-size: 28px;
          font-weight: 800;
          color: #1A1D21;
          letter-spacing: -0.02em;
        }

        .details-section {
          padding: 0 24px 24px;
        }

        .detail-row {
          display: flex;
          justify-content: space-between;
          padding: 14px 0;
          border-top: 1px solid #F1F5F9;
          font-size: 14px;
        }

        .detail-label {
          color: #6B7280;
          font-weight: 500;
          flex-shrink: 0;
          width: 140px;
        }

        .detail-value {
          color: #1A1D21;
          font-weight: 600;
          text-align: right;
          word-break: break-word;
        }

        .detail-value.brand-color {
          color: ${brand};
        }

        .item-list {
          background: #F8FAFC;
          margin: 10px 0;
          padding: 16px;
          border-radius: 12px;
        }

        .item-row {
          display: flex;
          justify-content: space-between;
          font-size: 13px;
          margin-bottom: 8px;
        }
        .item-row:last-child { margin-bottom: 0; }

        .btn-container {
          width: 100%;
          max-width: 480px;
          margin-top: 24px;
          padding: 0 4px;
        }

        .btn-pill {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 10px;
          width: 100%;
          padding: 16px;
          border-radius: 100px;
          font-size: 15px;
          font-weight: 700;
          cursor: pointer;
          transition: all 0.2s;
          text-decoration: none;
          margin-bottom: 12px;
          border: 1.5px solid ${brand};
        }

        .btn-primary {
          background: #fff;
          color: ${brand};
        }
        .btn-primary:active {
          background: #F1F5F9;
          transform: scale(0.98);
        }

        .btn-whatsapp {
          background: #25D366;
          color: #fff;
          border-color: #25D366;
        }

        @media print {
          .no-print { display: none !important; }
          body { 
            background: #F4F7FA !important; 
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }
          .receipt-container { 
            padding: 40px 0 !important; 
            display: block !important;
          }
          .receipt-card { 
            margin: 0 auto !important;
            box-shadow: 0 4px 20px rgba(0,0,0,0.08) !important;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }
          .watermark { 
            display: block !important; 
            opacity: 0.05 !important;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }
          .check-circle {
            background: #10B981 !important;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }
        }
      `}</style>

      <div className="watermark" />

      <div className="receipt-container">
        {/* Fake Nav Bar */}
        <div className="header-nav no-print">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ fontSize: 18, fontWeight: 800 }}>Bukti Transaksi</span>
          </div>
          <div onClick={() => window.history.back()} style={{ cursor: 'pointer', padding: 4 }}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
               <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          </div>
        </div>

        <div className="receipt-card">
          <div className="success-indicator">
            <div className="check-circle">
              <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="20 6 9 17 4 12" />
              </svg>
            </div>
            <div className="status-text">{isPaid ? 'Transaksi Berhasil' : 'Menunggu Pembayaran'}</div>
            <div className="timestamp">{tgl} {jam}</div>
          </div>

          <div className="main-amount">
            {fmtIDR(total)}
          </div>

          <div className="details-section">
            <div className="detail-row">
              <span className="detail-label">No. Transaksi</span>
              <span className="detail-value">{order.order_number || 'TRX-'+order.id.slice(0,8).toUpperCase()}</span>
            </div>
            
            <div className="detail-row">
              <span className="detail-label">Status</span>
              <span className="detail-value brand-color">{isPaid ? 'BERHASIL' : 'PENDING'}</span>
            </div>

            <div className="detail-row">
              <span className="detail-label">Metode Bayar</span>
              <span className="detail-value">{order.payment_method?.toUpperCase() || 'CASH'}</span>
            </div>

            <div className="detail-row" style={{ borderBottom: '1px solid #F1F5F9' }}>
              <span className="detail-label">Toko</span>
              <span className="detail-value">{store?.name?.toUpperCase()}</span>
            </div>

            {/* List Item Section */}
            <div style={{ marginTop: 24, marginBottom: 10 }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: '#6B7280', marginBottom: 12, letterSpacing: '0.05em' }}>RINCIAN PRODUK</div>
              <div className="item-list">
                {items.map(i => (
                  <div key={i.id} className="item-row">
                    <span style={{ fontWeight: 600 }}>{i.qty}x {i.product_name}</span>
                    <span style={{ fontWeight: 700 }}>{fmtIDR(i.qty * i.price)}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="detail-row">
              <span className="detail-label">Total Bayar</span>
              <span className="detail-value" style={{ fontSize: 16 }}>{fmtIDR(total)}</span>
            </div>

            <div className="detail-row" style={{ marginTop: 10, borderTop: 'none', background: '#F8FAFC', padding: '12px', borderRadius: '8px' }}>
              <span className="detail-label" style={{ fontSize: 12 }}>Pesan dari Toko</span>
              <span className="detail-value" style={{ fontSize: 12, fontWeight: 500, fontStyle: 'italic' }}>
                {store?.printer_footer_text || 'Terima kasih atas kunjungan Anda.'}
              </span>
            </div>
          </div>
          
          <div style={{ padding: '20px', textAlign: 'center', background: '#F4F7FA', fontSize: 11, color: '#94A3B8', fontWeight: 600 }}>
             Transaksi dilindungi oleh <span style={{ color: brand }}>maret.in</span>
          </div>
        </div>

        <div className="btn-container no-print">
          <button className="btn-pill btn-primary" onClick={() => window.print()}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
               <path d="M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2M6 14h12v8H6z" />
            </svg>
            Simpan / Cetak Bukti
          </button>

          {storeWA && (
            <a href={`https://wa.me/${storeWA}`} target="_blank" rel="noreferrer" className="btn-pill btn-whatsapp">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                 <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
              </svg>
              Hubungi Toko
            </a>
          )}
        </div>
      </div>
    </>
  )
}
