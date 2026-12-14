import NotAvailable from '@/components/admin/NotAvailable'

export default function AdminDomainsPage() {
  return (
    <NotAvailable
      title="Custom Domain"
      reason="Custom domains need DNS + TLS automation that depends on your hosting; stores are served at /store-preview/<subdomain> (or <subdomain>.<your domain> with wildcard DNS)."
    />
  )
}
