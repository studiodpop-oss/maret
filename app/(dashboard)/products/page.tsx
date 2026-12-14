export const dynamic = 'force-dynamic'

import { redirect } from 'next/navigation'
import { headers } from 'next/headers'
import ProductsClient from '@/components/products/ProductsClient'
import { PageContainer } from '@/components/layout/PageContainer'
import { db } from '@/lib/db'
import { getStaffContext } from '@/lib/staff'
import { getStore, getPlanFeatures } from '@/lib/queries'

export default async function ProductsPage() {
  const headersList = await headers()
  const storeSubdomain = headersList.get('x-store-subdomain') || undefined

  const { data: context, error: contextError } = await getStaffContext(storeSubdomain)
  if (contextError || !context) redirect('/login')

  // RBAC: cashiers cannot manage products
  if (context.role === 'cashier') redirect('/dashboard')

  const { data: store } = await getStore(context.storeId)
  if (!store) redirect('/onboarding')

  const [{ rows: products }, planFeatures, { rows: categories }] = await Promise.all([
    db.query('SELECT * FROM public.products WHERE store_id = $1 ORDER BY created_at DESC', [store.id]),
    getPlanFeatures(store.plan || 'trial'),
    db.query('SELECT * FROM public.categories WHERE store_id = $1 ORDER BY sort_order, name', [store.id]),
  ])

  return (
    <PageContainer variant="full">
      <ProductsClient store={store} initialProducts={products} planFeatures={planFeatures} initialCategories={categories} />
    </PageContainer>
  )
}
