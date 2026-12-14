import { db } from '@/lib/db'

/**
 * RajaOngkir (Komerce) API key. Env RAJAONGKIR_API_KEY wins; otherwise the super admin can store it in
 * platform_settings (key 'shipping_providers', value {"rajaongkir": {"api_key": "..."}}).
 * Without a key the courier-rate feature simply returns no results.
 */
export async function getRajaOngkirKey(): Promise<string | null> {
  if (process.env.RAJAONGKIR_API_KEY) return process.env.RAJAONGKIR_API_KEY
  try {
    const { rows } = await db.query(`SELECT value FROM public.platform_settings WHERE key = 'shipping_providers'`)
    return rows[0]?.value?.rajaongkir?.api_key || null
  } catch {
    return null
  }
}
