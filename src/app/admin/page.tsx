import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/auth";
import { getAllVideos } from "@/db/queries";
import { AdminDashboard } from "@/components/admin/admin-dashboard";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  if (!(await isAdmin())) redirect("/admin/login");
  const videos = await getAllVideos();
  return <AdminDashboard videos={videos} />;
}
