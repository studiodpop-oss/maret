import { db } from '@/lib/db'
import { getUser } from '@/lib/auth'
import { cache } from 'react'

export interface StaffContext {
  isOwner: boolean
  role: 'owner' | 'manager' | 'cashier' | 'warehouse'
  storeId: string
  branchId: string | null
  userId: string
}

export const getStaffContext = cache(async (subdomain?: string): Promise<{ data: StaffContext | null, error: any }> => {
  const user = await getUser()
  if (!user) return { data: null, error: null }

  try {
    console.log('[getStaffContext] Checking user:', user.userId, 'subdomain:', subdomain)
    
    // 1. Check Admin
    const adminRes = await db.query('SELECT id, created_at FROM public.super_admins WHERE user_id = $1::uuid LIMIT 1', [user.userId])
    if (adminRes.rows.length > 0) {
      const row = adminRes.rows[0]
      console.log('[getStaffContext] Found context: admin')
      
      let finalStoreId = ''
      let storeQuery = 'SELECT id FROM public.stores ORDER BY created_at DESC LIMIT 1'
      let params: any[] = []
      if (subdomain) {
        storeQuery = 'SELECT id FROM public.stores WHERE subdomain = $1 LIMIT 1'
        params = [subdomain]
      }
      const { rows: storeRows } = await db.query(storeQuery, params)
      finalStoreId = storeRows[0]?.id || ''

      return {
        data: {
          isOwner: false,
          role: 'owner',
          storeId: finalStoreId,
          branchId: null,
          userId: user.userId
        },
        error: null
      }
    }

    // 2. Check Owner
    const ownerRes = await db.query('SELECT id, created_at FROM public.stores WHERE user_id = $1::uuid AND status IN (\'active\', \'pending_payment\') ORDER BY created_at DESC LIMIT 1', [user.userId])
    if (ownerRes.rows.length > 0) {
      const row = ownerRes.rows[0]
      console.log('[getStaffContext] Found context: owner')
      return {
        data: {
          isOwner: true,
          role: 'owner',
          storeId: row.id,
          branchId: null,
          userId: user.userId
        },
        error: null
      }
    }

    // 3. Check Staff
    const staffRes = await db.query('SELECT store_id, branch_id, role, created_at FROM public.store_staff WHERE user_id = $1::uuid AND is_active = true LIMIT 1', [user.userId])
    if (staffRes.rows.length > 0) {
      const row = staffRes.rows[0]
      console.log('[getStaffContext] Found context: staff')
      return {
        data: {
          isOwner: false,
          role: row.role as any,
          storeId: row.store_id,
          branchId: row.branch_id,
          userId: user.userId
        },
        error: null
      }
    }

    console.log('[getStaffContext] No context found for user:', user.userId)
    return { data: null, error: null }
  } catch (error) {
    console.error('[getStaffContext] Error:', error)
    return { data: null, error }
  }
})
