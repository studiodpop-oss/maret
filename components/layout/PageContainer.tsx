import React from 'react'

export function PageContainer({ 
  children, 
  variant = 'centered' 
}: { 
  children: React.ReactNode
  variant?: 'full' | 'centered' | 'wide'
}) {
  if (variant === 'full') {
    return <div className="p-4 md:p-6 lg:p-10 w-full">{children}</div>
  }
  return (
    <div className="px-4 py-4 md:px-6 md:py-6 w-full flex flex-col items-center">
      <div className={`w-full ${variant === 'wide' ? 'max-w-5xl' : variant === 'centered' ? 'max-w-3xl' : ''}`}>
        {children}
      </div>
    </div>
  )
}
