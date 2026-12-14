import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getUser, AuthPayload } from '@/lib/auth'
import { getStaffContext, StaffContext } from '@/lib/staff'

// Role → features. Keep in sync with lib/staff-context.tsx (client side).
export const PERMISSIONS: Record<string, string[]> = {
  owner:     ['pos', 'orders', 'products', 'stock', 'analytics', 'settings', 'staff', 'branch', 'billing'],
  manager:   ['pos', 'orders', 'products', 'stock', 'analytics', 'settings', 'support'],
  cashier:   ['pos', 'orders'],
  warehouse: ['products', 'stock'],
}

export function jsonError(message: string, status: number) {
  return NextResponse.json({ error: message }, { status })
}

/**
 * Validates if the current user has access to a specific store and optional feature.
 * Use this in API routes to prevent BOLA (Broken Object Level Authorization) attacks.
 */
export async function validateStoreAccess(storeId: string | null | undefined, feature?: string): Promise<{
  isValid: boolean
  context: StaffContext | null
  response?: NextResponse
}> {
  const { data: context, error } = await getStaffContext()

  if (error || !context) {
    return { isValid: false, context: null, response: jsonError('Unauthorized or session expired', 401) }
  }

  // One active store per session: the store in the request must be the user's store.
  if (!storeId || context.storeId !== storeId) {
    return { isValid: false, context: null, response: jsonError('Forbidden: You do not have access to this store', 403) }
  }

  if (feature) {
    const allowed = PERMISSIONS[context.role] || []
    if (!context.isOwner && !allowed.includes(feature)) {
      return { isValid: false, context: null, response: jsonError(`Permission denied: ${feature}`, 403) }
    }
  }

  return { isValid: true, context }
}

/** Resolves the caller's own store (no store_id in the request). */
export async function requireOwnStore(feature?: string): Promise<{
  isValid: boolean
  context: StaffContext | null
  response?: NextResponse
}> {
  const { data: context } = await getStaffContext()
  if (!context || !context.storeId) {
    return { isValid: false, context: null, response: jsonError('Unauthorized or session expired', 401) }
  }
  return validateStoreAccess(context.storeId, feature)
}

export async function requireUser(): Promise<{ user: AuthPayload | null; response?: NextResponse }> {
  const user = await getUser()
  if (!user) return { user: null, response: jsonError('Unauthorized', 401) }
  return { user }
}

export async function isSuperAdmin(userId: string): Promise<boolean> {
  const { rows } = await db.query('SELECT 1 FROM public.super_admins WHERE user_id = $1 LIMIT 1', [userId])
  return rows.length > 0
}

export async function requireSuperAdmin(): Promise<{ user: AuthPayload | null; response?: NextResponse }> {
  const user = await getUser()
  if (!user) return { user: null, response: jsonError('Unauthorized', 401) }
  if (!(await isSuperAdmin(user.userId))) return { user: null, response: jsonError('Forbidden', 403) }
  return { user }
}

// ── Safe dynamic column handling ────────────────────────────────────────────

type ColumnInfo = Map<string, string> // column name → data_type
const columnCache = new Map<string, Promise<ColumnInfo>>()

/** Real columns of a public table (cached), used as the allow-list for dynamic writes. */
export function tableColumns(table: string): Promise<ColumnInfo> {
  let cached = columnCache.get(table)
  if (!cached) {
    cached = db
      .query(
        `SELECT column_name, data_type FROM information_schema.columns
         WHERE table_schema = 'public' AND table_name = $1`,
        [table]
      )
      .then(({ rows }) => new Map(rows.map((r: any) => [r.column_name as string, r.data_type as string])))
    cached.catch(() => columnCache.delete(table))
    columnCache.set(table, cached)
  }
  return cached
}

const ALWAYS_PROTECTED = ['id', 'store_id', 'created_at', 'updated_at']

/**
 * Keeps only keys that are real columns of `table` and not protected.
 * Column names never come from user input unchecked, so this is SQL-injection safe.
 * Also normalises values: '' → NULL for non-text columns, objects → JSON for json/jsonb.
 */
export async function pickColumns(table: string, body: Record<string, any>, protectedCols: string[] = []) {
  const columns = await tableColumns(table)
  const blocked = new Set([...ALWAYS_PROTECTED, ...protectedCols])
  const cols: string[] = []
  const values: any[] = []
  for (const [key, raw] of Object.entries(body || {})) {
    if (blocked.has(key) || !columns.has(key) || raw === undefined) continue
    const type = columns.get(key)!
    let value = raw
    if (value === '' && type !== 'text' && type !== 'character varying') value = null
    if (value !== null && typeof value === 'object' && (type === 'jsonb' || type === 'json')) value = JSON.stringify(value)
    cols.push(key)
    values.push(value)
  }
  return { cols, values }
}

/** INSERT a row that belongs to `storeId`. */
export async function insertScoped(table: string, storeId: string, body: Record<string, any>, protectedCols: string[] = []) {
  const { cols, values } = await pickColumns(table, body, protectedCols)
  const allCols = ['store_id', ...cols]
  const placeholders = allCols.map((_, i) => `$${i + 1}`).join(', ')
  const { rows } = await db.query(
    `INSERT INTO public.${table} (${allCols.join(', ')}) VALUES (${placeholders}) RETURNING *`,
    [storeId, ...values]
  )
  return rows[0]
}

/** UPDATE a row only if it belongs to `storeId`. Returns the row or null when not found. */
export async function updateScoped(table: string, id: string, storeId: string, body: Record<string, any>, protectedCols: string[] = []) {
  const { cols, values } = await pickColumns(table, body, protectedCols)
  if (cols.length === 0) return undefined
  const columns = await tableColumns(table)
  const setParts = cols.map((c, i) => `${c} = $${i + 1}`)
  if (columns.has('updated_at')) setParts.push('updated_at = now()')
  const { rows } = await db.query(
    `UPDATE public.${table} SET ${setParts.join(', ')} WHERE id = $${cols.length + 1} AND store_id = $${cols.length + 2} RETURNING *`,
    [...values, id, storeId]
  )
  return rows[0] || null
}

/** DELETE a row only if it belongs to `storeId`. */
export async function deleteScoped(table: string, id: string, storeId: string) {
  const { rowCount } = await db.query(`DELETE FROM public.${table} WHERE id = $1 AND store_id = $2`, [id, storeId])
  return (rowCount || 0) > 0
}

/** Looks up the store_id of a row (for routes that only receive the row id). */
export async function storeIdOf(table: string, id: string | null | undefined): Promise<string | null> {
  if (!id) return null
  try {
    const { rows } = await db.query(`SELECT store_id FROM public.${table} WHERE id = $1`, [id])
    return rows[0]?.store_id || null
  } catch {
    return null // e.g. invalid uuid
  }
}

/**
 * Kept for backwards compatibility with older routes: filters `body` to an explicit allow-list.
 */
export function sanitizeColumns(body: any, allowedColumns: string[]): { cols: string[], values: any[] } {
  const cols: string[] = []
  const values: any[] = []
  Object.keys(body).forEach(key => {
    if (allowedColumns.includes(key)) {
      cols.push(key)
      values.push(body[key])
    }
  })
  return { cols, values }
}
