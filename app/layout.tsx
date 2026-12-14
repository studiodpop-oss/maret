import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: {
    default: 'Maret | Platform Kasir & Toko Online untuk UMKM Indonesia',
    template: '%s | Maret',
  },
  description: 'Kelola kasir, produk, dan toko online dari satu dashboard. Gratis untuk memulai.',
  icons: {
    icon: '/favicon.svg',
    shortcut: '/favicon.svg',
    apple: '/favicon.svg',
  },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <head />
      <body>{children}</body>
    </html>
  )
}
