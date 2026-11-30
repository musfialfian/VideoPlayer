import { redirect } from "next/navigation";

export const metadata = {
  title: "Panel Admin · LAYAR",
  robots: "noindex, nofollow",
};

export default async function AdminPage() {
  const secret = process.env.ADMIN_SECRET;
  if (!secret) {
    return (
      <main className="mx-auto flex min-h-[70dvh] max-w-md flex-col gap-6 p-4 pb-[calc(5rem+env(safe-area-inset-bottom))]">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-fg">Panel Admin</h1>
          <p className="mt-1 text-[13px] leading-relaxed text-muted">
            ADMIN_SECRET belum di-set. Panel admin tidak aktif.
          </p>
        </div>
        <a
          href="/"
          className="inline-flex items-center justify-center gap-2 whitespace-nowrap font-semibold transition-[background-color,border-color,color,transform,opacity] duration-150 select-none active:scale-[0.98] bg-accent text-white shadow-card hover:bg-accent-hover focus-visible:bg-accent-hover h-11 rounded-control px-4 text-sm"
        >
          Kembali ke Beranda
        </a>
      </main>
    );
  }

  redirect("/admin/interactive");
}
