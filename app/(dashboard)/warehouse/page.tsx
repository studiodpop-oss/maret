export const dynamic = 'force-dynamic'

import { redirect } from 'next/navigation'
import { headers } from 'next/headers'
import WarehouseClient from '@/components/warehouse/WarehouseClient'
import { PageContainer } from '@/components/layout/PageContainer'
import { db } from '@/lib/db'
import { getStaffContext } from '@/lib/staff'
import { getStore } from '@/lib/queries'

export default async function WarehousePage() {
  const headersList = await headers()
  const storeSubdomain = headersList.get('x-store-subdomain') || undefined

  const { data: context, error: contextError } = await getStaffContext(storeSubdomain)
  if (contextError || !context) redirect('/login')
  if (context.role === 'cashier') redirect('/dashboard')

  const { data: store } = await getStore(context.storeId)
  if (!store) redirect('/onboarding')

  const { rows: products } = await db.query('SELECT * FROM public.products WHERE store_id = $1 ORDER BY name', [store.id])

  return (
    <PageContainer variant="full">
      <WarehouseClient store={store} initialProducts={products} />
    </PageContainer>
  )
}
