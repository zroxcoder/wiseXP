"use client";
import Link from "next/link";
import { useLang } from "@/lib/i18n/LanguageContext";
import { Calculator, Briefcase, Sparkles } from "lucide-react";

export default function HomePage() {
  const { t } = useLang();

  return (
    <main className="min-h-screen">
      <header className="bg-gradient-to-r from-[#2563EB] to-[#1D4ED8] text-white px-8 py-12">
        <h1 className="text-3xl md:text-4xl font-extrabold">wiseXP</h1>
        <p className="text-blue-100 mt-2 text-lg">{t.tagline}</p>
      </header>

      <section className="p-8 grid md:grid-cols-3 gap-5">
        <Link href="/calculator" className="card p-6 hover:shadow-md transition">
          <Calculator className="text-[#2563EB] mb-3" size={28} />
          <h2 className="font-bold text-lg">{t.nav.calculator}</h2>
          <p className="text-sm text-slate-500 mt-1">{t.calc.subtitle}</p>
        </Link>

        <Link href="/freelancer" className="card p-6 hover:shadow-md transition">
          <Briefcase className="text-[#2563EB] mb-3" size={28} />
          <h2 className="font-bold text-lg">{t.nav.freelancer}</h2>
          <p className="text-sm text-slate-500 mt-1">{t.freelancer.subtitle}</p>
        </Link>

        <Link href="/ai" className="card p-6 hover:shadow-md transition">
          <Sparkles className="text-[#2563EB] mb-3" size={28} />
          <h2 className="font-bold text-lg">{t.nav.ai}</h2>
          <p className="text-sm text-slate-500 mt-1">{t.ai.subtitle}</p>
        </Link>
      </section>
    </main>
  );
}
