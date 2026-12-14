export const dynamic = 'force-dynamic'

import { redirect } from 'next/navigation'
import { headers } from 'next/headers'
import { PageContainer } from '@/components/layout/PageContainer'
import StoreClient from '@/components/store/StoreClient'
import { db } from '@/lib/db'
import { getStaffContext } from '@/lib/staff'
import { getStore } from '@/lib/queries'

export default async function StorePage() {
  const headersList = await headers()
  const storeSubdomain = headersList.get('x-store-subdomain') || undefined

  const { data: context, error: contextError } = await getStaffContext(storeSubdomain)
  if (contextError || !context) redirect('/login')

  const { data: store } = await getStore(context.storeId)
  if (!store) redirect('/onboarding')

  const [products, banners, shippingMethods, paymentMethods, discounts] = await Promise.all([
    db.query('SELECT * FROM public.products WHERE store_id = $1 AND is_active = true ORDER BY name', [store.id]),
    db.query('SELECT * FROM public.store_banners WHERE store_id = $1 ORDER BY sort_order', [store.id]),
    db.query('SELECT * FROM public.shipping_methods WHERE store_id = $1 ORDER BY sort_order', [store.id]),
    db.query('SELECT * FROM public.payment_methods WHERE store_id = $1 ORDER BY sort_order', [store.id]),
    db.query('SELECT * FROM public.discounts WHERE store_id = $1 ORDER BY created_at DESC', [store.id]),
  ])

  return (
    <PageContainer variant="full">
      <div className="fade-in">
        <StoreClient
          initialStore={store}
          initialProducts={products.rows}
          initialBanners={banners.rows}
          initialShippingMethods={shippingMethods.rows}
          initialPaymentMethods={paymentMethods.rows}
          initialDiscounts={discounts.rows}
        />
      </div>
    </PageContainer>
  )
}
