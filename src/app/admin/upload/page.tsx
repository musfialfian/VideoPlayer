import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/auth";
import { getGenres } from "@/db/queries";
import { UploadForm } from "@/components/admin/upload-form";

export const dynamic = "force-dynamic";

export default async function AdminUploadPage() {
  if (!(await isAdmin())) redirect("/admin/login");
  const genres = await getGenres();
  return <UploadForm genres={genres} />;
}
