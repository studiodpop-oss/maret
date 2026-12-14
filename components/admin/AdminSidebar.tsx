'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { 
  LayoutDashboard, 
  Store, 
  CreditCard, 
  Globe, 
  Megaphone, 
  Settings, 
  Users,
  ChevronRight,
  LogOut,
  ShieldCheck,
  MessageSquare
} from 'lucide-react'
import { useRouter } from 'next/navigation'

const navItems = [
  { label: 'Ringkasan', href: '/admin', icon: LayoutDashboard },
  { label: 'Merchant', href: '/admin/stores', icon: Store },
  { label: 'Tagihan', href: '/admin/billing', icon: CreditCard },
  { label: 'Masukan User', href: '/admin/feedback', icon: MessageSquare },
  { label: 'Pengguna', href: '/admin/users', icon: Users },
]

export default function AdminSidebar() {
  const pathname = usePathname()
  const router = useRouter()

  async function handleLogout() {
    try {
      await fetch('/api/auth/logout', { method: 'POST' })
      router.push('/admin/login')
      router.refresh()
    } catch (error) {
      console.error('Logout failed:', error)
    }
  }

  return (
    <aside style={{
      width: '260px', flexShrink: 0,
      background: 'linear-gradient(180deg, #1A0F08 0%, #2A180D 100%)', 
      height: '100vh', display: 'flex', flexDirection: 'column',
      position: 'sticky', top: 0,
      boxShadow: '4px 0 24px rgba(0,0,0,0.2)',
      zIndex: 50,
    }}>
      {/* Brand */}
      <div style={{
        padding: '32px 24px 24px',
        borderBottom: '1px solid rgba(255,255,255,0.06)',
        marginBottom: '20px',
        flexShrink: 0,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{
            width: '40px', height: '40px', borderRadius: '12px',
            background: 'linear-gradient(135deg, #C4622A 0%, #8A4B23 100%)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            boxShadow: '0 4px 12px rgba(196, 98, 42, 0.3)',
          }}>
            <ShieldCheck size={22} color="#fff" />
          </div>
          <div>
            <div style={{ fontSize: '18px', fontWeight: 700, color: '#fff', letterSpacing: '-0.02em' }}>
               Maret
            </div>
            <div style={{ fontSize: '11px', color: 'rgba(255,255,255,0.45)', fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Super Admin
            </div>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav style={{ flex: 1, padding: '0 12px', overflowY: 'auto' }}>
        {navItems.map((item) => {
          const Icon = item.icon
          const isActive = item.href === '/admin'
            ? pathname === '/admin'
            : pathname.startsWith(item.href)
          
          return (
            <Link key={item.href} href={item.href} style={{
              display: 'flex', alignItems: 'center', gap: '12px',
              padding: '12px 16px', margin: '4px 0', borderRadius: '12px',
              textDecoration: 'none', fontSize: '14px', fontWeight: isActive ? 600 : 500,
              background: isActive ? 'rgba(255,255,255,0.08)' : 'transparent',
              color: isActive ? '#fff' : 'rgba(255,255,255,0.5)',
              transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
              position: 'relative',
              boxShadow: isActive ? 'inset 0 0 0 1px rgba(255,255,255,0.1)' : 'none',
            }}>
              <Icon size={18} strokeWidth={isActive ? 2.5 : 2} />
              <span style={{ flex: 1 }}>{item.label}</span>
              {isActive && <ChevronRight size={14} opacity={0.5} />}
              
              {isActive && (
                <div style={{
                  position: 'absolute', left: '-12px', width: '4px', height: '20px',
                  background: '#C4622A', borderRadius: '0 4px 4px 0',
                  boxShadow: '0 0 10px rgba(196, 98, 42, 0.5)',
                }} />
              )}
            </Link>
          )
        })}
      </nav>

      {/* Footer */}
      <div style={{
        padding: '20px 16px',
        borderTop: '1px solid rgba(255,255,255,0.06)',
        marginTop: 'auto',
      }}>
        <Link href="/dashboard" style={{
          display: 'flex', alignItems: 'center', gap: '10px',
          padding: '10px 12px', borderRadius: '10px',
          textDecoration: 'none', fontSize: '13px', color: 'rgba(255,255,255,0.4)',
          marginBottom: '8px',
        }}>
          ← Kembali ke Toko
        </Link>
        <button 
          onClick={handleLogout}
          style={{
            width: '100%', display: 'flex', alignItems: 'center', gap: '10px',
            padding: '12px 16px', borderRadius: '12px',
            border: 'none', background: 'rgba(220, 38, 38, 0.1)',
            color: '#F87171', fontSize: '13px', fontWeight: 600,
            cursor: 'pointer', transition: 'all 0.2s',
          }}
          onMouseOver={(e) => {
            e.currentTarget.style.background = 'rgba(220, 38, 38, 0.2)'
            e.currentTarget.style.color = '#fff'
          }}
          onMouseOut={(e) => {
            e.currentTarget.style.background = 'rgba(220, 38, 38, 0.1)'
            e.currentTarget.style.color = '#F87171'
          }}
        >
          <LogOut size={16} />
          Keluar Sesi
        </button>
      </div>
    </aside>
  )
}
