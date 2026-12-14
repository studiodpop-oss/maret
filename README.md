<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/brand/logo-dark.svg">
    <img src="docs/brand/logo-light.svg" alt="maret.in" height="64">
  </picture>
</p>

# maret.in

**Kasir + toko online untuk UMKM Indonesia.** *Point-of-sale and online store in one app.*

maret.in is a Next.js 15 app that gives a small Indonesian business (warung, kedai kopi, toko
fashion, florist...) a cashier screen (POS), product and stock management, and a public online
store where customers can order without an account. Orders from both channels land in one
dashboard with a shareable digital receipt (struk).

This repository is the open-source, self-hostable version: plain PostgreSQL, built-in email +
password auth, no vendor lock-in. The UI is in Indonesian.

Built by dpopstudio (https://dpopstudio.co). Licensed under AGPL-3.0.

### Live demo

**https://demo.maret.in** (login `demo@example.com` / `demo12345`, public store: https://demo.maret.in/store-preview/demo)

The demo is public and shared: please don't enter real personal data. All data is wiped and
reset to the sample store every night at 00:00 WIB (UTC+7).

---

## Screenshots

**Dashboard**

![Dashboard](docs/screenshots/17-demo-dashboard.png)

**POS / cashier**

![POS / cashier](docs/screenshots/08-pos-paid.png)

**Public online store**

![Public online store](docs/screenshots/18-demo-public-store.png)

**Orders**

![Orders](docs/screenshots/13-orders-dashboard.png)

**Digital receipt**

![Digital receipt](docs/screenshots/16-struk.png)

**Analytics**

![Analytics](docs/screenshots/19-demo-analytics.png)

| Dashboard | Kasir (POS) | Toko online |
|---|---|---|
| _coming soon_ | _coming soon_ | _coming soon_ |

---

## Features

Legend: ✅ works in this build · ⚙️ works when you configure the integration · ❌ not available

**Tested end to end** (headless browser against `next start` + a fresh database) for this release:
register → onboarding → add category and product → POS sale → public store → customer order →
order in the dashboard → digital receipt, plus the demo account's dashboard, analytics and public
store. The other ✅ rows are ported to Postgres and build cleanly, but are not covered by that
test; please report anything that breaks.

| Area | Status | Notes |
|---|---|---|
| Register / login (email + password) | ✅ | JWT in an httpOnly cookie |
| Forgot / reset password | ✅ / ⚙️ | Link is emailed with Resend, otherwise written to the server log |
| Google login | ⚙️ | `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` |
| Onboarding: create store, plan, brand colour | ✅ | |
| Products, categories, stock, cost price (HPP), Excel import/export | ✅ | Categories: Produk → Kategori. Image upload to local disk (`UPLOAD_DIR`) |
| Kasir / POS checkout | ✅ | One transaction: order + items + stock decrement + stock movement |
| Digital receipt (`/struk/<token>`) + print | ✅ | Send via WhatsApp opens a `wa.me` link |
| Public online store | ✅ | `/store-preview/<subdomain>` (or `<subdomain>.<your-domain>` with wildcard DNS) |
| Customer checkout, vouchers, flat-rate shipping, tax | ✅ | Prices/discount/shipping/tax recomputed on the server. A new store starts with "Ambil di Toko" + cash only, so checkout defaults to pickup until you add a delivery method and a non-cash payment method |
| Order management (status, tracking number, export to Excel) | ✅ | |
| Dashboard stats, notifications | ✅ | |
| Analytics (sales, products, customers, inventory, traffic) | ✅ | SQL functions in `db/functions.sql` |
| Warehouse / stock in-out-adjustment | ✅ | |
| Staff accounts & roles (owner/manager/cashier/warehouse), branches, dine-in QR | ✅ | |
| Store settings (profile, appearance, banners, payment methods, shipping, tax, printer) | ✅ | |
| Telegram notification for new orders | ⚙️ | Per store: bot token + chat id in Settings → Notifikasi |
| Order / shipping emails | ⚙️ | `RESEND_API_KEY` |
| Midtrans payments for store orders | ⚙️ | Per store keys in Settings → Pembayaran; webhook `/api/payment/midtrans-webhook` |
| RajaOngkir courier rates | ⚙️ | `RAJAONGKIR_API_KEY` |
| Super admin: stores, users, plans & billing, feedback, impersonation | ✅ | `/admin` |
| Platform subscription payments (Midtrans) | ⚙️ | `MIDTRANS_SERVER_KEY` |
| Automatic WhatsApp messages (paid gateway) | ❌ | Removed; receipts are shared with a `wa.me` link instead |
| Custom domains, admin broadcast, admin platform settings | ❌ | Pages show "Not available in the open-source build" |
| Village (kelurahan) lookup in store profile | ❌ | Returns an empty list |

---

## Stack

- **Next.js 15** (App Router, React 19, TypeScript, Server Components + Route Handlers)
- **PostgreSQL 16** via `pg` (raw SQL, no ORM)
- Auth: bcrypt password hashes + JWT (`jose`) in an httpOnly cookie
- Tailwind CSS, Zustand, Recharts, lucide-react, xlsx export
- Optional: Resend (email), Midtrans (payments), RajaOngkir/Komerce (shipping), Telegram Bot API

---

## Quick start: Docker Compose

Requires Docker with the compose plugin.

```bash
git clone <this-repo> maret && cd maret
export JWT_SECRET="$(openssl rand -base64 48)"
export POSTGRES_PASSWORD="$(openssl rand -hex 16)"
docker compose up -d --build
```

Open http://localhost:3000.

- Demo owner login: `demo@example.com` / `demo12345`
- Demo store: http://localhost:3000/store-preview/demo
- Register your own account at http://localhost:3000/register

On the **first** start Postgres runs `db/schema.sql`, `db/functions.sql`, `db/seed.sql` and
`db/demo.sql` automatically. For a clean install without the demo store, remove the
`04-demo.sql` line from `docker-compose.yml` before the first start. `docker compose down -v`
deletes the database and uploads.

Create a super admin (for `/admin`):

```bash
docker compose exec app node scripts/create-admin.mjs admin@example.com 'choose-a-strong-password'
```

Behind HTTPS (reverse proxy), set `COOKIE_SECURE=true` and build with your public URL:
`NEXT_PUBLIC_APP_URL=https://pos.example.com docker compose up -d --build`.

---

## Quick start: npm

Requires Node.js 20+ and a PostgreSQL 14+ database.

```bash
npm install
cp .env.example .env.local        # set DATABASE_URL and JWT_SECRET

# create the tables (once)
psql "$DATABASE_URL" -f db/schema.sql
psql "$DATABASE_URL" -f db/functions.sql
psql "$DATABASE_URL" -f db/seed.sql
psql "$DATABASE_URL" -f db/demo.sql      # optional demo store

npm run dev                        # http://localhost:3000
# or production:
npm run build && npm start
```

`npm start` runs in production mode, where the auth cookie is `Secure` by default. To try a
production build over plain `http://localhost`, set `COOKIE_SECURE=false`.

Super admin: `DATABASE_URL=... node scripts/create-admin.mjs admin@example.com 'password'`
(or `INSERT INTO super_admins (user_id) SELECT id FROM users WHERE email = '...'`).

---

## Environment variables

See `.env.example` for the full, commented list.

| Variable | Required | Description |
|---|---|---|
| `DATABASE_URL` | yes | Postgres connection string |
| `JWT_SECRET` | yes | 32+ random characters; the app refuses to start auth without it |
| `NEXT_PUBLIC_APP_URL` | recommended | Public base URL (emails, payment callbacks, reset links). Build time |
| `NEXT_PUBLIC_STORE_URL_MODE` | no | `path` (default) or `subdomain`. Build time |
| `NEXT_PUBLIC_APP_DOMAIN` | no | Bare domain for subdomain mode. Build time |
| `DATABASE_SSL` | no | `true` for managed Postgres (or `sslmode=require` in the URL). Default off |
| `DATABASE_SSL_REJECT_UNAUTHORIZED` | no | `false` to accept self-signed certificates |
| `DATABASE_POOL_MAX` | no | Connection pool size (default 10) |
| `COOKIE_SECURE` | no | Force the cookie `Secure` flag on/off (default: on in production) |
| `UPLOAD_DIR` | no | Where uploaded images are stored (default `./uploads`) |
| `RESEND_API_KEY`, `EMAIL_FROM` | no | Email via Resend |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | no | Google login |
| `MIDTRANS_SERVER_KEY`, `MIDTRANS_IS_PRODUCTION` | no | Platform subscription payments |
| `RAJAONGKIR_API_KEY` | no | Courier rates |
| `TZ` | no | Time zone used for online order numbers (default `Asia/Jakarta`) |

### Store URLs

By default each store is served at `/store-preview/<subdomain>`, which works on any host with no
DNS setup. With `NEXT_PUBLIC_STORE_URL_MODE=subdomain` and `NEXT_PUBLIC_APP_DOMAIN=example.com`,
the middleware serves `https://<subdomain>.example.com` instead; that needs a wildcard DNS record
(`*.example.com`) and a wildcard TLS certificate on your proxy.

---

## Project structure

```
app/
  (auth)/            login, register, forgot/reset password
  (dashboard)/       dashboard, pos, products, orders, store, warehouse, analytics, settings, ...
  admin/             super-admin portal
  api/               route handlers (all store-scoped writes go through lib/api-guard.ts)
  store-preview/     public online store + order status page
  struk/             public digital receipt
  onboarding/        first-run store creation
components/          UI (POS, products, orders, settings sections, public store, ...)
lib/
  db.ts              pg Pool
  auth.ts            JWT sign/verify, auth cookie
  staff.ts           resolves the logged-in user's store + role
  api-guard.ts       store access checks, column allow-lists, scoped CRUD helpers
db/
  schema.sql         tables
  functions.sql      analytics SQL functions
  seed.sql           plans, plan features, platform settings
  demo.sql           optional demo store (fictional data)
scripts/
  create-admin.mjs   create / promote a super admin
middleware.ts        optional subdomain routing
```

---

## Security notes

- Every store-scoped API checks that the logged-in user owns or staffs that store, and role
  permissions (cashier, warehouse, ...) are enforced on the server.
- Dynamic updates only accept real, non-protected columns of the target table; plan, status and
  limits of a store can only be changed by a super admin.
- Public checkout never trusts client prices. The store's Midtrans server key never reaches the
  browser.
- Password hashes are never sent to the client. There is no default/fallback JWT secret.

---

## Known limitations

- One store per owner account (the dashboard works with a single active store).
- Uploaded images live on local disk (`UPLOAD_DIR`); use a volume or swap in object storage.
- No automated test suite yet.
- Online-store orders do not reserve stock; stock is reduced by POS sales and by paid Midtrans
  orders. Manual-payment online orders need a manual stock adjustment.
- RajaOngkir shipping cost is quoted by the courier API in the browser and cannot be re-verified
  at checkout; flat-rate methods are verified server-side.
- Several hosted-only features are disabled (see the table above).

---

## Contact

WhatsApp: https://wa.me/6289628147748 · Email: dev@dpopstudio.co

## License

Copyright (c) 2026 dpopstudio.

maret.in is licensed under the **GNU Affero General Public License v3.0** (AGPL-3.0-only), see [LICENSE](LICENSE).
In short: you may use, study, modify and self-host it, but if you distribute it **or run a modified
version as a network service**, you must release your complete source code under the same license
and keep the copyright notices. For a commercial license without these obligations, contact
dev@dpopstudio.co.
