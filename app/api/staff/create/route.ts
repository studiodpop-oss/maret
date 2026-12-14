export const dynamic = 'force-dynamic'

import { db } from '@/lib/db'
import { getUser } from '@/lib/auth'
import { NextResponse } from 'next/server'
import bcrypt from 'bcrypt'

export async function POST(req: Request) {
  try {
    const currentUser = await getUser()
    if (!currentUser) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    // 1. Check if the current user is an owner of the store
    const { store_id, email, password, name, role, branch_id } = await req.json()

    const { rows: stores } = await db.query(
      'SELECT id FROM public.stores WHERE id = $1 AND user_id = $2',
      [store_id, currentUser.userId]
    )

    if (stores.length === 0) {
      return NextResponse.json({ error: 'Only store owners can create staff' }, { status: 403 })
    }

    if (!email || !password || !name || !role) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    // 2. Check if user already exists
    const { rows: existingUsers } = await db.query('SELECT id FROM public.users WHERE email = $1', [email])
    let staffUserId: string

    if (existingUsers.length > 0) {
      staffUserId = existingUsers[0].id
    } else {
      // 3. Create the user in public.users table
      const hashedPassword = await bcrypt.hash(password, 10)
      const { rows: newUser } = await db.query(
        'INSERT INTO public.users (email, encrypted_password, name) VALUES ($1, $2, $3) RETURNING id',
        [email, hashedPassword, name]
      )
      staffUserId = newUser[0].id
    }

    // 4. Create the store_staff record
    const { rows: newStaff } = await db.query(`
      INSERT INTO public.store_staff 
      (store_id, branch_id, user_id, name, role, is_active, invite_accepted_at, invite_email)
      VALUES ($1, $2, $3, $4, $5, true, NOW(), $6)
      RETURNING id
    `, [store_id, branch_id || null, staffUserId, name, role, email])

    return NextResponse.json({ success: true, staffId: newStaff[0].id })
  } catch (err: any) {
    console.error('[StaffCreateAPI] Error:', err)
    return NextResponse.json({ error: err.message || 'Internal Server Error' }, { status: 500 })
  }
}

export async function PATCH(req: Request) {
  try {
    const currentUser = await getUser()
    if (!currentUser) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { staffId, email, name, role, branch_id } = await req.json()
    if (!staffId) return NextResponse.json({ error: 'Staff ID is required' }, { status: 400 })

    // Check permission: Is owner of the store the staff belongs to?
    const { rows: staff } = await db.query(
      'SELECT store_id, user_id FROM public.store_staff WHERE id = $1',
      [staffId]
    )

    if (staff.length === 0) return NextResponse.json({ error: 'Staff not found' }, { status: 404 })

    const { rows: stores } = await db.query(
      'SELECT id FROM public.stores WHERE id = $1 AND user_id = $2',
      [staff[0].store_id, currentUser.userId]
    )

    if (stores.length === 0) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

    // 1. Update public.users record
    if (email || name) {
      const updates = []
      const values = []
      if (email) {
        updates.push(`email = $${updates.length + 1}`)
        values.push(email)
      }
      if (name) {
        updates.push(`name = $${updates.length + 1}`)
        values.push(name)
      }
      values.push(staff[0].user_id)
      await db.query(`UPDATE public.users SET ${updates.join(', ')} WHERE id = $${values.length}`, values)
    }

    // 2. Update store_staff record
    const updates = []
    const values = []
    if (name) {
      updates.push(`name = $${updates.length + 1}`)
      values.push(name)
    }
    if (role) {
      updates.push(`role = $${updates.length + 1}`)
      values.push(role)
    }
    if (branch_id !== undefined) {
      updates.push(`branch_id = $${updates.length + 1}`)
      values.push(branch_id || null)
    }
    if (email) {
      updates.push(`invite_email = $${updates.length + 1}`)
      values.push(email)
    }

    if (updates.length > 0) {
      values.push(staffId)
      await db.query(`UPDATE public.store_staff SET ${updates.join(', ')} WHERE id = $${values.length}`, values)
    }

    return NextResponse.json({ success: true })
  } catch (err: any) {
    console.error('[StaffUpdateAPI] Error:', err)
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}

export async function DELETE(req: Request) {
  try {
    const currentUser = await getUser()
    if (!currentUser) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { staffId } = await req.json()
    if (!staffId) return NextResponse.json({ error: 'Staff ID is required' }, { status: 400 })

    // Check permission
    const { rows: staff } = await db.query(
      'SELECT store_id, user_id FROM public.store_staff WHERE id = $1',
      [staffId]
    )

    if (staff.length === 0) return NextResponse.json({ error: 'Staff not found' }, { status: 404 })

    const { rows: stores } = await db.query(
      'SELECT id FROM public.stores WHERE id = $1 AND user_id = $2',
      [staff[0].store_id, currentUser.userId]
    )

    if (stores.length === 0) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

    // Delete store_staff record
    await db.query('DELETE FROM public.store_staff WHERE id = $1', [staffId])
    
    // Note: We don't delete the user from public.users because they might be associated with other stores
    // or we might want to keep the account for history. In self-hosted, user_id is just an entry.

    return NextResponse.json({ success: true })
  } catch (err: any) {
    console.error('[StaffDeleteAPI] Error:', err)
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
