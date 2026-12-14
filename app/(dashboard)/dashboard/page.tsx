export const dynamic = 'force-dynamic'

import { getUser } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { headers } from 'next/headers'
import { fmt } from '@/lib/utils'
import DashboardClient from '@/components/dashboard/DashboardClient'
import { PageContainer } from '@/components/layout/PageContainer'
import { getStaffContext } from '@/lib/staff'
import { getStore } from '@/lib/queries'
import { db } from '@/lib/db'

export default async function DashboardPage() {
  const user = await getUser()
  if (!user) redirect('/login')

  const headersList = await headers()
  const storeSubdomain = headersList.get('x-store-subdomain') || undefined

  const { data: contextData, error: contextError } = await getStaffContext(storeSubdomain)
  if (contextError || !contextData) redirect('/onboarding')

  const { storeId, branchId, isOwner, role } = contextData

  // RBAC Check
  if (role === 'warehouse') redirect('/dashboard/stock')

  const { data: store, error: storeError } = await getStore(storeId)
  if (storeError) console.error('[Dashboard] Store fetch error:', storeError)
  if (!store && !storeError) redirect('/onboarding')

  // Fetch stats using direct DB queries
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const todayStr = today.toISOString()

  let branchFilter = ''
  let params = [storeId]
  if (!isOwner && branchId) {
    branchFilter = ' AND branch_id = $2'
    params.push(branchId)
  }

  const [
    totalOrdersRes,
    pendingOrdersRes,
    activeProductsRes,
    totalProductsRes,
    recentOrdersRes,
    todayOrdersRes
  ] = await Promise.all([
    db.query(`SELECT COUNT(*) as count FROM public.orders WHERE store_id = $1${branchFilter}`, params),
    db.query(`SELECT COUNT(*) as count FROM public.orders WHERE store_id = $1 AND status = 'pending'${branchFilter}`, params),
    db.query(`SELECT COUNT(*) as count FROM public.products WHERE store_id = $1 AND is_active = true`, [storeId]),
    db.query(`SELECT COUNT(*) as count FROM public.products WHERE store_id = $1`, [storeId]),
    db.query(`SELECT * FROM public.orders WHERE store_id = $1${branchFilter} ORDER BY created_at DESC LIMIT 6`, params),
    db.query(`SELECT total FROM public.orders WHERE store_id = $1 AND created_at >= $${params.length + 1}${branchFilter}`, [...params, todayStr])
  ])

  const revenueToday = todayOrdersRes.rows.reduce((sum, o) => sum + Number(o.total), 0) || 0
  const ordersToday = todayOrdersRes.rows.length || 0

  const stats = {
    totalOrders: parseInt(totalOrdersRes.rows[0].count) || 0,
    pendingOrders: parseInt(pendingOrdersRes.rows[0].count) || 0,
    activeProducts: parseInt(activeProductsRes.rows[0].count) || 0,
    totalProducts: parseInt(totalProductsRes.rows[0].count) || 0,
    revenueToday,
    ordersToday,
  }

  // Fetch items for recent orders
  const recentOrdersWithItems = await Promise.all(recentOrdersRes.rows.map(async (order) => {
    const { rows: items } = await db.query('SELECT * FROM public.order_items WHERE order_id = $1', [order.id])
    return { ...order, order_items: items }
  }))

  return (
    <PageContainer variant="full">
      <DashboardClient 
        store={store} 
        stats={stats} 
        recentOrders={recentOrdersWithItems || []}
        user={user}
      />
    </PageContainer>
  )
}
