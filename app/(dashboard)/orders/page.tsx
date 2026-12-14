export const dynamic = 'force-dynamic'

import { redirect } from 'next/navigation'
import { headers } from 'next/headers'
import OrdersClient from '@/components/orders/OrdersClient'
import { PageContainer } from '@/components/layout/PageContainer'
import { getStaffContext } from '@/lib/staff'
import { getStore } from '@/lib/queries'
import { db } from '@/lib/db'

export default async function OrdersPage() {
  const headersList = await headers()
  const storeSubdomain = headersList.get('x-store-subdomain') || undefined

  const { data: context, error: contextError } = await getStaffContext(storeSubdomain)
  if (contextError || !context) redirect('/login')

  const { isOwner, branchId, storeId, role } = context

  // RBAC Check
  if (role === 'warehouse') redirect('/dashboard')

  const { data: store, error: storeError } = await getStore(storeId)
  if (storeError) console.error('[Orders] Store fetch error:', storeError)
  if (!store && !storeError) redirect('/onboarding')

  // Fetch orders with order_items
  let ordersQuery = 'SELECT * FROM public.orders WHERE store_id = $1'
  let ordersParams: any[] = [storeId]

  if (!isOwner && branchId) {
    ordersQuery += ' AND branch_id = $2'
    ordersParams.push(branchId)
  }

  const { rows: orders } = await db.query(ordersQuery + ' ORDER BY created_at DESC', ordersParams)

  // Fetch order items for these orders
  if (orders.length > 0) {
    const orderIds = orders.map(o => o.id)
    const { rows: items } = await db.query(
      'SELECT * FROM public.order_items WHERE order_id = ANY($1)',
      [orderIds]
    )
    
    // Attach items to orders
    orders.forEach(o => {
      o.order_items = items.filter(i => i.order_id === o.id)
    })
  }

  // Fetch notification settings
  const { rows: notifRows } = await db.query(
    'SELECT wame_enabled, wame_phone, telegram_enabled FROM public.notification_settings WHERE store_id = $1 LIMIT 1',
    [storeId]
  )
  const notifSettings = notifRows[0] || null

  // Fetch branches
  let branches: any[] = []
  if (isOwner) {
    const { rows } = await db.query(
      'SELECT * FROM public.branches WHERE store_id = $1 AND is_active = true',
      [storeId]
    )
    branches = rows
  }

  return (
    <PageContainer variant="full">
      <OrdersClient 
        store={store} 
        initialOrders={orders || []} 
        notifSettings={notifSettings} 
        branches={branches || []}
        isOwner={isOwner}
      />
    </PageContainer>
  )
}
