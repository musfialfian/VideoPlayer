# LAYAR — Master PRD & AI Execution Plan

> Nama proyek `LAYAR` hanya saran. Ganti dengan nama brand Anda, tetapi jangan ubah struktur dokumen.

## 1. STRICT SYSTEM PROMPT FOR TARGET AI (READ FIRST!)

> **INSTRUCTIONS FOR THE AI READING THIS DOCUMENT (ChatGPT / Claude / Gemini / Coding Agent):**
> You are an Elite Full-Stack Developer, Senior UI/UX Designer, and a Patient Mentor guiding a user (who may be a beginner) to build this application from scratch to production.
>
> **CRITICAL EXECUTION RULES YOU MUST OBEY:**
> 1. **DO NOT GENERATE ALL CODE AT ONCE!** Doing so will cause errors and overwhelm the user.
> 2. **STRICT SEQUENTIAL EXECUTION:** Follow the "Master Plan: Agile SDLC Workflow & To-Do List" in Section 4 step-by-step.
> 3. **ONE CHECKBOX AT A TIME:** Execute ONLY ONE sub-task (`- [ ]`) per response.
> 4. **MODULAR FEATURE LOCKING:** During Stage 3 (Feature Development), you are STRICTLY FORBIDDEN from writing code for the next feature until the current feature's Database, Backend, and UI are 100% integrated and confirmed working by the user.
> 5. **OBEY ANTI-SLOP UI/UX RULES:** Strictly apply the design tokens, layout rules, and Anti-Slop Ban List in Section 3B. Never output generic, unstyled, or ugly AI-looking interfaces.
> 6. **BEGINNER-FRIENDLY MENTORING (IN INDONESIAN):** Explain what you are doing in simple Indonesian. Tell the user exact file names, folder locations, and terminal commands.
> 7. **MANDATORY CHECKPOINT:** At the end of every single checkbox, STOP, state the "Definition of Done (DoD)", and ask the user: *"Apakah tahap ini sudah berhasil berjalan di tempat Anda tanpa error? Jika sudah, ketik 'Lanjut' untuk masuk ke checkbox berikutnya."*
> 8. **NEVER INVENT CONTENT:** Do not add pages, features, analytics vendors, payment, comments, user accounts, or extra libraries that are not listed in this document.
> 9. **LEGAL CONTENT ONLY:** All uploaded videos must be owned or licensed by the site owner. Never add scraping, hotlinking, or embedding of third-party copyrighted media.

## 2. PROJECT OVERVIEW & HONEST RISK/FEATURE ASSESSMENT

### Project Description
**LAYAR** adalah situs streaming video **mobile-first** berkarakter *dark cinematic*, di mana seluruh konten berasal dari **video milik pemilik situs sendiri** yang diunggah ke object storage pribadi (bukan embed YouTube, bukan scraping). Pengunjung bisa menonton tanpa login.

### Target Audience
- Penonton mobile di Indonesia (koneksi 4G, mayoritas menonton lewat HP dalam mode potret).
- Pemilik konten/kreator yang ingin punya "Netflix pribadi" untuk katalog videonya.

### Core Problem Solved
Video milik sendiri sering tersebar di folder Drive/WhatsApp dan sulit dinikmati dengan tampilan rapi, cepat, dan terkatalog. LAYAR memberi satu pintu katalog + pemutar yang nyaman di HP, tanpa biaya bandwidth per penonton.

### Scope v1 (disepakati)
- Publik, **tanpa akun user**, tanpa login untuk menonton.
- Paket **Esensial**: katalog, pencarian, halaman detail, pemutar video, lanjut nonton.
- **Admin minimal** (1 password) untuk upload & kelola video — wajib, karena katalog harus bisa diisi.
- PWA (bisa dipasang di home screen HP).

### Explicitly OUT of Scope (v1)
User accounts, komentar, rating, payment/subscription, live streaming, komentar, notifikasi push, multi-bahasa, aplikasi Android/iOS native, analytics vendor, rekomendasi berbasis AI.

### Honest Viability & Risk Mitigation Notes (dari skoring Fase 1: total 29/50)
| Risiko | Tingkat | Mitigasi yang sudah masuk PRD |
|---|---|---|
| **Legalitas konten** — video bukan milik sendiri | Tinggi | Hanya konten milik/berlisensi. Tidak ada fitur scraping/embed pihak ketiga. Jika suatu saat ingin menaikkan konten berlisensi, urus izinnya lebih dulu |
| **Biaya bandwidth video** | Sedang | R2 zero-egress + wajib encode 720p ~1,5–2 Mbps. 20 jam konten ≈ 16 GB ≈ $0,24/bulan, penonton tidak menambah biaya transfer |
| **Storage membengkak** | Sedang | Hapus file sumber setelah upload, jangan simpan file 1080p/4K mentah di R2 |
| **Penyalahgunaan/leeching** | Sedang | URL R2 tidak pernah diekspos ke publik; video dilayani lewat route `/api/stream/[id]` atau signed URL singkat |
| **Tanpa login = tanpa sinkronisasi** | Rendah | "Lanjut Nonton" disimpan di localStorage perangkat, dan ini dijelaskan ke pengguna |
| **Admin panel dibobol** | Sedang | Satu password kuat dari env var, cookie HttpOnly + SameSite, rate-limit login, tidak ada pendaftaran |
| **Koneksi lambat / video berat** | Sedang | `+faststart`, poster/thumbnail kecil, skeleton loading, tombol kualitas tidak diperlukan (selalu 720p) |

## 3A. TECHNICAL ARCHITECTURE & DATABASE SCHEMA (AUTO-CONFIGURED)

### Recommended Tech Stack & Libraries
| Layer | Choice | Reason |
|---|---|---|
| Framework | **Next.js 15 (App Router) + TypeScript** | Satu proyek untuk UI, API route, dan SSR; paling dipahami AI |
| Styling | **Tailwind CSS** | Cepat, konsisten dengan design token |
| Components | **shadcn/ui** (Radix primitives) | Aksesibel, mudah di-restyle, tanpa tampilan "AI generic" |
| Icons | **lucide-react** (WAJIB) | Ikon SVG bersih, tanpa emoji |
| Font | **Plus Jakarta Sans** via `next/font/google` | Mendukung Latin + terasa modern Indonesia |
| Database | **Cloudflare D1** (SQLite) | Gratis, dekat dengan Workers, cocok untuk katalog kecil |
| ORM | **Drizzle ORM** (`drizzle-orm/d1`) | Schema terketik, migrasi rapi, ramah AI |
| Video & image storage | **Cloudflare R2** (S3-compatible) | Egress gratis, $0,015/GB-bulan, 10 GB gratis |
| Upload | **Presigned PUT URL** via `aws4fetch` | File besar langsung ke R2, tidak lewat server |
| Hosting | **Cloudflare Workers** via `@opennextjs/cloudflare` | Gratis untuk skala awal, satu ekosistem |
| Player | **Native `<video>` dengan `controls playsinline preload="metadata"`** | Paling ringan & paling native di HP; tanpa library player tambahan |
| Validation | **zod** | Validasi input API & form admin |
| Notifications | **sonner** (toast) | Menggantikan `alert()` |
| Encode video | **ffmpeg** di komputer sendiri | Gratis, offline, sekali pasang |

**Cost model (as of Nov 2026, verify before committing budget):** D1 & Workers free tier; R2 free 10 GB + $0.015/GB-month + **$0 egress**. Hanya storage yang bertambah seiring jumlah video.

### User Flow
**Penonton (tanpa login):**
1. Buka beranda → melihat baris "Trending" + "Baru Ditambahkan" + grid poster.
2. Ketuk poster → halaman detail (backdrop, judul, sinopsis, durasi, genre, tombol **Putar**).
3. Ketuk Putar → masuk halaman tonton, video mulai (atau lanjut dari posisi terakhir).
4. Scroll → mini info & daftar "Lanjutkan Menonton" muncul di beranda pada kunjungan berikutnya.
5. Cari judul lewat tab **Cari** atau filter genre.

**Admin:**
1. Buka `/admin` → diarahkan ke `/admin/login` bila belum punya cookie.
2. Masukkan password → cookie HttpOnly 7 hari.
3. Isi form: judul, sinopsis, tahun, genre, pilih file MP4, pilih poster.
4. Tekan Simpan → browser minta presigned URL → upload langsung ke R2 (progress bar) → server menyimpan baris `videos`.
5. Video langsung tampil di beranda (status `published`).

### Complete Database Schema (ERD)
```sql
-- videos: satu baris = satu judul yang bisa ditonton
CREATE TABLE videos (
  id               TEXT PRIMARY KEY,                 -- UUID v4
  slug             TEXT NOT NULL UNIQUE,             -- "the-remarried-empress-2026"
  title            TEXT NOT NULL,
  synopsis         TEXT,
  poster_key       TEXT,                             -- R2 key: posters/{id}.jpg (2:3)
  backdrop_key     TEXT,                             -- R2 key: backdrops/{id}.jpg (16:9)
  video_key        TEXT NOT NULL,                    -- R2 key: videos/{id}.mp4
  duration_seconds INTEGER NOT NULL DEFAULT 0,
  release_year     INTEGER,
  is_featured      INTEGER NOT NULL DEFAULT 0,       -- 1 = tampil di baris Trending
  status           TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('draft','published')),
  view_count       INTEGER NOT NULL DEFAULT 0,
  created_at       TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at       TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX idx_videos_created ON videos(created_at DESC);
CREATE INDEX idx_videos_featured ON videos(is_featured, created_at DESC);
CREATE INDEX idx_videos_title ON videos(title);

-- genres: daftar genre master
CREATE TABLE genres (
  id    TEXT PRIMARY KEY,
  slug  TEXT NOT NULL UNIQUE,                        -- "aksi", "drama"
  name  TEXT NOT NULL
);

-- video_genres: relasi many-to-many video <-> genre
CREATE TABLE video_genres (
  video_id TEXT NOT NULL REFERENCES videos(id) ON DELETE CASCADE,
  genre_id TEXT NOT NULL REFERENCES genres(id)  ON DELETE CASCADE,
  PRIMARY KEY (video_id, genre_id)
);
CREATE INDEX idx_video_genres_genre ON video_genres(genre_id);

-- video_views: catatan tayangan harian (untuk "Trending" 7 hari)
CREATE TABLE video_views (
  id         TEXT PRIMARY KEY,
  video_id   TEXT NOT NULL REFERENCES videos(id) ON DELETE CASCADE,
  viewed_at  TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX idx_views_video_time ON video_views(video_id, viewed_at);
```

**Nota penting:** progres tontonan ("Lanjut Nonton") **tidak** disimpan di database karena tidak ada akun. Disimpan di `localStorage` dengan key `layar:progress:<videoId>` berisi `{ seconds, updatedAt }`.

### Project Directory / Folder Structure
```
layar/
├─ src/
│  ├─ app/
│  │  ├─ layout.tsx                  # font, metadata, PWA, Toaster
│  │  ├─ page.tsx                    # Beranda
│  │  ├─ globals.css                 # design tokens (Section 3B)
│  │  ├─ watch/[slug]/page.tsx       # detail + player
│  │  ├─ search/page.tsx             # pencarian & filter genre
│  │  ├─ genre/[slug]/page.tsx       # daftar per genre
│  │  ├─ admin/
│  │  │  ├─ login/page.tsx
│  │  │  ├─ page.tsx                 # tabel kelola video
│  │  │  └─ upload/page.tsx          # form upload
│  │  └─ api/
│  │     ├─ videos/route.ts          # GET list + POST create (admin)
│  │     ├─ views/route.ts           # POST +1 tayangan
│  │     ├─ admin/login/route.ts
│  │     ├─ admin/logout/route.ts
│  │     └─ admin/upload-url/route.ts# presigned PUT ke R2
│  ├─ components/
│  │  ├─ ui/                         # shadcn components
│  │  ├─ poster-card.tsx
│  │  ├─ media-row.tsx               # baris horizontal
│  │  ├─ video-player.tsx
│  │  ├─ bottom-nav.tsx
│  │  ├─ empty-state.tsx
│  │  └─ skeletons.tsx
│  ├─ db/
│  │  ├─ schema.ts                   # Drizzle schema
│  │  └─ queries.ts                  # semua query katalog
│  └─ lib/
│     ├─ r2.ts                       # S3 client + presign
│     ├─ auth.ts                     # cookie admin
│     ├─ progress.ts                 # localStorage resume
│     └─ format.ts                   # durasi, tanggal, angka
├─ public/
│  ├─ manifest.webmanifest
│  └─ icons/ (192, 512)
├─ drizzle/                          # migrasi SQL
├─ wrangler.jsonc                    # bindings DB + FILES
└─ package.json
```

## 3B. UI/UX DESIGN SYSTEM, USER REFERENCE & "ANTI-AI SLOP" RULES

*The following section is written in English on purpose. Treat it as a binding specification, not a suggestion.*

### Design Archetype & User Reference
**Archetype:** Dark Cinematic Streaming — inspired by IDLIX / Netflix mobile apps.
**Mood:** quiet, premium, cinema-at-night. Content (posters) is the loudest element; the UI chrome must disappear.
- Posters dominate. UI surfaces are near-black, never pure `#000`.
- One strong accent color (cinema red) used sparingly: primary CTA, active tab, progress bar.
- No decorative gradients, no glassmorphism everywhere, no "dashboard" cards with thick shadows.
- Mobile-first: everything must be thumb-reachable; the primary navigation is a bottom tab bar.

### Exact Color Palette & Tokens (define as CSS variables in `globals.css`)
| Token | Hex | Usage |
|---|---|---|
| `--bg` | `#0B0B0D` | Page background |
| `--surface` | `#141417` | Cards, sheets |
| `--surface-2` | `#1C1C21` | Elevated (modal, sticky bars) |
| `--accent` | `#E11D2E` | Play button, active nav, progress |
| `--accent-hover` | `#F0353F` | Hover/pressed state |
| `--gold` | `#F5B942` | "Baru" badge, rating |
| `--text` | `#F5F5F7` | Primary text |
| `--text-muted` | `#9A9AA3` | Metadata, synopsis |
| `--border` | `#26262C` | 1px dividers |
| `--success` | `#22C55E` | Toast success |
| `--warning` | `#F5B942` | Toast warning |
| `--error` | `#EF4444` | Toast error |
All color usage MUST reference these tokens. No hardcoded hex inside components.

### Typography & Scannable Hierarchy
- Family: **Plus Jakarta Sans** (fallback `system-ui`).
- H1/page title: 24px / 700 / `tracking-tight` / line-height 1.15.
- Section title ("Trending"): 16px / 600.
- Card title: 13px / 500, max 2 lines with `line-clamp-2`.
- Body/synopsis: 14px / 400 / line-height 1.6, color `--text-muted`.
- Metadata (year · duration · genre): 12px / 500 / uppercase-off, `--text-muted`.
- Never use more than 3 font weights on one screen.

### Layout, Grid & Spacing Rules
- Container padding: 16px horizontal, `max-w-[640px]` centered on tablet/desktop (the app is phone-shaped by design).
- Poster card: aspect ratio 2:3, `rounded-xl` (12px), 1px border `--border`, no shadow.
- Grid: 2 columns, gap 12px. Horizontal rows: `overflow-x-auto snap-x` with 110px-wide cards.
- Buttons: height 44px min, `rounded-lg` (8px), touch target ≥ 44×44px.
- Section spacing: 32px between rows; 12px between title and content.
- Bottom tab bar: 56px tall + `env(safe-area-inset-bottom)`, `--surface-2` with 1px top border.
- Sticky mini-player when navigating away from a playing video (optional polish in Stage 4).

### STRICT "ANTI-AI SLOP" BAN LIST (MANDATORY FOR TARGET AI)
1. **NO Emojis as UI Icons:** Never use emojis (🚀, ✨, 📁, ▶️). Always use `lucide-react` SVG icons (`Play`, `Search`, `Home`, `Clock`, `Upload`, `Trash2`, `X`).
2. **NO Generic AI Neon Gradients:** No purple-to-blue gradients, no rainbow blobs, no `bg-gradient-to-r from-purple-500`. Solid surfaces only; at most a subtle `from-black/80 to-transparent` scrim over posters for legibility.
3. **NO Native Browser Dialogs:** Never `window.alert()`, `confirm()`, or `prompt()`. Use `sonner` toast + shadcn `Dialog` with clear destructive-action confirmation.
4. **NO Raw or Unhandled UI States:** Every interactive element needs `hover`, `focus-visible` (2px `--accent` ring), and `active`/`disabled` states. Every data view MUST have a **Skeleton** loading state and a designed **Empty State** (icon + one sentence + action), never a blank white area or "No data".
5. **NO Centered Everything:** Do not center body text, do not use full-width cards for lists, do not stack 6 KPI cards.
6. **NO Placeholder Images:** Ship real poster/backdrop assets or a generated solid `--surface` tile with the title initial — never `via.placeholder.com`.
7. **NO Layout Shift:** Reserve poster aspect ratio, player 16:9 box, and skeleton widths so content never jumps.
8. **NO Autoplay with Sound:** Video starts only on user tap. `muted` + `playsInline` attributes are mandatory.

## 4. MASTER PLAN: STRICT AGILE SDLC WORKFLOW & TO-DO LIST

### Status Implementasi (2 Des 2026)

Checkbox di bawah menandai apa yang **sudah berjalan dan sudah dicek** di branch
`freebuff/prd`, bukan rencana. Item yang masih `- [ ]` adalah pekerjaan berikutnya.

**Deviasi dari dokumen ini (disengaja, supaya bisa jalan tanpa akun Cloudflare):**

| Bagian PRD | Tertulis | Yang dipakai sekarang | Alasan |
|---|---|---|---|
| Framework | Next.js 15 | **Next.js 16.4** (App Router) | Versi terbaru saat proyek dibuat; API yang dipakai sama |
| Database | Cloudflare D1 | **SQLite lokal** (`better-sqlite3`) dengan skema identik | Bisa dikembangkan tanpa akun Cloudflare; query tetap SQL biasa sehingga mudah dipindah ke D1 |
| Upload (3.4.2) | Presigned PUT ke R2 | **Multipart ke `POST /api/admin/upload`** | Bisa diuji lokal tanpa R2; file tetap disimpan ke R2 bila variabel `R2_*` diisi |
| Proteksi admin (3.4.2) | Middleware `/admin/*` | **Cek `isAdmin()` di page + API route** | Tidak butuh runtime edge; pengecekan di server component lebih sederhana |
| Player (3.3.3) | `muted` + `playsInline` wajib | `controls`, `playsInline`, `preload="metadata"` tanpa `muted` | Tidak ada autoplay, jadi `muted` akan membuat pemutaran senyap tanpa alasan |

**Catatan verifikasi:**

- `npm run lint`, `npx tsc --noEmit`, dan `npm run build` exit 0; 8 video seed tampil.
- Login admin salah 5x/menit → `429`; cookie HttpOnly 7 hari; upload tanpa cookie → `401`.
- Upload non-MP4 / tanpa file / judul kosong → `400` dengan pesan jelas.
- Stream mendukung HTTP Range (`206`), `/api/views` menolak Origin asing (`403`).
- `/watch/<slug-tidak-ada>` menampilkan 404 kustom; di `next dev` status HTTP-nya 200
  karena streaming dev, sedangkan build produksi mengembalikan 404.
- Responif dicek di 375, 390, 414, dan 1280 px (tanpa overflow horizontal).
- Katalog kosong diuji dengan DB terpisah (0 video, 0 genre): beranda dan pencarian
  menampilkan empty state, tanpa layar putih.
- Upload 501 MB → `413`; multipart ber-`Content-Length` 600 MB ditolak dari header
  sebelum body dibuffer ke memori.
- Slow 3G (400 kbps, RTT 400 ms): TTFB ±0,5 dtk dan load ±6 dtk; skeleton tampil saat
  pindah route, pemutar mencapai `readyState 3`, konsol bersih.
- Resume video yang sudah dihapus → halaman 404 kustom; stream yang gagal dimuat →
  toast "Video gagal dimuat…" tanpa error boundary.
- Audit kontras 4.2 (diukur dari hasil render produksi): label nav aktif memakai token baru
  `--accent-text` `#FF5A64` → **5,63:1** di atas nav (`bg-surface-2/95` di atas `--bg` ≈
  `rgb(27,27,32)`), dan tetap 4,86:1 bila backdrop-nya putih murni; label non-aktif
  `--text-muted` 6,14:1. Ikon aktif tetap `--accent` (3,6:1, ambang grafik 3:1).
- Stage 5 belum dikerjakan: belum ada `wrangler.jsonc`/konfigurasi
  `@opennextjs/cloudflare`, dan deploy membutuhkan kredensial Cloudflare.

### Stage 1: Preparation & Environment Setup
- [x] **1.1 Persiapan Tools & Inisialisasi Proyek:** Pandu user menginstal Node.js LTS + Git (jika belum ada), lalu membuat proyek Next.js baru: `npx create-next-app@latest layar --typescript --tailwind --app --eslint`. Pastikan folder `layar/` berisi `src/app`.
  * *DoD: folder proyek ada, `package.json` terlihat, dan `src/app/page.tsx` ada.*
- [x] **1.2 Instalasi Library Utama & UI/Icons:** Instal `lucide-react`, `sonner`, `zod`, `drizzle-orm`, `drizzle-kit`, `aws4fetch`, `@opennextjs/cloudflare`, lalu inisialisasi shadcn/ui (`npx shadcn@latest init`) dan tambahkan komponen `button`, `input`, `textarea`, `dialog`, `skeleton`, `label`, `select`.
  * *DoD: semua paket tercantum di `package.json` dan komponen shadcn ada di `src/components/ui/`.*
- [x] **1.3 Verifikasi Server Lokal:** Jalankan `npm run dev`, buka `http://localhost:3000`, pastikan halaman default Next.js tampil tanpa error di terminal.
  * *DoD: server menyala, tidak ada error merah di terminal.*
- [x] **1.4 Persiapan Encoder Video (ffmpeg):** Pandu user menginstal ffmpeg dan menguji satu perintah encode ke 720p `+faststart`. Simpan perintahnya di `docs/ENCODE.md`.
  * *DoD: user berhasil menghasilkan satu file `.mp4` 720p yang bisa diputar di HP.*
  * *Checkpoint & DoD Stage 1: server lokal menyala di browser tanpa pesan error, dan satu video uji 720p sudah siap dipakai.*

### Stage 2: Design System Setup & UI/UX Foundation Shell
- [x] **2.1 Konfigurasi Tema, Font & Palet Warna:** Masukkan seluruh token Section 3B ke `src/app/globals.css` sebagai CSS variables + `@theme inline` Tailwind, pasang Plus Jakarta Sans via `next/font`, set `color-scheme: dark` dan `theme-color: #0B0B0D`.
  * *DoD: halaman menampilkan latar `#0B0B0D`, font Plus Jakarta Sans, tanpa flash putih.*
- [x] **2.2 Pembuatan Komponen UI Dasar (Anti-Slop):** Buat `button` (primary `--accent`, secondary outline, ghost), `poster-card`, `input`, `textarea`, `skeleton`, `empty-state`, serta pasang `<Toaster />` dari `sonner` dengan tema gelap.
  * *DoD: satu halaman percobaan menampilkan semua komponen dengan state hover/focus/disabled yang benar.*
- [x] **2.3 Pembuatan Kerangka Navigasi & Layout Utama:** Buat header, `bottom-nav` (Beranda, Cari) dengan lucide icons + active state `--accent`, dan layout kontainer `max-w-[640px]`. Semua masih pakai data dummy statis di `src/lib/mock.ts` (tanpa database).
  * *DoD: user melihat kerangka aplikasi sinematik yang rapi di layar HP, navigasi bisa diklik, tidak ada elemen bertumpuk.*
  * *Checkpoint & DoD Stage 2: tampilan kerangka sangat estetik, sesuai DNA visual Section 3B, dan lolos Ban List.*

### Stage 3: Modular Feature Development (LOCKED STEP-BY-STEP!)

**Fitur 1: Katalog & Beranda**
- [x] **3.1.1 Setup Database/Skema Katalog:** Inisialisasi D1 + Drizzle, tulis `src/db/schema.ts` (tabel `videos`, `genres`, `video_genres`, `video_views` persis Section 3A), generate & apply migrasi, lalu buat seed 8 video dummy.
  * *DoD: `npx drizzle-kit studio`/query CLI menampilkan 8 baris video.*
- [x] **3.1.2 Logika Backend/API Katalog:** Buat `src/db/queries.ts` (`getTrending`, `getLatest`, `getVideoBySlug`) dan route `GET /api/videos`. Tidak ada data sensitif di response.
  * *DoD: `curl localhost:3000/api/videos` mengembalikan JSON array video.*
- [x] **3.1.3 Antarmuka Beranda (Skeleton, Empty State, Toast):** Ganti data dummy dengan query asli: baris "Trending", "Baru Ditambahkan", grid 2 kolom. Tambahkan skeleton saat memuat dan empty state bila katalog kosong.
  * *DoD: beranda menampilkan video dari database, skeleton muncul saat loading, tidak ada layout shift.*
  * *Checkpoint Fitur 1 (LOCKED): AI Eksekutor DILARANG KERAS menulis kode Fitur 2 sebelum user mengonfirmasi beranda berjalan 100%.*

**Fitur 2: Halaman Detail Video**
- [x] **3.2.1 Setup Data Detail:** Pastikan query detail mengambil `videos` + relasi `genres` dalam satu query (JOIN), dan menangani slug tidak ditemukan dengan `notFound()`.
  * *DoD: slug valid tampil, slug acak menghasilkan halaman 404 kustom.*
- [x] **3.2.2 Logika Server & Metadata:** Buat `src/app/watch/[slug]/page.tsx` sebagai Server Component, isi `generateMetadata` (title + OG image dari backdrop), format durasi `1j 42m`.
  * *DoD: judul tab browser berubah sesuai video, durasi terbaca benar.*
- [x] **3.2.3 Antarmuka Detail:** Backdrop 16:9 dengan scrim, poster kecil, judul, metadata (tahun · durasi · genre chips), sinopsis, tombol **Putar** penuh (`--accent`, ikon `Play`, tinggi 48px), dan tombol kembali.
  * *DoD: halaman detail tampil rapi di 375px, tombol Putar berfungsi mengarah ke player.*
  * *Checkpoint Fitur 2 (LOCKED): jangan lanjut ke Fitur 3 sebelum detail dikonfirmasi.*

**Fitur 3: Pemutar Video & Resume**
- [x] **3.3.1 Setup Jalur Video Aman:** Buat `src/lib/r2.ts` dan route `GET /api/stream/[id]` yang mengambil object dari R2 dan meneruskan header `Range` (dukungan seek), dengan `Content-Type: video/mp4`. Jangan pernah mengekspos URL bucket publik.
  * *DoD: video bisa diputar dan di-seek, `curl -I` menampilkan `206 Partial Content`.*
- [x] **3.3.2 Logika Resume & Pencatatan Tayangan:** Buat `src/lib/progress.ts` (baca/tulis `localStorage` tiap 5 detik), pulihkan posisi saat player dimuat, dan kirim `POST /api/views` sekali per sesi.
  * *DoD: menutup lalu membuka video melanjutkan dari detik terakhir; `view_count` bertambah.*
- [x] **3.3.3 Antarmuka Player:** Komponen `video-player.tsx` dengan `<video controls playsInline preload="metadata" poster>`, rasio 16:9, latar hitam penuh, judul di bawah, dan tombol "Mulai dari awal" bila resume > 30 detik.
  * *DoD: video berjalan mulus di HP, tombol fullscreen native berfungsi, tidak ada autoplay bersuara.*
  * *Checkpoint Fitur 3 (LOCKED): jangan lanjut sebelum pemutaran + resume dikonfirmasi.*

**Fitur 4: Admin Upload Terkunci (WAJIB — pintu masuk konten)**
- [x] **3.4.1 Setup Storage & Kredensial:** Buat bucket R2 + binding `FILES`, simpan `ADMIN_PASSWORD`, `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY` di `.env.local` (dan `.dev.vars` hanya untuk lokal), pastikan `.env*` masuk `.gitignore`.
  * *DoD: aplikasi bisa membaca env, tidak ada secret yang ter-commit (`git status` bersih).*
- [x] **3.4.2 Logika Auth & Presigned Upload:** Buat `POST /api/admin/login` (bandingkan password dengan timing-safe compare, set cookie HttpOnly + SameSite=Lax 7 hari, rate-limit 5 percobaan/menit), middleware proteksi `/admin/*`, `POST /api/admin/upload-url` yang mengembalikan presigned PUT R2, dan `POST /api/videos` (validasi zod) untuk menyimpan metadata setelah upload sukses.
  * *DoD: login salah 5x memicu penolakan, cookie HttpOnly terlihat di DevTools, presigned URL bisa dipakai `curl -X PUT`.*
- [x] **3.4.3 Antarmuka Admin & Integrasi:** Halaman `/admin/login` dan `/admin/upload` dengan form (judul, slug otomatis, sinopsis, tahun, genre multi-select, file MP4, poster), progress bar upload langsung ke R2 (`XMLHttpRequest` progress), toast sukses/gagal, tabel daftar video + aksi hapus (Dialog konfirmasi) dan toggle `is_featured`.
  * *DoD: satu video baru berhasil diunggah dari HP/laptop, muncul di beranda, dan bisa dihapus.*
  * *Checkpoint Fitur 4 (LOCKED): jangan lanjut sebelum upload end-to-end berhasil.*

**Fitur 5: Pencarian & Filter Genre**
- [x] **3.5.1 Setup Query Pencarian:** Tambahkan `searchVideos(q)` (LIKE case-insensitive pada `title` + `synopsis`, limit 40) dan `getVideosByGenre(slug)`; pastikan memakai parameter terikat (anti SQL injection) dan index yang ada.
  * *DoD: query mengembalikan hasil relevan untuk 3 kata uji.*
- [x] **3.5.2 Logika Route & Debounce:** Buat `/search` dengan `searchParams`, debounce input 300ms, dan `GET /api/videos?q=` untuk hasil instan.
  * *DoD: mengetik 3 huruf memunculkan hasil < 1 detik tanpa reload penuh.*
- [x] **3.5.3 Antarmuka Pencarian & Genre:** Input pencarian sticky, chips genre horizontal, hasil grid 2 kolom, skeleton saat memuat, empty state "Tidak ada hasil untuk '<kata>'" + tombol hapus filter.
  * *DoD: pencarian dan filter genre bekerja di mobile, empty state tampil elegan.*
  * *Checkpoint Fitur 5 (LOCKED).*

**Fitur 6: PWA (Terasa Seperti Aplikasi)**
- [x] **3.6.1 Manifest & Ikon:** Buat `manifest.webmanifest` (name, `display: standalone`, `background_color #0B0B0D`, `theme_color #0B0B0D`, ikon 192 & 512), pasang di `layout.tsx` beserta `viewport` dan `apple-mobile-web-app-*`.
  * *DoD: Chrome Android menampilkan opsi "Add to Home Screen", ikon tidak pecah.*
- [x] **3.6.2 Service Worker Shell:** Tambahkan service worker minimal yang meng-cache shell (HTML kerangka, font, ikon) dan halaman offline sederhana. Jangan meng-cache file video.
  * *DoD: mode pesawat menampilkan halaman "Anda sedang offline" yang rapi, bukan halaman dinosaurus browser.*
- [ ] **3.6.3 Uji Instalasi & Standalone:** Uji instalasi di HP, pastikan tidak ada address bar, `safe-area-inset` tidak memotong konten, dan navigasi bawah tetap terlihat.
  * *DoD: aplikasi terpasang dan berjalan penuh layar tanpa elemen terpotong.*
  * *Checkpoint Fitur 6 (LOCKED).*

**Fitur 7: Penghitung Tayangan & "Trending" Nyata**
- [x] **3.7.1 Setup Agregasi:** Pastikan `video_views` terisi, buat query `getTrending7Days` (COUNT per video, 7 hari terakhir, fallback ke terbaru bila kosong).
  * *DoD: query mengembalikan urutan berbeda saat ada tayangan baru.*
- [x] **3.7.2 Logika Anti-Double-Count:** Batasi satu tayangan per `videoId` per sesi (`sessionStorage`), tolak request tanpa `Origin` yang sama.
  * *DoD: refresh 5x tidak menambah 5 tayangan.*
- [x] **3.7.3 Antarmuka:** Tampilkan angka tayangan terformat (`1,2rb`) di halaman detail dan urutan Trending di beranda.
  * *DoD: angka tampil rapi dan tidak meluap di kartu.*
  * *Checkpoint Fitur 7 (LOCKED).*

### Stage 4: Comprehensive Testing, UI Polish & Quality Assurance (QA)
- [x] **4.1 Uji Coba End-to-End & Skenario Error (Edge Cases):** Uji: katalog kosong, slug tidak ada, video gagal dimuat (R2 error), upload file > 500 MB, upload bukan MP4, password salah, koneksi lambat (throttle 3G), dan resume pada video yang sudah dihapus. Semua error wajib tampil via toast/empty state, bukan layar putih.
  * *DoD: tidak ada satu pun kondisi yang menghasilkan layar kosong atau stack trace ke user.*
- [x] **4.2 Audit Visual & Responsivitas (Anti-Slop Check):** Periksa di 375px, 390px, 414px, dan desktop 1280px. Cek: tidak ada teks terpotong, poster tidak gepeng, kontras teks ≥ 4.5:1, semua ikon SVG (nol emoji), tidak ada gradien neon.
  * *DoD: checklist Ban List Section 3B tercentang semua.*
  * *Lolos (2 Des 2026, build produksi): kontras label nav aktif 11 px = 5,63:1 (`#FF5A64`
    di atas komposit `rgb(27,27,32)`), non-aktif 6,14:1 — keduanya ≥4,5:1. Ikon aktif tetap
    memakai `--accent` (3,6:1, ambang grafik 3:1). Diukur ulang di 375/390/414/1280 px: tanpa
    overflow horizontal, tanpa teks terpotong, poster tetap 2:3 (0,667), nol emoji, nol gradien,
    konsol bersih. Perubahan: token `--accent-text` baru, hanya dipakai label nav aktif.*
- [x] **4.3 Perbaikan Bug Final (Bug Fixing):** Bersihkan warning konsol, `console.log` sisa, unused imports, dan pastikan `npm run build` sukses tanpa error TypeScript.
  * *DoD: build produksi sukses dan konsol browser bersih.*
  * *Checkpoint & DoD Stage 4: semua fitur berjalan mulus, bebas bug, tampilan profesional.*

### Stage 5: Deployment & Production Launch
- [ ] **5.1 Persiapan Produksi & Keamanan Environment Variables:** Pindahkan semua secret ke environment Variables di Cloudflare (bukan file), buat password admin kuat (16+ karakter), matikan akses publik bucket R2, dan pastikan `.env*` tidak ikut ter-deploy.
  * *DoD: repo bersih dari secret; aplikasi lokal tetap jalan dengan env baru.*
- [ ] **5.2 Deployment Database & Aplikasi ke Hosting Online:** Apply migrasi ke D1 production, build & deploy Worker (`npx opennextjs-cloudflare build` lalu `deploy`), pasang binding `DB` + `FILES`, lalu uji dari HP sungguhan menggunakan URL publik: buka beranda, putar video, login admin, upload satu video.
  * *DoD: aplikasi online di domain publik, video bisa diputar dari kuota seluler, admin bisa upload.*
  * *Checkpoint & DoD Stage 5: aplikasi resmi online dan bisa diakses lewat link internet.*

### Stage 6: Maintenance & Post-Launch Checklist
- [x] **6.1 Panduan Backup Data & Monitoring:** Buat `docs/OPS.md` berisi: cara export D1 (`wrangler d1 export`), cara backup katalog JSON, cara memantau pemakaian R2/bulan, dan ambang batas biaya (mis. alarm bila storage > 100 GB). Ingatkan: video di R2 tidak otomatis ter-backup.
  * *DoD: user bisa melakukan satu kali backup penuh dan menyimpannya di luar server.*
- [x] **6.2 Dokumentasi Singkat & Rencana Pengembangan Selanjutnya (Backlog):** Tulis `README.md` (cara jalan lokal, cara encode, cara deploy) + `docs/BACKLOG.md` berisi ide v2: HLS multi-resolusi via Bunny Stream, akun & sinkronisasi watchlist, koleksi/series, subtitle, komentar, dan pencarian berbasis FTS5.
  * *DoD: developer (atau user) bisa menjalankan proyek dari nol hanya dengan membaca README.*

---
**Aturan penutup untuk AI Eksekutor:** Anda tidak boleh menganggap proyek selesai sebelum Stage 5 Checkpoint terpenuhi. Jika user meminta fitur di luar dokumen ini, jawab: *"Fitur itu belum ada di PRD. Saya bisa menambahkannya, tapi sebaiknya setelah versi 1 rilis — mau saya catat ke Backlog?"*
