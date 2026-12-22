# Dokumentasi Proyek Tapak.

Dokumentasi teknis dan panduan pengembangan terbaru untuk **Tapak. Real Estate Platform** (arsitektur *Decoupled Monorepo*: React 19 + Vite 8 Frontend dan Express.js + Prisma + PostGIS Backend).

> **Pembaruan Terakhir**: 17 Desember 2026  
> **Kosakata Baku Domain**: Lihat [GLOSSARY.md](../GLOSSARY.md) di root repositori sebelum menambah entitas, skema, atau dokumentasi baru.

---

## Indeks Dokumentasi

| Dokumen | Deskripsi |
| :--- | :--- |
| [architecture.md](./architecture.md) | Arsitektur monorepo (`frontend/` + `backend/`), alur Vite reverse proxy, peta rute `frontend/src/App.tsx`, strategi fallback mock, serta daftar *drift* dan *known gaps*. |
| [database.md](./database.md) | Skema basis data Prisma (`6 model` & `6 enum`), spesifikasi spasial PostGIS (`SpatialEnvelope`), indeks komposit, dan referensi aset ERD. |
| [api.md](./api.md) | Kontrak lengkap endpoint REST API aktif (`/health`, `/api/v1/auth/*`, `/api/v1/listings/*`, `/api/v1/properties/*`, beserta alias `/api/*`) dan daftar modul yang belum memiliki endpoint backend. |
| [local-development.md](./local-development.md) | Panduan prasyarat, daftar key `.env` (`backend/.env` & `frontend/.env` tanpa nilai rahasia), setup PostGIS & Prisma, menjalankan server lokal, serta perintah verifikasi. |
| [adr/0001-decoupled-monorepo-postgis.md](./adr/0001-decoupled-monorepo-postgis.md) | ADR 0001: Keputusan arsitektur Decoupled Monorepo dan mesin pencarian spasial PostGIS. |
| [agents/domain.md](./agents/domain.md) | Panduan konsumsi dokumentasi domain untuk agent dan deteksi konflik ADR. |
| [agents/issue-tracker.md](./agents/issue-tracker.md) | Konvensi pelacakan fitur & tiket lokal di `.scratch/`. |
| [agents/triage-labels.md](./agents/triage-labels.md) | Daftar label triage kanonikal proyek. |

---

## Ringkasan Stack Aktual

- **Frontend (`frontend/`)**: React 19, Vite 8, Tailwind CSS v4, React Router v7, Leaflet, Three.js (`Tour360`), Lucide React, `oxlint`.
- **Backend (`backend/`)**: Express 4, TypeScript (`tsx`), Prisma ORM 6, Helmet, CORS, Cookie Parser, Zod.
- **Basis Data**: PostgreSQL 15+ dengan ekstensi **PostGIS** (`geometry(Point, 4326)`).

---

## Status Verifikasi Lokal (17 Desember 2026)

| Pemeriksaan | Status | Keterangan |
| :--- | :--- | :--- |
| `npm run typecheck` (Frontend & Backend) | **Lulus (0 error)** | `tsc -b` (`frontend/`) dan `tsc --noEmit` (`backend/`) bersih tanpa error. |
| `npm run lint --workspace=frontend` (`oxlint`) | **Lulus (0 error)** | 62 peringatan (*warnings*) pada 145 berkas. |
| Backend Dev Server (`http://localhost:5000`) | **Aktif** | `GET /health` merespons `healthy` (`database: "connected"`). |
| Frontend Dev Server (`http://localhost:5173`) | **Aktif** | HTTP `200`; proxy `GET /api/v1/listings/categories` meneruskan ke `:5000` dengan HTTP `200`. |
| Sinkronisasi Tabel DB Lokal | **Perlu `db:push`** | Koneksi PostgreSQL aktif, namun tabel `public.listings` belum ada pada database aktif sehingga backend memakai fallback `BACKEND_MOCK_LISTINGS`. |
