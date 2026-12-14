'use client'
import Link from 'next/link'
import DuoIcon from './DuoIcon'

interface ProFeatureLockProps {
  tabName: string
  color: string
}

export default function ProFeatureLock({ tabName, color }: ProFeatureLockProps) {
  return (
    <div className="fade-in max-w-2xl mx-auto text-center py-14 px-4 border border-[#E8E6E1] bg-white rounded-[2rem] mt-8 shadow-sm relative overflow-hidden group">
      <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-br opacity-5 rounded-bl-[100px] transition-transform group-hover:scale-110" style={{ background: `linear-gradient(to bottom right, ${color}, transparent)` }} />
      <div className="absolute top-0 left-0 w-full h-1.5" style={{ background: `linear-gradient(90deg, ${color}, #8B5CF6)` }} />
      
      <div className="relative z-10 flex flex-col items-center">
        <div className="w-16 h-16 rounded-2xl mb-5 flex items-center justify-center border-4 border-white shadow-md relative group-hover:-translate-y-1 transition-transform" style={{ backgroundColor: `${color}15` }}>
          <DuoIcon name="Lock" size={24} color={color} />
          <div className="absolute -top-2 -right-2 bg-gradient-to-r from-amber-400 to-orange-500 text-white w-6 h-6 rounded-full flex items-center justify-center shadow-sm">
            <DuoIcon name="Star" size={10} color="#fff" />
          </div>
        </div>

        <h3 className="text-2xl font-black text-[#1A1916] mb-3 tracking-tight">Eksklusif Paket Pro</h3>
        <p className="text-[#6B6860] mb-8 max-w-md mx-auto text-sm leading-relaxed">
          Modul <span className="font-bold text-[#1A1916]">{tabName}</span> dirancang khusus untuk operasional skala tinggi. Upgrade untuk membuka batas limitasi bisnis Anda.
        </p>

        <div className="bg-orange-50 border border-orange-100/50 rounded-2xl p-5 inline-block text-left mb-8 max-w-sm w-full mx-auto shadow-sm relative overflow-hidden">
          <div className="absolute top-0 right-0 p-2 opacity-10">
            <DuoIcon name="Clock" size={64} color="#EA580C" />
          </div>
          <div className="flex items-start gap-3 relative z-10">
            <div className="pt-0.5"><DuoIcon name="Zap" size={16} color="#EA580C" /></div>
            <div>
              <p className="text-[10px] font-black text-orange-600 uppercase tracking-widest mb-1.5">Penawaran Waktu Terbatas!</p>
              <p className="text-xs text-orange-800/80 font-medium leading-relaxed">Sisa beberapa kuota untuk harga promo bulan ini. Amankan promo <strong className="text-orange-900 border-b border-orange-900/30">Hemat 2 Bulan</strong> sekarang sebelum habis.</p>
            </div>
          </div>
        </div>

        <Link href="/settings?tab=billing" className="inline-flex items-center justify-center px-8 py-3.5 rounded-xl text-white font-bold text-sm shadow-md hover:shadow-lg transition-all active:scale-[0.98] gap-2" style={{ backgroundColor: color }}>
          Upgrade ke Pro
          <DuoIcon name="ArrowRight" size={16} color="currentColor" />
        </Link>
      </div>
    </div>
  )
}
