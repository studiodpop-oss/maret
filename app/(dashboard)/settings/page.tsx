export const dynamic = 'force-dynamic'

import { db } from '@/lib/db'
import { redirect } from 'next/navigation'
import { headers } from 'next/headers'
import SettingsLayout from '@/components/settings/SettingsLayout'
import { PageContainer } from '@/components/layout/PageContainer'

import { getStaffContext } from '@/lib/staff'
import { getStore } from '@/lib/queries'

export default async function SettingsPage() {
  const headersList = await headers()
  const storeSubdomain = headersList.get('x-store-subdomain') || undefined

  const { data: context, error: contextError } = await getStaffContext(storeSubdomain)
  if (contextError || !context) redirect('/login')

  const { storeId } = context

  const { data: store, error: storeError } = await getStore(storeId)
  if (storeError) console.error('[Settings] Store fetch error:', storeError)
  if (!store && !storeError) redirect('/onboarding')

  const now = new Date()
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)

  const [
    { rows: paymentMethods },
    { rows: notificationSettingsRows },
    { rows: shippingMethods },
    { rows: categories },
    { rows: discounts },
    { rows: customers },
    { rows: banners },
    { rows: allPlans },
    { rows: allFeatures },
    { rows: bills },
    { rows: productRows },
    { rows: orderRows },
  ] = await Promise.all([
    db.query('SELECT * FROM public.payment_methods WHERE store_id = $1 ORDER BY sort_order', [store.id]),
    db.query('SELECT * FROM public.notification_settings WHERE store_id = $1 LIMIT 1', [store.id]),
    db.query('SELECT * FROM public.shipping_methods WHERE store_id = $1 ORDER BY sort_order', [store.id]),
    db.query('SELECT * FROM public.categories WHERE store_id = $1 ORDER BY sort_order', [store.id]),
    db.query('SELECT * FROM public.discounts WHERE store_id = $1 ORDER BY created_at DESC', [store.id]),
    db.query('SELECT * FROM public.customers WHERE store_id = $1 ORDER BY created_at DESC', [store.id]),
    db.query('SELECT * FROM public.store_banners WHERE store_id = $1 ORDER BY sort_order', [store.id]),
    db.query('SELECT * FROM public.plans ORDER BY sort_order ASC'),
    db.query('SELECT * FROM public.plan_features ORDER BY plan_name ASC'),
    db.query('SELECT * FROM public.store_billing WHERE store_id = $1 ORDER BY period_start DESC', [store.id]),
    db.query('SELECT count(*) FROM public.products WHERE store_id = $1 AND is_active = true', [store.id]),
    db.query('SELECT count(*) FROM public.orders WHERE store_id = $1 AND created_at >= $2', [store.id, startOfMonth.toISOString()]),
  ])

  const productCount = parseInt(productRows[0]?.count || '0')
  const orderCount = parseInt(orderRows[0]?.count || '0')
  const notificationSettings = notificationSettingsRows[0] || null

  return (
    <PageContainer variant="full">
      <SettingsLayout
        store={store}
        paymentMethods={paymentMethods ?? []}
        notificationSettings={notificationSettings ?? null}
        shippingMethods={shippingMethods ?? []}
        categories={categories ?? []}
        discounts={discounts ?? []}
        customers={customers ?? []}
        banners={banners ?? []}
        billingData={{
          plans: allPlans ?? [],
          features: allFeatures ?? [],
          bills: bills ?? [],
          productCount: productCount ?? 0,
          orderCount: orderCount ?? 0
        }}
      />
    </PageContainer>
  )
}
