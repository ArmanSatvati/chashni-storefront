import type { Metadata } from "next";
import { Header } from "@/components/layout/header";
import { Footer } from "@/components/layout/footer";
import { indexingEnabled, siteOrigin } from "@/lib/store-metadata";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "چاشنی | شکلات، قهوه و تنقلات", template: "%s | چاشنی" },
  description: "ویترین چاشنی برای کشف شکلات، قهوه، تنقلات و جعبه‌های هدیه.",
  metadataBase: siteOrigin() ? new URL(siteOrigin()!) : undefined,
  robots: { index: indexingEnabled(), follow: indexingEnabled() },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fa" dir="rtl">
      <body>
        <a className="skip-link" href="#main-content">رفتن به محتوای اصلی</a>
        <Header />
        {children}
        <Footer />
      </body>
    </html>
  );
}
