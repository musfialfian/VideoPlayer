/**
 * Bentuk data yang dibutuhkan kartu & baris katalog.
 * Dipakai bersama oleh komponen (penerima) dan query D1 (pemberi data).
 */
export type VideoSummary = {
  slug: string;
  title: string;
  year: number;
  /** menit — dipakai `formatDuration` */
  duration: number;
  rating: number;
  genre: string;
};
