import NotAvailable from '@/components/admin/NotAvailable'

export default function AdminSettingsPage() {
  return (
    <NotAvailable
      title="Pengaturan Platform"
      reason="The hosted version kept WhatsApp gateway, registration and payment-gateway toggles here. In this build configure integrations with environment variables (see .env.example); plans and prices are edited under Tagihan."
    />
  )
}
