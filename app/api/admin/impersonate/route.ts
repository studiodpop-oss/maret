import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getUser, signToken } from '@/lib/auth'

export async function POST(req: NextRequest) {
  const user = await getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  // 1. Verify super admin
  const { rows: isAdmin } = await db.query(
    'SELECT id FROM public.super_admins WHERE user_id = $1',
    [user.userId]
  )
  if (isAdmin.length === 0) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const { userId } = await req.json()
  if (!userId) return NextResponse.json({ error: 'Missing userId' }, { status: 400 })

  // 2. Get target user data
  const { rows: targetUsers } = await db.query(
    'SELECT id, email, name, avatar_url FROM public.users WHERE id = $1',
    [userId]
  )
  const targetUser = targetUsers[0]
  if (!targetUser) {
    return NextResponse.json({ error: 'User not found' }, { status: 404 })
  }

  // 3. Generate JWT for the target user (impersonation)
  const token = await signToken({
    userId: targetUser.id,
    email: targetUser.email,
    name: targetUser.name,
    avatar_url: targetUser.avatar_url
  })

  // 4. Log activity
  await db.query(`
    INSERT INTO public.admin_activity_log (admin_id, action, target_type, target_id)
    VALUES ($1, 'impersonate_seller', 'user', $2)
  `, [user.userId, userId]).catch(console.error)

  // 5. In self-hosted, we can either return the token to be set by the client 
  // or return a URL with the token as a query param (magic link style) 
  // and handle it on the dashboard.
  // For simplicity, we'll return a special login URL.
  
  const impersonateUrl = `${process.env.NEXT_PUBLIC_APP_URL}/api/auth/impersonate?token=${token}`

  return NextResponse.json({ url: impersonateUrl })
}
