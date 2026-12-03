import type { Metadata, Viewport } from "next";
import "./globals.css";
import { AppShell } from "@/components/AppShell";
import { PwaManager } from "@/components/PwaManager";

export const metadata: Metadata = {
  title: "PrimaSpace — Portal Odoo CV Prima Print",
  description:
    "Aplikasi portal karyawan, operasional produksi, analitik KPI & Prima Health terhubung real-time ke Odoo 14 CV Prima Print.",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "PrimaSpace",
  },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
};

export const viewport: Viewport = {
  themeColor: "#0f172a",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className="h-full antialiased">
      <body className="min-h-full bg-slate-50 font-sans text-slate-900">
        <AppShell>{children}</AppShell>
        <PwaManager />
      </body>
    </html>
  );
}
