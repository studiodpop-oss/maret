export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex" style={{ background: '#FAFAF7' }}>
      {children}
    </div>
  )
}
