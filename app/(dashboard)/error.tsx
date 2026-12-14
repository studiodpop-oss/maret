'use client'

import { useEffect } from 'react'
import Link from 'next/link'
import DuoIcon from '@/components/ui/DuoIcon'

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    // Optionally log the error to an error reporting service
    console.error('Dashboard Error:', error)
  }, [error])

  return (
    <div className="min-h-[80vh] flex flex-col items-center justify-center p-6 text-center">
      <div className="w-20 h-20 bg-red-50 text-red-500 rounded-full flex items-center justify-center text-4xl mb-6 shadow-sm">
        <DuoIcon name="AlertTriangle" size={40} />
      </div>
      <h2 className="text-2xl font-bold text-gray-900 mb-3 font-display">Oops! Terjadi Kesalahan</h2>
      <p className="text-gray-500 max-w-md mb-8 text-sm leading-relaxed">
        Sistem mengalami gangguan saat memproses halaman ini. Silakan coba muat ulang atau kembali ke Dashboard utama.
      </p>
      
      <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
        <button
          onClick={() => reset()}
          className="px-6 py-2.5 bg-gray-900 text-white rounded-xl font-bold text-sm hover:bg-gray-800 transition-colors shadow-md"
        >
          <div className="flex items-center justify-center gap-2">
            <DuoIcon name="RefreshCcw" size={16} color="#fff" />
            Coba Lagi
          </div>
        </button>
        <Link 
          href="/dashboard"
          className="px-6 py-2.5 bg-white border-2 border-gray-200 text-gray-700 rounded-xl font-bold text-sm hover:bg-gray-50 transition-colors"
        >
          Kembali ke Dashboard
        </Link>
      </div>

      {process.env.NODE_ENV === 'development' && (
        <div className="mt-10 p-4 bg-gray-50 rounded-lg text-left max-w-2xl w-full overflow-auto">
          <p className="text-xs font-bold text-gray-500 mb-2 uppercase tracking-wider">Error Details (Dev Only):</p>
          <pre className="text-xs text-red-600 font-mono whitespace-pre-wrap">{error.message}</pre>
        </div>
      )}
    </div>
  )
}
