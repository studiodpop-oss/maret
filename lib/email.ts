import { Resend } from 'resend'
import { APP_DOMAIN, getOrderUrl } from './constants'

const esc = (v: unknown) =>
  String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!))

/** Email is optional: without RESEND_API_KEY nothing is sent. */
export function isEmailConfigured() {
  return !!process.env.RESEND_API_KEY
}

let resendClient: Resend | null = null
function getResend(): Resend {
  if (!process.env.RESEND_API_KEY) throw new Error('Email is not configured (RESEND_API_KEY is empty)')
  if (!resendClient) resendClient = new Resend(process.env.RESEND_API_KEY)
  return resendClient
}

export async function sendOrderEmail({
  to,
  customerName,
  orderId,
  orderToken,
  items,
  total,
  storeName,
  storeSubdomain,
}: {
  to: string
  customerName: string
  orderId: string
  orderToken: string
  items: { name: string; qty: number; price: number }[]
  total: number
  storeName: string
  storeSubdomain: string
}) {
  const fmt = (n: number) => `Rp ${n.toLocaleString('id-ID')}`
  const orderUrl = getOrderUrl(storeSubdomain, orderToken)

  const itemsHtml = items.map(i => `
    <tr>
      <td style="padding:8px 0;border-bottom:1px solid #F2EFE8;font-size:14px">${esc(i.name)}</td>
      <td style="padding:8px 0;border-bottom:1px solid #F2EFE8;font-size:14px;text-align:center">${i.qty}x</td>
      <td style="padding:8px 0;border-bottom:1px solid #F2EFE8;font-size:14px;text-align:right">${fmt(i.price * i.qty)}</td>
    </tr>
  `).join('')

  return await getResend().emails.send({
    from: process.env.EMAIL_FROM || `noreply@${APP_DOMAIN}`,
    to,
    subject: `Pesanan #${orderId.slice(0,8).toUpperCase()} diterima — ${storeName}`,
    html: `
<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="utf-8"/>
  <meta name="viewport" content="width=device-width,initial-scale=1"/>
  <title>Konfirmasi Pesanan</title>
</head>
<body style="margin:0;padding:0;background:#F2EFE8;font-family:Arial,sans-serif">
  <div style="max-width:600px;margin:32px auto;padding:0 16px">

    <!-- Header -->
    <div style="background:#3D1F0D;border-radius:16px 16px 0 0;padding:28px 36px">
      <table width="100%" cellpadding="0" cellspacing="0">
        <tr>
          <td>
            <div style="font-size:20px;font-weight:700;color:#ffffff">${esc(storeName)}</div>
            <div style="font-size:12px;color:rgba(255,255,255,0.5);margin-top:2px">${storeSubdomain}.${APP_DOMAIN}</div>
          </td>
          <td align="right">
            <div style="background:rgba(255,255,255,0.1);border-radius:8px;padding:6px 12px;display:inline-block">
              <div style="font-size:10px;color:rgba(255,255,255,0.5);letter-spacing:0.08em;text-transform:uppercase">Pesanan</div>
              <div style="font-size:14px;font-weight:700;color:#F5EBE0">#${orderId.slice(0,8).toUpperCase()}</div>
            </div>
          </td>
        </tr>
      </table>
    </div>

    <!-- Body -->
    <div style="background:#ffffff;padding:36px;border-left:1px solid #E8E2D8;border-right:1px solid #E8E2D8">

      <!-- Greeting -->
      <div style="margin-bottom:28px">
        <div style="font-size:22px;font-weight:700;color:#1A0F08;margin-bottom:6px">
          Pesanan Diterima!
        </div>
        <div style="font-size:15px;color:#8A7060;line-height:1.6">
          Halo <strong style="color:#3D1F0D">${esc(customerName)}</strong>, 
          terima kasih sudah berbelanja di ${esc(storeName)}. 
          Pesanan kamu sudah kami terima dan sedang diproses.
        </div>
      </div>

      <!-- Status Badge -->
      <div style="background:#D8F3DC;border:1px solid #A8D5B5;border-radius:10px;padding:14px 18px;margin-bottom:28px">
        <table width="100%" cellpadding="0" cellspacing="0">
          <tr>
            <td>
              <div style="font-size:12px;color:#2D6A4F;font-weight:600;text-transform:uppercase;letter-spacing:0.08em">Status</div>
              <div style="font-size:15px;font-weight:700;color:#2D6A4F;margin-top:2px">Pesanan Dikonfirmasi</div>
            </td>
            <td align="right">
              <div style="font-size:12px;color:#2D6A4F">${new Date().toLocaleDateString('id-ID', {day:'numeric',month:'long',year:'numeric'})}</div>
            </td>
          </tr>
        </table>
      </div>

      <!-- Items -->
      <div style="margin-bottom:24px">
        <div style="font-size:12px;font-weight:700;color:#8A7060;text-transform:uppercase;letter-spacing:0.08em;margin-bottom:12px">Detail Pesanan</div>
        <table width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #E8E2D8;border-radius:10px;overflow:hidden">
          <thead>
            <tr style="background:#F2EFE8">
              <th style="text-align:left;padding:10px 16px;font-size:11px;color:#8A7060;font-weight:600;text-transform:uppercase;letter-spacing:0.06em">Produk</th>
              <th style="text-align:center;padding:10px 16px;font-size:11px;color:#8A7060;font-weight:600;text-transform:uppercase;letter-spacing:0.06em">Qty</th>
              <th style="text-align:right;padding:10px 16px;font-size:11px;color:#8A7060;font-weight:600;text-transform:uppercase;letter-spacing:0.06em">Harga</th>
            </tr>
          </thead>
          <tbody>
            ${items.map((item, idx) => `
              <tr style="background:${idx % 2 === 0 ? '#ffffff' : '#FAFAF7'}">
                <td style="padding:12px 16px;font-size:14px;color:#1A0F08;border-top:1px solid #E8E2D8">${item.name}</td>
                <td style="padding:12px 16px;font-size:14px;color:#8A7060;text-align:center;border-top:1px solid #E8E2D8">${item.qty}x</td>
                <td style="padding:12px 16px;font-size:14px;color:#1A0F08;text-align:right;font-weight:600;border-top:1px solid #E8E2D8">${fmt(item.price * item.qty)}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>

      <!-- Total -->
      <div style="background:#F5EBE0;border-radius:10px;padding:16px 18px;margin-bottom:28px">
        <table width="100%" cellpadding="0" cellspacing="0">
          <tr>
            <td style="font-size:15px;font-weight:700;color:#3D1F0D">Total Pembayaran</td>
            <td style="text-align:right;font-size:22px;font-weight:700;color:#3D1F0D">${fmt(total)}</td>
          </tr>
        </table>
      </div>

      <!-- Next Steps -->
      <div style="margin-bottom:28px">
        <div style="font-size:12px;font-weight:700;color:#8A7060;text-transform:uppercase;letter-spacing:0.08em;margin-bottom:12px">Langkah Selanjutnya</div>
        <table cellpadding="0" cellspacing="0" width="100%">
          ${[
            ['1', 'Lakukan pembayaran sesuai metode yang kamu pilih'],
            ['2', 'Konfirmasi pembayaran ke toko via WhatsApp'],
            ['3', 'Pesanan akan diproses setelah pembayaran dikonfirmasi'],
          ].map(([num, text]) => `
            <tr>
              <td style="padding:6px 0;vertical-align:top;width:28px">
                <div style="width:22px;height:22px;background:#3D1F0D;border-radius:6px;text-align:center;line-height:22px;font-size:11px;font-weight:700;color:#fff">${num}</div>
              </td>
              <td style="padding:6px 0 6px 10px;font-size:14px;color:#1A0F08;vertical-align:top">${text}</td>
            </tr>
          `).join('')}
        </table>
      </div>

      <!-- CTA Button -->
      <div style="text-align:center;margin-bottom:28px">
        <a href="${orderUrl}" 
          style="display:inline-block;background:#3D1F0D;color:#ffffff;text-decoration:none;padding:14px 32px;border-radius:10px;font-size:15px;font-weight:600;letter-spacing:0.02em">
          Lihat Detail Pesanan
        </a>
      </div>

      <!-- Divider -->
      <div style="border-top:1px solid #E8E2D8;margin-bottom:20px"></div>

      <!-- Contact info -->
      <div style="font-size:13px;color:#8A7060;text-align:center;line-height:1.6">
        Ada pertanyaan? Hubungi <strong style="color:#3D1F0D">${esc(storeName)}</strong> langsung.<br/>
        Email ini dikirim otomatis — mohon jangan reply email ini.
      </div>
    </div>

    <!-- Footer -->
    <div style="background:#1A0F08;border-radius:0 0 16px 16px;padding:18px 36px">
      <table width="100%" cellpadding="0" cellspacing="0">
        <tr>
          <td style="font-size:12px;color:rgba(255,255,255,0.35)">
            © ${new Date().getFullYear()} ${esc(storeName)}
          </td>
          <td style="text-align:right;font-size:12px;color:rgba(255,255,255,0.25)">
            Powered by <a href="https://${APP_DOMAIN}" style="color:rgba(255,255,255,0.4);text-decoration:none">Maret</a>
          </td>
        </tr>
      </table>
    </div>

  </div>
</body>
</html>
`,
  })
}

export async function sendShippingEmail({
  to,
  customerName,
  orderId,
  orderToken,
  trackingNumber,
  storeName,
  storeSubdomain,
}: {
  to: string
  customerName: string
  orderId: string
  orderToken: string
  trackingNumber: string
  storeName: string
  storeSubdomain: string
}) {
  const orderUrl = getOrderUrl(storeSubdomain, orderToken)

  return await getResend().emails.send({
    from: process.env.EMAIL_FROM || `noreply@${APP_DOMAIN}`,
    to,
    subject: `Pesanan #${orderId.slice(0,8).toUpperCase()} sedang dikirim — ${storeName}`,
    html: `
<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="utf-8"/>
  <meta name="viewport" content="width=device-width,initial-scale=1"/>
  <title>Pesanan Dikirim</title>
</head>
<body style="margin:0;padding:0;background:#F2EFE8;font-family:Arial,sans-serif">
  <div style="max-width:600px;margin:32px auto;padding:0 16px">

    <!-- Header -->
    <div style="background:#16A34A;border-radius:16px 16px 0 0;padding:28px 36px">
      <table width="100%" cellpadding="0" cellspacing="0">
        <tr>
          <td>
            <div style="font-size:20px;font-weight:700;color:#ffffff">${esc(storeName)}</div>
            <div style="font-size:12px;color:rgba(255,255,255,0.5);margin-top:2px">${storeSubdomain}.${APP_DOMAIN}</div>
          </td>
          <td align="right">
            <div style="background:rgba(255,255,255,0.1);border-radius:8px;padding:6px 12px;display:inline-block">
              <div style="font-size:10px;color:rgba(255,255,255,0.5);letter-spacing:0.08em;text-transform:uppercase">Pesanan</div>
              <div style="font-size:14px;font-weight:700;color:#ffffff">#${orderId.slice(0,8).toUpperCase()}</div>
            </div>
          </td>
        </tr>
      </table>
    </div>

    <!-- Body -->
    <div style="background:#ffffff;padding:36px;border-left:1px solid #E8E2D8;border-right:1px solid #E8E2D8">

      <!-- Greeting -->
      <div style="margin-bottom:28px">
        <div style="font-size:22px;font-weight:700;color:#1A0F08;margin-bottom:6px">
          Paketmu Sedang Meluncur!
        </div>
        <div style="font-size:15px;color:#8A7060;line-height:1.6">
          Halo <strong style="color:#3D1F0D">${esc(customerName)}</strong>, 
          kabar gembira! Pesanan kamu dari ${esc(storeName)} telah kami serahkan ke kurir dan sedang dalam perjalanan menuju lokasimu.
        </div>
      </div>

      <!-- Tracking Box -->
      <div style="background:#F0FDF4;border:1.5px dashed #16A34A;border-radius:12px;padding:24px;margin-bottom:28px;text-align:center">
        <div style="font-size:12px;color:#16A34A;font-weight:700;text-transform:uppercase;letter-spacing:0.1em;margin-bottom:8px">Nomor Resi / Tracking ID</div>
        <div style="font-size:28px;font-weight:900;color:#1A0F08;letter-spacing:1px;font-family:monospace">${esc(trackingNumber)}</div>
        <p style="font-size:13px;color:#16A34A;margin-top:12px;margin-bottom:0">Simpan nomor resi ini untuk melacak posisi paketmu.</p>
      </div>

      <!-- Detail Page Link -->
      <div style="text-align:center;margin-bottom:28px">
        <p style="font-size:14px;color:#8A7060;margin-bottom:16px">Lihat rincian lengkap pesananmu di sini:</p>
        <a href="${orderUrl}" 
          style="display:inline-block;background:#1A0F08;color:#ffffff;text-decoration:none;padding:14px 32px;border-radius:10px;font-size:15px;font-weight:600;letter-spacing:0.02em">
          Pantau Pesanan Saya
        </a>
      </div>

      <!-- Divider -->
      <div style="border-top:1px solid #E8E2D8;margin-bottom:20px"></div>

      <!-- Footer Info -->
      <div style="font-size:13px;color:#8A7060;text-align:center;line-height:1.6">
        Masih ada pertanyaan? Jangan ragu untuk hubungi kami.<br/>
        Email ini dikirim otomatis oleh sistem ${esc(storeName)}.
      </div>
    </div>

    <!-- Footer -->
    <div style="background:#1A0F08;border-radius:0 0 16px 16px;padding:18px 36px">
      <table width="100%" cellpadding="0" cellspacing="0">
        <tr>
          <td style="font-size:12px;color:rgba(255,255,255,0.35)">
            © ${new Date().getFullYear()} ${esc(storeName)}
          </td>
          <td style="text-align:right;font-size:12px;color:rgba(255,255,255,0.25)">
            Powered by <a href="https://${APP_DOMAIN}" style="color:rgba(255,255,255,0.4);text-decoration:none">Maret</a>
          </td>
        </tr>
      </table>
    </div>

  </div>
</body>
</html>
`,
  })
}

export async function sendPasswordResetEmail(to: string, link: string) {
  return await getResend().emails.send({
    from: process.env.EMAIL_FROM || `noreply@${APP_DOMAIN}`,
    to,
    subject: 'Reset password akun Maret',
    html: `<p>Halo,</p><p>Klik link berikut untuk membuat password baru (berlaku 1 jam):</p>
<p><a href="${esc(link)}">${esc(link)}</a></p><p>Abaikan email ini kalau kamu tidak meminta reset password.</p>`,
  })
}
