export const dynamic = 'force-dynamic'

import { notFound } from 'next/navigation'
import OrderConfirmationView from '@/components/ui/OrderConfirmationView'
import { db } from '@/lib/db'
import { getPublicStore } from '@/lib/public-store'

/** Public order status page; the unguessable order token is the access key. */
export default async function OrderPage({ params }: { params: Promise<{ subdomain: string; token: string }> }) {
  const { subdomain, token } = await params

  const store = await getPublicStore(subdomain)
  if (!store) notFound()

  const { rows } = await db.query('SELECT * FROM public.orders WHERE order_token = $1 AND store_id = $2', [token, store.id])
  const order = rows[0]
  if (!order) notFound()

  const { rows: items } = await db.query('SELECT * FROM public.order_items WHERE order_id = $1 ORDER BY created_at', [order.id])

  return (
    <OrderConfirmationView
      order={{ ...order, order_items: items }}
      store={{
        name: store.name,
        logo_url: store.logo_url,
        primary_color: store.primary_color,
        whatsapp_number: store.whatsapp_number,
        subdomain: store.subdomain,
      } as any}
      items={items}
    />
  )
}
