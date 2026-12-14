'use client'
import { Suspense } from 'react'

export default function PrintQRPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center font-bold">Memuat...</div>}>
      <PrintContent />
    </Suspense>
  )
}

import { useSearchParams } from 'next/navigation'

function PrintContent() {
  const searchParams = useSearchParams()
  const url = searchParams.get('url') || ''
  const name = searchParams.get('name') || 'MEJA'
  const store = searchParams.get('store') || 'TOKO'

  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(url)}`

  return (
    <div className="min-h-screen bg-neutral-50 flex items-center justify-center p-8 print:p-0 print:bg-white">
      <div className="max-w-xs w-full bg-white shadow-2xl rounded-[2.5rem] border border-neutral-100 p-10 text-center space-y-8 print:shadow-none print:border-none print:max-w-full">
        <div className="space-y-3">
          <div className="inline-block px-4 py-1 bg-neutral-900 text-white rounded-full text-[10px] font-black tracking-[0.2em] mb-2 uppercase">
            {store}
          </div>
          <h1 className="text-3xl font-black text-neutral-900 leading-tight">Scan & Order</h1>
          <p className="text-sm text-neutral-400 font-medium">Silakan scan kode di bawah untuk mulai memesan langsung dari meja Anda.</p>
        </div>

        <div className="relative group">
          <div className="absolute -inset-4 bg-neutral-100 rounded-[2rem] scale-95 opacity-0 group-hover:opacity-100 transition-all duration-500"></div>
          <div className="relative aspect-square bg-white border-[6px] border-neutral-950 rounded-[2rem] p-6 shadow-xl">
            <img src={qrUrl} alt="QR Code" className="w-full h-full" />
          </div>
        </div>

        <div className="space-y-4">
          <div className="bg-neutral-950 text-white py-4 px-8 rounded-2xl shadow-xl inline-block transform -rotate-1 hover:rotate-0 transition-transform duration-300">
            <span className="text-3xl font-black">{name}</span>
          </div>
        </div>

        <div className="pt-6 border-t border-dashed border-neutral-200">
           <p className="text-[10px] text-neutral-300 font-mono break-all line-clamp-1">{url}</p>
        </div>

        <button 
          onClick={() => window.print()}
          className="mt-8 w-full py-4 bg-neutral-900 text-white font-bold rounded-2xl hover:bg-neutral-800 transition-all active:scale-[0.98] print:hidden shadow-lg"
        >
          CETAK SEKARANG
        </button>
      </div>

      <style dangerouslySetInnerHTML={{ __html: `
        @media print {
          @page { margin: 0; }
          body { background: white !important; -webkit-print-color-adjust: exact; }
          .print\\:hidden { display: none !important; }
          .print\\:p-0 { padding: 0 !important; }
          .print\\:shadow-none { box-shadow: none !important; }
          .print\\:border-none { border: none !important; }
        }
      ` }} />
    </div>
  )
}
