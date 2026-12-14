import { getUser } from '@/lib/auth'
import { redirect } from 'next/navigation'
import AdminSidebar from '@/components/admin/AdminSidebar'
import { checkSuperAdmin } from '@/lib/queries'

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const user = await getUser()
  if (!user) redirect('/admin/login')

  const isAdmin = await checkSuperAdmin(user.userId)

  if (!isAdmin) redirect('/dashboard')

  return (
    <div style={{ 
      display: 'flex', 
      height: '100vh',
      overflow: 'hidden',
      background: '#FDFCFB',
      backgroundImage: 'radial-gradient(#E8E2D8 0.5px, transparent 0.5px)',
      backgroundSize: '24px 24px',
    }}>
      <AdminSidebar />
      <main style={{ 
        flex: 1, 
        overflowY: 'auto',
        position: 'relative',
        display: 'flex',
        flexDirection: 'column'
      }}>
        {/* Sticky top bar */}
        <div style={{
          height: '64px',
          borderBottom: '1px solid #F5EBE0',
          background: 'rgba(255, 255, 255, 0.8)',
          backdropFilter: 'blur(8px)',
          display: 'flex',
          alignItems: 'center',
          padding: '0 32px',
          position: 'sticky',
          top: 0,
          zIndex: 10,
          flexShrink: 0,
        }}>
          <div style={{ fontSize: '13px', fontWeight: 500, color: '#8A7060' }}>
            Portal Administrator
          </div>
        </div>
        
        <div style={{ flex: 1 }}>
          {children}
        </div>
      </main>
    </div>
  )
}
