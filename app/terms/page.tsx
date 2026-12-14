import React from 'react'
import LegalLayout from '@/components/ui/LegalLayout'

export default function TermsPage() {
  return (
    <LegalLayout title="Syarat & Ketentuan" updated="13 April 2026">
      <p>
        Selamat datang di Maret. Dengan mengakses atau menggunakan platform kami, Anda setuju untuk terikat oleh 
        Syarat dan Ketentuan berikut. Harap baca dokumen ini dengan seksama.
      </p>

      <h2>1. Penggunaan Layanan</h2>
      <p>
        Maret menyediakan platform manajemen Point of Sale (POS) dan pembuatan toko online untuk UMKM. Anda bertanggung 
        jawab penuh atas segala aktivitas yang terjadi di bawah akun Anda dan harus memastikan kepatuhan terhadap hukum 
        yang berlaku di wilayah hukum Republik Indonesia.
      </p>

      <h2>2. Pendaftaran Akun</h2>
      <p>
        Untuk menggunakan layanan Maret, Anda harus mendaftar dan memberikan informasi yang akurat dan lengkap. 
        Anda bertanggung jawab untuk menjaga kerahasiaan kata sandi akun Anda. Kami berhak memberhentikan akun 
        yang teridentifikasi melakukan aktivitas mencurigakan atau ilegal.
      </p>

      <h2>3. Kebijakan Pembayaran</h2>
      <p>
        Maret menawarkan paket layanan gratis dan berbayar. Untuk paket berbayar, Anda setuju untuk membayar biaya 
        berlangganan sesuai dengan paket yang dipilih. Keterlambatan pembayaran dapat menyebabkan penangguhan 
        sementara akses ke fitur-fitur tertentu.
      </p>

      <h2>4. Kekayaan Intelektual</h2>
      <p>
        Semua konten, logo, merek dagang, dan teknologi yang terdapat pada platform Maret adalah milik intelektual 
        Maret atau pemberi lisensinya. Anda tidak diperkenankan menyalin, memodifikasi, atau mendistribusikan bagian 
        mana pun dari platform kami tanpa izin tertulis.
      </p>

      <h2>5. Batasan Tanggung Jawab</h2>
      <p>
        Maret berusaha memberikan layanan yang stabil dan andal, namun kami tidak menjamin bahwa layanan akan selalu 
        bebas dari gangguan. Maret tidak bertanggung jawab atas kerugian bisnis, kehilangan data, atau keuntungan yang 
        hilang yang timbul dari penggunaan atau ketidakmampuan menggunakan layanan kami.
      </p>

      <h2>6. Perubahan Ketentuan</h2>
      <p>
        Kami berhak untuk mengubah Syarat dan Ketentuan ini kapan saja. Perubahan akan diberitahukan melalui dashboard 
        akun Anda atau melalui email. Penggunaan berkelanjutan Anda atas layanan setelah perubahan tersebut merupakan 
        persetujuan Anda terhadap ketentuan yang baru.
      </p>

      <p style={{marginTop: '60px', fontStyle: 'italic', color: 'var(--lp-text-muted)'}}>
        Jika Anda memiliki pertanyaan mengenai Syarat & Ketentuan ini, hubungi tim kami di 
        <a href="mailto:dev@dpopstudio.co" style={{color: 'var(--lp-accent)', textDecoration: 'none', fontWeight: 600}}> dev@dpopstudio.co</a>.
      </p>
    </LegalLayout>
  )
}
