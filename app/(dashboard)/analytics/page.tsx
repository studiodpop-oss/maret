export const dynamic = 'force-dynamic'

import { redirect } from 'next/navigation'
import { PageContainer } from '@/components/layout/PageContainer'
import { headers } from 'next/headers'
import AnalyticsClient from './AnalyticsClient'
import { getStaffContext } from '@/lib/staff'
import { getStore } from '@/lib/queries'

export default async function AnalyticsPage() {
  const headersList = await headers()
  const storeSubdomain = headersList.get('x-store-subdomain') || undefined

  const { data: context, error: contextError } = await getStaffContext(storeSubdomain)
  if (contextError || !context) redirect('/login')

  const { storeId, role } = context

  // RBAC Check: Cashier & Warehouse cannot access analytics
  if (role === 'cashier' || role === 'warehouse') {
    redirect('/dashboard')
  }

  const { data: store, error: storeError } = await getStore(storeId)
  if (storeError) console.error('[Analytics] Store fetch error:', storeError)
  if (!store && !storeError) redirect('/onboarding')

  return (
    <PageContainer variant="wide">
      <AnalyticsClient store={store} />
    </PageContainer>
  )
}
