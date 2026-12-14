import { notFound } from 'next/navigation'
import { cache } from 'react'
import StrukView from './StrukView'
import { db } from '@/lib/db'

export const dynamic = 'force-dynamic'

type Props = { params: Promise<{ token: string }> }

/** Digital receipt (struk). The unguessable order token is the access key. */
const getStruk = cache(async (token: string) => {
  let rows: any[] = []
  try {
    ;({ rows } = await db.query(
      `SELECT o.id, o.order_number, o.order_token,
              o.total, o.total_amount, o.discount, o.discount_amount,
              o.shipping_cost, o.payment_method, o.payment_status,
              o.status, o.source, o.is_dine_in, o.table_number,
              o.customer_name, o.customer_phone, o.customer_address,
              o.created_at, o.paid_at,
              json_build_object(
                'name', s.name, 'phone', s.phone, 'address', s.address, 'logo_url', s.logo_url,
                'primary_color', s.primary_color, 'font_family', s.font_family, 'subdomain', s.subdomain,
                'printer_footer_text', s.printer_footer_text, 'whatsapp_number', s.whatsapp_number
              ) AS stores,
              COALESCE((SELECT json_agg(json_build_object('id', i.id, 'product_name', i.product_name, 'qty', i.qty, 'price', i.price) ORDER BY i.created_at)
                          FROM public.order_items i WHERE i.order_id = o.id), '[]'::json) AS order_items
         FROM public.orders o JOIN public.stores s ON s.id = o.store_id
        WHERE o.order_token = $1`,
      [token]
    ))
  } catch {
    return null
  }
  return rows[0] || null
})

export async function generateMetadata({ params }: Props) {
  const { token } = await params
  const order = await getStruk(token)
  if (!order) return { title: 'Struk Digital | Maret' }
  return {
    title: `Struk${order.order_number ? ' #' + order.order_number : ''} | ${order.stores?.name ?? 'Maret'}`,
    robots: { index: false },
  }
}

export default async function StrukPage({ params }: Props) {
  const { token } = await params
  const order = await getStruk(token)
  if (!order) notFound()

  return <StrukView order={order} />
}
