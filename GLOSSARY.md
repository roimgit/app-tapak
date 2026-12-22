# Glossary

Kosakata baku domain untuk **Tapak. Real Estate Platform**.
Gunakan istilah-istilah ini secara konsisten di seluruh kode sumber, skema basis data, tiket implementasi, dan dokumentasi.

---

### Entitas Domain Utama (Core Entities)

- **Tapak.**: Nama brand platform properti (wajib sentence case dengan tanda titik di akhir).
- **Listing**: Entitas utama unit properti yang dipasarkan pada platform (mencakup properti apartemen, rumah, ruko, kost, atau vila).
- **VerificationTier**: Tingkat verifikasi properti yang menentukan kredibilitas dan posisi ranking listing:
  - `NONE`: Belum terverifikasi.
  - `BRONZE`: Verifikasi identitas pemilik dasar.
  - `SILVER`: Verifikasi dokumen kepemilikan / PBB.
  - `GOLD`: Verifikasi fisik on-site oleh kurator resmi Tapak.
- **TransactionType**: Jenis transaksi properti:
  - `DISEWAKAN`: Properti dengan skema pembayaran sewa (bulanan/tahunan).
  - `DIJUAL`: Properti untuk jual-beli kepemilikan penuh.
- **CertificateType**: Legalitas sertifikat kepemilikan untuk properti `DIJUAL`:
  - `SHM` (Sertifikat Hak Milik).
  - `SHGB` / `HGB` (Sertifikat Hak Guna Bangunan).
  - `STRATA_TITLE` (Hak milik atas unit rumah susun / apartemen).
  - `GIRIK` (Tanah adat / belum bersertifikat formal BPN).
  - `BELUM_BERSERTIFIKAT`.
- **PriceStatus**: Fleksibilitas harga transaksi jual:
  - `NEGO`: Harga dapat ditawar oleh calon pembeli.
  - `NETT`: Harga pas / tidak dapat ditawar.
- **MaintenanceFee**: Biaya pemeliharaan atau Iuran Pengelolaan Lingkungan (IPL) rutin bulanan.
- **UtilityEstimate**: Estimasi biaya pemakaian utilitas bulanan (listrik PLN, air PAM/sumur, internet).
- **Deposit**: Uang jaminan sewa yang ditahan selama masa sewa dan dikembalikan setelah masa sewa berakhir jika tidak ada kerusakan.
- **SpatialEnvelope**: Mekanisme pencarian spasial PostGIS menggunakan geometri titik (`geometry(Point, 4326)`) yang difilter dengan fungsi `ST_MakeEnvelope` dan `ST_Contains`.
- **Amenity**: Fasilitas umum pendukung di sekitar properti yang diklasifikasikan ke dalam kategori:
  - `TRANSPORT` (MRT, LRT, KRL, Halte Busway).
  - `EDUCATION` (Sekolah, Universitas).
  - `HEALTH` (Rumah Sakit, Klinik, Apotek).
  - `WORSHIP` (Masjid, Gereja, Vihara).
  - `SHOPPING` (Supermarket, Mall, Pasar Tradisional).
- **Subscription**: Layanan langganan berbayar bagi agen atau pemilik properti untuk mendapatkan kuota listing dan fitur analitik.
- **AdBooking**: Pemesanan penempatan iklan / *featured spot* untuk meningkatkan visibilitas listing.
