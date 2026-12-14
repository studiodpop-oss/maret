/** Placeholder for hosted-only admin features that are not part of the open-source build. */
export default function NotAvailable({ title, reason }: { title: string; reason: string }) {
  return (
    <div style={{ padding: '32px', maxWidth: 640 }}>
      <h1 style={{ fontSize: '22px', fontWeight: 600, color: '#1A0F08', marginBottom: '12px' }}>{title}</h1>
      <div style={{ background: '#F5F4F1', border: '1px solid #E8E6E1', borderRadius: 12, padding: '16px 20px', fontSize: 14, color: '#6B6860', lineHeight: 1.6 }}>
        Not available in the open-source build. {reason}
      </div>
    </div>
  )
}
