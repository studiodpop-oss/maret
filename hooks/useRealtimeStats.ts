'use client'
import { useEffect, useState, useRef } from 'react'

interface Stats {
  pendingOrders: number
  unreadNotifications: number
  totalOrdersMonth: number
  productCount: number
}

export function useRealtimeStats(storeId: string | null) {
  const [stats, setStats] = useState<Stats>({
    pendingOrders: 0,
    unreadNotifications: 0,
    totalOrdersMonth: 0,
    productCount: 0,
  })
  const [loading, setLoading] = useState(true)
  const storeIdRef = useRef(storeId)

  async function fetchStats(sid: string) {
    try {
      const res = await fetch(`/api/stats?store_id=${sid}`)
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      
      setStats(data)
    } catch (err) {
      console.error('[useRealtimeStats] Error fetching stats:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (!storeId) return
    storeIdRef.current = storeId

    // Initial fetch
    fetchStats(storeId)

    // Polling as a replacement for Supabase Realtime
    const interval = setInterval(() => {
      if (storeIdRef.current) fetchStats(storeIdRef.current)
    }, 30000) // Poll every 30 seconds

    return () => clearInterval(interval)
  }, [storeId])

  return { stats, loading, refresh: () => storeId && fetchStats(storeId) }
}
