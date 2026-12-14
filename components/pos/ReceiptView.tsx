import React from 'react'
import type { Store, Order, OrderItem } from '@/types'

export interface ReceiptData {
  order: any
  items: any[]
  subtotal: number
  discount: number
  grandTotal: number
  payMethod: string
  paid: number
  change: number
  notes?: string
}

interface Props {
  store: Store
  receipt: ReceiptData
  isPreview?: boolean
}

const PAY_METHODS = [
  { key: 'cash', label: 'Cash' },
  { key: 'qris', label: 'QRIS' },
  { key: 'bank', label: 'Transfer' }
]

const contrastColor = (hex: string) => {
  const r = parseInt(hex.slice(1, 3), 16)
  const g = parseInt(hex.slice(3, 5), 16)
  const b = parseInt(hex.slice(5, 7), 16)
  const yiq = (r * 299 + g * 587 + b * 114) / 1000
  return yiq >= 128 ? '#000000' : '#ffffff'
}

export default function ReceiptView({ store, receipt, isPreview = false }: Props) {
  const color = store.primary_color || '#16A34A'
  const methodLabel = PAY_METHODS.find(m => m.key === receipt.payMethod)?.label ?? receipt.payMethod
  const fmt = (n: number) => `Rp. ${n.toLocaleString('id-ID')}`
  
  // 58mm printing width simulation
  const paperWidth = store.printer_paper_size === '80mm' ? '300px' : '220px'

  return (
    <div className={isPreview ? 'receipt-preview' : 'receipt-actual'}>
      <link href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;700&family=JetBrains+Mono:wght@400;700&display=swap" rel="stylesheet" />
      <style>{`
        @media print {
          @page { margin: 0; size: auto; }
          html, body {
            margin: 0 !important;
            padding: 0 !important;
            height: auto !important;
            background: white !important;
          }
          body > :not(#print-receipt-portal) { display: none !important; }
          
          #print-receipt-portal {
            display: block !important;
            position: absolute;
            left: 0;
            top: 0;
            width: ${paperWidth} !important;
          }

          .receipt-container { 
            width: ${paperWidth} !important;
            max-width: ${paperWidth} !important;
            margin: 0 !important;
            padding: 8px !important;
            box-shadow: none !important;
            border: none !important;
            border-radius: 0 !important;
            font-family: 'JetBrains Mono', monospace !important;
            color: #000 !important;
          }
          .receipt-container * { 
            color: #000 !important; 
            opacity: 1 !important;
            font-weight: 600 !important;
          }
          .dashed-line { border-top: 1px dashed #000 !important; margin: 10px 0 !important; }
          h2, .item-name, .item-total { font-weight: 800 !important; }
        }
        
        .receipt-container {
          background: white;
          border-radius: ${isPreview ? '12px' : '0'};
          padding: 24px 20px;
          max-width: ${isPreview ? paperWidth : '400px'};
          width: 100%;
          text-align: center;
          font-family: 'JetBrains Mono', monospace;
          color: #000;
          margin: 0 auto;
          box-shadow: ${isPreview ? '0 10px 25px -5px rgba(0,0,0,0.1)' : 'none'};
        }

        .dashed-line {
          border-top: 1px dashed #ddd;
          margin: 12px 0;
          width: 100%;
        }

        .info-row {
          display: flex;
          justify-content: space-between;
          font-size: 11px;
          margin-bottom: 4px;
          text-align: left;
        }

        .item-row {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          text-align: left;
          margin-bottom: 8px;
          font-size: 13px;
        }

        .item-name {
          font-family: 'Space Grotesk', sans-serif;
          font-weight: 700;
          flex: 1;
          padding-right: 10px;
        }

        .item-qty {
          width: 40px;
          text-align: left;
          opacity: 0.7;
        }

        .item-total {
          font-weight: 700;
          min-width: 90px;
          text-align: right;
        }
      `}</style>

      <div className="receipt-container">
        {/* Header - Centered Layout */}
        <div style={{ marginBottom: 16 }}>
          {store.printer_show_logo && store.logo_url && (
            <img src={store.logo_url} alt="Logo" style={{ width: 48, height: 48, objectFit: 'contain', margin: '0 auto 12px', filter: 'grayscale(1)' }} />
          )}
          <h2 style={{ fontSize: 22, fontWeight: 700, margin: '0 0 6px', fontFamily: 'Space Grotesk, sans-serif' }}>
            {store.name}
          </h2>
          <div style={{ fontSize: 11, opacity: 0.7, lineHeight: 1.5, maxWidth: '85%', margin: '0 auto' }}>
            {store.printer_show_address && store.address && <p style={{ margin: '0 0 2px' }}>{store.address}</p>}
            {store.printer_show_phone && store.phone && <p style={{ margin: 0 }}>{store.phone}</p>}
          </div>
        </div>

        <div className="dashed-line" />

        {/* Transaction Meta Info */}
        <div style={{ margin: '14px 0' }}>
          <div className="info-row">
            <span>{new Date(receipt.order.created_at).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' })}</span>
            <span>{new Date(receipt.order.created_at).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', hour12: false })}</span>
          </div>
          <div className="info-row">
            <span>Receipt Number</span>
            <span>{receipt.order.id.slice(0, 8).toUpperCase()}</span>
          </div>
          <div className="info-row">
            <span>Collected By</span>
            <span>Staff {store.name}</span>
          </div>
        </div>

        <div className="dashed-line" />

        {/* Items Section */}
        <div style={{ margin: '16px 0' }}>
          {receipt.items.map((item, i) => (
            <div key={i} className="item-row">
              <span className="item-name">{item.name}</span>
              <span className="item-qty">x{item.qty}</span>
              <span className="item-total">{fmt(item.price * item.qty)}</span>
            </div>
          ))}
        </div>

        <div className="dashed-line" />

        {/* Financial Summary */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <div className="info-row">
            <span>Subtotal</span>
            <span>{fmt(receipt.subtotal)}</span>
          </div>
          {receipt.discount > 0 && (
            <div className="info-row">
              <span>Discount</span>
              <span>-{fmt(receipt.discount)}</span>
            </div>
          )}
          
          <div className="dashed-line" />

          <div className="info-row" style={{ fontSize: 15, margin: '4px 0', alignItems: 'baseline' }}>
            <span style={{ fontWeight: 800 }}>Total</span>
            <span style={{ fontWeight: 900, minWidth: 100, textAlign: 'right' }}>{fmt(receipt.grandTotal)}</span>
          </div>

          <div className="info-row">
            <span>{methodLabel}</span>
            <span>{fmt(receipt.payMethod === 'cash' ? receipt.paid : receipt.grandTotal)}</span>
          </div>

          {receipt.payMethod === 'cash' && receipt.change > 0 && (
            <div className="info-row">
              <span>Kembali</span>
              <span>{fmt(receipt.change)}</span>
            </div>
          )}
        </div>

        <div className="dashed-line" />

        {/* Footer */}
        <div style={{ marginTop: 12 }}>
          {store.printer_footer_text ? (
            <p style={{ fontSize: 11, margin: '0 0 8px', fontWeight: 700, fontFamily: 'Space Grotesk, sans-serif' }}>
              {store.printer_footer_text}
            </p>
          ) : (
            <p style={{ fontSize: 10, margin: '0 0 6px', fontWeight: 600, opacity: 0.8 }}>*** Terima Kasih ***</p>
          )}
          <p style={{ fontSize: 8, marginTop: 8, opacity: 0.3, letterSpacing: '0.15em', fontWeight: 700 }}>POWERED BY MARET.IN</p>
        </div>
      </div>
    </div>
  )
}
