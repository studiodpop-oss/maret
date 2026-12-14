/** Store columns only the platform (super admin / billing) may change. */
export const STORE_ADMIN_ONLY_COLUMNS = [
  'user_id', 'plan', 'status', 'trial_ends_at', 'trial_expires_at',
  'max_products', 'max_orders_per_month', 'max_banners', 'max_categories',
  'admin_notes', 'custom_domain_status',
]

const RESERVED_SUBDOMAINS = new Set(['www', 'admin', 'api', 'app', 'staging', 'dashboard', 'static', 'mail', 'store-preview', 'struk'])

/** Returns an error message, or null when the subdomain is valid. */
export function subdomainError(sub: unknown): string | null {
  if (typeof sub !== 'string' || !/^[a-z0-9](?:[a-z0-9-]{0,28}[a-z0-9])?$/.test(sub) || sub.length < 3) {
    return 'Subdomain hanya boleh huruf kecil, angka dan tanda minus (3-30 karakter).'
  }
  if (RESERVED_SUBDOMAINS.has(sub)) return 'Subdomain ini tidak bisa dipakai.'
  return null
}
