"use client";
import Link from "next/link";
import { useLang } from "@/lib/i18n/LanguageContext";

export default function Footer() {
  const { lang } = useLang();
  const isNe = lang === "ne";

  return (
    <footer className="border-t border-slate-200 bg-white mt-10">
      <div className="max-w-[1440px] mx-auto px-6 lg:px-10 py-5 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
        <div className="flex items-center gap-2">
          <span className="font-extrabold text-[#0F172A]">
            wise<span className="text-[#2563EB]">XP</span>
          </span>
          <span className="text-slate-400">·</span>
          <span>{isNe ? "हरेक ट्रान्सफरलाई सार्थक बनाउनुहोस्।" : "Make every transfer count."}</span>
        </div>
        <nav className="flex flex-wrap items-center gap-4">
          <Link href="/about" className="hover:text-[#2563EB] transition">
            {isNe ? "हाम्रोबारे" : "About"}
          </Link>
          <Link href="/privacy" className="hover:text-[#2563EB] transition">
            {isNe ? "गोपनीयता" : "Privacy"}
          </Link>
          <Link href="/terms" className="hover:text-[#2563EB] transition">
            {isNe ? "सर्तहरू" : "Terms"}
          </Link>
          <Link href="/disclaimer" className="hover:text-[#2563EB] transition">
            {isNe ? "अस्वीकरण" : "Disclaimer"}
          </Link>
        </nav>
      </div>
    </footer>
  );
}
