![Banner Makinship](../banner.png)

# Makinship (v2.0)

**Makinship** *(sebelumnya Shopilliate)* adalah platform *self-hosted* serbaguna (*multi-purpose*) di atas satu Cloudflare Worker yang menggabungkan tiga modul yang bisa dinyalakan/dimatikan secara bebas:

1. **Simple Digital E-Commerce (Direct Checkout)** — Jual produk digital milik sendiri (file di R2 privat, tautan eksternal, atau catatan/kode lisensi), pembayaran via **QRIS Dinamis hasil konversi QRIS Statis DANA**, dan pengiriman file otomatis lewat email.
2. **Affiliate Link Catalog (Tanpa Transaksi)** — Kurasi produk Shopee (API resmi / scrape publik / manual) maupun tautan afiliasi dari platform lain dengan kategori, pencarian, lencana TOP, dan pelacakan klik.
3. **Sistem Donasi Web (ala Buy Me a Coffee & Saweria)** — Halaman dukungan kreator lengkap dengan profil, pilihan nominal cepat atau satuan traktir (mis. Kopi), pesan dukungan + filter kata terlarang, feed pendukung dengan balasan kreator, *leaderboard*, dan target *milestone*.

Lihat spesifikasi lengkap di [PRD.md](PRD.md).

## Ringkasan Konfigurasi Awal

1. Jalankan `npm install && npm run dev` (lokal) atau `npm run setup` (deploy ke Cloudflare).
2. Buka `/setup` untuk membuat akun admin pertama.
3. Masuk ke **Admin → Pengaturan**:
   - **Umum & Modul**: Pilih modul yang aktif dan tampilan halaman utama (`/`).
   - **Pembayaran QRIS**: Unggah gambar QRIS Statis DANA Anda, simpan, lalu tekan **"Buat QR Tes Rp 100"** untuk menguji scan langsung. Opsional: aktifkan *Webhook Notifikasi HP* untuk konfirmasi otomatis saat dana masuk ke DANA.
   - **Email & Notifikasi**: Atur provider email (**Resend**, **Brevo**, **Mailgun**, atau **Custom Webhook**) dan notifikasi **Telegram Bot**.
   - **Kreator & Donasi**: Atur profil kreator, gaya tombol dukungan (Saweria / Buy Me a Coffee), dan filter kata terlarang.

## Upgrade dari Shopilliate v1

Instalasi Shopilliate v1 dapat langsung di-upgrade ke Makinship v2.0 tanpa migrasi database manual. `ensureSchema()` otomatis menambahkan kolom dan tabel baru secara idempoten sambil mempertahankan seluruh produk, kategori, dan klik lama sebagai produk bertipe `affiliate`.

## Lisensi

Proyek ini dirilis di bawah [Lisensi MIT](../LICENSE).

