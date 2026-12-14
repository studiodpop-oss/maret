export const fmt = (n: number) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(n)

export const fmtCompact = (n: number) => {
  if (n < 1000000) return fmt(n)
  if (n < 1000000000) {
    const val = n / 1000000
    return `Rp ${val.toLocaleString('id-ID', { maximumFractionDigits: val % 1 === 0 ? 0 : 1 })}jt`
  }
  const val = n / 1000000000
  return `Rp ${val.toLocaleString('id-ID', { maximumFractionDigits: val % 1 === 0 ? 0 : 1 })}M`
}

export const fmtDate = (iso: string) =>
  new Date(iso).toLocaleString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })

export const slugify = (str: string) =>
  str.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

export const cn = (...classes: (string | undefined | null | false)[]) =>
  classes.filter(Boolean).join(' ')

export const BRAND_PALETTE = [
  // Dark/vivid
  '#2563EB', '#7C3AED', '#DB2777', '#DC2626',
  '#D97706', '#16A34A', '#0891B2', '#374151',
  // Medium
  '#F59E0B', '#059669', '#0EA5E9', '#8B5CF6',
  // Light/pastel
  '#FCA5A5', '#6EE7B7', '#93C5FD', '#C4B5FD',
]

/** Returns '#FFFFFF' or '#1A1916' — whichever contrasts better with the given hex color */
export function contrastColor(hex: string): string {
  const h = hex.replace('#', '')
  if (h.length !== 6) return '#FFFFFF'
  const r = parseInt(h.slice(0, 2), 16)
  const g = parseInt(h.slice(2, 4), 16)
  const b = parseInt(h.slice(4, 6), 16)
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255
  return luminance > 0.58 ? '#1A1916' : '#FFFFFF'
}
