import Link from 'next/link'

export default function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-[#FAFAF9]">
      <div className="text-center">
        <p className="text-7xl font-black text-[#E8E6E1] mb-4">404</p>
        <h1 className="text-2xl font-display font-bold mb-2">Halaman tidak ditemukan</h1>
        <p className="text-[#6B6860] mb-8">Toko atau halaman yang kamu cari tidak ada.</p>
        <Link href="/" className="btn-primary text-sm">
          Kembali ke Beranda
        </Link>
      </div>
    </div>
  )
}
