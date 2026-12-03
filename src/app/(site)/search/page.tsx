import { getGenres } from "@/db/queries";
import { SearchClient } from "@/components/search-client";

export const dynamic = "force-dynamic";

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  const genres = (await getGenres()).filter((g) => g.count > 0);
  return <SearchClient genres={genres} initialQuery={q ?? ""} />;
}
