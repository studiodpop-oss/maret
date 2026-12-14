import { Metadata } from 'next'
import { db } from '@/lib/db'
import { getUser } from '@/lib/auth'
import { redirect } from 'next/navigation'
import DineInClient from '@/components/dine-in/DineInClient'

import { headers } from 'next/headers'
import { getStaffContext } from '@/lib/staff'

export const metadata: Metadata = {
  title: 'Dine In / QR Order',
  description: 'Kelola meja dan cetak QR Code untuk pemesanan dine in',
}

export default async function DineInPage() {
  const user = await getUser()
  if (!user) redirect('/login')

  const headersList = await headers()
  const storeSubdomain = headersList.get('x-store-subdomain') || undefined

  const { data: contextData } = await getStaffContext(storeSubdomain)
  if (!contextData) redirect('/onboarding')

  const { rows } = await db.query('SELECT * FROM public.stores WHERE id = $1', [contextData.storeId])
  const store = rows[0]

  if (!store) redirect('/onboarding')

  // Cek akses fitur
  const planRows = await db.query('SELECT * FROM public.plan_features WHERE plan_name = $1 AND feature_key = $2', [store.plan || 'trial', 'dine_in_qr'])
  const hasAccess = planRows.rows[0]?.enabled ?? false

  // Fetch branches server-side
  let branchesQuery = `SELECT id, name, is_main, is_active FROM public.branches WHERE store_id = $1 AND is_active = true ORDER BY is_main DESC`
  let branchesParams: any[] = [store.id]
  
  if (contextData.branchId) {
    branchesQuery = `SELECT id, name, is_main, is_active FROM public.branches WHERE id = $2 AND store_id = $1 AND is_active = true`
    branchesParams = [store.id, contextData.branchId]
  }
  const branchesRes = await db.query(branchesQuery, branchesParams)
  const branches = branchesRes.rows

  return (
    <div className="max-w-[1200px] w-full mx-auto pb-12">
      <div className="mb-8">
        <h1 className="text-2xl font-black text-[#1A1916] mb-1 tracking-tight">Dine In / QR Order</h1>
        <p className="text-sm text-[#6B6860]">Kelola meja, cetak kode QR, dan atur layanan makan di tempat untuk pelanggan Anda.</p>
      </div>

      <DineInClient store={store} hasAccess={hasAccess} initialBranches={branches} />
    </div>
  )
}
