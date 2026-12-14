import { NextRequest, NextResponse } from 'next/server'
import { getUser } from '@/lib/auth'
import { getStaffContext } from '@/lib/staff'

export async function GET() {
  const user = await getUser()
  if (!user) return NextResponse.json({ user: null })

  // Use the SAME logic as the layout to prevent redirect loops
  const { data: context } = await getStaffContext()

  return NextResponse.json({
    user,
    isAdmin: context?.role === 'owner' && !context.isOwner && !!context.storeId, // This is a bit complex for admin
    hasStore: !!context,
    isStaff: !!context && !context.isOwner
  }, {
    headers: {
      'Cache-Control': 'no-store, max-age=0'
    }
  })
}
