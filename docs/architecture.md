# Arsitektur Sistem Tapak.

Dokumen ini memetakan arsitektur terkini **Tapak. Real Estate Platform** berdasarkan implementasi aktual pada `frontend/` dan `backend/` serta keputusan pada [ADR 0001](./adr/0001-decoupled-monorepo-postgis.md).

---

## 1. Struktur Decoupled Monorepo

Repositori dikelola sebagai npm workspaces (`"workspaces": ["frontend", "backend"]`) di [package.json](../package.json):

```text
app-tapak/
├── frontend/                   # SPA React 19 + Vite 8 + Tailwind CSS v4 (Port 5173)
│   ├── public/                 # Aset statis, ERD, PDF diagram sistem, uploads properti
│   └── src/
│       ├── App.tsx             # Konfigurasi routing utama (React Router v7)
│       ├── components/         # Komponen UI per domain (admin, agent, explore, home, map, marketplace, owner, tour360, ui)
│       ├── context/            # AuthContext, LanguageContext, SiteSettingsContext
│       ├── hooks/              # Custom hooks (useMarketplaceListings)
│       ├── lib/                # Klien API (api.ts), marketplace-utils.ts, mock data, utilitas, store lokal
│       ├── pages/              # Halaman Public (termasuk MarketplacePage), Auth/Payment, Owner Studio, Super Admin Studio
│       └── types/              # Tipe TypeScript frontend
├── backend/                    # REST API Express 4 + TypeScript + Prisma 6 (Port 5000)
│   ├── prisma/
│   │   └── schema.prisma       # Skema PostgreSQL + PostGIS (6 model, 6 enum)
│   └── src/
│       ├── config/prisma.ts    # Singleton PrismaClient
│       ├── data/               # Fallback mock listings (BACKEND_MOCK_LISTINGS)
│       ├── modules/
│       │   ├── auth/           # Login email/admin, sesi cookie, Google OAuth 2.0
│       │   ├── listings/       # Pencarian spasial PostGIS, detail slug, kategori, create
│       │   └── properties/     # Nearby Amenities (Cache + DB + OSM Overpass API + Fallback)
│       ├── types/              # Tipe domain backend
│       └── server.ts           # Entry point Express, Helmet, CORS, health check
├── docs/                       # Dokumentasi teknis, ADR, panduan agent
├── scripts/                    # Generator presentasi database (Python)
├── docker-compose.yml          # Container PostgreSQL + PostGIS 15-3.3
└── GLOSSARY.md                 # Kosakata baku domain Tapak.
```

---

## 2. Alur Komunikasi & Vite Reverse Proxy

```text
Browser (http://localhost:5173)
   │
   ├── Aset & SPA Route ──────► Vite Dev Server (:5173) [React 19 + React Router v7]
   │
   └── /api/* & /uploads/* ───► Vite Reverse Proxy (frontend/vite.config.ts)
                                        │
                                        ▼
                                Express REST API (:5000) [backend/src/server.ts]
                                   ├── PostgreSQL + PostGIS (:5432) via Prisma ORM
                                   ├── OpenStreetMap Overpass API (Amenity sekitar)
                                   └── Fallback Mock Data (jika DB offline / tabel belum ada)
```

Konfigurasi proxy di `frontend/vite.config.ts` meneruskan prefix `/api` dan `/uploads` ke `http://localhost:5000` dengan `changeOrigin: true`.

---

## 3. Peta Rute Frontend (`frontend/src/App.tsx`)

### Portal Publik (`MainLayout`)
- `/` — `HomePage` (Hero pencarian, kategori unit, billboard `AdBooking`, properti unggulan, artikel)
- `/marketplace` (alias `/properti`) — `MarketplacePage` (Katalog marketplace properti dengan hook `useMarketplaceListings`, filter sidebar kategori/kota/harga/KT/`VerificationTier`, sorting, active filter chips, dan tombol **Explore** yang langsung menuju `/explore?slug=<slug>`)
- `/explore` — `ExplorePage` (Pencarian peta interaktif Leaflet split-view + filter + panel detail; mendukung `?slug=<slug>` dari Marketplace untuk auto-fokus properti di peta)
- `/property/:slug` — `PropertyDetailPage` (Galeri, Tour 360° Three.js, rincian `MaintenanceFee`/`UtilityEstimate`/`Deposit`, legalitas, fasilitas sekitar `Amenity`, kalkulator biaya)
- `/artikel`, `/artikel/:slug` — `ArticlesPage`, `ArticleDetailPage`
- `/agen/:slug` — `AgentPage`
- `/paket-iklan` — `PricingPage`

### Otentikasi & Pembayaran (Standalone)
- `/login` (alias `/masuk`), `/register` (alias `/daftar`), `/reset-password`
- `/pembayaran` — `PaymentPage`
- `/sandbox/bayar` — `SandboxPayPage`

### Owner Studio (`OwnerLayout`)
- `/owner` -> redirect `/owner/dashboard` (`OwnerDashboardPage`)
- `/owner/properti` (alias `/owner/properties`) — `OwnerPropertiesPage`
- `/owner/properti/tambah` (alias `/owner/properti/new`, `/owner/properties/new`) — `OwnerPropertyNewPage`
- `/owner/properti/:id/edit` (alias `/owner/properties/:id/edit`) — `OwnerPropertyEditPage`
- `/owner/iklan` — `OwnerAdBookingPage`
- `/owner/paket-iklan` — `OwnerPackagePricingPage`

### Super Admin Studio (`AdminLayout`)
- `/admin`, `/admin/dashboard` — `AdminDashboardPage`
- `/admin/properti` — `AdminPropertiesPage`
- `/admin/iklan` — `AdminAdsPage`
- `/admin/beranda`, `/admin/branding`, `/admin/paket-iklan`, `/admin/kontak`, `/admin/pengguna`, `/admin/artikel`

---

## 4. Strategi Fallback Mock & Ketahanan Layanan

Proyek menerapkan mekanisme degradasi bertingkat (*graceful fallback*) pada kedua sisi agar aplikasi tetap dapat didemonstrasikan meskipun layanan eksternal/basis data belum tersedia:

1. **Backend Listings (`backend/src/modules/listings/listings.service.ts`)**: Jika kueri Prisma gagal (DB mati atau tabel `public.listings` belum ada), layanan mengembalikan `BACKEND_MOCK_LISTINGS` (5 unit properti) beserta hitungan kategori mock.
2. **Backend Nearby Amenities (`backend/src/modules/properties/properties.service.ts`)**: Urutan resolusi: In-memory cache (1 jam) -> tabel `nearby_amenities` -> OpenStreetMap Overpass API (timeout `1800ms`) -> `generateFallbackAmenities()`.
3. **Frontend API Client (`frontend/src/lib/api.ts`)**: Jika request ke `/api/v1/listings*` gagal atau backend tidak aktif, klien otomatis memakai `MOCK_LISTINGS` lokal.

---

## 5. Daftar Drift Arsitektur & Known Gaps

Temuan audit keamanan, query mismatch, over-fetching list/map, `.gitignore` + indeks Git (`node_modules`/`dist`), isolasi secret `.env`, `AGENTS.md`, dan `.agents/rules/tapak-rules.md` telah diselaraskan dengan [ADR 0001](./adr/0001-decoupled-monorepo-postgis.md). Item yang tersisa untuk iterasi fitur berikutnya:

1. **Cakupan Endpoint Backend (*API Coverage Gap*)**:
   - Backend saat ini mengekspos modul `/health`, `auth` (`login`, `register`, `me`, `logout`, Google OAuth dengan CSRF `state`), `listings` (read slim + detail + create terautentikasi), dan `properties/nearby-amenities` (read + save terotorisasi).
   - Fitur portal **Owner Studio** (edit/delete listing), **Super Admin Studio** (moderasi, manajemen user/artikel/branding), **Payment**, **Subscription**, dan **AdBooking** masih berjalan berbasis state/mock di sisi klien.
2. **Peringatan Linter Frontend (`oxlint`)**:
   - 0 error, namun masih ada peringatan non-blocking terkait aturan React Compiler (`purity`, `refs`, `set-state-in-effect`, `exhaustive-deps`) dan impor tidak terpakai (`no-unused-vars`) pada komponen lama.
