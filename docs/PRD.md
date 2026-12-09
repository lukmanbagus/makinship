# Product Requirements Document (PRD)
# Makinship v2.0 — Multi-Purpose Creator Storefront, Affiliate Catalog & Donation Hub

| Metadata | Detail |
| --- | --- |
| **Nama Produk** | **Makinship** *(rebrand dari Shopilliate)* |
| **Versi Dokumen** | 2.0 (Final — Disetujui) |
| **Target Rilis** | `v2.0.0` (Revamp Besar dari Shopilliate `v1.0.13`) |
| **Platform & Stack** | Cloudflare Workers, Hono (TS), Cloudflare D1 (SQLite), Cloudflare R2, React 19, Vite, Tailwind CSS v4, Zod |
| **Status** | Disetujui — Siap Implementasi |

---

## 1. Ringkasan Eksekutif & Visi Produk

**Makinship v2.0** adalah evolusi dan *rebrand* dari Shopilliate (`v1.x`) menjadi platform *self-hosted* serbaguna (*multi-purpose*) di atas satu Cloudflare Worker. Satu instalasi Makinship dapat menjalankan salah satu atau gabungan dari tiga modul berikut:

1. **Affiliate Link Catalog (Tanpa Transaksi)** — Mempertahankan seluruh kemampuan v1 (kurasi produk Shopee via API/scrape/manual, kategori bertingkat, *click tracking*, tombol keluar ke link afiliasi), diperluas agar juga mendukung tautan afiliasi non-Shopee/umum.
2. **Simple Digital E-Commerce (Direct Checkout)** — Menjual produk digital milik sendiri (e-book, template, preset, source code, aset desain, lisensi, tautan eksklusif) dengan alur **langsung bayar** (tanpa akun pembeli & tanpa keranjang belanja), pembayaran melalui **QRIS Dinamis hasil konversi dari QRIS Statis DANA**, dan **pengiriman file otomatis melalui email** serta halaman unduhan bertoken.
3. **Donation / Support System (ala Saweria & Buy Me a Coffee)** — Halaman dukungan web yang bersih dan hangat untuk menerima tip/donasi publik: profil kreator, pilihan nominal cepat & kustom, pesan dukungan, riwayat pendukung terbaru, *leaderboard*, target *milestone* opsional, pembayaran via **QRIS Dinamis**, dan email ucapan terima kasih. *(Fokus penuh pada pengalaman web, tanpa fitur OBS/live stream overlay).*

### Prinsip Arsitektur & Kompatibilitas Upgrade
- **Single Cloudflare Worker Deployment**: API (`/api/*`), aset publik (`/img/*`), unduhan terproteksi (`/api/downloads/*`), dan SPA React tetap berjalan pada satu Worker.
- **Zero Manual Migration & Backward-Compatible Upgrade**: Skema D1 diperbarui otomatis dan idempoten melalui `ensureSchema()`. Instalasi Shopilliate v1 yang melakukan upgrade tetap mempertahankan seluruh data produk, kategori, klik, pengguna admin, dan konfigurasi `wrangler.jsonc` / nama situs yang sudah ada.
- **Rebrand Default ke Makinship**: Instalasi baru menggunakan nama default **Makinship** pada UI, setup wizard, footer, admin header, dokumentasi, dan metadata aplikasi.
- **One-Color Dynamic Theming & Bilingual (EN / ID)**: Seluruh halaman baru mengikuti sistem warna satu aksen (`themeColor`) dan i18n eksisting.
- **Self-Hosted & Free-Tier Friendly**: Tanpa biaya langganan *payment gateway*; dana QRIS langsung masuk ke akun DANA pemilik situs.

---

## 2. Arsitektur Multi-Purpose & Mode Operasional

Pemilik situs dapat menyalakan atau mematikan masing-masing modul di **Admin → Pengaturan → Modul & Tampilan**:

| Modul | Key Setting | Fungsi Utama | Tampilan Publik |
| --- | --- | --- | --- |
| **Katalog Afiliasi** | `module_affiliate_enabled` | Kurasi produk link keluar tanpa transaksi | Etalase produk dengan CTA "Lihat di Shopee / Beli via Link" |
| **Toko Produk Digital** | `module_commerce_enabled` | Jual produk digital sendiri, direct checkout QRIS, kirim via email | Etalase + Halaman Detail Produk (`/p/:slug`) + Pembayaran & Status Pesanan |
| **Sistem Donasi** | `module_donation_enabled` | Terima dukungan dana & pesan ala Buy Me a Coffee / Saweria | Halaman Donasi (`/donasi`) + Feed Pendukung + Leaderboard + Milestone |

### Pengaturan Halaman Utama (`homepage_mode`)
Admin dapat memilih tampilan pada route `/`:
- **`combined` (Default saat >1 modul aktif)**: Etalase terpadu dengan tab/filter cepat (*Semua*, *Produk Digital*, *Rekomendasi Afiliasi*) serta tombol/CTA "Dukung Kreator" di header & banner jika modul donasi aktif.
- **`affiliate`**: Fokus penuh sebagai katalog afiliasi (seperti perilaku v1).
- **`commerce`**: Fokus penuh sebagai toko produk digital.
- **`donation`**: Route `/` langsung menampilkan halaman dukungan/donasi ala `buymeacoffee.com/username` / `saweria.co/username`.

### Navigasi Publik Dinamis
- Jika hanya 1 modul aktif, navigasi tetap minimal tanpa tautan modul yang nonaktif.
- Jika >1 modul aktif, header menampilkan navigasi ringkas secara otomatis sesuai modul yang aktif (mis. `Etalase`, `Produk Digital`, `Rekomendasi`, `Donasi`).

---

## 3. Persona & Alur Pengguna Utama

### 3.1 Admin / Kreator (Pemilik Situs)
- Mengaktifkan modul yang diinginkan, mengatur profil kreator, warna tema, dan bahasa.
- Mengunggah gambar **QRIS Statis dari aplikasi DANA** satu kali di pengaturan pembayaran dan mengujinya langsung dengan tombol tes scan Rp 100.
- Mengonfigurasi layanan email (Resend / Brevo / Mailgun / Custom Webhook) dan notifikasi admin (Email / Telegram Bot).
- Menambah produk afiliasi (Shopee atau URL lain) dan/atau produk digital (unggah file ke R2, link eksternal, atau teks/lisensi).
- Memantau dashboard terpadu (klik afiliasi, pendapatan produk digital, total donasi) dan mengonfirmasi pembayaran (manual 1-klik atau otomatis via webhook notifikasi DANA).

### 3.2 Pengunjung Katalog Afiliasi
- Menjelajah kategori, mencari produk, mengklik kartu produk → sistem mencatat klik (`POST /api/click/:id`) dan membuka link afiliasi di tab baru.

### 3.3 Pembeli Produk Digital
- Membuka detail produk digital (`/p/:slug`) → klik **"Beli Sekarang"** → mengisi nama dan email (direct checkout, tanpa akun & tanpa keranjang).
- Mendapatkan **QRIS Dinamis** dengan nominal unik dan nomor pesanan → scan langsung dari aplikasi e-wallet/m-banking atau klik **"Simpan Gambar QRIS"** untuk scan dari galeri HP.
- Setelah pembayaran terkonfirmasi, pembeli menerima **email berisi tautan unduhan terproteksi** dan dapat langsung mengunduh dari halaman status pesanan yang terbuka.

### 3.4 Donatur / Pendukung
- Membuka `/donasi` (atau `/` jika mode donasi tunggal) → memilih nominal cepat / jumlah dukungan atau nominal bebas → mengisi nama (atau Anonim), email (opsional), dan pesan dukungan → klik **"Kirim Dukungan"**.
- Membayar menggunakan **QRIS Dinamis**.
- Setelah terkonfirmasi, nama & pesan tampil di **Feed Dukungan**, masuk perhitungan **Leaderboard & Milestone**, dan donatur menerima email ucapan terima kasih (bila mengisi email).

---

## 4. Spesifikasi Fungsional Detail

### 4.1 Modul 1 — Affiliate Link Catalog

1. **Kompatibilitas Penuh v1**:
   - Seluruh data `products` dan `categories` eksisting otomatis terpetakan sebagai `product_type = 'affiliate'`.
   - Shopee Affiliate API, public HTML scrape fallback, resync, TOP badge, kategori/subkategori, *click tracking*, dan layout toggle (grid/list) tetap berjalan penuh.
2. **Ekspansi Link Afiliasi Umum**:
   - Admin dapat menambahkan produk afiliasi dari platform lain (Tokopedia, TikTok Shop, Amazon, SaaS, dll.) dengan mengisi URL tujuan (`https://`), judul, harga, gambar, dan label platform opsional (`platform_label`).

---

### 4.2 Modul 2 — Simple Digital E-Commerce (Direct Checkout)

#### A. Manajemen Produk Digital (Admin)
Produk dengan `product_type = 'digital'` memiliki field tambahan:
- **Slug URL unik** (`/p/:slug`, otomatis dibuat dari judul dan dapat diedit).
- **Deskripsi Produk** (Markdown ringan: heading, list, bold, link — dirender aman tanpa raw HTML/XSS).
- **Harga & Harga Coret** (`price`, `compare_price` opsional).
- **Tipe Pengiriman (`delivery_type`)**:
  - `file`: File diunggah ke Cloudflare R2 privat (`digital/*`) — mendukung PDF, ZIP, RAR, EPUB, MP3, MP4, PNG, JPG, SVG, PSD, Figma, dll.
  - `link`: Tautan eksternal (Google Drive, Notion, Figma, GitHub, dll.).
  - `text`: Catatan teks / panduan akses / kode lisensi.
  - `mixed`: Kombinasi file R2 + tautan/catatan tambahan.
- **Metadata & Batas Upload**: Nama file asli, ukuran file, MIME type; batas upload langsung maks **90 MB** (agar aman di bawah batas request body 100 MB Cloudflare Workers Free Plan; file lebih besar diarahkan ke tipe `link`).
- **Pengaturan Unduhan Default**: Masa berlaku link (default 7 hari) dan batas maksimum unduh (default 5 kali).

#### B. Halaman Detail Produk (`/p/:slug`)
- Menampilkan gambar produk, badge `Digital`, judul, harga (dan harga coret jika ada), jumlah terjual (opsional toggle), deskripsi lengkap, ringkasan format/isi file, dan tombol CTA **"Beli Sekarang"**.
- Di etalase utama, kartu produk digital mengarah ke `/p/:slug`, sedangkan kartu produk afiliasi tetap mengarah langsung ke link afiliasi eksternal.

#### C. Alur Direct Checkout & Pembayaran
1. Pembeli mengklik **"Beli Sekarang"** → form checkout cepat (modal/halaman):
   - **Nama Lengkap** (wajib, 2–80 karakter)
   - **Alamat Email** (wajib — disertai keterangan jelas bahwa file produk dikirim ke email ini)
   - **Catatan / WhatsApp** (opsional)
   - **Ringkasan**: Harga produk + Kode Unik = Total Bayar.
2. Submit membuat record di tabel `orders` dengan:
   - `order_code`: format unik & mudah dibaca, mis. `INV-261208-A7K2`.
   - `access_token`: token acak 32-byte (hanya hash SHA-256 disimpan di DB) pada URL `/pesanan/:orderCode?token=...` agar halaman pesanan privat tanpa login.
   - `expires_at`: batas waktu bayar (default 30 menit, configurable 15–120 menit).
   - `qris_payload`: string **QRIS Dinamis** yang di-generate khusus untuk pesanan ini.
3. **Halaman Pembayaran & Status Pesanan (`/pesanan/:orderCode?token=...`)**:
   - Menampilkan QR Code dinamis (dirender lokal SVG/Canvas) + nama merchant + nominal total persis + tombol **"Salin Nominal"** + nomor pesanan + *countdown timer*.
   - Tombol **"Simpan Gambar QRIS"** (menghasilkan PNG siap scan dari galeri HP lengkap dengan header nama situs, nominal, dan nomor pesanan).
   - Tombol **"Saya Sudah Membayar"** (+ opsional unggah screenshot bukti transfer maks 5 MB ke R2 privat `proofs/`).
   - Auto-polling status setiap 5 detik selama masih `pending` / `awaiting_verification` — begitu `paid`, tampilan otomatis berganti ke status lunas + tombol **"Unduh Produk Digital"**!

#### D. Pengiriman File via Email & Download Portal
- Saat pesanan menjadi `paid` (konfirmasi manual admin atau auto-confirm webhook):
  1. Sistem membuat `download_token` unik di D1 (`expires_at`, `max_downloads`).
  2. Sistem mengirim **Email Pengiriman Produk** ke `buyer_email` berisi:
     - Nomor pesanan, nama produk, tanggal pembayaran, total bayar.
     - Tombol & tautan unduh terproteksi (`https://domain.com/api/downloads/<token>`).
     - Tautan eksternal / catatan / lisensi (jika tipe `link`, `text`, atau `mixed`).
     - Informasi batas unduhan & masa berlaku + tautan ke halaman status pesanan.
  3. Status pengiriman email dicatat (`email_sent_at`, `email_error`) agar admin dapat memantau dan menekan **"Kirim Ulang Email"** bila perlu.
- Endpoint `GET /api/downloads/:token`:
  - Memvalidasi hash token, status order = `paid`, `now < expires_at`, dan `download_count < max_downloads`.
  - Menginkremen `download_count` secara atomik dan men-stream file dari R2 dengan `Content-Disposition: attachment` dan `Cache-Control: private, no-store`.

#### E. Manajemen Pesanan (Admin → `/admin/pesanan`)
- Daftar pesanan dengan filter status (`pending`, `awaiting_verification`, `paid`, `expired`, `cancelled`) dan pencarian nomor pesanan / email / nama.
- Detail pesanan: info pembeli, nominal + kode unik, preview bukti bayar (jika ada), status email, dan hitungan unduhan.
- Aksi 1-klik: **Konfirmasi Pembayaran (Lunas & Kirim Email)**, **Kirim Ulang Email**, **Reset/Perpanjang Unduhan**, **Batalkan Pesanan**, dan **Ekspor CSV**.

---

### 4.3 Engine Pembayaran: Konverter QRIS Statis DANA → QRIS Dinamis

Digunakan bersama oleh modul **E-Commerce** dan **Donasi**.

#### A. Pengaturan QRIS Statis di Admin
1. Admin membuka **Admin → Pengaturan → Pembayaran (QRIS)**.
2. Admin mengunggah gambar QRIS Statis dari aplikasi DANA (di-decode langsung di browser dengan `jsqr`) **atau** menempelkan *raw payload* QRIS.
3. Backend memvalidasi payload EMVCo QRIS:
   - Dimulai dengan `000201` (Payload Format Indicator = `01`).
   - Memverifikasi checksum CRC-16 bawaan pada Tag `63`.
   - Memverifikasi Country Code Tag `58` = `ID`.
   - Mengekstrak otomatis **Merchant Name (Tag `59`)** dan **Merchant City (Tag `60`)** sebagai pratinjau konfirmasi.
4. Tersedia tombol **"Uji Scan QRIS Dinamis (Rp 100)"** langsung di Settings agar admin dapat memindai hasil konversi menggunakan aplikasi e-wallet / mobile banking sebelum membuka toko.

#### B. Algoritma Konversi EMVCo Statis → Dinamis
Untuk setiap transaksi (`payable_amount` & `reference_code`):
1. **Parse TLV (Tag-Length-Value)** pada root EMVCo payload.
2. **Ubah Tag `01`** (Point of Initiation Method) dari `11` (Static) menjadi `12` (Dynamic).
3. **Injeksi Tag `54`** (Transaction Amount) dengan nominal bulat Rupiah (`payable_amount`), mis. `540525134` untuk Rp 25.134.
4. **Opsi Toggle Injeksi Nomor Pesanan di Tag `62`** (`include_order_ref_in_qris`):
   - Jika diaktifkan, menyisipkan Nomor Pesanan ringkas (maks 25 karakter alfanumerik, mis. `INV261208A7K2`) ke dalam Tag `62` Sub-tag `01` (Bill Number) sambil mempertahankan sub-tag eksisting milik DANA (seperti Terminal Label `07`).
   - Dapat dimatikan bila aplikasi bank/e-wallet tertentu ketat terhadap modifikasi Tag `62`, sehingga tetap mengandalkan Tag `54` + kode unik 3 digit.
5. **Hitung Ulang CRC-16/CCITT-FALSE** (`poly = 0x1021`, `init = 0xFFFF`, `xorOut = 0x0000`) atas seluruh payload + `6304` dan tempelkan 4 karakter hex huruf besar di akhir.

#### C. Strategi Kode Unik & Verifikasi Pembayaran
1. **Alokasi Kode Unik Anti-Tabrakan (`unique_code`)**:
   - Menambahkan nominal unik acak (mis. `1` s/d `999`, mode `add` / `subtract` / `off`) yang dijamin tidak bertabrakan dengan transaksi `pending` / `awaiting_verification` lain (lintas tabel `orders` dan `donations`) yang belum kedaluwarsa.
2. **Mode 1 — Verifikasi Manual / Semi-Otomatis (Default, Siap Pakai)**:
   - Pembeli/donatur bayar → klik "Saya Sudah Membayar" (opsional unggah bukti) → Admin mendapat notifikasi instan (Dashboard badge + Telegram Bot / Email) → Admin cocokkan nominal unik di mutasi DANA → klik **"Konfirmasi"** → email terkirim / donasi tayang.
3. **Mode 2 — Auto-Confirm via Webhook Notifikasi HP (Opsional, Real-Time & Gratis)**:
   - Endpoint `POST /api/webhooks/payment-notification` dengan header `Authorization: Bearer <WEBHOOK_SECRET>`.
   - Menerima forwarding notifikasi push aplikasi DANA dari perangkat Android (via MacroDroid / Tasker / notification forwarder open-source).
   - Worker mengekstrak nominal Rupiah dengan parser DANA (mendukung custom regex di Settings), melakukan deduplikasi via `fingerprint`, mencocokkan tepat 1 transaksi `pending`/`awaiting_verification` dengan `payable_amount` sama yang belum kedaluwarsa → otomatis mengubah status ke `paid` dan memicu pengiriman email / publikasi donasi.

---

### 4.4 Modul 3 — Sistem Donasi Web (ala Buy Me a Coffee & Saweria)

Dirancang sederhana, ramah, dan fokus penuh pada pengalaman web (tanpa OBS/stream overlay):

#### A. Halaman Donasi Publik (`/donasi` atau `/` jika mode donation-only)
1. **Profil Kreator**:
   - Avatar kreator (upload ke R2), Nama Kreator, Bio/Ajakan dukungan, dan tautan media sosial opsional (YouTube, Instagram, TikTok, X, GitHub, Website).
2. **Progress Bar Milestone / Target (Opsional)**:
   - Jika admin mengaktifkan milestone (mis. *"Biaya Server & Pengembangan Fitur Baru"*), tampil progress bar rapi dengan nominal terkumpul dan persentase.
3. **Kartu Dukungan (ala Buy Me a Coffee)**:
   - **Label & Satuan Dukungan yang Dapat Dikustomisasi**: Admin dapat memilih gaya tombol nominal langsung (mis. `Rp 5.000`, `Rp 10.000`, `Rp 25.000`, `Rp 50.000`, `Rp 100.000`) **atau** satuan "traktir" (mis. 1 Kopi = Rp 15.000 dengan pemilih `1x`, `3x`, `5x` + nominal bebas).
   - Validasi batas minimal & maksimal donasi yang bisa diatur admin (default min Rp 1.000, maks Rp 10.000.000).
   - **Dari (Nama Pendukung)** + checkbox **"Kirim sebagai Anonim"**.
   - **Email** (opsional, untuk menerima tanda terima & ucapan terima kasih).
   - **Pesan Dukungan** (textarea maks 250 karakter + *profanity filter* otomatis).
   - Tombol CTA **"Dukung Sekarang via QRIS"**.
4. **Checkout Donasi QRIS Dinamis (`/donasi/:code?token=...`)**:
   - Menampilkan QRIS Dinamis + nominal unik + tombol "Simpan Gambar QRIS" + tombol "Saya Sudah Membayar" + auto-polling status sampai lunas.
5. **Feed Pendukung & Leaderboard**:
   - **Pendukung Terbaru**: Daftar dukungan berstatus `paid` & `is_public = 1` (nama, nominal, waktu relatif, pesan dukungan, plus balasan singkat dari kreator bila diinginkan).
   - **Top Supporters (Leaderboard)**: Peringkat pendukung teratas (Bulan Ini / Sepanjang Masa, dapat diaktifkan/nonaktifkan di Settings).

#### B. Moderasi & Pengelolaan Donasi (Admin → `/admin/donasi`)
- Daftar seluruh donasi dengan filter status, konfirmasi pembayaran 1-klik, toggle visibilitas publik (`is_public`), sensor/edit pesan tidak pantas, dan fitur **Balasan Kreator (`creator_reply`)** yang tampil di bawah pesan donatur ala Buy Me a Coffee.
- **Filter Kata Terlarang (Profanity Filter)**: Daftar kata terlarang yang otomatis disensor (`***`) sebelum tampil di halaman publik.
- **Manajemen Milestone**: Buat, edit, aktifkan/nonaktifkan target donasi, dan atur *starting offset*.

---

### 4.5 Sistem Email & Notifikasi

Menggunakan **HTTP Email API Adapter** yang kompatibel penuh dengan Cloudflare Workers:

| Provider | Konfigurasi |
| --- | --- |
| **Resend** *(Rekomendasi Utama)* | `API Key`, `From Name`, `From Email` |
| **Brevo (Sendinblue)** | `API Key`, `From Name`, `From Email` |
| **Mailgun** | `API Key`, `Domain`, `Region (US/EU)`, `From Name`, `From Email` |
| **Custom HTTP Webhook** | `Webhook URL`, `Bearer Secret` |

#### Jenis Email & Notifikasi
1. **Email Pengiriman Produk Digital** (ke Pembeli saat order `paid`).
2. **Email Terima Kasih Donasi** (ke Donatur saat donasi `paid`, jika mengisi email).
3. **Notifikasi Admin** (pesanan/donasi baru, pembeli klik "Sudah Bayar", atau auto-confirm berhasil):
   - Via **Email Admin** dan/atau **Telegram Bot** (`bot_token` + `chat_id`).
4. **Tombol Tes**: **"Kirim Email Uji Coba"** dan **"Kirim Pesan Telegram Uji Coba"** di Settings.

---

## 5. Arsitektur Teknis & Desain Data

### 5.1 Evolusi Skema Database D1 (`SCHEMA_VERSION = 2`)

`ensureSchema()` ditingkatkan untuk menjalankan migrasi inkremental idempoten (memeriksa kolom via `PRAGMA table_info(products)` sebelum `ALTER TABLE`).

#### A. Perubahan Tabel `products` (Backward Compatible)
Kolom baru ditambahkan dengan default aman untuk data v1:
- `product_type TEXT NOT NULL DEFAULT 'affiliate'` (`'affiliate'` | `'digital'`)
- `slug TEXT` (unik untuk produk digital, diindeks)
- `description TEXT`
- `compare_price INTEGER`
- `platform_label TEXT`
- `delivery_type TEXT` (`'file'` | `'link'` | `'text'` | `'mixed'`)
- `digital_file_key TEXT`
- `digital_file_name TEXT`
- `digital_file_size INTEGER`
- `digital_file_mime TEXT`
- `digital_external_url TEXT`
- `digital_note TEXT`
- `download_limit INTEGER NOT NULL DEFAULT 5`
- `download_expiry_days INTEGER NOT NULL DEFAULT 7`
- `sales_count INTEGER NOT NULL DEFAULT 0`

#### B. Tabel Baru
```sql
CREATE TABLE IF NOT EXISTS orders (
  id INTEGER PRIMARY KEY,
  order_code TEXT NOT NULL UNIQUE,
  access_token_hash TEXT NOT NULL,
  product_id INTEGER REFERENCES products(id) ON DELETE SET NULL,
  product_title TEXT NOT NULL,
  product_snapshot TEXT NOT NULL,
  buyer_name TEXT NOT NULL,
  buyer_email TEXT NOT NULL,
  buyer_note TEXT,
  base_amount INTEGER NOT NULL,
  unique_code INTEGER NOT NULL DEFAULT 0,
  payable_amount INTEGER NOT NULL,
  qris_payload TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending', -- pending | awaiting_verification | paid | expired | cancelled
  proof_image_key TEXT,
  email_sent_at INTEGER,
  email_error TEXT,
  paid_at INTEGER,
  verified_by TEXT, -- 'manual' | 'webhook'
  expires_at INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_orders_status_amount ON orders(status, payable_amount, expires_at);
CREATE INDEX IF NOT EXISTS idx_orders_created ON orders(created_at DESC);

CREATE TABLE IF NOT EXISTS download_tokens (
  token_hash TEXT PRIMARY KEY,
  order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  max_downloads INTEGER NOT NULL DEFAULT 5,
  download_count INTEGER NOT NULL DEFAULT 0,
  expires_at INTEGER NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_download_tokens_order ON download_tokens(order_id);

CREATE TABLE IF NOT EXISTS donations (
  id INTEGER PRIMARY KEY,
  donation_code TEXT NOT NULL UNIQUE,
  access_token_hash TEXT NOT NULL,
  supporter_name TEXT NOT NULL,
  supporter_email TEXT,
  is_anonymous INTEGER NOT NULL DEFAULT 0,
  message TEXT,
  creator_reply TEXT,
  base_amount INTEGER NOT NULL,
  unique_code INTEGER NOT NULL DEFAULT 0,
  payable_amount INTEGER NOT NULL,
  qris_payload TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending', -- pending | awaiting_verification | paid | expired | cancelled
  is_public INTEGER NOT NULL DEFAULT 1,
  proof_image_key TEXT,
  email_sent_at INTEGER,
  paid_at INTEGER,
  verified_by TEXT,
  expires_at INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_donations_status_amount ON donations(status, payable_amount, expires_at);
CREATE INDEX IF NOT EXISTS idx_donations_paid ON donations(status, is_public, paid_at DESC);

CREATE TABLE IF NOT EXISTS donation_milestones (
  id INTEGER PRIMARY KEY,
  title TEXT NOT NULL,
  target_amount INTEGER NOT NULL,
  starting_amount INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS payment_notifications (
  id INTEGER PRIMARY KEY,
  source TEXT NOT NULL,
  raw_title TEXT,
  raw_body TEXT NOT NULL,
  parsed_amount INTEGER,
  matched_type TEXT, -- 'order' | 'donation' | null
  matched_id INTEGER,
  fingerprint TEXT NOT NULL UNIQUE,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS rate_limits (
  bucket TEXT NOT NULL,
  ip TEXT NOT NULL,
  at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_rate_limits ON rate_limits(bucket, ip, at);
```

### 5.2 Isolasi Penyimpanan Cloudflare R2 (`BUCKET`)

| Prefix R2 | Akses | Kegunaan |
| --- | --- | --- |
| `products/*`, `categories/*`, `site/*` | Publik via `GET /img/*` | Gambar produk, kategori, avatar kreator |
| `digital/*` | **Privat** — Diblokir di `/img/*`; hanya via `GET /api/downloads/:token` | File produk digital yang dijual |
| `proofs/*` | **Privat** — Hanya via `GET /api/admin/proofs/*` (wajib sesi admin) | Bukti transfer opsional |

### 5.3 Ringkasan Rute API & Frontend

#### Public & Webhook API
- `GET /api/public/home` — Modul aktif, `homepageMode`, profil kreator, kategori, produk unggulan.
- `GET /api/public/products` — Diperluas dengan filter `type=all|affiliate|digital`.
- `GET /api/public/products/:slug` — Detail produk digital.
- `POST /api/public/orders` & `GET /api/public/orders/:code?token=...` & `POST /api/public/orders/:code/confirm-claim?token=...`.
- `GET /api/downloads/:token` — Streaming unduhan file R2 terproteksi.
- `GET /api/public/donations` — Profil kreator, preset/unit dukungan, milestone aktif, feed terbaru, leaderboard.
- `POST /api/public/donations` & `GET /api/public/donations/:code?token=...` & `POST /api/public/donations/:code/confirm-claim?token=...`.
- `POST /api/webhooks/payment-notification` — Auto-confirm pembayaran QRIS DANA (Bearer token).

#### Admin API
- `POST /api/admin/upload-digital` — Upload file produk digital ke R2 `digital/`.
- `GET/POST /api/admin/orders/*` — Daftar, detail, konfirmasi, batalkan, kirim ulang email, reset unduhan, ekspor CSV.
- `GET/POST/PATCH /api/admin/donations/*` — Daftar, konfirmasi, moderasi (`is_public`, sensor pesan, `creator_reply`).
- `GET/POST/PATCH/DELETE /api/admin/milestones`.
- `GET /api/admin/proofs/:key` — Stream bukti transfer khusus admin.
- `POST /api/admin/settings/test-qris`, `test-email`, `test-telegram` & `GET /api/admin/payment-logs`.

#### Rute Frontend (React Router)
- **Publik**: `/`, `/k/:slug`, `/cari`, `/p/:slug`, `/pesanan/:code`, `/donasi`, `/donasi/:code`
- **Admin**: `/admin`, `/admin/produk`, `/admin/produk/baru`, `/admin/produk/:id`, `/admin/pesanan`, `/admin/donasi`, `/admin/kategori`, `/admin/pengaturan`

---

## 6. Keamanan, Privasi & Reliabilitas

1. **Proteksi File Digital**: `/img/*` hanya mengizinkan prefix publik (`products/`, `categories/`, `site/`). Token unduhan di-hash SHA-256; header `Content-Disposition` disanitasi.
2. **Anti-Spam & Kode Unik**: Rate limit per IP untuk pembuatan order & donasi (maks 10 pending / 15 menit / IP). Transaksi kedaluwarsa otomatis melepaskan kode uniknya.
3. **Proteksi Webhook**: Constant-time Bearer token check + deduplikasi `fingerprint` + pengecualian CSRF Origin khusus webhook tanpa cookie sesi.
4. **Anti-XSS & CSP Ketat**: Tidak ada raw HTML rendering untuk deskripsi produk maupun pesan donasi; QR Code dirender 100% lokal (SVG/Canvas) tanpa mengirim payload QRIS ke pihak ketiga.
5. **Kerahasiaan Kredensial**: API Key Email, Bot Token Telegram, Webhook Secret, dan raw payload QRIS tidak pernah diekspos ke API publik.

---

## 7. Rencana Implementasi Bertahap (3 Fase)

| Fase | Ruang Lingkup | Deliverable Utama |
| --- | --- | --- |
| **Fase 1 — Rebrand Makinship, Fondasi Multi-Purpose & Skema v2** | Rebrand UI/branding default ke **Makinship** (dengan upgrade mulus dari Shopilliate v1), migrasi D1 idempoten (`SCHEMA_VERSION = 2`), feature toggles 3 modul & `homepage_mode`, evolusi `products` (tipe `digital` + afiliasi umum), isolasi prefix R2, navigasi publik & admin dinamis. | Aplikasi berjalan sebagai **Makinship v2** dengan backward compatibility penuh untuk data v1; admin bisa toggle modul & mengelola produk digital maupun afiliasi. |
| **Fase 2 — Engine QRIS Dinamis, Simple E-Commerce & Email Delivery** | Library konverter EMVCo QRIS Statis→Dinamis (TLV parser, Tag 54, opsi toggle Tag 62, CRC-16, tombol tes scan Rp 100) + renderer QR lokal & fitur "Simpan Gambar QRIS", halaman detail `/p/:slug`, direct checkout + `/pesanan/:code`, upload R2 privat + download token, adapter Email (Resend, Brevo, Mailgun, Custom Webhook) + notifikasi Telegram, manajemen `/admin/pesanan` + ekspor CSV. | Alur jual beli produk digital end-to-end berfungsi penuh dengan pembayaran QRIS dinamis dan pengiriman file otomatis via email. |
| **Fase 3 — Sistem Donasi (Buy Me a Coffee / Saweria), Auto-Confirm Webhook & Polish** | Halaman `/donasi` (profil kreator, preset & traktir unit, pesan, feed + balasan kreator, leaderboard, milestone, profanity filter), checkout donasi QRIS `/donasi/:code`, panel `/admin/donasi`, endpoint webhook `POST /api/webhooks/payment-notification` untuk auto-confirm DANA + log viewer, dashboard terpadu lintas modul, unit test lengkap, dan pembaruan dokumentasi ID/EN. | Rilis lengkap **Makinship `v2.0.0`** teruji dengan unit test, typecheck, dan build bersih. |

---

## 8. Risiko Teknis & Mitigasi

| Risiko | Mitigasi |
| --- | --- |
| **Kompatibilitas Tag `62` QRIS Statis DANA di sebagian bank/e-wallet** | Injeksi nomor pesanan di Tag `62` dibuat *toggleable* di Settings + tombol **"Uji Scan QRIS Rp 100"** untuk pengujian langsung oleh admin; fallback utama menggunakan **Tag `54` + kode unik**. |
| **Batas request body 100 MB Cloudflare Workers (Free Plan)** | Batasi upload file R2 langsung di 90 MB dengan pesan jelas, dan sediakan tipe delivery `link` untuk file berukuran besar. |
| **Email masuk folder Spam** | Gunakan Resend/Brevo dengan domain terverifikasi (SPF/DKIM) + tampilkan tombol unduhan langsung di halaman status pesanan (`/pesanan/:code?token=...`). |
| **Perubahan format teks notifikasi DANA pada auto-confirm** | Sediakan *custom regex* yang dapat diubah di Settings, log notifikasi mentah di panel admin, dan tombol konfirmasi manual 1-klik sebagai cadangan. |
