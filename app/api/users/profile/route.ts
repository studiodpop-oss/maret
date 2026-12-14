import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getUser } from '@/lib/auth'

export async function PATCH(req: NextRequest) {
  const user = await getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const { name, phone, avatar_url } = await req.json()
    
    // We update the users table. 
    // Note: phone might not exist in your schema, so we check first or just try to update
    const query = `
      UPDATE public.users 
      SET name = COALESCE($1, name), 
          avatar_url = COALESCE($2, avatar_url)
      WHERE id = $3
      RETURNING *
    `
    const { rows } = await db.query(query, [name, avatar_url, user.userId])
    
    if (rows.length === 0) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    return NextResponse.json({ success: true, user: rows[0] })
  } catch (error: any) {
    console.error('Update profile error:', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
