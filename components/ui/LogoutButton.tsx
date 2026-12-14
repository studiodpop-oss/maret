'use client'
import { useRouter } from 'next/navigation'
import DuoIcon from '@/components/ui/DuoIcon'

export default function LogoutButton() {
  const router = useRouter()

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' })
    router.refresh()
    router.push('/login')
  }

  return (
    <button 
      onClick={handleLogout}
      className="lp-btn-ghost group"
    >
      <DuoIcon name="LogOut" size={16} color="currentColor" className="group-hover:opacity-100 transition-opacity" />
      Logout
    </button>
  )
}
