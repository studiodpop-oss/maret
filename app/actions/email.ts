'use server'

import { db } from '@/lib/db'
import { validateStoreAccess, storeIdOf } from '@/lib/api-guard'
import { isEmailConfigured, sendShippingEmail } from '@/lib/email'

/**
 * Emails the tracking number of an order to its customer.
 * Only staff of the order's store can trigger it, and the recipient/content come from the DB.
 * (Order confirmation emails are sent server-side by /api/public/checkout.)
 */
export async function sendShippingConfirmationAction(params: { orderId: string }) {
  try {
    if (!isEmailConfigured()) {
      return { success: false, error: 'Email belum dikonfigurasi (RESEND_API_KEY kosong).' }
    }
    const storeId = await storeIdOf('orders', params.orderId)
    const { isValid } = await validateStoreAccess(storeId, 'orders')
    if (!isValid) return { success: false, error: 'Forbidden' }

    const { rows } = await db.query(
      `SELECT o.id, o.order_token, o.customer_name, o.customer_email, o.tracking_number, s.name AS store_name, s.subdomain
         FROM public.orders o JOIN public.stores s ON s.id = o.store_id WHERE o.id = $1`,
      [params.orderId]
    )
    const o = rows[0]
    if (!o?.customer_email) return { success: false, error: 'Email pelanggan tidak tersedia' }
    if (!o.tracking_number) return { success: false, error: 'Nomor resi belum disimpan' }

    await sendShippingEmail({
      to: o.customer_email,
      customerName: o.customer_name || 'Pelanggan',
      orderId: o.id,
      orderToken: o.order_token || '',
      trackingNumber: o.tracking_number,
      storeName: o.store_name,
      storeSubdomain: o.subdomain,
    })
    return { success: true }
  } catch (err) {
    console.error('Action Shipping Email gagal:', err)
    return { success: false, error: err instanceof Error ? err.message : String(err) }
  }
}
