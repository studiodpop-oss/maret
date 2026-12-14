import { revalidatePath } from 'next/cache'
import { NextRequest, NextResponse } from 'next/server'
import { getUser } from '@/lib/auth'

export async function POST(request: NextRequest) {
  const user = await getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { subdomain } = await request.json().catch(() => ({}))
  if (!subdomain || !/^[a-z0-9-]{1,40}$/.test(subdomain)) return NextResponse.json({ error: 'Missing subdomain' }, { status: 400 })

  revalidatePath(`/store-preview/${subdomain}`)
  return NextResponse.json({ revalidated: true })
}
