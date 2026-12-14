'use client'

import { useState, useEffect } from 'react'
import DuoIcon from '@/components/ui/DuoIcon'
import { toast } from '@/components/ui/Toast'

const CATEGORIES = [
  { id: 'feedback', label: 'Feedback', desc: 'Saran umum untuk aplikasi' },
  { id: 'feature_request', label: 'Fitur Baru', desc: 'Permintaan fitur tambahan' },
  { id: 'bug_report', label: 'Bug Report', desc: 'Laporan masalah teknis' },
  { id: 'other', label: 'Lainnya', desc: 'Pertanyaan atau hal lainnya' },
]

export default function SupportSection({ store }: { store: any }) {
  const [loading, setLoading] = useState(false)
  const [history, setHistory] = useState<any[]>([])
  const [activeCategory, setActiveCategory] = useState('feedback')
  const [subject, setSubject] = useState('')
  const [message, setMessage] = useState('')

  useEffect(() => {
    fetchHistory()
  }, [])

  const fetchHistory = async () => {
    const res = await fetch(`/api/feedback?store_id=${store.id}`)
    const data = res.ok ? await res.json() : []
    setHistory(Array.isArray(data) ? data : [])
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!subject || !message) {
      toast.error('Gagal', 'Subjek dan pesan wajib diisi')
      return
    }

    setLoading(true)
    const res = await fetch('/api/feedback', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ store_id: store.id, category: activeCategory, subject, message }),
    })
    const error = res.ok ? null : await res.json().catch(() => ({}))

    if (error) {
      console.error(error)
      toast.error('Gagal', 'Terjadi kesalahan saat mengirim masukan')
    } else {
      toast.success('Masukan berhasil dikirim. Terima kasih!')
      setSubject('')
      setMessage('')
      fetchHistory()
    }
    setLoading(false)
  }

  return (
    <div className="space-y-10 fade-in">
      <div className="card p-8 border border-[#E8E6E1] bg-white">
        <h3 className="text-lg font-bold text-[#1A1916] mb-6">Kirim Masukan & Bantuan</h3>
        
        <form onSubmit={handleSubmit} className="space-y-8">
          {/* Category Selector */}
          <div>
            <label className="label text-[10px] font-bold text-[#A3A098] uppercase tracking-widest mb-4 block">Pilih Kategori</label>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {CATEGORIES.map(cat => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setActiveCategory(cat.id)}
                  className={`flex items-start gap-4 p-4 rounded-xl border transition-all text-left ${
                    activeCategory === cat.id 
                    ? 'border-[#1A1916] bg-[#F5F4F1] shadow-sm' 
                    : 'bg-white border-[#E8E6E1] hover:bg-[#FAFAF9]'
                  }`}
                >
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border ${
                    activeCategory === cat.id ? 'bg-white border-[#1A1916]' : 'bg-[#F5F4F1] border-[#E8E6E1]'
                  }`}>
                    <DuoIcon name={cat.id === 'bug_report' ? 'Activity' : cat.id === 'feature_request' ? 'Zap' : 'MessageSquare'} size={16} color={activeCategory === cat.id ? '#1A1916' : '#A3A098'} />
                  </div>
                  <div>
                    <span className="font-bold text-xs text-[#1A1916] mb-0.5 block">{cat.label}</span>
                    <span className="text-[10px] text-[#A3A098] leading-tight block">{cat.desc}</span>
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-5">
            <div>
              <label className="label text-[10px] font-bold text-[#A3A098] uppercase tracking-widest mb-2 block">Subjek Masukan</label>
              <input 
                type="text" 
                className="input w-full" 
                placeholder="Apa yang ingin Anda sampaikan?" 
                value={subject}
                onChange={e => setSubject(e.target.value)}
                required
              />
            </div>
            
            <div>
              <label className="label text-[10px] font-bold text-[#A3A098] uppercase tracking-widest mb-2 block">Pesan Detail</label>
              <textarea 
                className="input w-full min-h-[140px] py-4 resize-none" 
                placeholder="Ceritakan lebih detail apa yang Anda butuhkan atau alami agar tim kami dapat membantu lebih cepat..."
                value={message}
                onChange={e => setMessage(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="flex justify-start">
            <button 
              type="submit" 
              disabled={loading}
              className="px-8 py-3.5 rounded-xl font-bold flex items-center justify-center gap-3 transition-all active:scale-[0.98] shadow-lg disabled:opacity-50 text-sm"
              style={{ background: store.primary_color, color: '#fff' }}
            >
              {loading ? (
                <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <DuoIcon name="Send" size={18} color="#fff" />
              )}
              Kirim Masukan Sekarang
            </button>
          </div>
        </form>
      </div>

      {/* History List */}
      <div className="card p-8 border border-[#E8E6E1] bg-white">
        <h3 className="text-lg font-bold text-[#1A1916] mb-8">Riwayat Masukan</h3>
        
        <div className="grid gap-4">
          {history.length === 0 ? (
            <div className="py-16 text-center text-[#D1CEC7]">
               <div className="w-16 h-16 rounded-full bg-[#F5F4F1] flex items-center justify-center mx-auto mb-4 border border-[#E8E6E1]">
                 <DuoIcon name="ClipboardList" size={32} color="#D1CEC7" />
               </div>
               <p className="text-sm italic">Belum ada riwayat masukan sebelumnya.</p>
            </div>
          ) : (
            history.map((item, i) => (
              <div key={item.id} className="p-5 rounded-2xl border border-[#E8E6E1] bg-[#FAFAF9] hover:bg-white transition-all hover:shadow-md">
                <div className="flex items-start justify-between gap-4 mb-4">
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-1 rounded-lg bg-white border border-[#E8E6E1] text-[9px] font-bold text-[#6B6860] uppercase tracking-widest">
                      {CATEGORIES.find(c => c.id === item.category)?.label || item.category}
                    </span>
                    <span className="text-[10px] text-[#A3A098] font-medium">• {new Date(item.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })}</span>
                  </div>
                  <span className={`px-2.5 py-1 rounded-full text-[9px] font-bold uppercase tracking-widest border ${
                    item.status === 'open' ? 'bg-amber-50 text-amber-600 border-amber-100' :
                    item.status === 'resolved' ? 'bg-green-50 text-green-600 border-green-100' : 'bg-white text-[#A3A098] border-[#E8E6E1]'
                  }`}>
                    {item.status === 'open' ? 'Antrian' : item.status === 'resolved' ? 'Selesai' : item.status}
                  </span>
                </div>
                <h4 className="font-bold text-sm text-[#1A1916] mb-2">{item.subject}</h4>
                <p className="text-xs text-[#6B6860] leading-relaxed italic">"{item.message}"</p>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  )
}
