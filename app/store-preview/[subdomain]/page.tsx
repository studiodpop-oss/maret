export const dynamic = 'force-dynamic'

import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import PublicStore from '@/components/ui/PublicStore'
import { db } from '@/lib/db'
import { getPublicStore } from '@/lib/public-store'

type Props = { params: Promise<{ subdomain: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { subdomain } = await params
  const store = await getPublicStore(subdomain)
  if (!store) return { title: 'Toko tidak ditemukan' }

  const title = store.name
  const description = store.description || `Belanja di ${store.name} dengan mudah dan cepat.`
  const images = store.logo_url ? [store.logo_url] : []

  return {
    title,
    description,
    openGraph: { title, description, siteName: title, images, type: 'website' },
    twitter: { card: 'summary_large_image', title, description, images },
  }
}

export default async function PublicStorePage({ params }: Props) {
  const { subdomain } = await params
  const store = await getPublicStore(subdomain)
  if (!store) notFound()

  const { rows: products } = await db.query(
    `SELECT * FROM public.products
      WHERE store_id = $1 AND is_active = true AND online_enabled = true
      ORDER BY name`,
    [store.id]
  )

  return <PublicStore store={store as any} products={products} />
}
