import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import { BottomNav } from "@/components/bottom-nav";
import { ToastProvider } from "@/components/ui/toast";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "LAYAR — Nonton Film & Serial",
    template: "%s · LAYAR",
  },
  description:
    "Streaming film dan serial pilihan dalam kualitas HD, dioptimalkan untuk layar HP.",
  applicationName: "LAYAR",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#0b0b0d",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id" className={jakarta.variable}>
      <body className="min-h-dvh bg-bg font-sans text-fg">
        <ToastProvider>
          {/* Mobile-first shell: content never exceeds a comfortable reading width. */}
          <div className="mx-auto flex min-h-dvh w-full max-w-[640px] flex-col">
            <main className="flex-1 pb-[calc(5rem+env(safe-area-inset-bottom,0px))]">
              {children}
            </main>
            <BottomNav />
          </div>
        </ToastProvider>
      </body>
    </html>
  );
}
