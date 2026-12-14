export const dynamic = 'force-dynamic'

import { getUser } from '@/lib/auth'
import { db } from '@/lib/db'
import { redirect } from 'next/navigation'
import ProfileClient from '@/components/profile/ProfileClient'
import { PageContainer } from '@/components/layout/PageContainer'

export default async function ProfilePage() {
  const session = await getUser()
  if (!session) redirect('/login')

  // Never send the password hash to the browser.
  const { rows } = await db.query(
    `SELECT id, email, name, avatar_url, phone, created_at, (encrypted_password IS NULL) AS "isGoogleUser"
       FROM public.users WHERE id = $1`,
    [session.userId]
  )
  const user = rows[0]
  if (!user) redirect('/login')

  return (
    <PageContainer>
      <ProfileClient user={user} />
    </PageContainer>
  )
}
