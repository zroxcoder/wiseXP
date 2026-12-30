import type { Metadata } from "next";
import { Inter, Noto_Sans_Devanagari } from "next/font/google";
import "./globals.css";
import { LanguageProvider } from "@/lib/i18n/LanguageContext";
import Sidebar from "@/components/layout/Sidebar";
import Footer from "@/components/layout/Footer";
import NativeMobileEffects from "@/components/mobile/NativeMobileEffects";
import PWARegister from "@/components/mobile/PWARegister";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const devanagari = Noto_Sans_Devanagari({
  subsets: ["devanagari"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-devanagari",
});

export const viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  viewportFit: "cover" as const,
  themeColor: "#0F172A",
};

export const metadata: Metadata = {
  manifest: "/manifest.json",
  icons: {
    icon: "/icons/icon-192.png",
    apple: "/icons/icon-192.png",
  },
  appleWebApp: { capable: true, statusBarStyle: "black-translucent", title: "wiseXP" },
  title: "wiseXP — Make every transfer count",
  description:
    "Smarter transfers. Clearer conversions. Better financial decisions for Nepal remittances and freelancer payouts.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html data-manifest="1"
      lang="en"
      suppressHydrationWarning
      className={`${inter.variable} ${devanagari.variable}`}
    >
      <body className="bg-[#F8FAFC]">
        <LanguageProvider>
          <div className="flex min-h-screen">
            <Sidebar />
            <div className="flex-1 min-w-0 flex flex-col min-h-screen pt-14 lg:pt-0"><div className="flex-1">{children}</div><Footer />
            <NativeMobileEffects />
            <PWARegister /></div>
          </div>
        </LanguageProvider>
      </body>
    </html>
  );
}






