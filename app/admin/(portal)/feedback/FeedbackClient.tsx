'use client'

import { useState } from 'react'
import { toast } from '@/components/ui/Toast'
import DuoIcon from '@/components/ui/DuoIcon'
import { format } from 'date-fns'
import { id } from 'date-fns/locale'
import { 
  Search, 
  Filter, 
  MessageSquare, 
  Clock, 
  CheckCircle2, 
  ExternalLink,
  ChevronRight,
  MoreVertical,
  X,
  Globe
} from 'lucide-react'

const CATEGORIES = [
  { id: 'feedback', label: 'Feedback', color: '#8B5CF6' },
  { id: 'feature_request', label: 'Fitur Baru', color: '#0EA5E9' },
  { id: 'bug_report', label: 'Bug Report', color: '#EF4444' },
  { id: 'other', label: 'Lainnya', color: '#6B7280' },
]

export default function FeedbackClient({ feedback: initialFeedback }: { feedback: any[] }) {
  const [feedback, setFeedback] = useState(initialFeedback)
  const [search, setSearch] = useState('')
  const [filterStatus, setFilterStatus] = useState('all')
  const [selectedItem, setSelectedItem] = useState<any>(null)
  const [isUpdating, setIsUpdating] = useState(false)
  const [replyText, setReplyText] = useState('')

  const filteredData = feedback.filter(item => {
    const matchesSearch = 
      item.subject?.toLowerCase().includes(search.toLowerCase()) ||
      item.message?.toLowerCase().includes(search.toLowerCase()) ||
      item.stores?.name?.toLowerCase().includes(search.toLowerCase())
    
    const matchesStatus = filterStatus === 'all' || item.status === filterStatus
    
    return matchesSearch && matchesStatus
  })

  async function handleUpdateStatus(id: string, newStatus: string) {
    setIsUpdating(true)
    const res = await fetch('/api/admin/feedback', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, status: newStatus, admin_reply: replyText || selectedItem?.admin_reply }),
    })
    const error = res.ok ? null : true

    if (error) {
      toast.error('Gagal', 'Terjadi kesalahan saat memperbarui status')
    } else {
      toast.success('Berhasil diperbarui')
      setFeedback(prev => prev.map(item => item.id === id ? { ...item, status: newStatus, admin_reply: replyText || item.admin_reply } : item))
      if (selectedItem?.id === id) {
        setSelectedItem({ ...selectedItem, status: newStatus, admin_reply: replyText || selectedItem.admin_reply })
      }
    }
    setIsUpdating(false)
  }

  return (
    <div style={{ padding: '32px' }}>
      <div style={{ marginBottom: '32px' }}>
        <h1 style={{ fontSize: '24px', fontWeight: 800, color: '#1A0F08', marginBottom: '8px' }}>Masukan & Feedback User</h1>
        <p style={{ color: '#8A7060', fontSize: '14px' }}>Kelola permintaan fitur, laporan bug, dan saran dari merchant.</p>
      </div>

      {/* Stats Cards */}
      <div style={{ 
        display: 'grid', 
        gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', 
        gap: '20px',
        marginBottom: '32px'
      }}>
        {[
          { label: 'Total Masukan', value: feedback.length, icon: MessageSquare, color: '#1A1916' },
          { label: 'Menunggu', value: feedback.filter(f => f.status === 'open').length, icon: Clock, color: '#C4622A' },
          { label: 'Selesai', value: feedback.filter(f => f.status === 'resolved').length, icon: CheckCircle2, color: '#059669' },
        ].map((stat, i) => (
          <div key={i} style={{
            background: '#fff', padding: '24px', borderRadius: '20px',
            border: '1px solid #F5EBE0', boxShadow: '0 2px 12px rgba(0,0,0,0.02)'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px' }}>
              <div style={{ 
                width: '32px', height: '32px', borderRadius: '10px', 
                background: `${stat.color}10`, color: stat.color,
                display: 'flex', alignItems: 'center', justifyContent: 'center'
              }}>
                <stat.icon size={18} />
              </div>
              <span style={{ fontSize: '13px', color: '#8A7060', fontWeight: 500 }}>{stat.label}</span>
            </div>
            <div style={{ fontSize: '24px', fontWeight: 800, color: '#1A1916' }}>{stat.value}</div>
          </div>
        ))}
      </div>

      {/* toolbar */}
      <div style={{ 
        background: '#fff', padding: '20px', borderRadius: '20px 20px 0 0',
        border: '1px solid #F5EBE0', borderBottom: 'none',
        display: 'flex', gap: '16px', flexWrap: 'wrap', alignItems: 'center'
      }}>
        <div style={{ position: 'relative', flex: 1, minWidth: '300px' }}>
          <Search size={18} style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)', color: '#A3A098' }} />
          <input 
            type="text" 
            placeholder="Cari subjek, pesan, atau nama toko..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            style={{
              width: '100%', padding: '12px 16px 12px 48px', borderRadius: '12px',
              border: '1px solid #F5EBE0', background: '#FAFAF9', fontSize: '14px',
              outline: 'none', transition: 'border-color 0.2s'
            }}
          />
        </div>
        
        <select 
          value={filterStatus}
          onChange={e => setFilterStatus(e.target.value)}
          style={{
            padding: '12px 16px', borderRadius: '12px', border: '1px solid #F5EBE0',
            background: '#FAFAF9', fontSize: '14px', color: '#1A1916', outline: 'none'
          }}
        >
          <option value="all">Semua Status</option>
          <option value="open">Antrian (Open)</option>
          <option value="resolved">Selesai (Resolved)</option>
        </select>
      </div>

      {/* Table */}
      <div style={{ 
        background: '#fff', borderRadius: '0 0 20px 20px',
        border: '1px solid #F5EBE0', overflow: 'hidden'
      }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ background: '#FAFAF9', borderBottom: '1px solid #F5EBE0' }}>
              <th style={{ padding: '16px 24px', textAlign: 'left', fontSize: '12px', color: '#A3A098', textTransform: 'uppercase', fontWeight: 700 }}>User / Toko</th>
              <th style={{ padding: '16px 24px', textAlign: 'left', fontSize: '12px', color: '#A3A098', textTransform: 'uppercase', fontWeight: 700 }}>Masukan</th>
              <th style={{ padding: '16px 24px', textAlign: 'left', fontSize: '12px', color: '#A3A098', textTransform: 'uppercase', fontWeight: 700 }}>Kategori</th>
              <th style={{ padding: '16px 24px', textAlign: 'left', fontSize: '12px', color: '#A3A098', textTransform: 'uppercase', fontWeight: 700 }}>Status</th>
              <th style={{ padding: '16px 24px', textAlign: 'right', fontSize: '12px', color: '#A3A098', textTransform: 'uppercase', fontWeight: 700 }}>Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F5EBE0]">
            {filteredData.length === 0 ? (
              <tr>
                <td colSpan={5} style={{ padding: '64px', textAlign: 'center', color: '#A3A098', fontStyle: 'italic' }}>
                  Tidak ada masukan ditemukan.
                </td>
              </tr>
            ) : (
              filteredData.map((item) => (
                <tr key={item.id} style={{ borderBottom: '1px solid #FDFBFA', transition: 'background 0.2s cursor pointer' }} className="hover:bg-[#FAFAF9]" onClick={() => {
                  setSelectedItem(item)
                  setReplyText(item.admin_reply || '')
                }}>
                  <td style={{ padding: '20px 24px' }}>
                    <div style={{ fontWeight: 700, color: '#1A1916', fontSize: '14px' }}>{item.stores?.name || 'Toko tidak dikenal'}</div>
                    <div style={{ fontSize: '12px', color: '#A3A098', display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <Globe size={10} /> {item.stores?.subdomain}.posmini.com
                    </div>
                  </td>
                  <td style={{ padding: '20px 24px' }}>
                    <div style={{ fontWeight: 600, color: '#1A1916', fontSize: '13px', marginBottom: '4px' }}>{item.subject}</div>
                    <div style={{ fontSize: '12px', color: '#8A7060', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '300px' }}>
                      {item.message}
                    </div>
                  </td>
                  <td style={{ padding: '20px 24px' }}>
                    <span style={{ 
                      padding: '4px 10px', borderRadius: '8px', fontSize: '10px', fontWeight: 700,
                      background: `${CATEGORIES.find(c => c.id === item.category)?.color || '#6B7280'}10`,
                      color: CATEGORIES.find(c => c.id === item.category)?.color || '#6B7280',
                      border: `1px solid ${CATEGORIES.find(c => c.id === item.category)?.color || '#6B7280'}20`,
                      textTransform: 'uppercase'
                    }}>
                      {CATEGORIES.find(c => c.id === item.category)?.label || item.category}
                    </span>
                  </td>
                  <td style={{ padding: '20px 24px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <div style={{ 
                        width: '8px', height: '8px', borderRadius: 'full',
                        background: item.status === 'resolved' ? '#059669' : '#C4622A'
                      }} />
                      <span style={{ fontSize: '13px', fontWeight: 600, color: item.status === 'resolved' ? '#059669' : '#C4622A' }}>
                        {item.status === 'resolved' ? 'Selesai' : 'Antrian'}
                      </span>
                    </div>
                  </td>
                  <td style={{ padding: '20px 24px', textAlign: 'right' }}>
                    <button style={{ 
                      width: '32px', height: '32px', borderRadius: '8px', border: '1px solid #F5EBE0',
                      background: 'white', color: '#8A7060', display: 'inline-flex', alignItems: 'center', justifyContent: 'center'
                    }}>
                      <ChevronRight size={16} />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Detail Modal */}
      {selectedItem && (
        <div style={{
          position: 'fixed', inset: 0, zIndex: 100,
          background: 'rgba(26, 15, 8, 0.4)', backdropFilter: 'blur(4px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px'
        }} onClick={() => setSelectedItem(null)}>
          <div style={{
            width: '100%', maxWidth: '600px', background: 'white', borderRadius: '24px',
            boxShadow: '0 20px 50px rgba(0,0,0,0.15)', overflow: 'hidden'
          }} onClick={e => e.stopPropagation()}>
            <div style={{ padding: '24px', borderBottom: '1px solid #F5EBE0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h3 style={{ fontSize: '18px', fontWeight: 800, color: '#1A1916' }}>Detail Masukan</h3>
                <div style={{ fontSize: '12px', color: '#A3A098' }}>Diterima pada {format(new Date(selectedItem.created_at), 'dd MMMM yyyy HH:mm', { locale: id })}</div>
              </div>
              <button onClick={() => setSelectedItem(null)} style={{ color: '#A3A098' }}><X size={20} /></button>
            </div>

            <div style={{ padding: '32px', maxHeight: '70vh', overflowY: 'auto' }}>
              <div style={{ marginBottom: '24px' }}>
                <div style={{ fontSize: '11px', fontWeight: 700, color: '#A3A098', textTransform: 'uppercase', marginBottom: '8px' }}>Pesan User</div>
                <div style={{ padding: '16px', background: '#FAFAF9', borderRadius: '16px', border: '1px solid #F5EBE0' }}>
                  <div style={{ fontWeight: 700, color: '#1A1916', marginBottom: '8px' }}>{selectedItem.subject}</div>
                  <div style={{ fontSize: '14px', color: '#6B6860', lineHeight: 1.6 }}>{selectedItem.message}</div>
                </div>
              </div>

              <div style={{ marginBottom: '24px' }}>
                <div style={{ fontSize: '11px', fontWeight: 700, color: '#A3A098', textTransform: 'uppercase', marginBottom: '8px' }}>Balasan / Catatan Admin</div>
                <textarea 
                  value={replyText}
                  onChange={e => setReplyText(e.target.value)}
                  placeholder="Ketik balasan atau catatan internal di sini..."
                  style={{
                    width: '100%', minHeight: '120px', padding: '16px', borderRadius: '16px',
                    border: '1px solid #F5EBE0', background: 'white', fontSize: '14px',
                    outline: 'none', transition: 'border-color 0.2s', resize: 'none'
                  }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <button 
                  onClick={() => handleUpdateStatus(selectedItem.id, 'resolved')}
                  disabled={isUpdating}
                  style={{
                    padding: '12px', borderRadius: '12px', background: '#059669', color: 'white',
                    fontWeight: 700, fontSize: '14px', cursor: 'pointer', border: 'none',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px'
                  }}
                >
                  <CheckCircle2 size={18} /> Tandai Selesai
                </button>
                <button 
                   onClick={() => handleUpdateStatus(selectedItem.id, 'open')}
                   disabled={isUpdating}
                   style={{
                    padding: '12px', borderRadius: '12px', background: '#C4622A', color: 'white',
                    fontWeight: 700, fontSize: '14px', cursor: 'pointer', border: 'none',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px'
                  }}
                >
                  <Clock size={18} /> Kembalikan ke Antrian
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <style jsx>{`
        .hover\:bg-\[\#FAFAF9\]:hover {
          background-color: #FAFAF9;
          cursor: pointer;
        }
      `}</style>
    </div>
  )
}
