import { notFound } from "next/navigation";
import { connection } from "next/server";
import { WatchScreen } from "@/components/watch/watch-screen";
import { getRelatedVideos, getVideoBySlug } from "@/db/queries";
import { isMediaAvailable } from "@/lib/media";

/**
 * Isi halaman detail dari database. Dijalankan sebagai dynamic hole:
 * kerangka skeleton tampil lebih dulu, isi menyusul saat query selesai.
 */
export async function WatchDetail({ slug }: { slug: string }) {
  await connection();

  const video = await getVideoBySlug(slug);
  if (!video) notFound();

  const related = await getRelatedVideos(slug);
  // Berkas belum diunggah = tombol putar tampil nonaktif, bukan error saat diklik.
  const playable = await isMediaAvailable(video.videoKey);

  return <WatchScreen video={video} related={related} playable={playable} />;
}
