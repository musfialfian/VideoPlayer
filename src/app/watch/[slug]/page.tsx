import { Suspense } from "react";
import type { Metadata } from "next";
import { WatchDetail } from "@/components/watch/watch-detail";
import { WatchSkeleton } from "@/components/watch/watch-skeleton";
import { getPublishedSlugs, getVideoBySlug } from "@/db/queries";

// Halaman ini bergantung pada slug di URL dan isi database, jadi navigasi ke
// sini memang menunggu request dan tidak punya shell statis yang instan.
export const instant = false;

export async function generateStaticParams() {
  const slugs = await getPublishedSlugs();
  return slugs.map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const video = await getVideoBySlug(slug);

  if (!video) {
    return { title: "Film tidak ditemukan" };
  }

  return {
    title: video.title,
    description: video.synopsis.slice(0, 160),
  };
}

export default async function WatchPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  return (
    <Suspense fallback={<WatchSkeleton />}>
      <WatchDetail slug={slug} />
    </Suspense>
  );
}
