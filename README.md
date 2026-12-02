# LAYAR

Situs streaming video **mobile-first** berkarakter *dark cinematic*. Seluruh konten
berasal dari video milik sendiri yang diunggah lewat panel admin — tanpa embed,
tanpa scraping, dan penonton tidak perlu membuat akun.

Dibangun mengikuti `PRD.md` (spesifikasi lengkap ada di sana).

## Fitur

- Beranda dengan baris **Trending** + grid **Baru Ditambahkan**
- Halaman detail + pemutar video native (`<video>`, `playsInline`)
- **Lanjutkan Menonton** (progres disimpan di `localStorage`, tanpa akun)
- Pencarian judul/sinopsis + filter genre
- Panel admin 1-password: upload MP4, poster, backdrop, genre, Trending
- PWA: manifest, ikon, service worker + halaman offline
- Penghitung tayangan & "Trending" 7 hari dari tabel `video_views`

## Tech Stack

Next.js 16 (App Router) · TypeScript · Tailwind CSS v4 · shadcn/ui (Base UI) ·
lucide-react · better-sqlite3 + Drizzle (skema SQLite, siap dipindah ke D1) ·
aws4fetch (R2) · sonner · zod.

## Menjalankan secara lokal

```bash
npm install
npm run db:seed     # membuat data/layar.db + 8 video contoh (+ sample.mp4)
npm run dev         # http://localhost:3000
```

Panel admin: <http://localhost:3000/admin> — password default `layar-admin`
(ubah lewat `ADMIN_PASSWORD`).

### Environment

Buat `.env.local` (sudah masuk `.gitignore`):

```bash
ADMIN_PASSWORD=ganti-dengan-password-kuat
```

Opsional untuk produksi — jika keempat variabel ini diisi, file disimpan ke
Cloudflare R2 alih-alih disk lokal:

```bash
R2_ACCOUNT_ID=
R2_ACCESS_KEY_ID=
R2_SECRET_ACCESS_KEY=
R2_BUCKET=
```

## Media & penyimpanan

- **Development:** file disimpan di `data/uploads/` (folder `data/` di-ignore git).
- **Produksi:** set variabel `R2_*` di atas; unggahan dan pembacaan otomatis
  memakai R2. URL bucket tidak pernah diekspos — video dilayani lewat
  `/api/stream/[id]` yang mendukung HTTP Range (seek).
- Panduan encode 720p `+faststart`: [`docs/ENCODE.md`](docs/ENCODE.md).

## Skrip

| Perintah | Fungsi |
|---|---|
| `npm run dev` | server pengembangan |
| `npm run build` | build produksi |
| `npm run start` | jalankan hasil build |
| `npm run lint` | ESLint |
| `npm run db:seed` | isi DB dengan genre + 8 video contoh (hanya jika kosong) |

## Struktur singkat

```
src/app/(site)/     beranda, watch, search, genre
src/app/admin/      login, dashboard, upload
src/app/api/        videos, views, stream, media, admin/*
src/components/     poster-card, media-row, video-player, bottom-nav, admin/*
src/db/             schema (Drizzle) + queries (SQLite)
src/lib/            auth, storage, progress, format
data/               SQLite + unggahan lokal (git-ignored)
```

## Catatan

- Tidak ada akun penonton; progres tontonan tersimpan per perangkat.
- Hanya unggah konten yang Anda miliki atau berlisensi.
- Backup database, media, dan ambang biaya: [`docs/OPS.md`](docs/OPS.md).
- Rencana pengembangan lanjutan: [`docs/BACKLOG.md`](docs/BACKLOG.md).
