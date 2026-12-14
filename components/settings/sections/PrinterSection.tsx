'use client'
import { useState } from 'react'
import type { Store, NotificationSettings } from '@/types'
import DuoIcon from '@/components/ui/DuoIcon'
import ReceiptView, { ReceiptData } from '@/components/pos/ReceiptView'

interface Props {
  store: Store
  toast: (msg: string, type?: 'success' | 'error') => void
  onStoreUpdate: (s: Store) => void
  notificationSettings: NotificationSettings | null
}

export default function PrinterSection({ store, toast, onStoreUpdate, notificationSettings }: Props) {
  const [form, setForm] = useState({
    printer_paper_size: store.printer_paper_size || '58mm',
    printer_show_logo: store.printer_show_logo ?? true,
    printer_show_address: store.printer_show_address ?? true,
    printer_show_phone: store.printer_show_phone ?? true,
    printer_footer_text: store.printer_footer_text || '',
    printer_auto_print: store.printer_auto_print ?? false,
  })
  const [saving, setSaving] = useState(false)
  
  // BPA Notice State
  const [bpaDismissed, setBpaDismissed] = useState(
    store?.printer_bpa_notice_dismissed ?? false
  )

  async function savePrinterSettings() {
    setSaving(true)
    try {
      const res = await fetch(`/api/stores/${store.id}`, {
        method: 'PATCH',
        body: JSON.stringify(form)
      })
      if (!res.ok) throw new Error('Gagal menyimpan')
      toast('Pengaturan printer berhasil disimpan')
      onStoreUpdate({ ...store, ...form })
    } catch (err: any) {
      toast('Gagal menyimpan pengaturan printer: ' + err.message, 'error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-6 fade-in">
      
      {/* BAGIAN 1 — BPA NOTICE */}
      {!bpaDismissed && (
        <div style={{
          background: 'linear-gradient(135deg, #FFFBEB 0%, #FFFFFF 100%)',
          border: '1px solid #FDE68A',
          borderLeft: '5px solid #F59E0B',
          borderRadius: '16px',
          padding: '20px 24px',
          marginBottom: '32px',
          display: 'flex',
          gap: '20px',
          alignItems: 'flex-start',
          boxShadow: '0 4px 20px -2px rgba(251, 191, 36, 0.1)',
          position: 'relative',
        }}>
          <div style={{
            width: '44px', height: '44px', flexShrink: 0,
            background: 'linear-gradient(135deg, #FEF3C7 0%, #FDE68A 100%)', 
            borderRadius: '12px',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            boxShadow: '0 2px 10px rgba(217, 119, 6, 0.1)',
          }}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none"
              stroke="#D97706" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>
              <line x1="12" y1="9" x2="12" y2="13"/>
              <line x1="12" y1="17" x2="12.01" y2="17"/>
            </svg>
          </div>

          <div style={{flex: 1}}>
            <div style={{
              fontSize: '15px', fontWeight: 800,
              color: '#92400E', marginBottom: '8px',
              letterSpacing: '-0.01em',
            }}>
              Panduan Kesehatan: Risiko BPA pada Struk Thermal
            </div>
            <div style={{fontSize: '14px', color: '#78350F', lineHeight: 1.6, opacity: 0.9}}>
              Kertas thermal mengandung <strong style={{color: '#92400E'}}>BPA (Bisphenol-A)</strong> — 
              zat kimia yang dapat terserap melalui kulit. Paparan berulang berisiko mengganggu 
              sistem hormon dan metabolisme.
            </div>
            
            <div style={{
              background: 'rgba(217, 119, 6, 0.05)',
              borderRadius: '10px',
              padding: '12px 16px',
              marginTop: '16px',
              border: '1px dashed rgba(217, 119, 6, 0.2)',
            }}>
              <div style={{ fontSize: '13px', color: '#92400E', lineHeight: 1.6 }}>
                <strong>Tips Aman:</strong> Cuci tangan setelah memegang struk · 
                Gunakan sarung tangan · Aktifkan <strong>Digital Invoice</strong> sebagai solusi ramah lingkungan.
              </div>
            </div>

            <div style={{
              display: 'flex', gap: '16px', marginTop: '20px',
              flexWrap: 'wrap', alignItems: 'center',
            }}>
              <a
                href="https://www.who.int/news-room/fact-sheets/detail/chemical-safety"
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  fontSize: '13px', color: '#D97706',
                  fontWeight: 600,
                  display: 'flex', alignItems: 'center', gap: '4px',
                }}
              >
                Pelajari Risikonya (WHO)
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path><polyline points="15 3 21 3 21 9"></polyline><line x1="10" y1="14" x2="21" y2="3"></line></svg>
              </a>
              <button
                type="button"
                onClick={async () => {
                  setBpaDismissed(true)
                  const res = await fetch(`/api/stores/${store.id}`, {
                    method: 'PATCH',
                    body: JSON.stringify({ printer_bpa_notice_dismissed: true })
                  })
                  if (res.ok) {
                    onStoreUpdate({ ...store, printer_bpa_notice_dismissed: true })
                  }
                }}
                style={{
                  fontSize: '13px', color: '#A3A098',
                  background: 'transparent', border: 'none',
                  cursor: 'pointer', fontWeight: 500,
                  marginLeft: 'auto',
                }}
              >
                Ingatkan nanti
              </button>
              <button
                type="button"
                onClick={async () => {
                  setBpaDismissed(true)
                  const res = await fetch(`/api/stores/${store.id}`, {
                    method: 'PATCH',
                    body: JSON.stringify({ printer_bpa_notice_dismissed: true })
                  })
                  if (res.ok) {
                    onStoreUpdate({ ...store, printer_bpa_notice_dismissed: true })
                  }
                }}
                style={{
                  fontSize: '13px', color: '#92400E',
                  background: '#FEF3C7', border: '1px solid #FDE68A',
                  padding: '6px 12px', borderRadius: '8px',
                  cursor: 'pointer', fontWeight: 600,
                }}
              >
                Saya Mengerti, Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Ukuran Kertas */}
      <div className="bg-white rounded-xl border p-5">
        <h3 className="font-medium mb-4">Ukuran Kertas</h3>
        <div className="grid grid-cols-2 gap-3">
          
          <button type="button"
            onClick={() => setForm(f => ({...f, printer_paper_size: '58mm'}))}
            className={`p-4 rounded-xl border-2 text-left transition-all ${
              form.printer_paper_size === '58mm'
                ? 'border-[var(--primary)] bg-[var(--primary)]/5'
                : 'border-gray-200 hover:border-gray-300'
            }`}>
            <div className="flex justify-center mb-3">
              <div className="bg-white border-2 border-gray-300 rounded shadow-sm flex flex-col items-center py-2 px-1"
                style={{ width: 40, minHeight: 64 }}>
                <div className="w-6 h-1 bg-gray-200 rounded mb-1" />
                <div className="w-5 h-0.5 bg-gray-100 rounded mb-0.5" />
                <div className="w-5 h-0.5 bg-gray-100 rounded mb-0.5" />
                <div className="w-5 h-0.5 bg-gray-100 rounded mb-0.5" />
                <div className="w-4 h-0.5 bg-gray-100 rounded mb-0.5" />
                <div className="w-6 h-0.5 bg-gray-100 rounded" />
              </div>
            </div>
            <div className="text-sm font-semibold">58mm</div>
            <div className="text-xs text-gray-400 mt-0.5">
              ~32 karakter/baris
            </div>
            <div className="text-xs text-gray-400">
              Printer mini / portabel
            </div>
          </button>

          <button type="button"
            onClick={() => setForm(f => ({...f, printer_paper_size: '80mm'}))}
            className={`p-4 rounded-xl border-2 text-left transition-all ${
              form.printer_paper_size === '80mm'
                ? 'border-[var(--primary)] bg-[var(--primary)]/5'
                : 'border-gray-200 hover:border-gray-300'
            }`}>
            <div className="flex justify-center mb-3">
              <div className="bg-white border-2 border-gray-300 rounded shadow-sm flex flex-col items-center py-2 px-1"
                style={{ width: 56, minHeight: 64 }}>
                <div className="w-10 h-1 bg-gray-200 rounded mb-1" />
                <div className="w-9 h-0.5 bg-gray-100 rounded mb-0.5" />
                <div className="w-9 h-0.5 bg-gray-100 rounded mb-0.5" />
                <div className="w-8 h-0.5 bg-gray-100 rounded mb-0.5" />
                <div className="w-7 h-0.5 bg-gray-100 rounded mb-0.5" />
                <div className="w-10 h-0.5 bg-gray-100 rounded" />
              </div>
            </div>
            <div className="text-sm font-semibold">80mm</div>
            <div className="text-xs text-gray-400 mt-0.5">
              ~48 karakter/baris
            </div>
            <div className="text-xs text-gray-400">
              Printer kasir standar
            </div>
          </button>

        </div>
      </div>

      {/* Isi Struk */}
      <div className="bg-white rounded-xl border p-5">
        <h3 className="font-medium mb-4">Isi Struk</h3>
        <div className="space-y-3">
          {[
            { key: 'printer_show_logo', label: 'Tampilkan Logo Toko', desc: 'Logo muncul di bagian atas struk' },
            { key: 'printer_show_address', label: 'Tampilkan Alamat', desc: 'Alamat toko di bawah nama toko' },
            { key: 'printer_show_phone', label: 'Tampilkan No. Telepon', desc: 'Nomor WA/telepon toko' },
            { key: 'printer_auto_print', label: 'Auto Print Setelah Transaksi', desc: 'Langsung cetak tanpa konfirmasi' },
          ].map(item => (
            <div key={item.key} className="flex items-center justify-between py-2 border-b last:border-0 border-gray-100">
              <div>
                <p className="text-sm font-medium">{item.label}</p>
                <p className="text-xs text-gray-400">{item.desc}</p>
              </div>
              <button
                type="button"
                onClick={() => setForm(f => ({ ...f, [item.key]: !f[item.key as keyof typeof f] }))}
                className={`relative inline-flex h-5 w-9 rounded-full transition-colors flex-shrink-0 focus:outline-none ${
                  form[item.key as keyof typeof form] ? 'bg-[#C4622A]' : 'bg-gray-200'
                }`}
                style={form[item.key as keyof typeof form] ? { backgroundColor: store.primary_color || '#16A34A' } : {}}
              >
                <span className={`inline-block h-4 w-4 rounded-full bg-white shadow transition-transform mt-0.5 transform ${
                  form[item.key as keyof typeof form] ? 'translate-x-4' : 'translate-x-0.5'
                }`} />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* BERBAGI INVOICE DIGITAL VIA WA */}
      <div className="bg-white rounded-xl border p-5">
        <h3 className="font-medium mb-1">Struk Digital via WhatsApp</h3>
        <p className="text-xs text-gray-500 leading-relaxed">
          Setelah transaksi di Kasir, tombol &quot;Kirim via WhatsApp&quot; membuka WhatsApp (wa.me) berisi link struk
          digital, jadi tidak perlu cetak kertas. Pengiriman otomatis lewat WA gateway berbayar tidak tersedia
          di versi open-source.
        </p>
      </div>

      {/* Footer Struk */}
      <div className="bg-white rounded-xl border p-5">
        <h3 className="font-medium mb-1">Pesan Footer</h3>
        <p className="text-xs text-gray-400 mb-3">
          Tampil di bagian bawah setiap struk
        </p>
        <textarea
          value={form.printer_footer_text}
          onChange={e => setForm(f => ({ ...f, printer_footer_text: e.target.value }))}
          rows={2}
          maxLength={100}
          placeholder="Terima kasih sudah berbelanja!"
          className="input w-full resize-none border p-3 rounded"
        />
        <p className="text-xs text-gray-400 mt-1 text-right">
          {form.printer_footer_text?.length ?? 0}/100
        </p>
      </div>

      {/* Preview Struk */}
      <div className="bg-white rounded-xl border p-5">
        <h3 className="font-medium mb-4">Preview Struk</h3>
        <div className="flex justify-center bg-[#FAFAF9] py-10 rounded-xl border border-dashed border-gray-200">
          <ReceiptView 
            store={{ ...store, ...form }} 
            isPreview={true}
            receipt={{
              order: { id: 'TRX-001', created_at: new Date().toISOString() },
              items: [
                { name: 'Contoh Produk A', qty: 1, price: 75000 },
                { name: 'Contoh Produk B', qty: 2, price: 45000 },
              ],
              subtotal: 165000,
              discount: 0,
              grandTotal: 165000,
              payMethod: 'cash',
              paid: 200000,
              change: 35000,
              notes: 'Ini adalah contoh catatan peasanan'
            }}
          />
        </div>
        <p className="text-xs text-gray-400 text-center mt-3 lowercase">
          Preview Kasir {form.printer_paper_size} (Tampilan Modern)
        </p>
      </div>

      {/* Standard Save Button */}
      <div className="pt-6">
        <button
          onClick={savePrinterSettings}
          disabled={saving}
          className="btn text-sm font-bold px-8 py-3 rounded-xl transition-all active:scale-[0.98] shadow-md hover:opacity-90"
          style={{ background: store.primary_color || '#16A34A', color: 'white', opacity: saving ? 0.7 : 1 }}>
          {saving ? 'Menyimpan…' : 'Simpan Pengaturan Printer'}
        </button>
      </div>

    </div>
  )
}
