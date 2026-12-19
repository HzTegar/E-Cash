import type { Metadata } from "next";
import { Poppins } from "next/font/google";
import AppNav from "@/components/app-nav";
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
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className={`${poppins.variable} h-full`}>
      <body className="min-h-full bg-app-bg text-ink antialiased">
        <AppNav />
        <div className="mx-auto w-full max-w-2xl px-4 pb-24 pt-6 md:pb-12">{children}</div>
      </body>
    </html>
  );
}
