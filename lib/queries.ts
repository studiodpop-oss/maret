import { cache } from 'react'
import { db } from '@/lib/db'

export const getStore = cache(async (storeId: string) => {
  try {
    const { rows } = await db.query('SELECT * FROM stores WHERE id = $1', [storeId])
    return { data: rows[0] || null, error: null }
  } catch (error) {
    return { data: null, error }
  }
})

export const checkSuperAdmin = cache(async (userId: string) => {
  try {
    const { rows } = await db.query('SELECT id FROM super_admins WHERE user_id = $1', [userId])
    return rows[0] || null
  } catch {
    return null
  }
})

export const getPlanFeatures = cache(async (planName: string) => {
  try {
    const { rows } = await db.query('SELECT * FROM public.plan_features WHERE plan_name = $1', [planName])
    return rows
  } catch {
    return []
  }
})
