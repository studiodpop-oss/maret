'use client'
import { getStoreLabel } from '@/lib/constants'
import { usePathname, useSearchParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { useState, useEffect, useRef } from 'react'
import {
  ChevronRight, LogOut
} from 'lucide-react'
import DuoIcon, { IconName } from '@/components/ui/DuoIcon'
import { useStaff } from '@/lib/staff-context'
import { useRealtimeStats } from '@/hooks/useRealtimeStats'

export default function DashboardShell({
  children,
  store,
  user,
  planFeatures,
  isPendingPayment,
  isTrialActive: propIsTrialActive,
}: {
  children: React.ReactNode
  store: any
  user: any
  planFeatures: any[]
  isPendingPayment?: boolean
  isTrialActive?: boolean
}) {
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const router = useRouter()
  const primaryColor = store?.primary_color || '#16A34A'

  const [openGroup, setOpenGroup] = useState<string | null>(null)
  const [collapsed, setCollapsed] = useState(false)
  const [notifSettings, setNotifSettings] = useState<any>(null)
  
  // Flyout states
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [storeOpen, setStoreOpen] = useState(false)
  const [flyoutTop, setFlyoutTop] = useState(0)

  const settingsRef = useRef<HTMLDivElement>(null)
  const storeRef = useRef<HTMLDivElement>(null)

  // Use centralized realtime stats hook (now updated to use local polling/API)
  const { stats, refresh } = useRealtimeStats(store?.id)
  const { unreadNotifications: unreadCount, productCount, totalOrdersMonth: orderCount, pendingOrders: pendingCount } = stats

  // Handle click outside
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (settingsRef.current && !settingsRef.current.contains(e.target as Node)) {
        setSettingsOpen(false)
      }
      if (storeRef.current && !storeRef.current.contains(e.target as Node)) {
        setStoreOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  // Fetch notif settings & setup sound listener (Replacing Supabase logic)
  useEffect(() => {
    if (!store?.id) return
    
    // 1. Fetch notification settings via local API
    fetch(`/api/notifications/settings?store_id=${store.id}`)
      .then(res => res.json())
      .then(data => {
        if (data) setNotifSettings(data)
      }).catch(console.error)

    // 2. Setup periodic check for new orders instead of Supabase Realtime
    const interval = setInterval(() => {
      refresh()
    }, 30000) // Every 30s

    return () => clearInterval(interval)
  }, [store?.id])

  // Play notification sound if pending orders count increases
  useEffect(() => {
    if (pendingCount > 0) {
      playNotificationSound()
    }
  }, [pendingCount])

  function playNotificationSound() {
    if (notifSettings && notifSettings.sound_enabled === false) return

    console.log('Playing notification sound...')
    const audio = new Audio("https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3")
    audio.play().catch(e => console.log('Audio autoplay blocked or failed:', e))
  }

  useEffect(() => {
    const saved = localStorage.getItem('sidebar-collapsed')
    if (saved === 'true') setCollapsed(true)
  }, [])

  const toggleCollapse = () => {
    setCollapsed(prev => {
      localStorage.setItem('sidebar-collapsed', String(!prev))
      return !prev
    })
  }

  const isTrialActive = propIsTrialActive !== undefined ? propIsTrialActive : (store?.trial_expires_at && new Date(store.trial_expires_at) > new Date())
  const plan = isTrialActive ? 'pro' : (store?.plan || 'trial')
  
  // Dynamic enforcement from database
  const maxProductsFeature = planFeatures.find(f => f.feature_key === 'max_products')
  const maxProducts = maxProductsFeature?.enabled ? (maxProductsFeature.limit_value || 999999) : 10

  const maxOrdersFeature = planFeatures.find(f => f.feature_key === 'max_orders_per_month')
  const maxOrders = maxOrdersFeature?.enabled ? (maxOrdersFeature.limit_value || 999999) : 50

  const isPro = ['pro', 'premium', 'lifetime'].includes(plan || '')
  const isStarter = plan === 'starter'

  const { canAccess, isOwner } = useStaff()

  const navigation = [
    // Menu utama
    { href: '/dashboard',  icon: 'LayoutDashboard', label: 'Dashboard', feature: 'analytics' },
    { href: '/pos',        icon: 'Monitor',          label: 'Kasir', badge: 'LIVE', feature: 'pos' },
    { 
      href: '/products',   
      icon: 'Package',         
      label: 'Produk', 
      limitInfo: `${productCount}/${maxProducts === 999999 ? 'Tanpa Batas' : maxProducts}`,
      isWarning: productCount >= maxProducts * 0.8,
      feature: 'products'
    },
    { 
      href: '/orders',     
      icon: 'ClipboardList',   
      label: 'Pesanan',
      limitInfo: `${orderCount}/${maxOrders === 999999 ? 'Tanpa Batas' : maxOrders}`,
      isWarning: orderCount >= maxOrders * 0.8,
      isNew: pendingCount > 0,
      feature: 'orders'
    },
    { 
      href: '/dine-in',    
      icon: 'QrCode',          
      label: 'Dine In / QR', 
      feature: 'dine_in_qr' 
    },
    
    // General
    { type: 'divider', label: 'General' },
    {
      label: 'Toko Online',
      icon: 'Globe',
      feature: 'settings',
      isFlyout: true,
      subItems: [
        { href: '/store?tab=preview', label: 'Preview', icon: 'Eye' },
        { href: '/store?tab=profile', label: 'Profile', icon: 'User' },
        { href: '/store?tab=tampilan', label: 'Tampilan', icon: 'Palette' },
        { href: '/store?tab=banner', label: 'Banner', icon: 'Image' },
        { href: '/store?tab=pengiriman', label: 'Pengiriman', icon: 'Truck' },
        { href: '/store?tab=pembayaran', label: 'Pembayaran', icon: 'CreditCard' },
        { href: '/store?tab=voucher', label: 'Diskon & Voucher', icon: 'Ticket' },
        { href: '/store?tab=pajak', label: 'Pajak', icon: 'Percent' },
      ]
    },
    { href: '/notifications', icon: 'Bell', label: 'Notifikasi', unreadOnly: true, feature: 'pos' },
    { href: '/analytics', icon: 'BarChart2', label: 'Analytics', isLocked: !isPro, badge: isPro ? undefined : 'PRO', feature: 'analytics' },
    {
      label: 'Pengaturan',
      icon: 'Settings',
      feature: 'settings',
      isFlyout: true,
      subItems: [
        { href: '/billing', label: 'Billing', icon: 'CreditCard' },
        { href: '/settings?tab=printer', label: 'Printer', icon: 'Printer' },
        { href: '/settings?tab=notifikasi', label: 'Notification', icon: 'Bell' },
        { href: '/settings?tab=cabang', label: 'Cabang & Lokasi', icon: 'MapPin', feature: 'branch', isLocked: !isPro },
        { href: '/settings?tab=staff', label: 'Staff & Akses', icon: 'Users', feature: 'staff', isLocked: !isPro },
        { href: '/settings?tab=bantuan', label: 'Bantuan & Feedback', icon: 'MessageCircle' },
      ].filter(sub => !sub.feature || canAccess(sub.feature))
    },
  ].filter(item => {
    if (item.type === 'divider') return true
    if (item.feature && !canAccess(item.feature)) return false
    return true
  })

  async function handleLogout() {
    await fetch('/api/auth/logout', { method: 'POST' })
    router.push('/login')
  }

  return (
    <div className="flex min-h-screen bg-[#FAFAF9]">
      <style>{`
        @keyframes custom-pulse {
          0% { transform: scale(0.95); opacity: 1; }
          50% { transform: scale(1.2); opacity: 0.8; }
          100% { transform: scale(0.95); opacity: 1; }
        }
        .pulse-indicator {
          animation: custom-pulse 1.5s infinite ease-in-out;
        }
      `}</style>
      
      {/* SIDEBAR - Desktop Only */}
      <aside className={`
        hidden md:flex fixed left-0 top-0 h-screen z-40
        flex-col
        bg-[#FAFAF8] border-r border-[#E8E6E1]
        transition-all duration-200 ease-in-out
        ${collapsed ? 'w-14' : 'w-[240px]'}
      `}>

        {/* Toggle button */}
        <button
          onClick={toggleCollapse}
          className="absolute -right-3 top-6 w-6 h-6 rounded-full bg-white border border-[#E8E6E1] shadow-sm flex items-center justify-center hover:bg-gray-50 transition-colors z-50 text-gray-500 hover:text-gray-900"
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <path d={collapsed ? "M9 18l6-6-6-6" : "M15 18l-6-6 6-6"} />
          </svg>
        </button>

        {/* LOGO */}
        <Link href="/dashboard" className={`flex items-center gap-2.5 border-b border-[#E8E6E1] ${collapsed ? 'px-2 py-3 justify-center' : 'px-4 py-3'}`} style={{ textDecoration: 'none' }}>
          {store?.logo_url ? (
            <img src={store.logo_url} className="w-8 h-8 flex-shrink-0 rounded-lg object-cover" alt="Logo" />
          ) : (
            <div className="w-8 h-8 rounded-lg flex-shrink-0 flex items-center justify-center text-white text-sm font-bold"
              style={{ background: primaryColor }}>
              {store?.name?.[0]?.toUpperCase() || 'M'}
            </div>
          )}
          {!collapsed && (
            <div className="overflow-hidden">
              <p className="text-[15px] font-bold truncate leading-tight text-[#1A1916]">
                {store?.name || 'Toko Saya'}
              </p>
              <p className="text-xs text-gray-400 truncate mt-0.5">
                {store?.subdomain ? getStoreLabel(store.subdomain) : ''}
              </p>
            </div>
          )}
        </Link>

        {/* NAVIGASI */}
        <nav className="flex-1 overflow-y-auto overflow-x-hidden pt-3 pb-3 scrollbar-hide">
          {navigation.map((item: any, i) => {
            if (item.type === 'divider') {
              if (collapsed) return <div key={i} className="pt-4" />
              return (
                <p key={i} className="px-5 mt-5 mb-2 text-[11px] font-bold text-gray-400 uppercase tracking-wider">
                  {item.label}
                </p>
              )
            }

            const Icon = item.icon

            // Handle Flyout/Accordion menus (Toko Online & Pengaturan)
            if (item.isFlyout) {
              const currentUrl = pathname + (searchParams?.toString() ? `?${searchParams.toString()}` : '')
              const isActiveGroup = item.subItems.some((sub: any) => currentUrl.includes(sub.href))
              const isSettings = item.label === 'Pengaturan'
              
              // Common state for both modes
              const isAccordionOpen = openGroup === item.label
              const isFlyoutOpen = isSettings ? settingsOpen : storeOpen
              const setFlyoutOpen = isSettings ? setSettingsOpen : setStoreOpen
              const ref = isSettings ? settingsRef : storeRef
              const groupHref = item.subItems[0].href

              return collapsed ? (
                // MODE 1: COLLAPSED (FLYOUT)
                <div key={i} className="relative mb-0.5" ref={ref}>
                  <button
                    onClick={(e) => {
                      const rect = e.currentTarget.getBoundingClientRect()
                      setFlyoutTop(rect.top)
                      setFlyoutOpen(!isFlyoutOpen)
                      if (isSettings) setStoreOpen(false)
                      else setSettingsOpen(false)
                    }}
                    title={item.label}
                    className={`
                      w-[calc(101%-16px)] flex items-center justify-center gap-2.5 mx-2 rounded-lg text-sm
                      transition-colors duration-150 border-none cursor-pointer py-2.5
                      ${isFlyoutOpen 
                        ? 'bg-[#F5EBE0] text-[#3D1F0D] font-semibold' 
                        : (isActiveGroup 
                            ? 'font-semibold' 
                            : 'text-gray-600 hover:bg-gray-100 font-medium')
                      }
                    `}
                    style={isActiveGroup && !isFlyoutOpen ? { backgroundColor: `${primaryColor}1A`, color: primaryColor } : {}}
                  >
                    {item.icon && <DuoIcon name={item.icon as IconName} size={18} className="flex-shrink-0" 
                      strokeWidth={isActiveGroup || isFlyoutOpen ? 2.5 : 2} 
                      color={isFlyoutOpen ? '#3D1F0D' : (isActiveGroup ? primaryColor : '#6B6860')} />}
                  </button>

                  {/* Floating Panel */}
                  {isFlyoutOpen && (
                    <div className="
                      fixed z-[9999]
                      w-52 bg-white rounded-xl border border-[#E8E2D8]
                      shadow-2xl shadow-[#3D1F0D]/20 py-1.5
                      animate-in fade-in slide-in-from-left-2 duration-150
                    " style={{ 
                      top: flyoutTop, 
                      left: 56, // collapsed width
                      marginLeft: 8 
                    }}>
                      <div className="px-3 py-2 mb-1 border-b border-[#E8E2D8]">
                        <p className="text-[10px] font-bold text-[#8A7060] uppercase tracking-wider">{item.label}</p>
                      </div>
                      <div className="flex flex-col gap-0.5 px-1">
                        {item.subItems.map((sub: any, j: number) => {
                          const isSubActive = currentUrl.includes(sub.href)
                          return (
                            <Link key={j} href={sub.href} onClick={() => setFlyoutOpen(false)}
                              className={`flex items-center justify-between gap-2.5 px-3 py-2 text-[13px] rounded-lg transition-colors duration-100 ${isSubActive ? 'bg-[#F5EBE0] text-[#3D1F0D] font-semibold' : 'text-[#6B5A50] hover:bg-[#F5EBE0] hover:text-[#3D1F0D] font-medium'}`}>
                              <div className="flex items-center gap-2 min-0">
                                {sub.icon && <DuoIcon name={sub.icon} size={14} className="flex-shrink-0" color={isSubActive ? '#3D1F0D' : '#8A7060'} />}
                                <span className="truncate">{sub.label}</span>
                                {sub.isLocked && <DuoIcon name="Lock" size={10} color="#A3A098" />}
                              </div>
                              {sub.badge && (
                                <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-md flex-shrink-0"
                                  style={{ background: sub.badge === 'SOON' ? '#E8E6E1' : primaryColor, color: sub.badge === 'SOON' ? '#6B6860' : 'white' }}>
                                  {sub.badge}
                                </span>
                              )}
                            </Link>
                          )
                        })}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                // MODE 2: EXPANDED (ACCORDION)
                <div key={i} className="mb-1">
                  <button
                    onClick={() => setOpenGroup(isAccordionOpen ? null : item.label!)}
                    className={`flex items-center w-[calc(101%-16px)] gap-3 rounded-lg mx-2 px-4 py-2.5 transition-colors text-[14px] border-none cursor-pointer text-left ${isActiveGroup ? 'font-bold' : 'text-gray-600 hover:bg-gray-100 font-medium'}`}
                    style={isActiveGroup ? { color: primaryColor } : { background: 'transparent' }}>
                    <div className="flex-1 flex items-center gap-3 min-w-0">
                      {item.icon && <DuoIcon name={item.icon as IconName} size={20} className="flex-shrink-0" strokeWidth={isActiveGroup ? 2.5 : 2} color={isActiveGroup ? primaryColor : (item.isLocked ? '#A3A098' : '#6B6860')} />}
                      <span className="truncate">{item.label}</span>
                    </div>
                    <ChevronRight size={14} className={`flex-shrink-0 transition-transform ${isAccordionOpen ? 'rotate-90' : ''}`} style={{ color: '#A3A098' }} />
                  </button>

                  {isAccordionOpen && (
                    <div className="ml-5 border-l border-[#E8E6E1] pl-2 mb-1 mt-0.5 overflow-hidden">
                      <div className="flex flex-col gap-0.5 mt-1 mb-1">
                        {item.subItems.map((sub: any, j: number) => {
                          const isSubActive = currentUrl.includes(sub.href)
                          return (
                            <Link key={j} href={sub.href}
                              className={`flex items-center justify-between px-4 py-1.5 rounded-lg text-[13px] transition-colors truncate ${isSubActive ? 'font-semibold' : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50 font-medium'}`}
                              style={isSubActive ? { backgroundColor: `${primaryColor}15`, color: primaryColor } : {}}
                            >
                              <div className="flex items-center gap-1.5 min-w-0">
                                {sub.icon && <DuoIcon name={sub.icon} size={14} className="flex-shrink-0" color={isSubActive ? primaryColor : '#8A7060'} />}
                                <span className="truncate">{sub.label}</span>
                                {sub.isLocked && <DuoIcon name="Lock" size={10} color="#A3A098" />}
                              </div>
                              {sub.badge && (
                                <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-md flex-shrink-0" 
                                  style={{ background: sub.badge === 'SOON' ? '#E8E6E1' : primaryColor, color: sub.badge === 'SOON' ? '#6B6860' : 'white' }}>
                                  {sub.badge}
                                </span>
                              )}
                            </Link>
                          )
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )
            }

            // Normal links
            const active = item.href === '/dashboard' 
              ? pathname === '/dashboard' 
              : pathname.startsWith(item.href!)

            return (
              <Link key={i} href={item.href!}
                title={collapsed ? item.label : undefined}
                className={`flex items-center gap-3 rounded-lg mx-2 mb-1 transition-colors text-[14px] ${collapsed ? 'px-2 py-3 justify-center' : 'px-4 py-2.5'} ${active ? 'font-bold' : 'text-gray-600 hover:bg-gray-100'}`}
                style={active ? { backgroundColor: `${primaryColor}1A`, color: primaryColor } : {}}
              >
                {item.icon && <DuoIcon name={item.icon as IconName} size={20} className="flex-shrink-0" strokeWidth={active ? 2.5 : 2} color={active ? primaryColor : '#6B6860'} />}
                
                {!collapsed && (
                  <div className="flex-1 flex items-center justify-between min-w-0">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="truncate font-medium">{item.label}</span>
                      {item.isLocked && <DuoIcon name="Lock" size={10} color="#A3A098" />}
                      {item.isNew && (
                        <div className="pulse-indicator" style={{ 
                          width: 10, height: 10, borderRadius: '50%', background: '#EF4444', 
                          border: '2px solid white', marginLeft: 6,
                          boxShadow: '0 0 10px rgba(239, 68, 68, 0.5)'
                        }} />
                      )}
                    </div>
                    
                    {item.limitInfo && (
                      <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md ${item.isWarning ? 'bg-orange-100 text-orange-600' : 'bg-gray-100 text-gray-500'}`}>
                        {item.limitInfo}
                      </span>
                    )}
                    {item.unreadOnly && unreadCount > 0 && (
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-red-100 text-red-600">
                        {unreadCount}
                      </span>
                    )}
                    {item.badge && (
                      <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-md text-white" 
                        style={{ background: item.badge === 'SOON' ? '#E8E6E1' : primaryColor, color: item.badge === 'SOON' ? '#6B6860' : 'white' }}>
                        {item.badge}
                      </span>
                    )}
                  </div>
                )}
              </Link>
            )
          })}
        </nav>

        {/* BOTTOM SECTION */}
        <div className="border-t border-[#E8E6E1] p-2 mt-auto">
          
          {/* Upgrade banner — eye-catching scarcity version */}
          {!collapsed && !isPro && (
            <Link href="/billing" className="block mb-4 text-decoration-none group">
              <div className="shimmer-container rounded-2xl p-4 shadow-md transition-all duration-300 hover:scale-[1.02] hover:shadow-xl relative overflow-hidden active:scale-95"
                style={{ 
                  background: `linear-gradient(135deg, ${primaryColor} 0%, #1A0F08 100%)`,
                  border: `1px solid ${primaryColor}60`,
                  boxShadow: `0 10px 30px -10px ${primaryColor}40`
                }}>
                {/* Shimmer overlay */}
                <div className="shimmer-effect opacity-80" />
                

                <div className="flex items-center gap-2.5 mb-2">
                  <div className="w-8 h-8 rounded-xl bg-white/10 flex items-center justify-center backdrop-blur-md border border-white/10">
                    <DuoIcon name="Crown" size={18} color="#FFC700" />
                  </div>
                  <div>
                    <p className="text-[13px] font-bold text-white tracking-tight">
                      {isStarter ? 'Upgrade ke Pro' : 'Buka Fitur Pro'}
                    </p>
                  </div>
                </div>

                <p className="text-[10px] text-white/70 leading-relaxed font-medium">
                  {isStarter 
                    ? 'Akses pembayaran otomatis, multi cabang dan staff.'
                    : 'Lihat paket untuk analytics, multi cabang dan staff.'}
                </p>

                <div className="mt-3 flex items-center justify-between">
                  <span className="text-[11px] font-bold text-white">Upgrade Sekarang</span>
                  <div className="w-6 h-6 rounded-full bg-white/20 flex items-center justify-center transition-transform group-hover:translate-x-1">
                    <DuoIcon name="ArrowRight" size={12} color="white" />
                  </div>
                </div>
              </div>
            </Link>
          )}

          {/* User info */}
          <Link href="/profile" className={`flex items-center gap-2 px-1 py-1.5 rounded-xl hover:bg-white transition-all cursor-pointer group ${collapsed ? 'justify-center mx-1' : 'mx-1'}`}>
            <div className="w-7 h-7 rounded-full bg-gray-200 flex-shrink-0 flex items-center justify-center text-xs font-bold text-gray-600 uppercase overflow-hidden border border-transparent group-hover:border-gray-300 transition-all">
              {user?.avatar_url ? (
                <img src={user.avatar_url} className="w-full h-full object-cover" alt="" />
              ) : (
                user?.email?.charAt(0) || 'U'
              )}
            </div>
            {!collapsed && (
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold text-[#1A1916] truncate group-hover:text-black">{user?.name || user?.email?.split('@')[0] || 'Seller'}</p>
                <p className="text-[10px] text-gray-400 capitalize truncate leading-tight flex items-center gap-1">
                  {isPendingPayment ? (
                    <span className="flex items-center gap-1 text-amber-600 font-bold">
                      <DuoIcon name="Clock" size={10} color="#D97706" /> PENDING
                    </span>
                  ) : isTrialActive ? (
                    <><DuoIcon name="Crown" size={10} color="#F59E0B" /> PRO TRIAL</>
                  ) : isPro ? (
                    <><DuoIcon name="Crown" size={10} color="#F59E0B" /> {store?.plan?.toUpperCase()}</>
                  ) : (
                    store?.plan === 'starter' ? 'Starter' : 'Trial'
                  )}
                </p>
              </div>
            )}
          </Link>

          {/* Logout */}
          <button onClick={handleLogout}
            title={collapsed ? 'Logout' : undefined}
            className={`w-full flex items-center gap-2 px-2 py-2 rounded-lg text-red-500 hover:bg-red-50 transition-colors mt-1 ${collapsed ? 'justify-center' : 'px-2.5'}`}>
            <LogOut size={16} className="flex-shrink-0" />
            {!collapsed && <span className="text-sm font-medium">Logout</span>}
          </button>
        </div>
      </aside>

      {/* KONTEN UTAMA */}
      <main className={`
        flex-1 min-w-0 bg-[#F5F4F1] flex flex-col
        transition-all duration-200 ease-in-out
        ${collapsed ? 'md:ml-14' : 'md:ml-[240px]'}
        pt-14 md:pt-0 pb-20 md:pb-0
      `}
      style={{ overflow: pathname === '/pos' ? 'hidden' : 'auto' }}>
        {isPendingPayment && (
          <div className="bg-amber-50 border-b border-amber-200 px-4 py-2.5 flex items-center justify-between gap-4 sticky top-14 md:top-0 z-30">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full bg-amber-100 flex items-center justify-center flex-shrink-0">
                <DuoIcon name="Clock" size={18} color="#D97706" />
              </div>
              <div className="min-w-0">
                <p className="text-[13px] font-bold text-amber-900 leading-tight">Menunggu Verifikasi Pembayaran</p>
                <p className="text-[11px] text-amber-700 truncate">Fitur paket {store.plan?.toUpperCase()} akan aktif setelah pembayaran dikonfirmasi.</p>
              </div>
            </div>
            <div className="flex items-center gap-2 flex-shrink-0">
              <button 
                onClick={() => window.location.reload()}
                className="px-3 py-1.5 bg-white border border-amber-200 text-amber-700 text-[11px] font-bold rounded-lg hover:bg-amber-100 transition-colors flex items-center gap-1.5"
              >
                <DuoIcon name="RefreshCcw" size={12} color="#D97706" /> Cek Status
              </button>
              <a 
                href="https://wa.me/6289628147748" 
                target="_blank"
                className="px-3 py-1.5 bg-amber-600 text-white text-[11px] font-bold rounded-lg hover:bg-amber-700 transition-colors flex items-center gap-1.5"
              >
                <DuoIcon name="MessageSquare" size={12} color="#fff" /> Konfirmasi WA
              </a>
            </div>
          </div>
        )}
        {children}
      </main>

      {/* GLOBAL MOBILE TOP HEADER */}
      <header className="fixed top-0 left-0 right-0 h-14 bg-white/80 backdrop-blur-md border-b border-[#E8E6E1] z-50 flex items-center justify-between px-4 md:hidden shadow-sm">
        <div className="flex items-center gap-2.5">
          {store?.logo_url ? (
            <img src={store.logo_url} className="w-8 h-8 rounded-lg object-cover border border-[#E8E6E1]" alt="Logo" />
          ) : (
            <div className="w-8 h-8 rounded-lg flex items-center justify-center text-white text-xs font-bold"
              style={{ background: primaryColor }}>
              {store?.name?.[0]?.toUpperCase() || 'M'}
            </div>
          )}
          <span className="text-sm font-bold text-[#1A1916] truncate max-w-[200px]">
            {store?.name || 'Toko Saya'}
          </span>
        </div>

        {/* Mobile Bell Icon */}
        <Link href="/notifications" className="p-2 -mr-2 text-gray-500 hover:text-gray-900 transition-colors relative">
          <DuoIcon name="Bell" size={20} color={pathname === '/notifications' ? primaryColor : '#6B6860'} />
          {unreadCount > 0 && (
            <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-red-500 border border-white" />
          )}
        </Link>
      </header>

      {/* MOBILE BOTTOM NAVIGATION */}
      <nav className="fixed bottom-0 left-0 right-0 h-16 bg-white border-t border-[#E8E6E1] z-50 flex items-center justify-around md:hidden px-2 shadow-[0_-4px_20px_rgba(0,0,0,0.03)]">
        {[
          { href: '/dashboard', label: 'Dashboard', icon: 'LayoutDashboard' },
          { href: '/pos',       label: 'Kasir',     icon: 'ShoppingCart' },
          { href: '/products',  label: 'Produk',    icon: 'Package' },
          { href: '/orders',    label: 'Pesanan',   icon: 'ClipboardList' },
          { href: '/settings',  label: 'Setting',   icon: 'Settings2' },
        ].map((m, i) => {
          const active = m.href === '/dashboard' 
            ? pathname === '/dashboard' 
            : pathname.startsWith(m.href)
          const Icon = m.icon
          return (
            <Link key={i} href={m.href} className="flex flex-col items-center justify-center gap-1 flex-1 py-1" style={{ textDecoration: 'none' }}>
              <div 
                className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all ${active ? 'shadow-sm' : ''}`}
                style={active ? { background: `${primaryColor}15`, color: primaryColor } : { color: '#A3A098' }}
              >
                <DuoIcon name={m.icon as IconName} size={20} strokeWidth={active ? 2.5 : 2} color={active ? primaryColor : '#A3A098'} />
              </div>
              <span className={`text-[10px] font-bold ${active ? '' : 'text-[#A3A098]'}`} style={active ? { color: primaryColor } : {}}>
                {m.label}
              </span>
            </Link>
          )
        })}
      </nav>
    </div>
  )
}
