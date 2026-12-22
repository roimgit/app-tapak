# ADR 0001: Arsitektur Decoupled Monorepo & Mesin Pencarian Spasial PostGIS

- **Status**: Accepted
- **Tanggal**: 2026-11-17
- **Konteks**: Tapak. Real Estate Platform

## Konteks & Masalah

Tapak. membutuhkan platform pencarian properti modern dengan performa tinggi untuk pencarian peta interaktif berbasis radius koordinat (viewport bounding box), serta antarmuka pengguna yang bersih, responsif, dan bebas dari *AI slop*.

Tantangan utama:
1. Menghindari kelebihan beban query koordinat flat (`lat BETWEEN ... AND ...`) yang tidak dapat memanfaatkan index spasial 2D.
2. Memisahkan logika presentasi klien dan logika bisnis / integritas data tanpa overhead microservices yang berlebihan.
3. Menjamin kecepatan build dan hot-module replacement (HMR) saat pengembangan frontend.

## Keputusan Arsitektur

1. **Struktur Repositori (Decoupled Monorepo)**:
   - `frontend/`: React 19, Vite 8, Tailwind CSS v4, React Router v7, Leaflet.
   - `backend/`: Node.js Express dalam TypeScript murni, Prisma ORM, Helmet, Zod validation.
   - Komunikasi pengembangan dijembatani oleh Vite Reverse Proxy (`/api` mengarah ke `http://localhost:5000`).

2. **Mesin Spasial PostGIS (Database Layer)**:
   - Menggunakan ekstensi PostgreSQL `PostGIS`.
   - Kolom lokasi pada model `Listing` disimpan sebagai `geometry(Point, 4326)`.
   - Seluruh kueri filter peta wajib memanfaatkan fungsi PostGIS `ST_MakeEnvelope` dan `ST_Contains` via `prisma.$queryRaw`.

3. **Design System & Standar Anti-Slop**:
   - Skema warna primer tunggal `#3D77EE` (CTA) dan `#2B55AB` (hover), kanvas `#F3F6FB`, kartu `#FFFFFF`.
   - Tipografi sans-serif (Inter / Poppins).
   - Larangan keras terhadap ikon kilau/magis (*sparkles/magic wand*) untuk tindakan transaksi standar.

## Konsekuensi

- **Positif**:
  - Pencarian spasial jutaan titik koordinat memiliki kompleksitas $O(\log N)$ berkat index R-Tree (GIST) PostGIS.
  - HMR frontend sangat cepat karena decoupled dari server Express.
  - Struktur kode terorganisir rapi dan siap diskalakan.
- **Negatif**:
  - Mengharuskan instance PostgreSQL lokal maupun cloud (misal Supabase / Neon) mengaktifkan ekstensi `postgis`.
  - Kueri spasial memerlukan penulisan raw SQL terukur via `prisma.$queryRaw` untuk operasi bounding box.
