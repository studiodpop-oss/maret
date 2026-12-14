'use client'
import DuoIcon from '@/components/ui/DuoIcon'
import { useRouter } from 'next/navigation'

export default function PaymentRequired({ store }: { store: any }) {
  const router = useRouter()

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' })
    router.push('/login')
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-[#FDFCFB]">
      <div className="max-w-md w-full text-center fade-in">
        <div className="w-20 h-20 bg-[#F5EBE0] rounded-3xl flex items-center justify-center mx-auto mb-8 animate-bounce">
          <DuoIcon name="CreditCard" size={40} color="#3D1F0D" />
        </div>
        
        <h1 className="text-2xl font-display font-bold text-[#1A1916] mb-3">
          Pembayaran Diperlukan
        </h1>
        <p className="text-[#6B6860] mb-8 leading-relaxed">
          Toko <span className="font-bold text-[#3D1F0D]">"{store.name}"</span> sedang menunggu verifikasi pembayaran paket <span className="capitalize font-bold">{store.plan}</span>. Silakan hubungi admin untuk aktivasi manual.
        </p>

        <div className="card p-6 bg-white border-[#F5EBE0] mb-8 text-left">
          <p className="text-xs font-bold text-[#A3A098] uppercase tracking-widest mb-4">Metode Pembayaran Manual</p>
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#F5F4F1] flex items-center justify-center font-bold text-[#3D1F0D]">BCA</div>
              <div>
                <p className="text-sm font-bold">1234-5678-90</p>
                <p className="text-xs text-[#6B6860]">a.n PT Maret POS Indonesia</p>
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-3">
          <a href="https://wa.me/6289628147748" target="_blank" className="w-full py-4 bg-[#3D1F0D] text-white rounded-2xl font-bold flex items-center justify-center gap-2 hover:opacity-90 transition-all">
            <DuoIcon name="MessageSquare" size={20} color="#fff" /> Konfirmasi via WhatsApp
          </a>

          <div className="grid grid-cols-2 gap-3">
            <button 
              onClick={() => window.location.reload()} 
              className="py-3 bg-white border-2 border-[#F5EBE0] text-[#3D1F0D] rounded-2xl font-bold flex items-center justify-center gap-2 hover:bg-[#FDFCFB] transition-all text-sm"
            >
              <DuoIcon name="RefreshCcw" size={16} color="#3D1F0D" /> Cek Status
            </button>

            <button 
              onClick={async () => {
                if (confirm('Gunakan fitur gratis (Trial) sekarang? Anda tetap bisa upgrade ke Enterprise nanti setelah admin memverifikasi pembayaran.')) {
                  const res = await fetch('/api/stores/use-free-plan', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ storeId: store.id })
                  })
                  if (res.ok) window.location.reload()
                  else alert('Gagal mengaktifkan fitur gratis.')
                }
              }}
              className="py-3 bg-white border-2 border-[#F5EBE0] text-[#8A7060] rounded-2xl font-bold flex items-center justify-center gap-2 hover:bg-[#FDFCFB] transition-all text-sm"
            >
              <DuoIcon name="Zap" size={16} color="#8A7060" /> Fitur Gratis
            </button>
          </div>
          
          <div className="mt-2 p-4 rounded-xl bg-[#F5F4F1] text-[10px] text-[#8A7060] leading-relaxed">
            Halaman ini akan otomatis terbuka setelah toko Anda diaktifkan. 
            Anda juga bisa masuk menggunakan <strong>Fitur Gratis</strong> selagi menunggu.
          </div>

          <button onClick={handleLogout} className="text-xs font-bold text-[#A3A098] hover:text-[#3D1F0D] transition-all py-2 mt-2">
            Logout & Ganti Akun
          </button>
        </div>
      </div>
    </div>
  )
}
