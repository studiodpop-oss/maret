/**
 * Central configuration for domain and app-wide URL constants.
 *
 * NEXT_PUBLIC_* values are inlined at build time.
 *  - NEXT_PUBLIC_APP_URL        public base URL of the app, e.g. https://pos.example.com
 *  - NEXT_PUBLIC_APP_DOMAIN     bare domain used for store subdomains, e.g. example.com
 *  - NEXT_PUBLIC_STORE_URL_MODE 'path' (default): stores live at /store-preview/<subdomain>
 *                               'subdomain': stores live at https://<subdomain>.<APP_DOMAIN> (needs wildcard DNS)
 */

export const APP_URL = (process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000').replace(/\/$/, '')
export const APP_DOMAIN = process.env.NEXT_PUBLIC_APP_DOMAIN || new URL(APP_URL).host
export const STORE_URL_MODE: 'path' | 'subdomain' =
  process.env.NEXT_PUBLIC_STORE_URL_MODE === 'subdomain' ? 'subdomain' : 'path'

/** Browser origin when available (so links work on any host), otherwise APP_URL. */
export function currentOrigin() {
  return typeof window !== 'undefined' ? window.location.origin : APP_URL
}

export const getStoreUrl = (subdomain: string) =>
  STORE_URL_MODE === 'subdomain'
    ? `https://${subdomain}.${APP_DOMAIN}`
    : `${currentOrigin()}/store-preview/${subdomain}`

/** Short human-readable store address for labels. */
export const getStoreLabel = (subdomain: string) =>
  STORE_URL_MODE === 'subdomain'
    ? `${subdomain}.${APP_DOMAIN}`
    : `${APP_DOMAIN}/store-preview/${subdomain}`

export const getOrderUrl = (subdomain: string, orderToken: string) =>
  `${getStoreUrl(subdomain)}/order/${orderToken}`

/** Text shown after the subdomain input field. */
export const SUBDOMAIN_SUFFIX = STORE_URL_MODE === 'subdomain' ? `.${APP_DOMAIN}` : '(alamat toko)'
