'use client'
import { useState, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { useSearchParams } from 'next/navigation'
import type { Store, Product } from '@/types'
import TabBar from '@/components/ui/TabBar'
import { toast } from '@/components/ui/Toast'
import DuoIcon from '@/components/ui/DuoIcon'

function Portal({ children }: { children: React.ReactNode }) {
  const [mounted, setMounted] = useState(false)
  useEffect(() => { setMounted(true) }, [])
  if (!mounted) return null
  return createPortal(children, document.body)
}

function StockMovementModal({
  product,
  type, // 'in' | 'out' | 'adjustment'
  onClose,
  onSave,
  storeId,
}: {
  product: Product
  type: 'in' | 'out' | 'adjustment'
  onClose: () => void
  onSave: () => void
  storeId: string
}) {
  const [qty, setQty] = useState(1)
  const [hpp, setHpp] = useState(product.cost_price || 0)
  const [notes, setNotes] = useState('')
  const [reference, setReference] = useState('')
  const [saving, setSaving] = useState(false)

  async function handleSave() {
    setSaving(true)

    const qtyChange = type === 'out' ? -Math.abs(qty) : Math.abs(qty)
    const newStock = product.stock + qtyChange

    try {
      // Update stok produk via API
      const updRes = await fetch(`/api/products/${product.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          stock: newStock,
          ...(type === 'in' && hpp > 0 ? { cost_price: hpp } : {}),
        })
      })
      
      if (!updRes.ok) {
        const err = await updRes.json()
        toast.error('Gagal memperbarui stok', err.error)
        setSaving(false)
        return
      }

      // Catat mutasi stok via API
      await fetch('/api/stock-movements', {
        method: 'POST',
        body: JSON.stringify({
          store_id: storeId,
          product_id: product.id,
          type,
          qty: Math.abs(qty),
          qty_before: product.stock,
          qty_after: newStock,
          hpp_per_unit: hpp,
          notes,
          reference,
        })
      })

      toast.success('Stok berhasil diperbarui!')
      onSave()
      onClose()
    } catch (err: any) {
      toast.error('Terjadi kesalahan', err.message)
    } finally {
      setSaving(false)
    }
  }

  const typeConfig = {
    in: { label: 'Stok Masuk', color: '#16A34A', bg: '#F0FDF4', icon: 'ArrowDownCircle' },
    out: { label: 'Stok Keluar', color: '#DC2626', bg: '#FEF2F2', icon: 'ArrowUpCircle' },
    adjustment: { label: 'Penyesuaian Stok', color: '#D97706', bg: '#FEF9C3', icon: 'Settings' },
  }
  const cfg = typeConfig[type]

  return (
    <Portal>
      <div onClick={e => { if (e.target === e.currentTarget) onClose() }}
        style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 99999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
        <div onClick={e => e.stopPropagation()}
          style={{ background: '#fff', borderRadius: 20, padding: 28, width: '100%', maxWidth: 440, boxShadow: '0 24px 64px rgba(0,0,0,0.25)' }}>
          
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 20 }}>
            <div>
              <h2 style={{ fontSize: 17, fontWeight: 700, margin: '0 0 4px', display: 'flex', alignItems: 'center', gap: 10 }}>
                <DuoIcon name={cfg.icon as any} size={20} color={cfg.color} /> {cfg.label}
              </h2>
              <p style={{ fontSize: 13, color: '#6B6860', margin: 0 }}>{product.name}</p>
            </div>
            <button onClick={onClose} style={{ background: '#F5F4F1', border: 'none', borderRadius: '50%', width: 32, height: 32, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <DuoIcon name="X" size={16} color="#6B6860" />
            </button>
          </div>

          <div style={{ background: '#FAFAF9', borderRadius: 12, padding: '12px 16px', marginBottom: 16, display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ fontSize: 13, color: '#6B6860' }}>Stok sekarang</span>
            <span style={{ fontSize: 16, fontWeight: 700 }}>{product.stock} {product.unit}</span>
          </div>

          <div style={{ marginBottom: 14 }}>
            <label style={{ fontSize: 12, color: '#6B6860', display: 'block', marginBottom: 4, fontWeight: 500 }}>
              Jumlah {type === 'adjustment' ? '(stok baru)' : ''}
            </label>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <button onClick={() => setQty(q => Math.max(1, q - 1))}
                style={{ width: 36, height: 36, borderRadius: 8, border: '1px solid #E8E6E1', background: '#fff', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <DuoIcon name="Minus" size={16} color="#1A1916" />
              </button>
              <input type="number" value={qty} onChange={e => setQty(parseInt(e.target.value) || 0)} min={0}
                style={{ flex: 1, padding: '8px 12px', border: '1px solid #E8E6E1', borderRadius: 8, fontSize: 16, textAlign: 'center', fontWeight: 700, outline: 'none' }} />
              <button onClick={() => setQty(q => q + 1)}
                style={{ width: 36, height: 36, borderRadius: 8, border: '1px solid #E8E6E1', background: '#fff', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <DuoIcon name="Plus" size={16} color="#1A1916" />
              </button>
            </div>
          </div>

          {type === 'in' && (
            <div style={{ marginBottom: 14 }}>
              <label style={{ fontSize: 12, color: '#6B6860', display: 'block', marginBottom: 4, fontWeight: 500 }}>
                HPP per Unit (opsional)
              </label>
              <input type="number" value={hpp} onChange={e => setHpp(parseInt(e.target.value) || 0)}
                placeholder="Rp 0"
                style={{ width: '100%', padding: '9px 12px', border: '1px solid #E8E6E1', borderRadius: 10, fontSize: 13, outline: 'none' }} />
            </div>
          )}

          <div style={{ marginBottom: 14 }}>
            <label style={{ fontSize: 12, color: '#6B6860', display: 'block', marginBottom: 4, fontWeight: 500 }}>
              No. Referensi (opsional)
            </label>
            <input type="text" value={reference} onChange={e => setReference(e.target.value)}
              placeholder="No. PO, No. Invoice, dll..."
              style={{ width: '100%', padding: '9px 12px', border: '1px solid #E8E6E1', borderRadius: 10, fontSize: 13, outline: 'none' }} />
          </div>

          <div style={{ marginBottom: 20 }}>
            <label style={{ fontSize: 12, color: '#6B6860', display: 'block', marginBottom: 4, fontWeight: 500 }}>
              Catatan (opsional)
            </label>
            <textarea value={notes} onChange={e => setNotes(e.target.value)}
              placeholder="Keterangan tambahan..."
              rows={2}
              style={{ width: '100%', padding: '9px 12px', border: '1px solid #E8E6E1', borderRadius: 10, fontSize: 13, outline: 'none', resize: 'none' }} />
          </div>

          <div style={{ background: cfg.bg, borderRadius: 10, padding: '10px 14px', marginBottom: 16, border: `1px solid ${cfg.color}30` }}>
            <p style={{ fontSize: 13, margin: 0, color: cfg.color, fontWeight: 600 }}>
              {type === 'adjustment' ? `Stok akan diubah menjadi: ${qty} ${product.unit || 'pcs'}` :
               type === 'in' ? `Stok setelah masuk: ${product.stock + qty} ${product.unit || 'pcs'}` :
               `Stok setelah keluar: ${Math.max(0, product.stock - qty)} ${product.unit || 'pcs'}`}
            </p>
          </div>

            <button onClick={handleSave} disabled={saving}
            style={{
              width: '100%', padding: '12px', borderRadius: 12,
              background: saving ? '#E8E6E1' : cfg.color,
              color: '#fff', border: 'none', cursor: saving ? 'not-allowed' : 'pointer',
              fontSize: 14, fontWeight: 700,
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8
            }}>
            {saving ? <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><DuoIcon name="Loader2" size={18} color="#fff" className="animate-spin" /> Menyimpan...</div> : <><DuoIcon name={cfg.icon as any} size={18} color="#fff" /> Simpan {cfg.label}</>}
          </button>
        </div>
      </div>
    </Portal>
  )
}

const WAREHOUSE_TABS = [
  { label: 'Stok Gudang',  href: '/warehouse',          },
  { label: 'Mutasi Stok',  href: '/warehouse?tab=mutasi', tab: 'mutasi' },
]

export default function WarehouseClient({ store, initialProducts }: { store: Store; initialProducts: Product[] }) {
  const [products, setProducts] = useState(initialProducts)
  const [search, setSearch] = useState('')
  const [movements, setMovements] = useState<any[]>([])
  
  const [stockModal, setStockModal] = useState<{ product: Product, type: 'in' | 'out' | 'adjustment' } | null>(null)
  const [selectedProducts, setSelectedProducts] = useState<string[]>([])

  const searchParams = useSearchParams()
  const activeTab = searchParams.get('tab') || 'stok'

  useEffect(() => {
    if (activeTab === 'mutasi') {
      const fetchMovements = async () => {
        const res = await fetch(`/api/stock-movements?store_id=${store.id}`)
        const data = await res.json()
        if (Array.isArray(data)) setMovements(data)
      }
      fetchMovements()
    }
  }, [activeTab, store.id])

  const refreshProducts = async () => {
    const res = await fetch(`/api/products?store_id=${store.id}`)
    const data = await res.json()
    if (Array.isArray(data)) setProducts(data)
  }

  const handlePrintLabels = () => {
    const printWindow = window.open('', '_blank', 'width=400,height=600')
    if (!printWindow) return
  
    const selectedProds = selectedProducts.length > 0 
      ? products.filter(p => selectedProducts.includes(p.id))
      : products.filter(p => p.barcode || p.sku)
  
    const labelsHtml = selectedProds.map(product => `
      <div class="label">
        <p class="store-name">${store.name}</p>
        <p class="product-name">${product.name}</p>
        <p class="price">Rp ${product.price.toLocaleString('id-ID')}</p>
        ${product.barcode ? `
          <svg class="barcode" id="barcode-${product.id}"></svg>
          <p class="barcode-text">${product.barcode}</p>
        ` : ''}
        ${product.sku ? `<p class="sku">SKU: ${product.sku}</p>` : ''}
      </div>
    `).join('')
  
    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>Label Produk - ${store.name}</title>
        <script src="https://cdn.jsdelivr.net/npm/jsbarcode@3.11.5/dist/JsBarcode.all.min.js"></script>
        <style>
          * { margin: 0; padding: 0; box-sizing: border-box; }
          body { font-family: 'Courier New', monospace; }
          .labels-container { display: flex; flex-wrap: wrap; gap: 4px; padding: 4px; }
          .label { width: 50mm; border: 1px dashed #ccc; padding: 3mm; page-break-inside: avoid; text-align: center; }
          .store-name { font-size: 7pt; color: #666; margin-bottom: 1mm; }
          .product-name { font-size: 9pt; font-weight: bold; margin-bottom: 1mm; line-height: 1.2; word-break: break-word; }
          .price { font-size: 11pt; font-weight: bold; margin-bottom: 2mm; }
          .barcode { width: 100%; height: 12mm; display: block; }
          .barcode-text { font-size: 7pt; letter-spacing: 1px; margin-top: 1mm; }
          .sku { font-size: 7pt; color: #666; margin-top: 1mm; }
          @media print { body { margin: 0; } .label { border: 1px dashed #999; } @page { size: 58mm auto; margin: 2mm; } }
        </style>
      </head>
      <body>
        <div class="labels-container">${labelsHtml}</div>
        <script>
          window.onload = function() {
            ${selectedProds.filter(p => p.barcode).map(p => `
              try {
                JsBarcode('#barcode-${p.id}', '${p.barcode}', {
                  format: 'CODE128', width: 1.5, height: 40, displayValue: false, margin: 0,
                });
              } catch(e) {}
            `).join('')}
            setTimeout(() => window.print(), 500)
          }
        </script>
      </body>
      </html>
    `)
    printWindow.document.close()
  }

  const filteredProducts = products.filter(p => 
    p.name.toLowerCase().includes(search.toLowerCase()) || 
    (p.sku && p.sku.toLowerCase().includes(search.toLowerCase()))
  )

  const productsWithMargin = products
    .filter(p => p.price > 0 && p.cost_price && p.cost_price > 0)
    .map(p => ({
      ...p,
      margin: Math.round(((p.price - (p.cost_price || 0)) / p.price) * 100),
      profit: p.price - (p.cost_price || 0),
      stock_value: (p.cost_price || 0) * p.stock,
    }))
    .sort((a, b) => a.margin - b.margin)

  return (
    <div className="relative">
      <div style={{ marginBottom: 16 }}>
        <h1 style={{ fontSize: 20, fontWeight: 700, margin: '0 0 4px' }}>Gudang & Stok</h1>
        <p style={{ fontSize: 12, color: '#A3A098', margin: '0 0 16px' }}>
          Kelola stok, HPP, dan mutasi barang
        </p>
      </div>

      <TabBar tabs={WAREHOUSE_TABS} primaryColor={store.primary_color || '#16A34A'} />

      {(activeTab === 'stok' || activeTab === 'warehouse') && (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12, marginBottom: 20 }}>
            {[
              { label: 'Total Produk', value: products.length.toString(), color: '#1A1916' },
              { label: 'Total Stok', value: products.reduce((s, p) => s + p.stock, 0).toString(), color: '#1D4ED8' },
              { label: 'Stok Menipis', value: products.filter(p => p.stock <= (p.min_stock || 0)).length.toString(), color: '#D97706' },
              { label: 'Nilai Gudang', value: `Rp ${products.reduce((s, p) => s + ((p.cost_price || 0) * p.stock), 0).toLocaleString('id-ID')}`, color: '#16A34A' },
            ].map(stat => (
              <div key={stat.label} style={{
                background: '#fff', borderRadius: 14, padding: '16px 18px',
                border: '1px solid #F0EFEC',
              }}>
                <p style={{ fontSize: 11, color: '#A3A098', margin: '0 0 6px', fontWeight: 600, letterSpacing: 0.5 }}>
                  {stat.label.toUpperCase()}
                </p>
                <p style={{ fontSize: 20, fontWeight: 700, color: stat.color, margin: 0, textOverflow: 'ellipsis', overflow: 'hidden' }}>
                  {stat.value}
                </p>
              </div>
            ))}
          </div>

          <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
            <div style={{ flex: 1, position: 'relative' }}>
              <input placeholder="Cari nama atau SKU..."
                value={search} onChange={e => setSearch(e.target.value)}
                style={{ width: '100%', padding: '9px 12px 9px 36px', border: '1px solid #E8E6E1', borderRadius: 10, fontSize: 13 }} />
            </div>
            <button onClick={() => window.location.href = '/products'} style={{
              padding: '9px 16px', borderRadius: 10, border: 'none',
              background: store.primary_color || '#16A34A', color: '#fff',
              fontSize: 13, fontWeight: 600, cursor: 'pointer',
              display: 'flex', alignItems: 'center', gap: 6
            }}>
              Pengaturan Produk <DuoIcon name="ArrowRight" size={14} color="#fff" />
            </button>
            <button onClick={handlePrintLabels} style={{
              padding: '9px 16px', borderRadius: 10, border: '1px solid #E8E6E1',
              background: '#fff', fontSize: 13, cursor: 'pointer',
              display: 'flex', alignItems: 'center', gap: 6
            }}>
              <DuoIcon name="Printer" size={14} color="#6B6860" /> Print Label
            </button>
          </div>

          <div style={{ background: '#fff', borderRadius: 16, overflow: 'hidden', border: '1px solid #F0EFEC' }}>
            <div style={{
              display: 'grid',
              gridTemplateColumns: '2fr 120px 100px 90px 100px 70px 70px 140px',
              padding: '10px 16px', background: '#FAFAF9',
              borderBottom: '1px solid #F0EFEC', gap: 8,
            }}>
              {['PRODUK', 'SKU/BARCODE', 'KATEGORI', 'HPP', 'JUAL', 'MARGIN', 'STOK/MIN', 'AKSI'].map(h => (
                <span key={h} style={{ fontSize: 10, fontWeight: 600, color: '#A3A098', letterSpacing: 0.5 }}>{h}</span>
              ))}
            </div>

            <div style={{ overflowY: 'auto' }}>
              {filteredProducts.map(product => {
                const margin = product.price > 0 && product.cost_price ? Math.round(((product.price - product.cost_price) / product.price) * 100) : 0
                const isLowStock = product.stock <= (product.min_stock || 0)

                return (
                  <div key={product.id} style={{
                    display: 'grid',
                    gridTemplateColumns: '2fr 120px 100px 90px 100px 70px 70px 140px',
                    padding: '12px 16px', gap: 8,
                    borderBottom: '1px solid #F5F4F1',
                    alignItems: 'center',
                    background: isLowStock ? '#FFFBEB' : 'transparent',
                  }}>
                    <div style={{ display: 'flex', gap: 10, alignItems: 'center', overflow: 'hidden' }}>
                      {product.image_url ? (
                        <img src={product.image_url} alt="" style={{ width: 36, height: 36, borderRadius: 8, objectFit: 'cover' }} />
                      ) : (
                         <div style={{ width: 36, height: 36, borderRadius: 8, background: '#F5F4F1', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                          <DuoIcon name="Package" size={18} color="#A3A098" />
                        </div>
                      )}
                      <div style={{ overflow: 'hidden' }}>
                        <p style={{ fontSize: 13, fontWeight: 600, margin: '0 0 2px', whiteSpace: 'nowrap', textOverflow: 'ellipsis', overflow: 'hidden' }}>{product.name}</p>
                        <p style={{ fontSize: 11, color: '#A3A098', margin: 0 }}>{product.unit || 'pcs'}</p>
                      </div>
                    </div>

                    <div style={{ overflow: 'hidden' }}>
                      {product.sku && <p style={{ fontSize: 11, margin: '0 0 2px', fontFamily: 'monospace', textOverflow: 'ellipsis', overflow: 'hidden' }}>{product.sku}</p>}
                      {product.barcode && (
                        <p style={{ fontSize: 10, color: '#A3A098', margin: 0, fontFamily: 'monospace', textOverflow: 'ellipsis', overflow: 'hidden', display: 'flex', alignItems: 'center', gap: 4 }}>
                          <DuoIcon name="Tag" size={10} color="#A3A098" /> {product.barcode}
                        </p>
                      )}
                      {!product.sku && !product.barcode && <span style={{ fontSize: 11, color: '#E8E6E1' }}>—</span>}
                    </div>

                    <span style={{ fontSize: 11, color: '#6B6860', textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}>{product.category || '—'}</span>

                    <span style={{ fontSize: 12, color: '#6B6860' }}>
                      Rp {((product.cost_price as number) || 0).toLocaleString('id-ID')}
                    </span>

                    <span style={{ fontSize: 12, fontWeight: 600 }}>
                      Rp {product.price.toLocaleString('id-ID')}
                    </span>

                    <span style={{
                      fontSize: 11, fontWeight: 600,
                      color: margin >= 30 ? '#16A34A' : margin >= 15 ? '#D97706' : '#DC2626',
                    }}>
                      {margin}%
                    </span>

                    <div>
                      <p style={{ fontSize: 14, fontWeight: 700, margin: 0, color: isLowStock ? '#D97706' : '#1A1916' }}>
                        {product.stock}
                      </p>
                      <p style={{ fontSize: 9, color: isLowStock ? '#D97706' : '#A3A098', margin: 0 }}>Min {product.min_stock || 0}</p>
                    </div>

                    <div style={{ display: 'flex', gap: 4 }}>
                      <button onClick={() => setStockModal({ product, type: 'in' })}
                        style={{ padding: '4px 8px', borderRadius: 6, background: '#F0FDF4', color: '#16A34A', border: 'none', fontSize: 10, cursor: 'pointer', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 4 }}>
                        <DuoIcon name="ArrowDownCircle" size={12} color="#16A34A" /> Masuk
                      </button>
                      <button onClick={() => setStockModal({ product, type: 'out' })}
                        style={{ padding: '4px 8px', borderRadius: 6, background: '#FEF2F2', color: '#DC2626', border: 'none', fontSize: 10, cursor: 'pointer', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 4 }}>
                        <DuoIcon name="ArrowUpCircle" size={12} color="#DC2626" /> Keluar
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </>
      )}

      {activeTab === 'mutasi' && (
        <div style={{ background: '#fff', borderRadius: 16, overflow: 'hidden', border: '1px solid #F0EFEC' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead style={{ background: '#FAFAF9', fontSize: 11, color: '#A3A098' }}>
              <tr>
                <th style={{ padding: '12px 16px', fontWeight: 600 }}>WAKTU</th>
                <th style={{ padding: '12px 16px', fontWeight: 600 }}>PRODUK</th>
                <th style={{ padding: '12px 16px', fontWeight: 600 }}>TIPE</th>
                <th style={{ padding: '12px 16px', fontWeight: 600 }}>QTY</th>
                <th style={{ padding: '12px 16px', fontWeight: 600 }}>SBLM/SSDH</th>
                <th style={{ padding: '12px 16px', fontWeight: 600 }}>HPP/CATATAN</th>
              </tr>
            </thead>
            <tbody style={{ fontSize: 13 }}>
              {movements.map(m => (
                <tr key={m.id} style={{ borderTop: '1px solid #F5F4F1' }}>
                  <td style={{ padding: '12px 16px' }}>{new Date(m.created_at).toLocaleString('id-ID')}</td>
                  <td style={{ padding: '12px 16px', fontWeight: 500 }}>{m.product?.name || '-'}</td>
                  <td style={{ padding: '12px 16px' }}>
                    {m.type === 'in' ? <span style={{ color: '#16A34A', background: '#F0FDF4', padding: '2px 6px', borderRadius: 4, fontSize: 11, fontWeight: 700 }}>Masuk</span> :
                     m.type === 'out' ? <span style={{ color: '#DC2626', background: '#FEF2F2', padding: '2px 6px', borderRadius: 4, fontSize: 11, fontWeight: 700 }}>Keluar</span> :
                     <span style={{ color: '#D97706', background: '#FEF9C3', padding: '2px 6px', borderRadius: 4, fontSize: 11, fontWeight: 700 }}>Penyesuaian</span>}
                  </td>
                  <td style={{ padding: '12px 16px', fontWeight: 700 }}>{m.qty} {m.product?.unit}</td>
                  <td style={{ padding: '12px 16px', color: '#6B6860' }}>{m.qty_before} <DuoIcon name="ArrowRight" size={12} color="#A3A098" style={{ display: 'inline', verticalAlign: 'middle' }} /> {m.qty_after}</td>
                  <td style={{ padding: '12px 16px', color: '#6B6860', fontSize: 11 }}>
                    {m.hpp_per_unit > 0 && <div>Rp {m.hpp_per_unit.toLocaleString('id-ID')}</div>}
                    {m.notes && <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}><DuoIcon name="FileText" size={10} color="#A3A098" /> {m.notes}</div>}
                    {m.reference && <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}><DuoIcon name="Tag" size={10} color="#A3A098" /> {m.reference}</div>}
                  </td>
                </tr>
              ))}
              {movements.length === 0 && (
                <tr>
                  <td colSpan={6} style={{ padding: 24, textAlign: 'center', color: '#A3A098' }}>Belum ada histori pergerakan stok.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}


      {stockModal && (
        <StockMovementModal
          product={stockModal.product}
          type={stockModal.type}
          storeId={store.id}
          onClose={() => setStockModal(null)}
          onSave={refreshProducts}
        />
      )}
    </div>
  )
}
