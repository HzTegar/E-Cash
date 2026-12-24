import type { Metadata, Viewport } from "next";
import { Poppins } from "next/font/google";
import AppNav from "@/components/app-nav";
import InstallPrompt from "@/components/install-prompt";
import PwaRegister from "@/components/pwa-register";
import "./globals.css";

const poppins = Poppins({
  variable: "--font-poppins",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "E-Cash",
  description: "Catatan pemasukan dan pengeluaran harian.",
  applicationName: "E-Cash",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "E-Cash",
  },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any", type: "image/x-icon" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180" }],
    shortcut: "/favicon.ico",
  },
};

export const viewport: Viewport = {
  themeColor: "#0ea5e9",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className={`${poppins.variable} h-full`}>
      <body className="min-h-full bg-app-bg text-ink antialiased">
        <AppNav />
        <div className="mx-auto w-full max-w-2xl px-4 pb-24 pt-6 md:pb-12">{children}</div>
        <InstallPrompt />
        <PwaRegister />
      </body>
    </html>
  );
}
