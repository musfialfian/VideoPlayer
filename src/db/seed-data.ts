/**
 * Katalog contoh yang dipakai untuk mengisi database saat `npm run db:setup`.
 * Ini bukan data runtime: Beranda membaca dari D1 (lihat `src/db/queries.ts`).
 */

export type SeedVideo = {
  slug: string;
  title: string;
  synopsis: string;
  year: number;
  /** menit */
  duration: number;
  genre: string;
  rating: number;
  views: number;
  isFeatured?: boolean;
  /** Kunci objek media; kosong = pakai klip demo lokal (lihat `scripts/seed.mts`). */
  videoKey?: string;
};

export const SEED_GENRES = [
  "Action",
  "Drama",
  "Sci-Fi",
  "Thriller",
  "Anime",
  "Dokumenter",
] as const;

export const SEED_VIDEOS: SeedVideo[] = [
  {
    slug: "senja-di-kota-tua",
    title: "Senja di Kota Tua",
    synopsis:
      "Seorang arsitek muda kembali ke kota kelahirannya untuk merenovasi bioskop tua, dan menemukan surat-surat yang mengubah cara ia memandang masa lalunya.",
    year: 2026,
    duration: 118,
    genre: "Drama",
    rating: 8.4,
    views: 12400,
    isFeatured: true,
    videoKey: "demo/sample.mp4",
  },
  {
    slug: "garis-merah",
    title: "Garis Merah",
    synopsis:
      "Seorang negosiator polisi menghadapi penyanderaan di gedung tertinggi kota, dengan waktu yang terus berkurang.",
    year: 2026,
    duration: 104,
    genre: "Action",
    rating: 7.9,
    views: 9820,
    videoKey: "demo/sample-2.mp4",
  },
  {
    slug: "orbit-terakhir",
    title: "Orbit Terakhir",
    synopsis:
      "Kru stasiun luar angkasa harus memilih antara menyelamatkan data penelitian atau kembali ke bumi sebelum orbitnya runtuh.",
    year: 2025,
    duration: 132,
    genre: "Sci-Fi",
    rating: 8.7,
    views: 15600,
    videoKey: "demo/sample-3.mp4",
  },
  {
    slug: "sebelum-pagi",
    title: "Sebelum Pagi",
    synopsis:
      "Dua orang asing berbagi satu malam panjang di bandara yang tertutup badai, dan berbicara tentang hal-hal yang tak pernah mereka ucapkan.",
    year: 2025,
    duration: 96,
    genre: "Drama",
    rating: 8.1,
    views: 7200,
    videoKey: "demo/sample-4.mp4",
  },
  {
    slug: "rumah-nomor-tujuh",
    title: "Rumah Nomor Tujuh",
    synopsis:
      "Sebuah keluarga pindah ke rumah warisan yang menyimpan rekaman suara dari penghuni sebelumnya.",
    year: 2024,
    duration: 101,
    genre: "Thriller",
    rating: 7.5,
    views: 6400,
    videoKey: "demo/sample.mp4",
  },
  {
    slug: "hujan-di-bulan-juni",
    title: "Hujan di Bulan Juni",
    synopsis:
      "Kisah dua sahabat yang membuka warung kopi kecil, lalu menghadapi pilihan antara bertahan atau merantau.",
    year: 2026,
    duration: 109,
    genre: "Drama",
    rating: 8.0,
    views: 5310,
    videoKey: "demo/sample-2.mp4",
  },
  {
    slug: "kabut-sumatra",
    title: "Kabut Sumatra",
    synopsis:
      "Dokumenter perjalanan menyusuri hutan hujan yang perlahan menghilang, direkam selama tiga tahun.",
    year: 2025,
    duration: 87,
    genre: "Dokumenter",
    rating: 8.9,
    views: 4130,
    videoKey: "demo/sample-3.mp4",
  },
  {
    slug: "pedang-bambu",
    title: "Pedang Bambu",
    synopsis:
      "Seorang pemuda desa mempelajari ilmu pedang kuno untuk melindungi lembahnya dari perampok bayaran.",
    year: 2024,
    duration: 124,
    genre: "Anime",
    rating: 8.2,
    views: 18900,
    videoKey: "demo/sample-4.mp4",
  },
  {
    slug: "stasiun-terakhir",
    title: "Stasiun Terakhir",
    synopsis:
      "Seorang masinis menolak pensiun dan menjalani rute terakhirnya, membawa penumpang yang punya cerita masing-masing.",
    year: 2026,
    duration: 94,
    genre: "Drama",
    rating: 7.7,
    views: 3620,
    videoKey: "demo/sample.mp4",
  },
  {
    slug: "protokol-nol",
    title: "Protokol Nol",
    synopsis:
      "Tim keamanan siber menemukan sebuah protokol lama yang aktif kembali dan mulai mengambil alih jaringan kota.",
    year: 2026,
    duration: 113,
    genre: "Sci-Fi",
    rating: 8.3,
    views: 11250,
    videoKey: "demo/sample-2.mp4",
  },
];
