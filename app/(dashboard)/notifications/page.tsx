export const dynamic = 'force-dynamic'

import { redirect } from 'next/navigation'
import { headers } from 'next/headers'
import NotificationsClient from '@/components/notifications/NotificationsClient'
import { PageContainer } from '@/components/layout/PageContainer'
import { db } from '@/lib/db'
import { getStaffContext } from '@/lib/staff'
import { getStore } from '@/lib/queries'

export default async function NotificationsPage() {
  const headersList = await headers()
  const storeSubdomain = headersList.get('x-store-subdomain') || undefined

  const { data: context, error: contextError } = await getStaffContext(storeSubdomain)
  if (contextError || !context) redirect('/login')

  const { data: store } = await getStore(context.storeId)
  if (!store) redirect('/onboarding')

  const { rows: notifications } = await db.query(
    'SELECT * FROM public.notifications WHERE store_id = $1 ORDER BY created_at DESC LIMIT 50',
    [store.id]
  )

  return (
    <PageContainer>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-[#1A1916]">Notifikasi</h1>
        <p className="text-sm text-gray-500">Pantau semua aktivitas dan pembaruan sistem Anda.</p>
      </div>

      <NotificationsClient store={store} initialNotifications={notifications} />
    </PageContainer>
  )
}
