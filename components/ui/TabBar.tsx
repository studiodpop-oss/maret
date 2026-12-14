'use client'
import Link from 'next/link'
import { usePathname, useSearchParams } from 'next/navigation'

interface Tab {
  label: string
  href: string
  tab?: string  // nilai ?tab=xxx
}

interface TabBarProps {
  tabs: Tab[]
  primaryColor?: string
}

export default function TabBar({ tabs, primaryColor = '#16A34A' }: TabBarProps) {
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const currentTab = searchParams.get('tab')

  function isActive(tab: Tab) {
    if (tab.tab) {
      return pathname === tab.href.split('?')[0] && currentTab === tab.tab
    }
    return pathname === tab.href.split('?')[0] && !currentTab
  }

  return (
    <div style={{
      display: 'flex', gap: 4,
      borderBottom: '1px solid #F0EFEC',
      marginBottom: 24, paddingBottom: 0,
      overflowX: 'auto', scrollbarWidth: 'none',
    }}>
      {tabs.map(tab => {
        const active = isActive(tab)
        return (
          <Link key={tab.href} href={tab.href}
            style={{
              padding: '8px 16px', fontSize: 13, fontWeight: active ? 600 : 400,
              color: active ? primaryColor : '#6B6860',
              textDecoration: 'none', whiteSpace: 'nowrap',
              borderBottom: `2px solid ${active ? primaryColor : 'transparent'}`,
              marginBottom: -1, transition: 'all 0.15s',
            }}
            onMouseEnter={e => { if (!active) e.currentTarget.style.color = '#1A1916' }}
            onMouseLeave={e => { if (!active) e.currentTarget.style.color = '#6B6860' }}
          >
            {tab.label}
          </Link>
        )
      })}
    </div>
  )
}
