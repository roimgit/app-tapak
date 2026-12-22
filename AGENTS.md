# Tapak. — Platform Properti Modern (Decoupled Monorepo)

Platform properti berbasis pencarian peta cerdas dengan arsitektur Decoupled Monorepo (React 19 + Vite 8 Frontend dan Express.js + Prisma + PostGIS Backend).

## Arsitektur Repositori

- **Frontend (`frontend/`)**: React 19, Vite 8, Tailwind CSS v4, React Router v7, Lucide React, Leaflet, Three.js (`src/`).
- **Backend (`backend/`)**: Express.js dalam TypeScript (`src/server.ts`), Prisma ORM (`prisma/schema.prisma`), validasi Zod.
- **Basis Data**: PostgreSQL dengan ekstensi `PostGIS` untuk kueri spasial koordinat (`geometry(Point, 4326)`).
- **Aturan Baku Proyek**:
  - Baca `.agents/rules/tapak-rules.md` untuk aturan sistem, PostGIS, dan brand Tapak.
  - Baca `.agents/rules/not-ai-slop.md` untuk panduan desain profesional anti-slop.
  - Baca `.agents/rules/icon.md` untuk panduan ikonografi fungsional.
  - Baca `docs/README.md` untuk indeks lengkap arsitektur, basis data, API, dan panduan lokal.

---

## Agent skills

### Issue tracker

Local markdown files in `.scratch/`. See `docs/agents/issue-tracker.md`.

### Triage labels

Five canonical triage roles (`needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`). See `docs/agents/triage-labels.md`.

### Domain docs

Single-context layout (`GLOSSARY.md` + `docs/adr/`). See `docs/agents/domain.md`.
