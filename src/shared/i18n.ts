export type Language = 'en' | 'id'

export const DEFAULT_LANGUAGE: Language = 'en'

export const LANGUAGES: Array<{ value: Language; label: string }> = [
  { value: 'en', label: 'English' },
  { value: 'id', label: 'Bahasa Indonesia' },
]

/**
 * Terjemahan Inggris dikunci dengan teks sumber Bahasa Indonesia.
 * Kunci yang belum diterjemahkan akan tampil apa adanya (Bahasa Indonesia).
 */
const EN: Record<string, string> = {
  // Umum
  'Coba lagi': 'Try again',
  'Menyimpan…': 'Saving…',
  'Mengubah…': 'Changing…',
  'Memuat…': 'Loading…',
  'Mengunggah…': 'Uploading…',
  'Mengambil…': 'Fetching…',
  'Menyiapkan…': 'Setting up…',
  'Memeriksa…': 'Checking…',
  'Simpan': 'Save',
  'Batal': 'Cancel',
  'Tidak ditemukan': 'Not found',
  'Terjadi kesalahan. Silakan coba lagi.': 'Something went wrong. Please try again.',
  'Tidak dapat menghubungi server.': 'Unable to reach the server.',

  // Status bahasa
  'Bahasa': 'Language',
  'Pilih bahasa antarmuka situs.': 'Choose the site interface language.',
  'Warna tema': 'Theme color',
  'Kode warna': 'Color code',
  'Pilih satu warna; warna turunannya dibuat otomatis.':
    'Pick one color; matching shades are generated automatically.',
  'Kembalikan ke warna default': 'Reset to default color',
  'Warna tidak valid.': 'Invalid color.',
  'Warna utama': 'Primary color',
  'Warna lembut': 'Soft color',
  'Warna teks': 'Text color',
  'Warna teks di atas warna utama': 'Text color on primary',
  'Default': 'Default',
  'Mata uang': 'Currency',
  'Tanpa konversi kurs. Pilih mata uang yang sesuai dengan harga produk Anda.':
    'No exchange-rate conversion. Choose the currency that matches your product prices.',
  'Mata uang tidak didukung.': 'Unsupported currency.',

  // Aplikasi / navigasi
  'Etalase gagal dimuat': 'Failed to load storefront',
  'Tidak dapat memuat etalase. Silakan coba lagi.':
    'Could not load the storefront. Please try again.',
  'Koneksi gagal': 'Connection failed',
  'Halaman tidak ditemukan.': 'Page not found.',
  'Dashboard': 'Dashboard',
  'Produk': 'Products',
  'Kategori': 'Categories',
  'Pengaturan': 'Settings',
  'Keluar': 'Sign out',

  // Setup
  'Selamat datang': 'Welcome',
  'Buat akun admin untuk mulai mengelola etalase Anda.':
    'Create an admin account to start managing your storefront.',
  'Nama situs': 'Site name',
  'Contoh: Belanja Pilihan Moms': 'Example: Moms’ Picks',
  'Username': 'Username',
  '3–32 karakter: huruf kecil, angka, titik, atau garis bawah.':
    '3–32 characters: lowercase letters, numbers, dots, or underscores.',
  'Password': 'Password',
  'Minimal 10 karakter.': 'At least 10 characters.',
  'Konfirmasi password': 'Confirm password',
  'Kode Setup': 'Setup code',
  'Buat Akun Admin': 'Create Admin Account',
  'Gagal menyelesaikan setup. Silakan coba lagi.':
    'Could not complete setup. Please try again.',

  // Login
  'Masuk ke panel admin': 'Sign in to admin panel',
  'Masuk': 'Sign in',
  'Lupa password? Jalankan': 'Forgot your password? Run',
  'di server Anda.': 'on your server.',
  'Gagal masuk. Silakan coba lagi.': 'Sign-in failed. Please try again.',

  // Dashboard
  'Ringkasan performa etalase Anda.': 'An overview of your storefront performance.',
  'Tambah Produk': 'Add Product',
  'Total produk': 'Total products',
  'Klik 7 hari': 'Clicks (7 days)',
  'Klik 30 hari': 'Clicks (30 days)',
  '5 produk terklik': 'Top 5 clicked products',
  'Kelola produk': 'Manage products',
  'Belum ada produk.': 'No products yet.',
  'Tambahkan produk untuk mulai mengumpulkan klik.':
    'Add products to start collecting clicks.',
  '{count} klik': '{count} clicks',
  'Dashboard gagal dimuat.': 'Failed to load dashboard.',

  // Daftar produk
  '{count} produk tersimpan.': '{count} products saved.',
  'Cari nama produk…': 'Search product name…',
  'Semua kategori': 'All categories',
  'Semua status': 'All statuses',
  'Tampil': 'Visible',
  'Disembunyikan': 'Hidden',
  'Harga': 'Price',
  'Status': 'Status',
  'Filter kategori': 'Filter category',
  'Filter status': 'Filter status',
  'Klik': 'Clicks',
  'Aksi': 'Actions',
  'Tambahkan produk pertama Anda dengan menempelkan link Shopee.':
    'Add your first product by pasting a Shopee link.',
  'Gagal memuat produk.': 'Failed to load products.',
  'Gagal mengubah status.': 'Failed to change status.',
  'Gagal menghapus produk.': 'Failed to delete product.',
  'Gagal sinkron ulang produk.': 'Failed to resync product.',
  'Hapus produk "{title}"? Gambar dan riwayat klik ikut dihapus. Tindakan ini tidak bisa dibatalkan.':
    'Delete "{title}"? Its image and click history will also be deleted. This cannot be undone.',
  'Sebelumnya': 'Previous',
  'Berikutnya': 'Next',
  'Halaman {page} dari {total}': 'Page {page} of {total}',
  'Edit': 'Edit',
  'Sinkron': 'Resync',
  'Sembunyikan': 'Hide',
  'Tampilkan': 'Show',
  'Hapus': 'Delete',

  // Form produk
  'Edit Produk': 'Edit Product',
  'Tempel link Shopee, lalu lengkapi detail produk.':
    'Paste a Shopee link, then complete the product details.',
  'Link Shopee': 'Shopee link',
  'Ambil Data': 'Fetch Data',
  'Hanya mengambil data saat tombol ditekan. Tidak ada crawling otomatis.':
    'Only fetches data when the button is pressed. No automatic crawling.',
  'Tempel link Shopee terlebih dahulu.': 'Paste a Shopee link first.',
  'Data berhasil diambil melalui Shopee Affiliate API.':
    'Data fetched via the Shopee Affiliate API.',
  'Data berhasil diambil dari halaman publik Shopee.':
    'Data fetched from the public Shopee page.',
  'Data tidak dapat diambil otomatis. Silakan isi detail produk secara manual.':
    'Data could not be fetched automatically. Please fill in the product details manually.',
  'Nama produk': 'Product name',
  'Harga (Rupiah)': 'Price (IDR)',
  'Tanpa kategori': 'No category',
  'Teks terjual (opsional)': 'Sales text (optional)',
  '10RB+ terjual': '1K+ sold',
  'Link afiliasi (opsional)': 'Affiliate link (optional)',
  'Jika kosong, pengunjung diarahkan ke link Shopee asli.':
    'If empty, visitors are sent to the original Shopee link.',
  'Gambar produk': 'Product image',
  'Pratinjau gambar produk': 'Product image preview',
  'Belum ada': 'None yet',
  'Pilih gambar': 'Choose image',
  'JPEG, PNG, atau WebP. Maks 5 MB.': 'JPEG, PNG, or WebP. Max 5 MB.',
  'Tandai TOP': 'Mark as TOP',
  'Tampilkan di etalase': 'Show in storefront',
  'Gagal mengunggah gambar.': 'Failed to upload image.',
  'Nama produk wajib diisi.': 'Product name is required.',
  'Link Shopee wajib diisi.': 'Shopee link is required.',
  'Harga tidak valid.': 'Invalid price.',
  'Gagal menyimpan produk.': 'Failed to save product.',

  // Kategori
  'Kelola kategori dan subkategori etalase Anda.':
    'Manage your storefront categories and subcategories.',
  'Ubah kategori': 'Edit category',
  'Kategori baru': 'New category',
  'Nama kategori': 'Category name',
  'Induk (opsional)': 'Parent (optional)',
  'Tanpa induk (kategori utama)': 'No parent (top-level category)',
  'Urutan': 'Sort order',
  'Gambar thumbnail (opsional)': 'Thumbnail image (optional)',
  'Belum ada kategori.': 'No categories yet.',
  'Buat kategori pertama lewat formulir di samping.':
    'Create your first category using the form.',
  'Hapus kategori "{name}"? Produk di dalamnya tetap ada tanpa kategori.':
    'Delete category "{name}"? Its products will remain without a category.',
  'Gagal memuat kategori.': 'Failed to load categories.',
  'Gagal menyimpan kategori.': 'Failed to save category.',
  'Gagal menghapus kategori.': 'Failed to delete category.',
  'Nama kategori wajib diisi.': 'Category name is required.',
  '/k/{slug} · {count} produk · urutan {order}':
    '/k/{slug} · {count} products · order {order}',

  // Pengaturan
  'Sesuaikan identitas situs dan kredensial Shopee Affiliate.':
    'Customize your site identity and Shopee Affiliate credentials.',
  'Tagline banner atas (opsional)': 'Top banner tagline (optional)',
  'Contoh: Gratis ongkir untuk pembelian hari ini':
    'Example: Free shipping on orders today',
  'Judul hero': 'Hero title',
  'Pilihan terbaik, dikurasi untuk Anda': 'The best picks, curated for you',
  'Deskripsi hero': 'Hero description',
  'Pernyataan afiliasi (footer)': 'Affiliate disclosure (footer)',
  'Jumlah produk per muatan': 'Products per load',
  'Jumlah produk yang dimuat setiap kali halaman publik digulir (4–48).':
    'Number of products loaded each time a public page scrolls (4–48).',
  'Jumlah produk per muatan harus antara 4 sampai 48.':
    'Products per load must be between 4 and 48.',
  'Shopee Affiliate API (opsional)': 'Shopee Affiliate API (optional)',
  'Isi App ID dan Secret dari akun Shopee Affiliate Anda agar pengambilan data memakai jalur resmi. Detail kredensial tidak pernah dikirim kembali ke browser.':
    'Enter the App ID and Secret from your Shopee Affiliate account so data fetching uses the official route. Credential details are never sent back to the browser.',
  'App ID': 'App ID',
  'App Secret': 'App Secret',
  'Tersimpan — kosongkan untuk mempertahankan':
    'Saved — leave blank to keep it',
  'Belum diisi': 'Not set',
  'Hapus kredensial Shopee yang tersimpan':
    'Remove saved Shopee credentials',
  'Simpan Pengaturan': 'Save Settings',
  'Pengaturan berhasil disimpan.': 'Settings saved.',
  'Gagal menyimpan pengaturan.': 'Failed to save settings.',
  'Pengaturan gagal dimuat.': 'Failed to load settings.',
  'Ubah password': 'Change password',
  'Sesi lain akan otomatis keluar setelah password diubah.':
    'Other sessions will be signed out after the password is changed.',
  'Password saat ini': 'Current password',
  'Password baru': 'New password',
  'Konfirmasi password baru': 'Confirm new password',
  'Ubah Password': 'Change Password',
  'Password berhasil diubah.': 'Password changed successfully.',
  'Gagal mengubah password.': 'Failed to change password.',
  'Nama situs wajib diisi.': 'Site name is required.',

  // Beranda
  'Belanja per Kategori': 'Shop by Category',
  'Kategori sebelumnya': 'Previous categories',
  'Kategori berikutnya': 'Next categories',
  'Ubah tampilan produk': 'Switch product layout',
  'Tampilan grid': 'Grid view',
  'Tampilan list': 'List view',
  'Grid': 'Grid',
  'List': 'List',
  'Belum ada kategori. Admin dapat menambahkannya dari panel admin.':
    'No categories yet. Admins can add them from the admin panel.',
  '{count} produk': '{count} products',
  'Pilihan Teratas': 'Top Picks',
  'Produk andalan yang paling sering dipilih.':
    'Favorite products chosen most often.',
  'Produk Lainnya': 'Other Products',
  'Jelajahi koleksi produk pilihan lainnya.':
    'Browse more curated products.',
  'Memuat produk lainnya…': 'Loading more products…',
  'Belum ada produk bertanda TOP.': 'No TOP products yet.',
  'Admin dapat menandai produk sebagai TOP dari panel admin.':
    'Admins can mark products as TOP from the admin panel.',
  'Temukan produk Shopee pilihan dengan harga terbaik. Setiap pembelian melalui tautan kami membantu situs ini tetap berjalan.':
    'Discover selected Shopee products at great prices. Every purchase through our links helps keep this site running.',

  // Halaman kategori & pencarian
  'Beranda': 'Home',
  '{count} produk tersedia': '{count} products available',
  'Urutkan': 'Sort by',
  'Terpopuler': 'Most popular',
  'Terbaru': 'Newest',
  'Harga terendah': 'Lowest price',
  'Harga tertinggi': 'Highest price',
  'Semua': 'All',
  'Belum ada produk di kategori ini.': 'No products in this category yet.',
  'Silakan jelajahi kategori lain atau kembali lagi nanti.':
    'Explore other categories or check back later.',
  'Muat lebih banyak': 'Load more',
  'Gagal memuat produk lainnya.': 'Failed to load more products.',
  'Kategori gagal dimuat. Silakan coba lagi.':
    'Failed to load category. Please try again.',
  'Kembali ke beranda': 'Back to home',
  'Cari produk pilihan': 'Search for products',
  'Ketik nama produk di kolom pencarian untuk mulai menjelajah.':
    'Type a product name in the search bar to start exploring.',
  'Hasil pencarian “{query}”': 'Search results for “{query}”',
  '{count} produk ditemukan': '{count} products found',
  'Tidak ada hasil untuk “{query}”.': 'No results for “{query}”.',
  'Coba kata kunci lain atau jelajahi kategori yang tersedia.':
    'Try another keyword or browse the available categories.',
  'Pencarian gagal. Silakan coba lagi.': 'Search failed. Please try again.',

  // Header, kartu, footer
  'Cari produk pilihan…': 'Search products…',
  'Cari produk': 'Search products',
  'Cari': 'Search',
  '{siteName} — beranda': '{siteName} — home',
  'Tanpa gambar': 'No image',
  'Produk akan tampil di sini setelah ditambahkan oleh admin.':
    'Products will appear here once an admin adds them.',
  'Situs ini memuat tautan afiliasi. Kami dapat menerima komisi dari pembelian melalui tautan tersebut tanpa biaya tambahan untuk Anda.':
    'This site contains affiliate links. We may earn a commission from purchases made through these links at no extra cost to you.',
  'Dibuat oleh': 'Created by',
  'Pembaruan tersedia: v{version}': 'Update available: v{version}',
  'Catatan rilis': 'Release notes',
  'Salin perintah': 'Copy command',
  'Tersalin': 'Copied',
  'Terbaru (v{version})': 'Up to date (v{version})',
  '© {year} {siteName}. Harga dapat berubah sewaktu-waktu di Shopee.':
    '© {year} {siteName}. Prices may change at any time on Shopee.',

  // Validasi bersama
  'Nama situs maksimal 60 karakter.': 'Site name must be at most 60 characters.',
  'Username 3 sampai 32 karakter, hanya huruf kecil, angka, titik, atau garis bawah.':
    'Username must be 3–32 characters using lowercase letters, numbers, dots, or underscores.',
  'Password minimal 10 karakter.': 'Password must be at least 10 characters.',
  'Konfirmasi password tidak cocok.': 'Passwords do not match.',
  'Username wajib diisi.': 'Username is required.',
  'Password wajib diisi.': 'Password is required.',
  'Password saat ini wajib diisi.': 'Current password is required.',
  'Password baru minimal 10 karakter.':
    'New password must be at least 10 characters.',
  'Konfirmasi password baru tidak cocok.':
    'New password confirmation does not match.',
  'Data yang dikirim tidak valid.': 'The submitted data is invalid.',

  // Pesan server
  'Aplikasi belum diinstal. Selesaikan halaman setup terlebih dahulu.':
    'The app is not installed yet. Complete the setup page first.',
  'Aplikasi sudah diinstal. Halaman setup tidak tersedia lagi.':
    'The app is already installed. The setup page is no longer available.',
  'Aplikasi sudah diinstal oleh permintaan lain. Silakan masuk.':
    'The app was installed by another request. Please sign in.',
  'Kode setup tidak sesuai.': 'Incorrect setup code.',
  'Endpoint tidak ditemukan.': 'Endpoint not found.',
  'Terjadi kesalahan pada server. Silakan coba lagi.':
    'A server error occurred. Please try again.',
  'Terlalu banyak percobaan masuk. Coba lagi dalam 15 menit.':
    'Too many sign-in attempts. Try again in 15 minutes.',
  'Username atau password salah.': 'Incorrect username or password.',
  'Sesi tidak valid. Silakan masuk kembali.':
    'Your session is invalid. Please sign in again.',
  'Permintaan harus menggunakan Content-Type application/json.':
    'The request must use Content-Type application/json.',
  'Permintaan ditolak: Origin tidak dikenal.':
    'Request rejected: unknown origin.',
  'Permintaan ditolak: Origin tidak valid.':
    'Request rejected: invalid origin.',
  'Permintaan ditolak: Origin tidak sesuai.':
    'Request rejected: origin mismatch.',
  'Link tidak valid. Gunakan link produk Shopee Indonesia (shopee.co.id, s.shopee.co.id, shp.ee, atau id.shp.ee).':
    'Invalid link. Use a Shopee Indonesia product link (shopee.co.id, s.shopee.co.id, shp.ee, or id.shp.ee).',
  'Link pendek mengarah ke domain yang tidak diizinkan.':
    'The short link points to a disallowed domain.',
  'Link Shopee tidak dapat dikenali sebagai halaman produk. Pastikan link mengarah ke produk, bukan toko atau halaman lain.':
    'The Shopee link is not recognized as a product page. Make sure it points to a product, not a shop or another page.',
  'Data produk tidak dapat diambil otomatis dari Shopee. Silakan isi nama, harga, dan gambar secara manual.':
    'Product data could not be fetched automatically from Shopee. Please fill in the name, price, and image manually.',
  'Produk tidak valid.': 'Invalid product.',
  'Produk tidak ditemukan.': 'Product not found.',
  'Kategori tidak ditemukan.': 'Category not found.',
  'Kategori induk tidak ditemukan.': 'Parent category not found.',
  'Subkategori hanya boleh satu tingkat.':
    'Subcategories can only be one level deep.',
  'Kategori tidak boleh menjadi induk dirinya sendiri.':
    'A category cannot be its own parent.',
  'Nama kategori maksimal 50 karakter.':
    'Category name must be at most 50 characters.',
  'Link Shopee tidak valid.': 'Invalid Shopee link.',
  'Link afiliasi tidak valid.': 'Invalid affiliate link.',
  'Nama produk maksimal 200 karakter.':
    'Product name must be at most 200 characters.',
  'Harga harus bilangan bulat.': 'Price must be a whole number.',
  'Harga tidak boleh negatif.': 'Price cannot be negative.',
  'Teks terjual maksimal 40 karakter.':
    'Sales text must be at most 40 characters.',
  'Berkas tidak dapat dibaca.': 'The file could not be read.',
  'Berkas gambar wajib dikirim.': 'An image file is required.',
  'Ukuran gambar maksimal 5 MB.': 'Image size must be at most 5 MB.',
  'Format gambar harus JPEG, PNG, atau WebP.':
    'Image format must be JPEG, PNG, or WebP.',
  'Isi berkas tidak sesuai dengan tipe yang dinyatakan.':
    'File contents do not match the declared type.',
  'Teks banner maksimal 120 karakter.':
    'Banner text must be at most 120 characters.',
  'Judul hero maksimal 120 karakter.':
    'Hero title must be at most 120 characters.',
  'Deskripsi hero maksimal 300 karakter.':
    'Hero description must be at most 300 characters.',
  'Pernyataan afiliasi maksimal 500 karakter.':
    'Affiliate disclosure must be at most 500 characters.',
  'App ID maksimal 100 karakter.': 'App ID must be at most 100 characters.',
  'Secret maksimal 200 karakter.': 'Secret must be at most 200 characters.',
  'Password saat ini tidak sesuai.': 'Current password is incorrect.',

  // Makinship v2.0 — Multi-Purpose, E-Commerce, QRIS, Email & Donasi
  'Makinship v{version}': 'Makinship v{version}',
  '© {year} {siteName}. Didukung oleh Makinship.':
    '© {year} {siteName}. Powered by Makinship.',
  'Lihat Situs': 'View Site',
  'Etalase': 'Storefront',
  'Dukung': 'Support',
  'Dukung Sekarang': 'Support Now',
  'Pesanan': 'Orders',
  'Donasi': 'Donations',
  'Digital': 'Digital',
  'Afiliasi': 'Affiliate',
  'Produk Digital': 'Digital Products',
  'Link Afiliasi': 'Affiliate Link',
  'Rekomendasi Afiliasi': 'Affiliate Picks',
  'Semua tipe': 'All types',
  'Tipe': 'Type',
  'Tipe Produk': 'Product Type',
  'Performa': 'Performance',
  '{count} terjual': '{count} sold',
  'Produk digital · Beli langsung': 'Digital product · Direct checkout',
  'Beli sekarang': 'Buy now',
  'Beli Langsung': 'Direct Checkout',
  'Katalog Produk': 'Product Catalog',
  'Karya digital & pilihan terbaik untuk Anda':
    'Digital goods & curated picks for you',
  'Temukan produk digital eksklusif dan rekomendasi kurasi pilihan kami.':
    'Discover exclusive digital products and hand-picked recommendations.',
  'Suka dengan karya atau rekomendasi di {name}?':
    'Enjoying the work and picks at {name}?',
  'Kirim dukungan atau traktir kopi langsung via QRIS tanpa perlu daftar akun.':
    'Send a tip or buy a coffee directly via QRIS with no account needed.',
  'Pengiriman': 'Delivery',
  'Otomatis via Email': 'Automatic via Email',
  'Berkas': 'File',
  'Terjual': 'Sold',
  'Deskripsi Produk': 'Product Description',
  'Tanpa perlu daftar akun. Bayar cepat via QRIS dan file langsung dikirim ke email Anda.':
    'No account required. Pay quickly via QRIS and your file is delivered straight to your email.',
  'Pembayaran QRIS belum dikonfigurasi oleh pemilik situs.':
    'QRIS payment has not been configured by the site owner yet.',
  'Nama Lengkap': 'Full Name',
  'Nama Anda': 'Your Name',
  'Alamat Email': 'Email Address',
  'Tautan unduhan produk digital akan dikirim ke email ini.':
    'Your digital product download link will be sent to this email.',
  'WhatsApp / Catatan': 'WhatsApp / Note',
  'opsional': 'optional',
  'Harga produk': 'Product price',
  'Metode pembayaran': 'Payment method',
  'Menyiapkan QRIS…': 'Generating QRIS…',
  'Bayar Sekarang · {price}': 'Pay Now · {price}',
  'Dinamis': 'Dynamic',
  'Batas bayar': 'Pay within',
  'Menunggu pembayaran': 'Awaiting payment',
  'Menunggu verifikasi': 'Awaiting verification',
  'Lunas': 'Paid',
  'Kedaluwarsa': 'Expired',
  'Dibatalkan': 'Cancelled',
  'Pindai dengan DANA, GoPay, OVO, ShopeePay, atau Mobile Banking':
    'Scan with DANA, GoPay, OVO, ShopeePay, or Mobile Banking',
  'Simpan Gambar QRIS': 'Save QRIS Image',
  'Nomor Referensi': 'Reference Code',
  'Subtotal': 'Subtotal',
  'Kode unik': 'Unique code',
  'Total Bayar': 'Total Payable',
  'Salin': 'Copy',
  'Saya Sudah Membayar': 'I Have Paid',
  'Konfirmasi pembayaran diterima.': 'Payment claim received.',
  'Halaman ini otomatis memperbarui status begitu pembayaran diverifikasi.':
    'This page updates automatically as soon as your payment is verified.',
  'Bukti transfer sudah diunggah.': 'Payment proof uploaded.',
  'Opsional: unggah bukti transfer agar verifikasi lebih cepat.':
    'Optional: upload transfer receipt for faster verification.',
  'Unggah Bukti': 'Upload Proof',
  'Ganti Bukti': 'Replace Proof',
  'Pembayaran Berhasil!': 'Payment Confirmed!',
  'Detail akses produk juga telah dikirim ke {email}.':
    'Access details have also been sent to {email}.',
  'Unduh Produk Digital': 'Download Digital Product',
  'Unduh Sekarang': 'Download Now',
  'Kuota unduhan: {used} / {max} kali':
    'Downloads used: {used} / {max}',
  'Tautan Akses Produk': 'Product Access Link',
  'Catatan & Info Akses': 'Notes & Access Info',
  'Total dibayar': 'Total paid',
  'Waktu pembayaran telah habis': 'Payment window expired',
  'Pesanan dibatalkan': 'Order cancelled',
  'Pesan Ulang': 'Order Again',
  'Kembali ke etalase': 'Back to storefront',
  'Traktir {name} {unit}': 'Buy {name} a {unit}',
  'Kirim Dukungan untuk {name}': 'Support {name}',
  'Atau masukkan nominal lain': 'Or enter another amount',
  'Minimal {min}': 'Minimum {min}',
  'Kirim sebagai Anonim': 'Send anonymously',
  'Anonim': 'Anonymous',
  'Pesan Dukungan': 'Support Message',
  'Dukung {amount} via QRIS': 'Support {amount} via QRIS',
  'Pendukung Teratas': 'Top Supporters',
  'Bulan Ini': 'This Month',
  'Jadilah pendukung pertama!': 'Be the first supporter!',
  'Dukungan Terbaru': 'Recent Support',
  'Belum ada dukungan yang tampil.': 'No support messages yet.',
  'Terima Kasih Banyak!': 'Thank You So Much!',
  'Lihat Halaman Dukungan': 'View Support Page',
  'Kirim Dukungan Baru': 'Send New Support',
  'Umum & Modul': 'General & Modules',
  'Pembayaran QRIS': 'QRIS Payment',
  'Email & Notifikasi': 'Email & Notifications',
  'Kreator & Donasi': 'Creator & Donations',
  'Keamanan': 'Security',
  'Pesanan Produk Digital': 'Digital Product Orders',
  'Donasi & Dukungan': 'Donations & Support',
  'Ekspor CSV': 'Export CSV',
  'Konfirmasi Lunas & Kirim Email': 'Confirm Paid & Send Email',
  'Konfirmasi Lunas': 'Confirm Paid',
  'Kirim Ulang Email': 'Resend Email',
  'Reset Unduhan': 'Reset Downloads',
  'Batalkan': 'Cancel',
  'Lihat Bukti Bayar': 'View Proof',
  'Tutup': 'Close',
  'Penjualan Digital (30h)': 'Digital Sales (30d)',
  'Donasi Masuk (30h)': 'Donations (30d)',
  'Total Produk': 'Total Products',
  'Klik Afiliasi (30h)': 'Affiliate Clicks (30d)',
  'Produk Terpopuler': 'Top Products',

  // Tambahan terjemahan lengkap UI publik, QRIS, E-Commerce, Donasi & Admin
  'Tautan rekomendasi': 'Recommended link',
  'Lihat produk': 'View product',
  'Bukti Pembayaran': 'Payment Proof',
  'Gagal mengirim konfirmasi pembayaran.': 'Failed to submit payment confirmation.',
  'Gagal mengunggah bukti pembayaran.': 'Failed to upload payment proof.',
  'Mengirim…': 'Sending…',
  'Navigasi utama': 'Main navigation',
  'QRIS PEMBAYARAN DINAMIS': 'DYNAMIC QRIS PAYMENT',
  'TOTAL BAYAR': 'TOTAL PAYABLE',
  'QRIS (DANA / Semua Bank)': 'QRIS (DANA / All Banks & E-Wallets)',
  'Kopi': 'Coffee',

  // Halaman Donasi Publik & Status Donasi
  'Gagal memuat halaman dukungan.': 'Failed to load support page.',
  'Nominal dukungan harus antara {min} sampai {max}.':
    'Support amount must be between {min} and {max}.',
  'Masukkan nama Anda atau centang kirim sebagai anonim.':
    'Enter your name or check send anonymously.',
  'Gagal membuat transaksi dukungan.': 'Failed to create support transaction.',
  'Halaman dukungan gagal dimuat.': 'Failed to load support page.',
  'Halaman dukungan tidak aktif': 'Support page is inactive',
  'Pemilik situs belum mengaktifkan modul donasi.':
    'The site owner has not enabled the donation module yet.',
  'Pembayaran QRIS belum dikonfigurasi oleh kreator.':
    'QRIS payment has not been configured by the creator yet.',
  'Nama atau @handle Anda': 'Your name or @handle',
  'Email': 'Email',
  'opsional, untuk tanda terima': 'optional, for receipt',
  'Tulis pesan semangat atau catatan singkat…':
    'Write an encouraging message or short note…',
  'Periode leaderboard': 'Leaderboard period',
  'Tautan donasi tidak valid.': 'Invalid donation link.',
  'Data donasi tidak ditemukan.': 'Donation record not found.',
  'Data dukungan tidak ditemukan': 'Support record not found',
  'Kembali ke halaman dukungan': 'Back to support page',
  'Dukungan': 'Support',
  'Dari {name} · {amount}': 'From {name} · {amount}',
  'Dukungan Anda sebesar {amount} telah terkonfirmasi dan tampil di halaman dukungan.':
    'Your support of {amount} has been confirmed and is now shown on the support page.',
  'Transaksi dibatalkan': 'Transaction cancelled',

  // Halaman Home, Detail Produk & Status Pesanan
  'Filter tipe produk': 'Filter product type',
  'Tautan pesanan tidak valid.': 'Invalid order link.',
  'Pesanan tidak ditemukan.': 'Order not found.',
  'Pesanan tidak ditemukan': 'Order not found',
  'Silakan buat pesanan baru jika Anda masih ingin membeli produk ini.':
    'Please create a new order if you still want to purchase this product.',
  'Produk digital tidak ditemukan.': 'Digital product not found.',
  'Nama lengkap minimal 2 karakter.': 'Full name must be at least 2 characters.',
  'Masukkan alamat email yang valid untuk pengiriman file.':
    'Enter a valid email address for file delivery.',
  'Gagal membuat pesanan. Silakan coba lagi.':
    'Failed to create order. Please try again.',
  'Produk tidak ditemukan': 'Product not found',
  'Nomor WA atau catatan tambahan': 'WhatsApp number or extra note',
  'Scan QRIS dari DANA, GoPay, OVO, atau Mobile Banking':
    'Scan QRIS with DANA, GoPay, OVO, or Mobile Banking',
  'Akses produk langsung dikirim ke email Anda':
    'Product access is delivered straight to your email',
  'Checkout instan tanpa perlu membuat akun':
    'Instant checkout with no account required',

  // Admin Dashboard
  '{count} pesanan lunas': '{count} paid orders',
  'Total {all} ({count}x)': 'Total {all} ({count}x)',
  '{digital} digital · {aff} afiliasi': '{digital} digital · {aff} affiliate',
  '{count} klik 7 hari terakhir': '{count} clicks in last 7 days',
  'Ringkasan performa toko digital, afiliasi, dan donasi Anda.':
    'Overview of your digital store, affiliate catalog, and donations.',
  'Ada transaksi menunggu pembayaran / verifikasi:':
    'Transactions awaiting payment or verification:',
  '{count} Pesanan': '{count} Orders',
  '{count} Donasi': '{count} Donations',
  'Tambahkan produk digital atau afiliasi untuk mulai.':
    'Add digital or affiliate products to get started.',

  // Admin Donasi & Milestone
  'Gagal memuat donasi.': 'Failed to load donations.',
  'Konfirmasi donasi {code} sebesar {amount}?':
    'Confirm donation {code} for {amount}?',
  'Batalkan transaksi donasi ini?': 'Cancel this donation transaction?',
  'Terkumpul {raised} · {pending} menunggu konfirmasi':
    'Raised {raised} · {pending} pending verification',
  'Daftar Donasi': 'Donations List',
  'Target / Milestone': 'Goals / Milestones',
  'Belum ada dukungan masuk.': 'No support received yet.',
  'Menunggu bayar': 'Awaiting payment',
  'Donasi {amount} (kode {code})': 'Donation {amount} (code {code})',
  'Tulis balasan terima kasih dari kreator…':
    'Write a thank-you reply from the creator…',
  'Simpan Balasan': 'Save Reply',
  'Sembunyikan dari Feed': 'Hide from Feed',
  'Tampilkan di Feed': 'Show in Feed',
  'Buat Target / Milestone Baru': 'Create New Goal / Milestone',
  'Judul Target': 'Goal Title',
  'Contoh: Biaya Server 1 Tahun': 'Example: 1 Year Server Hosting',
  'Nominal Target': 'Target Amount',
  'Saldo Awal (opsional)': 'Starting Amount (optional)',
  'Jadikan target aktif di halaman donasi':
    'Set as active goal on donation page',
  'Simpan Target': 'Save Goal',
  'Belum ada target milestone.': 'No milestone goals yet.',
  'Aktif': 'Active',
  'Nonaktifkan': 'Deactivate',
  'Aktifkan': 'Activate',

  // Admin Pesanan
  'Gagal memuat pesanan.': 'Failed to load orders.',
  'Konfirmasi pembayaran pesanan {code} sebesar {amount}? File digital akan otomatis dikirim ke {email}.':
    'Confirm payment for order {code} of {amount}? The digital file will automatically be sent to {email}.',
  'Pesanan ditandai lunas, namun email gagal terkirim: {err}':
    'Order marked as paid, but email delivery failed: {err}',
  'Pesanan dikonfirmasi lunas dan email pengiriman telah dikirim.':
    'Order confirmed as paid and delivery email sent.',
  'Gagal konfirmasi pesanan.': 'Failed to confirm order.',
  'Email produk berhasil dikirim ulang.':
    'Product delivery email resent successfully.',
  'Gagal mengirim ulang email.': 'Failed to resend email.',
  'Kuota & masa berlaku unduhan telah diperbarui.':
    'Download quota and expiry have been reset.',
  'Gagal mereset unduhan.': 'Failed to reset downloads.',
  'Batalkan pesanan {code}?': 'Cancel order {code}?',
  'Gagal membatalkan pesanan.': 'Failed to cancel order.',
  '{total} pesanan · {pending} menunggu pembayaran/verifikasi':
    '{total} orders · {pending} awaiting payment/verification',
  'Cari kode pesanan, nama, email, atau produk…':
    'Search order code, name, email, or product…',
  'Belum ada pesanan.': 'No orders yet.',
  'Pesanan produk digital dari pengunjung akan muncul di sini.':
    'Digital product orders from visitors will appear here.',
  'Dibuat': 'Created',
  'Unduhan': 'Downloads',
  'Harga {price} (kode {code})': 'Price {price} (code {code})',

  // Admin Produk & Form Produk
  'Gagal mengunggah berkas digital.': 'Failed to upload digital file.',
  'Harga produk tidak valid.': 'Invalid product price.',
  'Jual sendiri, bayar QRIS & kirim via email':
    'Sell directly, pay via QRIS & deliver by email',
  'Tanpa transaksi, keluar ke Shopee / link lain':
    'No checkout, links out to Shopee or another URL',
  'Link Produk (Shopee atau URL lain)': 'Product Link (Shopee or other URL)',
  'Ambil Shopee': 'Fetch Shopee',
  'Link Afiliasi Tujuan': 'Affiliate Destination Link',
  'Label Platform': 'Platform Label',
  'Nama Produk': 'Product Name',
  'Slug URL': 'URL Slug',
  'opsional, otomatis dari nama': 'optional, generated from name',
  'Harga Coret': 'Compare-at Price',
  'Teks Terjual': 'Sold Text',
  'Jelaskan isi produk, format berkas, dan manfaatnya. Mendukung **tebal**, ## judul, dan - daftar.':
    'Describe what is included, file format, and benefits. Supports **bold**, ## headings, and - lists.',
  'Tipe Pengiriman Produk Digital': 'Digital Product Delivery Type',
  'Unggah File (Disimpan Privat di R2)': 'Upload File (Stored Privately in R2)',
  'Tautan Eksternal (Google Drive / Notion / Figma)':
    'External Link (Google Drive / Notion / Figma)',
  'Teks / Kode Lisensi / Instruksi': 'Text / License Key / Instructions',
  'Gabungan (File + Tautan / Catatan)': 'Combined (File + Link / Notes)',
  'Berkas Produk Digital (Maks 90 MB)': 'Digital Product File (Max 90 MB)',
  'Mengunggah berkas…': 'Uploading file…',
  'Ganti Berkas': 'Replace File',
  'Pilih & Unggah Berkas': 'Choose & Upload File',
  'Batas Unduhan per Pesanan': 'Download Limit per Order',
  'Masa Berlaku Link (Hari)': 'Link Expiry (Days)',
  'Tautan Eksternal Produk': 'External Product Link',
  'Catatan / Kode Lisensi / Panduan Akses':
    'Notes / License Key / Access Guide',
  'Teks ini akan dikirim ke email pembeli setelah pembayaran dikonfirmasi.':
    'This text will be emailed to the buyer after payment is confirmed.',
  'Gambar Produk': 'Product Image',
  'Unggah Gambar': 'Upload Image',
  'Tandai sebagai Pilihan Teratas (TOP)': 'Mark as Top Pick (TOP)',
  'Simpan Produk': 'Save Product',
  'Hapus produk "{title}"? Gambar dan data terkait ikut dihapus. Tindakan ini tidak bisa dibatalkan.':
    'Delete "{title}"? Its image and related data will also be deleted. This cannot be undone.',
  'Filter tipe': 'Filter type',
  'Tambahkan produk digital sendiri atau produk afiliasi pertama Anda.':
    'Add your own digital product or your first affiliate pick.',

  // Admin Pengaturan (Semua Tab)
  'Gagal memuat pengaturan.': 'Failed to load settings.',
  'QRIS berhasil dibaca dari gambar. Klik "Simpan Pengaturan QRIS" untuk memvalidasi & mengaktifkan.':
    'QRIS read from image. Click "Save QRIS Settings" to validate and activate.',
  'Gagal membaca gambar QRIS.': 'Failed to read QRIS image.',
  'Gagal menguji QRIS.': 'Failed to generate test QRIS.',
  'Masukkan email tujuan untuk tes pengiriman.':
    'Enter a recipient email address to send a test.',
  'Email uji coba berhasil dikirim ke {email}.':
    'Test email sent successfully to {email}.',
  'Gagal mengirim email tes.': 'Failed to send test email.',
  'Pesan tes Telegram berhasil dikirim.': 'Telegram test message sent.',
  'Gagal mengirim pesan tes Telegram.': 'Failed to send Telegram test message.',
  'Gagal mengunggah avatar.': 'Failed to upload avatar.',
  'Shopee API': 'Shopee API',
  'Atur modul aktif, pembayaran QRIS DANA, pengiriman email, dan profil kreator Anda.':
    'Configure active modules, DANA QRIS payments, email delivery, and your creator profile.',
  'Kategori pengaturan': 'Settings sections',
  'Modul Aktif (Multi-Purpose)': 'Active Modules (Multi-Purpose)',
  'Aktifkan satu, dua, atau ketiga modul sesuai kebutuhan situs Anda.':
    'Enable any combination of the three modules to fit your site.',
  'Toko Produk Digital': 'Digital Product Store',
  'Jual produk digital sendiri dengan QRIS dinamis dan pengiriman via email.':
    'Sell your own digital products with dynamic QRIS and email delivery.',
  'Katalog Link Afiliasi': 'Affiliate Link Catalog',
  'Kurasi produk afiliasi Shopee atau platform lain tanpa transaksi.':
    'Curate Shopee or external affiliate products with no checkout.',
  'Sistem Donasi / Dukungan': 'Donation / Support System',
  'Terima dukungan dana & pesan ala Buy Me a Coffee / Saweria via QRIS.':
    'Accept Buy Me a Coffee / Saweria-style tips and messages via QRIS.',
  'Tampilan Halaman Utama (/)': 'Homepage Mode (/)',
  'Etalase Gabungan (Digital + Afiliasi)':
    'Combined Storefront (Digital + Affiliate)',
  'Fokus Toko Produk Digital': 'Digital Store Only',
  'Fokus Katalog Afiliasi': 'Affiliate Catalog Only',
  'Langsung Halaman Donasi': 'Direct to Donation Page',
  'Teks banner atas': 'Top banner text',
  'Produk per muatan': 'Products per load',
  'Simpan Pengaturan Umum': 'Save General Settings',
  'Pengaturan pembayaran QRIS disimpan.': 'QRIS payment settings saved.',
  'QRIS Statis DANA → Dinamis': 'Static DANA QRIS → Dynamic',
  'Unggah gambar QRIS statis dari aplikasi DANA Bisnis/Merchant. Sistem otomatis mengubahnya menjadi QRIS dinamis sesuai nominal & nomor pesanan.':
    'Upload your static QRIS image from DANA Business/Merchant. Makinship automatically converts it into a dynamic QRIS matching each order amount.',
  'Unggah Gambar QRIS Statis': 'Upload Static QRIS Image',
  'QRIS statis telah dihapus.': 'Static QRIS has been removed.',
  'Hapus QRIS Tersimpan': 'Remove Saved QRIS',
  'Atau tempel teks payload QRIS mentah (000201…)':
    'Or paste raw QRIS payload text (000201…)',
  'QRIS sudah tersimpan. Kosongkan jika tidak ingin mengganti.':
    'QRIS is already saved. Leave blank to keep the current one.',
  'Mode Konversi QRIS': 'QRIS Conversion Mode',
  'QRIS Dinamis (010212 + Nominal otomatis, Tag 62 utuh) — Standar':
    'Dynamic QRIS (010212 + Auto amount, Tag 62 intact) — Standard',
  'QRIS Statis Bernominal (010211 + Nominal otomatis) — Alternatif bila 010212 ditolak':
    'Static with Amount (010211 + Auto amount) — Fallback if 010212 is rejected',
  'QRIS Statis Asli (tanpa ubah payload, pembeli input nominal manual)':
    'Original Static QRIS (unmodified payload, buyer enters amount manually)',
  'Jika saat klik Bayar transaksi tertolak oleh DANA/bank, pastikan opsi Tag 62 di bawah MATI, lalu uji Mode "QRIS Statis Bernominal" atau "QRIS Statis Asli" dengan tombol tes di bawah.':
    'If payment is rejected by DANA/banks when tapping Pay, make sure Tag 62 below is OFF, then test "Static with Amount" or "Original Static QRIS" using the test buttons below.',
  'Mode Kode Unik (1–999)': 'Unique Code Mode (1–999)',
  'Tambahkan ke nominal (disarankan)': 'Add to amount (recommended)',
  'Kurangkan dari nominal': 'Subtract from amount',
  'Nonaktif (nominal pas)': 'Disabled (exact amount)',
  'Batas Waktu Pembayaran (Menit)': 'Payment Expiry (Minutes)',
  'Sisipkan Nomor Pesanan pada Tag 62 QRIS':
    'Embed Order Reference in QRIS Tag 62',
  'Eksperimental': 'Experimental',
  'Biarkan MATI untuk DANA & mayoritas QRIS statis. Mengubah Tag 62 (Bill Number) sering membuat transaksi ditolak saat klik Bayar karena nomor tagihan tidak terdaftar di server acquirer.':
    'Keep OFF for DANA and most static QRIS. Modifying Tag 62 (Bill Number) often causes payment rejection because the bill number is not registered on the acquirer server.',
  'Opsi Tag 62 sedang aktif. Jika pembayaran QRIS DANA tertolak saat klik Bayar, matikan centang ini lalu simpan.':
    'Tag 62 option is currently ON. If DANA QRIS payments are rejected when tapping Pay, uncheck this and save.',
  'Uji Scan & Bayar QRIS': 'Test QRIS Scan & Pay',
  'Gunakan minimal Rp 1.000 dan bayar dari akun e-wallet/bank yang berbeda (bukan akun DANA pemilik QRIS sendiri).':
    'Use at least Rp 1,000 and pay from a different bank/e-wallet account (not the same DANA account that owns the merchant QRIS).',
  'Nominal tes QRIS': 'QRIS test amount',
  'Tes Dinamis (010212)': 'Test Dynamic (010212)',
  'Tes Statis+Nominal (010211)': 'Test Static+Amount (010211)',
  'Verifikasi Otomatis via Notifikasi HP (Opsional)':
    'Auto-Verify via Phone Notifications (Optional)',
  'Untuk konfirmasi lunas otomatis tanpa klik manual, teruskan notifikasi pembayaran masuk dari aplikasi DANA di HP Android Anda (via MacroDroid / Tasker) ke endpoint berikut:':
    'For automatic payment confirmation without manual approval, forward incoming DANA payment notifications from your Android phone (via MacroDroid / Tasker) to this endpoint:',
  'Webhook Secret (Header Authorization: Bearer …)':
    'Webhook Secret (Header Authorization: Bearer …)',
  'Sudah diatur (isi untuk mengganti)': 'Configured (enter to replace)',
  'Masukkan token rahasia acak': 'Enter a random secret token',
  'Pola Regex Nominal DANA': 'DANA Amount Regex Pattern',
  'Simpan Pengaturan QRIS': 'Save QRIS Settings',
  'Log Notifikasi Webhook Terbaru': 'Recent Webhook Notification Logs',
  'Cocok: {type} #{id}': 'Matched: {type} #{id}',
  'Tidak cocok': 'No match',
  'Pengaturan email & notifikasi disimpan.':
    'Email and notification settings saved.',
  'Pengiriman Email Produk Digital': 'Digital Product Email Delivery',
  'Gunakan HTTP Email API agar pengiriman file produk digital berjalan cepat dan andal di Cloudflare Workers.':
    'Use an HTTP Email API for fast, reliable digital product delivery on Cloudflare Workers.',
  'Provider Email': 'Email Provider',
  'Nonaktif': 'Disabled',
  'Resend (Rekomendasi)': 'Resend (Recommended)',
  'API Key / Bearer Secret': 'API Key / Bearer Secret',
  'Tersimpan (isi untuk mengganti)': 'Saved (enter to replace)',
  'Nama Pengirim': 'Sender Name',
  'Alamat Email Pengirim': 'Sender Email Address',
  'Uji Pengiriman Email': 'Test Email Delivery',
  'Kirim Email Tes': 'Send Test Email',
  'Notifikasi Admin (Pesanan & Donasi Baru)':
    'Admin Notifications (New Orders & Donations)',
  'Email Notifikasi Admin (opsional)': 'Admin Notification Email (optional)',
  'Kirim Tes Telegram': 'Send Telegram Test',
  'Simpan Pengaturan Email': 'Save Email Settings',
  'Pengaturan kreator & donasi disimpan.':
    'Creator and donation settings saved.',
  'Unggah Avatar Kreator': 'Upload Creator Avatar',
  'Nama Kreator': 'Creator Name',
  'Gaya Pilihan Nominal Donasi': 'Donation Amount Style',
  'Tombol Nominal Cepat (ala Saweria)': 'Quick Preset Amounts (Saweria-style)',
  'Satuan Traktir / Kopi (ala Buy Me a Coffee)':
    'Treat / Coffee Units (Buy Me a Coffee-style)',
  'Bio / Ajakan Dukungan': 'Bio / Support Message',
  'Terima kasih sudah mendukung karya open source dan konten saya!':
    'Thank you for supporting my open source work and content!',
  'Emoji': 'Emoji',
  'Nama Satuan': 'Unit Name',
  'Harga per Satuan': 'Price per Unit',
  'Daftar Preset Nominal (pisahkan dengan koma)':
    'Preset Amounts (comma-separated)',
  'Minimal Donasi': 'Minimum Donation',
  'Maksimal Donasi': 'Maximum Donation',
  'Tampilkan Leaderboard Pendukung Teratas': 'Show Top Supporters Leaderboard',
  'Filter Kata Terlarang (pisahkan koma)':
    'Profanity Filter Words (comma-separated)',
  'Tautan Media Sosial': 'Social Links',
  'Tambah Tautan': 'Add Link',
  'Hapus tautan': 'Remove link',
  'Simpan Pengaturan Donasi': 'Save Donation Settings',
  'Tersimpan di server (isi untuk mengganti)':
    'Saved on server (enter to replace)',
  'Kredensial Shopee dihapus.': 'Shopee credentials cleared.',
  'Hapus Kredensial': 'Clear Credentials',
  'Ubah Password Admin': 'Change Admin Password',
  'Password baru (min. 10 karakter)': 'New password (min. 10 characters)',

  // Pesan error API Worker (v2)
  'Sinkronisasi otomatis hanya berlaku untuk produk afiliasi Shopee.':
    'Auto-sync is only available for Shopee affiliate products.',
  'Berkas produk digital wajib dipilih.': 'A digital product file is required.',
  'Berkas tidak boleh kosong.': 'File cannot be empty.',
  'Ukuran berkas maksimal 90 MB. Untuk berkas lebih besar, gunakan tipe pengiriman Tautan Eksternal.':
    'Maximum file size is 90 MB. For larger files, use the External Link delivery type.',
  'Bukti tidak ditemukan.': 'Proof image not found.',
  'ID pesanan tidak valid.': 'Invalid order ID.',
  'Pesanan tidak ditemukan atau sudah lunas.':
    'Order not found or already paid.',
  'Pesanan belum berstatus lunas.': 'Order has not been marked as paid yet.',
  'Donasi tidak ditemukan.': 'Donation not found.',
  'Donasi tidak ditemukan atau sudah lunas.':
    'Donation not found or already paid.',
  'Target tidak ditemukan.': 'Goal milestone not found.',
  'Simpan QRIS statis terlebih dahulu sebelum menguji.':
    'Save your static QRIS first before testing.',
  'Masukkan alamat email tujuan yang valid.':
    'Enter a valid recipient email address.',
  'Halaman donasi sedang tidak aktif.': 'The donation page is currently disabled.',
  'Metode pembayaran QRIS belum diatur oleh pemilik situs.':
    'QRIS payment has not been set up by the site owner yet.',
  'Terlalu banyak permintaan donasi. Silakan coba lagi beberapa menit lagi.':
    'Too many donation requests. Please try again in a few minutes.',
  'Transaksi donasi sudah kedaluwarsa.': 'This donation transaction has expired.',
  'Berkas bukti pembayaran wajib dipilih.': 'Please select a payment proof image.',
  'Toko produk digital sedang tidak aktif.':
    'The digital store is currently disabled.',
  'Terlalu banyak permintaan pesanan. Silakan coba lagi beberapa menit lagi.':
    'Too many order requests. Please try again in a few minutes.',
  'Harga produk tidak valid untuk pembayaran QRIS.':
    'Product price is not valid for QRIS payment.',
  'Pesanan tidak ditemukan atau tautan akses tidak valid.':
    'Order not found or access link is invalid.',
  'Pesanan sudah kedaluwarsa atau dibatalkan.':
    'This order has expired or been cancelled.',
  'Akses unduhan tidak tersedia untuk pesanan ini.':
    'Download access is not available for this order.',
  'Produk ini tidak memiliki berkas unduhan.':
    'This product does not have a downloadable file.',
  'Tautan unduhan belum tersedia. Hubungi admin.':
    'Download link is not available yet. Please contact the admin.',
  'Masa berlaku tautan unduhan sudah habis.': 'This download link has expired.',
  'Batas maksimum unduhan sudah tercapai.':
    'Maximum download limit has been reached.',
  'Batas maksimum unduhan telah tercapai.':
    'Maximum download limit has been reached.',
  'Berkas produk tidak ditemukan di penyimpanan.':
    'Product file was not found in storage.',
  'Tautan unduhan tidak valid.': 'Invalid download link.',
  'Tautan unduhan tidak valid atau sudah dicabut.':
    'Download link is invalid or has been revoked.',
  'Berkas produk tidak ditemukan.': 'Product file not found.',
  'Webhook pembayaran belum diaktifkan.': 'Payment webhook is not enabled.',
  'Token webhook tidak valid.': 'Invalid webhook token.',
  'Payload JSON tidak valid.': 'Invalid JSON payload.',
  'Teks notifikasi kosong.': 'Notification body is empty.',
  'Link produk atau link afiliasi wajib diisi.':
    'Product link or affiliate link is required.',
  'Harga produk digital minimal Rp 100.':
    'Minimum digital product price is Rp 100.',
  'Unggah berkas produk digital terlebih dahulu.':
    'Please upload the digital product file first.',
  'Tautan akses eksternal produk digital wajib diisi.':
    'External access link for the digital product is required.',
  'Catatan atau kode lisensi produk digital wajib diisi.':
    'Notes or license key for the digital product is required.',
  'Isi minimal satu konten pengiriman (berkas, tautan, atau catatan).':
    'Provide at least one delivery item (file, link, or notes).',
  'Payload QRIS tidak valid atau terlalu pendek.':
    'Invalid or too short QRIS payload.',
  'Format QRIS tidak dikenali (harus diawali 000201). Pastikan yang diunggah adalah QRIS Merchant/Bisnis, bukan tautan QR Minta DANA personal.':
    'Unrecognized QRIS format (must start with 000201). Make sure you upload a Merchant/Business QRIS, not a personal DANA Receive link.',
  'Struktur TLV QRIS tidak valid.': 'Invalid QRIS TLV structure.',
  'Checksum CRC-16 QRIS (tag 63) tidak ditemukan.':
    'QRIS CRC-16 checksum (tag 63) not found.',
  'Checksum CRC-16 QRIS tidak cocok. Pastikan payload lengkap dan tidak terpotong.':
    'QRIS CRC-16 checksum mismatch. Ensure the payload is complete and not truncated.',
  'QRIS harus berkode negara Indonesia (ID).':
    'QRIS must have Indonesia country code (ID).',

  // Tambahan UI/UX Admin
  'Navigasi admin': 'Admin navigation',
  'Reset filter': 'Reset filters',
  'Tidak ada produk yang cocok dengan filter saat ini.':
    'No products match the current filters.',
  'Kembali ke Produk': 'Back to Products',
  'Lihat Halaman Produk': 'View Product Page',
  'Kategori berhasil disimpan.': 'Category saved successfully.',
  'Kategori berhasil dihapus.': 'Category deleted successfully.',
  'Mode edit': 'Edit mode',
  'Balasan kreator berhasil disimpan.': 'Creator reply saved successfully.',
  'Gagal menyimpan balasan.': 'Failed to save reply.',

  // Favicon, Banner Donasi, Hero Image & SEO On-Page
  'Pengaturan Awal': 'Initial Setup',
  'Admin': 'Admin',
  'Status Pesanan': 'Order Status',
  'Status Dukungan': 'Support Status',
  'Jelajahi produk pilihan dalam kategori {name} di {siteName}.':
    'Explore curated products in {name} on {siteName}.',
  'Kirim dukungan dan pesan semangat untuk {name}.':
    'Send support and an encouraging message to {name}.',
  'Ukuran favicon maksimal 1 MB.': 'Maximum favicon size is 1 MB.',
  'Format favicon harus PNG, WebP, JPEG, atau ICO.':
    'Favicon format must be PNG, WebP, JPEG, or ICO.',
  'Gagal mengunggah banner.': 'Failed to upload banner.',
  'Gagal mengunggah gambar latar hero.': 'Failed to upload hero background image.',
  'Gagal mengunggah favicon.': 'Failed to upload favicon.',
  'Gambar latar hero': 'Hero background image',
  'Opsional. Mengganti latar belakang hero halaman depan dengan foto (rekomendasi rasio lebar 1200×380 px).':
    'Optional. Replaces the homepage hero gradient with a photo (recommended wide 1200×380 px).',
  'Menggunakan latar gradasi tema bawaan': 'Using default theme gradient background',
  'Ganti Gambar Hero': 'Replace Hero Image',
  'Unggah Gambar Hero': 'Upload Hero Image',
  'Favicon & SEO On-Page': 'Favicon & On-Page SEO',
  'Ganti Favicon': 'Replace Favicon',
  'Unggah Favicon': 'Upload Favicon',
  'Format PNG, WebP, JPEG, atau ICO (maks 1 MB, ideal 64×64 atau 192×192 px). Jika kosong, otomatis memakai inisial nama situs.':
    'PNG, WebP, JPEG, or ICO format (max 1 MB, ideal 64×64 or 192×192 px). If empty, uses your site initial automatically.',
  'Meta Description (SEO)': 'Meta Description (SEO)',
  'Deskripsi singkat situs untuk hasil pencarian Google dan pratinjau tautan.':
    'Short site summary for Google search results and social link previews.',
  'Jika dikosongkan, otomatis menggunakan Deskripsi Hero. Sitemap aktif di /sitemap.xml dan robots di /robots.txt.':
    'If left blank, falls back to the Hero Description. Sitemap is live at /sitemap.xml and robots at /robots.txt.',
  'Banner header halaman donasi': 'Donation page header banner',
  'Opsional. Gambar latar di bagian atas kartu profil kreator (rekomendasi 1200×320 px).':
    'Optional. Background image at the top of the creator profile card (recommended 1200×320 px).',
  'Menggunakan gradasi bawaan': 'Using default gradient',
  'Ganti Banner Donasi': 'Replace Donation Banner',
  'Unggah Banner Donasi': 'Upload Donation Banner',
}

export function normalizeLanguage(value: unknown): Language {
  return value === 'id' ? 'id' : DEFAULT_LANGUAGE
}

export function languageFromHeader(header: string | null | undefined): Language {
  const value = (header ?? '').toLowerCase()
  if (value.startsWith('id') || value.includes('id-id')) return 'id'
  return DEFAULT_LANGUAGE
}

export function translate(
  language: Language,
  source: string,
  vars?: Record<string, string | number>,
): string {
  const template = language === 'id' ? source : (EN[source] ?? source)
  if (!vars) return template
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    vars[key] === undefined ? match : String(vars[key]),
  )
}
