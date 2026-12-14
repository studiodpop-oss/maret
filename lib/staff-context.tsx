'use client'

import { createContext, useContext, useEffect, useState } from 'react'

export type StaffRole = 'owner' | 'manager' | 'cashier' | 'warehouse'

interface StaffContextType {
  isOwner: boolean
  role: StaffRole | null
  branchId: string | null
  branchName: string | null
  storeId: string | null
  storeName: string | null
  canAccess: (feature: string) => boolean
  isLoading: boolean
}

const PERMISSIONS: Record<StaffRole, string[]> = {
  owner:     ['pos', 'orders', 'products', 'stock', 'analytics', 'settings', 'staff', 'branch', 'billing'],
  manager:   ['pos', 'orders', 'products', 'stock', 'analytics', 'settings', 'support'],
  cashier:   ['pos', 'orders'],
  warehouse: ['products', 'stock'],
}

const StaffCtx = createContext<StaffContextType>({
  isOwner: true,
  role: 'owner',
  branchId: null,
  branchName: null,
  storeId: null,
  storeName: null,
  canAccess: () => true,
  isLoading: true
})

export function StaffProvider({ children }: { children: React.ReactNode }) {
  const [ctx, setCtx] = useState<StaffContextType>({
    isOwner: true,
    role: 'owner',
    branchId: null,
    branchName: null,
    storeId: null,
    storeName: null,
    canAccess: () => true,
    isLoading: true
  })

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch('/api/auth/context')
        const { data } = await res.json()
        
        if (!data) {
          setCtx(prev => ({ ...prev, isLoading: false }))
          return
        }

        const role = data.role as StaffRole
        setCtx({
          isOwner: data.isOwner,
          role,
          branchId: data.branchId,
          branchName: data.branchName,
          storeId: data.storeId,
          storeName: data.storeName,
          canAccess: (f) => data.isOwner || (PERMISSIONS[role]?.includes(f) ?? false),
          isLoading: false
        })
      } catch (err) {
        console.error('[StaffProvider] Error loading context:', err)
        setCtx(prev => ({ ...prev, isLoading: false }))
      }
    }
    load()
  }, [])

  return <StaffCtx.Provider value={ctx}>{children}</StaffCtx.Provider>
}

export const useStaff = () => useContext(StaffCtx)
