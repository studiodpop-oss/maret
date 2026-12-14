'use client'
import { getStoreLabel, getStoreUrl } from '@/lib/constants'
import { useEffect, useState } from 'react'
import { Users as UsersIcon, Link as LinkIcon, Calendar, Mail, Shield } from 'lucide-react'

interface UserRow {
  user_id: string
  stores: { id: string; name: string; subdomain: string; plan: string | null; status: string; created_at: string }[]
}

export default function UsersPage() {
  const [users, setUsers] = useState<UserRow[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')

  useEffect(() => { fetchUsers() }, [])

  async function fetchUsers() {
    setLoading(true)
    const res = await fetch('/api/admin/users')
    const data: any[] | null = res.ok ? await res.json() : null

    if (data) {
      const grouped: Record<string, UserRow> = {}
      data.forEach((s: any) => {
        if (!grouped[s.user_id]) grouped[s.user_id] = { user_id: s.user_id, stores: [] }
        grouped[s.user_id].stores.push(s)
      })
      setUsers(Object.values(grouped))
    }
    setLoading(false)
  }

  const filtered = users.filter(u => 
    u.user_id.toLowerCase().includes(search.toLowerCase()) ||
    u.stores.some(s => s.name.toLowerCase().includes(search.toLowerCase()) || s.subdomain.toLowerCase().includes(search.toLowerCase()))
  )

  return (
    <div style={{ padding: '32px' }}>
      <div style={{ marginBottom: '32px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <h1 style={{ fontSize: '24px', fontWeight: 700, color: '#1A0F08', marginBottom: '8px' }}>
            Manajemen Pengguna
          </h1>
          <p style={{ fontSize: '14px', color: '#8A7060', margin: 0 }}>
            Pantau seluruh pemilik toko dan akun terdaftar di platform Maret.
          </p>
        </div>
        
        <div style={{ position: 'relative' }}>
          <Search style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#B4A898' }} size={16} />
          <input 
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Cari User ID atau Toko..."
            style={{ 
              padding: '10px 16px 10px 36px', borderRadius: '12px', border: '1px solid #E8E2D8', 
              width: '280px', fontSize: '14px', outline: 'none', background: '#fff' 
            }}
          />
        </div>
      </div>

      <div style={{ background: '#fff', borderRadius: '24px', border: '1px solid #F5EBE0', boxShadow: '0 8px 30px -4px rgba(0,0,0,0.04)', overflow: 'hidden' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ background: '#FDFCFB', borderBottom: '1px solid #F5EBE0' }}>
              {['Detail Pengguna', 'Toko Terdaftar', 'Total', 'Bergabung'].map(h => (
                <th key={h} style={{ 
                  padding: '16px 32px', textAlign: 'left', 
                  fontSize: '11px', fontWeight: 600, color: '#B4A898',
                  textTransform: 'uppercase', letterSpacing: '0.1em'
                }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? [1,2,3,4,5].map(i => (
              <tr key={i}><td colSpan={4} style={{ padding: '20px 32px', height: '60px' }}><div style={{ background: '#FDFCFB', height: '20px', borderRadius: '4px', width: '100%', opacity: 0.5 }} /></td></tr>
            )) : filtered.length === 0 ? (
              <tr><td colSpan={4} style={{ padding: '60px', textAlign: 'center', color: '#B4A898' }}>Tidak ada data pengguna ditemukan.</td></tr>
            ) : filtered.map(user => (
              <tr key={user.user_id} style={{ borderBottom: '1px solid #FDFCFB' }}>
                <td style={{ padding: '24px 32px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div style={{ width: '44px', height: '44px', borderRadius: '14px', background: '#FDFCFB', border: '1px solid #E8E2D8', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <UsersIcon size={20} color="#8A7060" />
                    </div>
                    <div>
                      <div style={{ fontWeight: 600, color: '#1A0F08', fontSize: '14px', fontFamily: 'monospace' }}>
                        {user.user_id.slice(0, 18)}...
                      </div>
                      <div style={{ color: '#B4A898', fontSize: '11px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <Shield size={10} /> Pemilik Akun
                      </div>
                    </div>
                  </div>
                </td>
                <td style={{ padding: '24px 32px' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {user.stores.map(s => (
                      <div key={s.id} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <LinkIcon size={12} color="#C4622A" />
                        <div>
                          <span style={{ fontWeight: 600, color: '#1A0F08', fontSize: '13px' }}>{s.name}</span>
                          <span style={{ color: '#B4A898', fontSize: '11px', marginLeft: '6px' }}>({getStoreLabel(s.subdomain || '')})</span>
                        </div>
                        <span style={{ 
                          fontSize: '9px', fontWeight: 800, padding: '2px 8px', borderRadius: '10px',
                          background: s.status === 'active' ? '#D8F3DC' : '#FCEBEB',
                          color: s.status === 'active' ? '#2D6A4F' : '#A32D2D',
                        }}>
                          {s.status === 'active' ? 'AKTIF' : 'DIBLOKIR'}
                        </span>
                      </div>
                    ))}
                  </div>
                </td>
                <td style={{ padding: '24px 32px' }}>
                  <div style={{ fontSize: '16px', fontWeight: 700, color: '#1A0F08' }}>
                    {user.stores.length}
                  </div>
                  <div style={{ fontSize: '10px', color: '#B4A898', fontWeight: 600, textTransform: 'uppercase' }}>Toko</div>
                </td>
                <td style={{ padding: '24px 32px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#4D4A45', fontSize: '13px' }}>
                    <Calendar size={14} opacity={0.5} />
                    {new Date(user.stores[0].created_at).toLocaleDateString('id-ID')}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function Search({ className, ...props }: any) {
  return (
    <svg 
      xmlns="http://www.w3.org/2000/svg" 
      width="24" 
      height="24" 
      viewBox="0 0 24 24" 
      fill="none" 
      stroke="currentColor" 
      strokeWidth="2" 
      strokeLinecap="round" 
      strokeLinejoin="round" 
      {...props}
    >
      <circle cx="11" cy="11" r="8" />
      <path d="m21 21-4.3-4.3" />
    </svg>
  )
}
