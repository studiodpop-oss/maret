export const dynamic = 'force-dynamic'

import { redirect } from 'next/navigation'
import { headers } from 'next/headers'
import POSClient from '@/components/pos/POSClient'
import { db } from '@/lib/db'
import { getStaffContext } from '@/lib/staff'
import { getStore, getPlanFeatures } from '@/lib/queries'

export default async function POSPage() {
  const headersList = await headers()
  const storeSubdomain = headersList.get('x-store-subdomain') || undefined

  const { data: context, error: contextError } = await getStaffContext(storeSubdomain)
  if (contextError || !context) redirect('/login')
  if (context.role === 'warehouse') redirect('/dashboard')

  const { data: store } = await getStore(context.storeId)
  if (!store) redirect('/onboarding')

  const [{ rows: products }, planFeatures] = await Promise.all([
    db.query(
      'SELECT * FROM public.products WHERE store_id = $1 AND is_active = true AND pos_enabled = true ORDER BY name',
      [store.id]
    ),
    getPlanFeatures(store.plan || 'trial'),
  ])

  return <POSClient store={store} initialProducts={products} planFeatures={planFeatures} />
}
