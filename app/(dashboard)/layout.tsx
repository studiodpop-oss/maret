export const dynamic = 'force-dynamic'

import { getStoreUrl } from '@/lib/constants'
import { redirect } from 'next/navigation'
import { getUser } from '@/lib/auth'
import { db } from '@/lib/db'
import DashboardShell from '@/components/layout/DashboardShell'
import { headers } from 'next/headers'
import { getStaffContext } from '@/lib/staff'
import { StaffProvider } from '@/lib/staff-context'
import { ToastProvider } from '@/components/ui/Toast'
import PaymentRequired from '@/components/layout/PaymentRequired'

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await getUser()
  if (!user) redirect('/login')

  // Validasi subdomain
  const headersList = await headers()
  const storeSubdomain = headersList.get('x-store-subdomain') || undefined

  // Optimized single query to fetch ALL layout requirements
  // 1. Context (Owner/Staff)
  // 2. Store details
  // 3. Plan features
  const { data: contextData, error: contextError } = await getStaffContext(storeSubdomain)
  
  if (contextError || !contextData) {
    console.log('[DashboardLayout] No context data, redirecting to onboarding. User:', user.userId)
    redirect('/onboarding')
  }

  const storeId = contextData.storeId
  
  // Combine Store and Plan Features fetch
  const [storeRes, featuresRes] = await Promise.all([
    db.query('SELECT * FROM public.stores WHERE id = $1', [storeId]),
    db.query('SELECT * FROM public.plan_features WHERE plan_name = (SELECT plan FROM public.stores WHERE id = $1) OR plan_name = $2 OR plan_name = $3', [storeId, 'trial', 'pro'])
  ])

  const store = storeRes.rows[0]
  if (!store) redirect('/onboarding')

  // Check authoritative subdomain
  if (storeSubdomain && store.subdomain !== storeSubdomain) {
    redirect(`${getStoreUrl(store.subdomain)}/dashboard`)
  }
  
  // 🛡️ SECURITY & LOGIC: If paid plan but pending payment, allow access but with trial features
  const isPendingPayment = store.status === 'pending_payment'
  const isTrialActive = store.trial_expires_at && new Date(store.trial_expires_at) > new Date()
  
  // If trial is active, treat as 'pro'
  const activePlan = isPendingPayment ? 'trial' : (isTrialActive ? 'pro' : (store.plan || 'trial'))

  // Filter features for the specific plan (or fallback to trial if pending)
  const planFeatures = featuresRes.rows.filter(f => f.plan_name === activePlan)

  return (
    <StaffProvider>
      <DashboardShell 
        store={store} 
        user={user} 
        planFeatures={planFeatures}
        isPendingPayment={isPendingPayment}
        isTrialActive={isTrialActive}
      >
        {children}
        <ToastProvider />
      </DashboardShell>
    </StaffProvider>
  )
}
