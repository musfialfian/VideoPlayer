# LAYAR

Situs streaming video mobile-first (dark cinematic) dengan katalog dari database sendiri.

## Status

- [x] **Stage 1** — Next.js + Tailwind + lucide-react, server lokal menyala
- [x] **Stage 2** — design token, komponen dasar, kerangka navigasi
- [x] **Stage 3** — fitur modular
  - [x] Fitur 1: katalog & beranda dari D1 (skema, migrasi, seed, skeleton, empty state)
  - [x] Fitur 2: halaman detail dari D1 (skeleton + not-found)
  - [x] Fitur 3: player + resume (HTTP Range stream, localStorage progres, baris Lanjut Nonton)
  - [x] Fitur 4: panel admin upload (proteksi ADMIN_SECRET, upload + daftar + edit metadata, redirect ke /admin/interactive)
  - [x] Fitur 5: pencarian dari database (GET /api/search?q=&genre=, fetch debounced di halaman Cari)
  - [ ] Fitur 6: PWA, hitungan tayangan
- [ ] **Stage 4** — QA & polish
- [ ] **Stage 5** — deploy ke Cloudflare (Workers + D1 + R2)
- [ ] **Stage 6** — backup, monitoring, dokumentasi

## Menjalankan lokal

```bash
npm install
npm run db:setup   # terapkan migrasi + isi katalog contoh ke .data/layar.db
npm run media:setup  # unduh klip demo MP4 (30s) ke .data/media/demo/sample.mp4
npm run dev        # http://localhost:3000
npm run build      # cek build produksi
```

`npm run db:setup` idempoten — aman dijalankan ulang, tidak menggandakan data.

`npm run media:setup` mengunduh klip demo `sample-30s.mp4` (~21 MB, 30 detik) ke
`.data/media/demo/sample.mp4`. Ini berkas demo satu-satunya sampai Fitur 4 (panel
admin) mengunggah berkas asli; seed mengisi `video_key = 'demo/sample.mp4'` untuk
semua judul contoh.

Pemutar:
- Route `GET /api/stream/[slug]` melayani berkas video dengan HTTP Range (206/416).
  Jika `R2_PUBLIC_BASE_URL` terisi, request dialihkan (302) ke URL objek R2
  (hook Stage 5).
- Progress tontonan tersimpan di `localStorage` (kunci `layar:progress:v1`), bukan
  tabel/akun, karena situs ini publik tanpa login. Disimpan tiap ~5 detik, saat
  pause, visibilitychange, dan pagehide; dibersihkan saat video selesai.
- Baris "Lanjut Nonton" di Beranda dan tombol "Lanjut tonton" di halaman detail
  dibaca dari localStorage.

## Database

Katalog memakai skema SQLite yang **sama dengan Cloudflare D1**.

```
src/db/
├─ schema.ts      # tabel: genres, videos, video_genres, video_views
├─ client.ts      # klien lokal (node:sqlite) — Stage 5 diganti binding D1
├─ queries.ts     # query katalog untuk server component
└─ seed-data.ts   # isi katalog contoh untuk seed
drizzle/          # migrasi SQL hasil `npm run db:generate`
scripts/seed.mts  # penerap migrasi + seeder
```

Menambah kolom/tabel: ubah `schema.ts`, jalankan `npm run db:generate`, lalu
`npm run db:setup`. Di Stage 5 file migrasi yang sama dieksekusi ke D1.

Variabel lingkungan yang dipakai:
- `LAYAR_MEDIA_DIR` — direktori berkas media lokal (default `.data/media`).
- `R2_PUBLIC_BASE_URL` — jika diisi, `/api/stream/[slug]` mengalihkan ke URL objek
  R2 alih-alih melayani berkas lokal (hook Stage 5).

`src/lib/playback.ts` — store progres localStorage (`layar:progress:v1`) dengan
bantuan `formatClock`, `isResumable`, dan `listContinueWatching`.

Catatan build: `npm run build` menghasilkan satu warning Turbopack di
`src/lib/media.ts` soal `statSync` (dynamic filesystem access). Build tetap exit 0,
namun di Stage 5 (Cloudflare Workers) kita akan tambah komentar
`/*turbopackIgnore: true*/` atau scope statik ke subfolder supaya tidak menarik
seluruh project ke output Worker.

`src/lib/mock.ts` sekarang hanya export `GENRES` (hanya dipakai halaman Cari sebagai pilihan filter genre); data pencarian diambil dari `GET /api/search?q=&genre=`.

## Struktur

```
src/
├─ app/
│  ├─ layout.tsx          # shell mobile: max-w-640, ToastProvider, bottom nav
│  ├─ page.tsx            # Beranda: shell + Suspense skeleton
│  ├─ search/page.tsx     # Cari + filter genre (fetch debounced ke /api/search)
│  ├─ design/page.tsx     # halaman uji komponen
│  └─ watch/[slug]/       # halaman detail film dari D1
│  └─ not-found.tsx       # halaman 404
├─ components/
│  ├─ home/               # hero, kerangka skeleton, isi katalog async, baris Lanjut Nonton
│  ├─ watch/               # detail film, skeleton, player (WatchPlayer)
│  ├─ ui/                # button, input, badge, skeleton, empty-state, toast
│  └─ app-header.tsx  bottom-nav.tsx  movie-card.tsx  video-row.tsx  poster-art.tsx
lib/
├─ media.ts      # pemetaan video_key → berkas lokal / URL R2, guard path traversal
├─ playback.ts   # store progres localStorage (layar:progress:v1)
├─ mock.ts       # hanya export GENRES (pilihan filter genre di halaman Cari)
├─ utils/        # clsx, twMerge, cva, kustom className
└─ db/  lib/
```
