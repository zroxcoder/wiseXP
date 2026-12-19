"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useLang } from "@/lib/i18n/LanguageContext";
import {
  Calculator,
  Briefcase,
  Sparkles,
  ArrowRight,
  Repeat,
  Globe,
  Receipt,
  CheckCircle2,
} from "lucide-react";

export default function HomePage() {
  const { lang } = useLang();
  const isNe = lang === "ne";

  const [nrbRates, setNrbRates] = useState<any[]>([]);
  const [nrbLoading, setNrbLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const res = await fetch("/api/rates/nrb");
        const json = await res.json();
        if (!cancelled && Array.isArray(json.rates)) {
          setNrbRates(json.rates);
        }
      } catch {
      } finally {
        if (!cancelled) setNrbLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  const usdChip = nrbRates.find((r: any) => r.currency.iso3 === "USD");

  const howSteps = isNe
    ? [
        {
          n: "1",
          title: "इनपुट र मुद्रा",
          desc: "रकम, मुद्रा र प्रोभाइडर शुल्क विवरण भर्नुहोस्। NRB दैनिक खरिद दर सन्दर्भको रूपमा प्रयोग हुन्छ।",
        },
        {
          n: "2",
          title: "सही गणना (TypeScript इन्जिन)",
          desc: "प्रत्येक प्रोभाइडरको % शुल्क, स्थिर शुल्क र FX मार्कअप छुट्याएर नेट NPR र प्रभावकारी दर हिसाब हुन्छ। JPY/१०, KRW/१००, INR/१०० इकाइ सम्मानित।",
        },
        {
          n: "3",
          title: "द्विभाषी रसिद",
          desc: "EN/नेपालीमा प्रिन्ट/PDF रसिद बनाउनुहोस् — पठाइएको, शुल्क, NRB सन्दर्भ र प्राप्त NPR सहित।",
        },
        {
          n: "4",
          title: "ट्र्याक, AI र सिकाइ",
          desc: "हिसाब ट्र्याकरमा सेभ गर्नुहोस्, wiseXP AI सँग बुझ्नुहोस्, र सिकाइ केन्द्रमा वित्तीय ज्ञान बढाउनुहोस्।",
        },
      ]
    : [
        {
          n: "1",
          title: "Inputs & currency",
          desc: "Enter amount, currency, and provider fee assumptions. Live NRB buying rate is the benchmark.",
        },
        {
          n: "2",
          title: "Exact TS calculation engine",
          desc: "Separates % fee, fixed fee, and FX markup to compute net NPR & effective rate. Honors NRB units (JPY/10, KRW/100, INR/100).",
        },
        {
          n: "3",
          title: "Bilingual receipt",
          desc: "Generate a printable EN/नेपाली receipt showing amount sent, fees, NRB benchmark, and NPR received.",
        },
        {
          n: "4",
          title: "Track, AI & Learn",
          desc: "Save calculations to Transfer Tracker, ask wiseXP AI for plain-language explanations, and grow with Learn.",
        },
      ];

  const featureCards = [
    {
      href: "/calculator",
      icon: Calculator,
      en: "Remit Calculator",
      ne: "रेमिट क्यालकुलेटर",
      descEn: "Compare Wise, Remitly, Payoneer & SWIFT against NRB benchmark with bilingual receipt.",
      descNe: "Wise, Remitly, Payoneer र SWIFT लाई NRB सन्दर्भसँग तुलना गरी द्विभाषी रसिद बनाउनुहोस्।",
    },
    {
      href: "/freelancer",
      icon: Briefcase,
      en: "Freelancer Payout Truth",
      ne: "फ्रिलान्सर पेआउट सत्य",
      descEn: "Tiered Remitly fees, Payoneer ~4%, SWIFT inward 0% — see what lands in your bank.",
      descNe: "Remitly टियर शुल्क, Payoneer ~4%, SWIFT आगमन 0% — बैंकमा वास्तवमा कति आउँछ हेर्नुहोस्।",
    },
    {
      href: "/converter",
      icon: Repeat,
      en: "Converter & Rate History",
      ne: "परिवर्तक र दर इतिहास",
      descEn: "Live conversion for 22 currencies + 30-day NRB buy/sell trend chart.",
      descNe: "२२ मुद्राको लाइभ रूपान्तरण + ३० दिनको NRB खरिद/बिक्री ट्रेन्ड चार्ट।",
    },
    {
      href: "/ai",
      icon: Sparkles,
      en: "wiseXP AI",
      ne: "wiseXP AI",
      descEn: "Explains real calculations & finance in EN/नेपाली — never invents rates or fees.",
      descNe: "वास्तविक हिसाब र वित्तीय कुरा EN/नेपालीमा बुझाउँछ — दर वा शुल्क आफैं बनाउँदैन।",
    },
  ];

  return (
    <main className="min-h-screen pb-12">
      {/* HERO — same dark cobalt design */}
      <header className="relative overflow-hidden bg-gradient-to-br from-[#0F172A] via-[#172554] to-[#1D4ED8] text-white">
        <div className="absolute inset-0 opacity-10 pointer-events-none [background-image:radial-gradient(circle_at_20%_20%,white_1px,transparent_1px),radial-gradient(circle_at_80%_60%,white_1px,transparent_1px)] [background-size:36px_36px]" />
        <div className="relative max-w-[1200px] mx-auto px-6 lg:px-10 py-12 lg:py-16 grid lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7">
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold leading-tight tracking-tight">
              wise<span className="text-blue-300">XP</span>
            </h1>
            <p className="mt-3 text-lg sm:text-xl font-semibold text-blue-100">
              {isNe
                ? "स्मार्ट ट्रान्सफर। स्पष्ट रूपान्तरण। राम्रो वित्तीय निर्णय।"
                : "Smarter transfers. Clearer conversions. Better financial decisions."}
            </p>

            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                href="/calculator"
                className="bg-white text-[#0F172A] font-bold text-sm px-5 py-3 rounded-xl hover:bg-blue-50 transition inline-flex items-center gap-2 shadow-lg"
              >
                <Calculator size={16} className="text-[#2563EB]" />
                {isNe ? "रेमिट क्यालकुलेटर खोल्नुहोस्" : "Open Remit Calculator"}
              </Link>
              <Link
                href="/freelancer"
                className="border border-white/30 bg-white/5 text-white font-semibold text-sm px-5 py-3 rounded-xl hover:bg-white/10 transition inline-flex items-center gap-2"
              >
                <Briefcase size={16} />
                {isNe ? "फ्रिलान्सर पेआउट" : "Freelancer Payout Truth"}
              </Link>
              <Link
                href="/ai"
                className="border border-white/20 text-blue-100 text-sm px-4 py-3 rounded-xl hover:bg-white/10 transition inline-flex items-center gap-1.5"
              >
                <Sparkles size={15} />
                wiseXP AI
              </Link>
            </div>
          </div>

          {/* Today's NRB Benchmark card — no LIVE badge */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl bg-white/10 border border-white/20 backdrop-blur-md p-5 space-y-3">
              <p className="text-xs font-semibold text-blue-100 flex items-center gap-1.5">
                <Globe size={13} /> {isNe ? "आजको NRB सन्दर्भ" : "Today's NRB Benchmark"}
              </p>

              {nrbLoading ? (
                <p className="text-sm text-blue-200">{isNe ? "लोड हुँदैछ..." : "Loading..."}</p>
              ) : usdChip ? (
                <>
                  <div className="flex items-baseline gap-2">
                    <p className="text-3xl font-extrabold">
                      {Number(usdChip.buy).toFixed(2)}
                    </p>
                    <span className="text-xs text-blue-200">NPR / USD (buy)</span>
                  </div>
                  <div className="flex justify-between text-[11px] text-blue-200 border-t border-white/10 pt-2">
                    <span>{isNe ? "प्रकाशित" : "Published"}: {usdChip.date}</span>
                    <span>{isNe ? "स्रोत" : "Source"}: NRB</span>
                  </div>
                </>
              ) : (
                <p className="text-sm text-blue-200">—</p>
              )}
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-[1200px] mx-auto px-6 lg:px-10 py-8 space-y-8">
        {/* HOW WISEXP WORKS — explains features + calculation rules */}
        <section className="card p-5 lg:p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-bold text-base lg:text-lg text-[#0F172A]">
              {isNe ? "wiseXP कसरी काम गर्छ?" : "How wiseXP works"}
            </h2>
            <span className="text-[11px] font-semibold text-[#2563EB] bg-[#EFF6FF] px-2.5 py-1 rounded-full">
              {isNe ? "४ चरण" : "4 steps"}
            </span>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {howSteps.map((s) => (
              <div
                key={s.n}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 flex flex-col gap-1.5"
              >
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-[#2563EB] text-white text-xs font-bold flex items-center justify-center flex-shrink-0">
                    {s.n}
                  </span>
                  <p className="text-sm font-semibold text-[#0F172A]">{s.title}</p>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">{s.desc}</p>
              </div>
            ))}
          </div>

          {/* How calculation works - compact formula chips */}
          <div className="mt-4 pt-4 border-t border-slate-100 flex flex-wrap gap-2 text-[11px] text-slate-600">
            <span className="px-2.5 py-1 rounded-full bg-slate-100 border border-slate-200">
              {isNe ? "NRB सन्दर्भ = (रकम ÷ इकाइ) × खरिद दर" : "NRB ref = (amount ÷ unit) × buying rate"}
            </span>
            <span className="px-2.5 py-1 rounded-full bg-slate-100 border border-slate-200">
              {isNe ? "प्रभावकारी दर = नेट NPR ÷ पठाइएको रकम" : "Effective rate = net NPR ÷ amount sent"}
            </span>
            <span className="px-2.5 py-1 rounded-full bg-slate-100 border border-slate-200">
              {isNe ? "FX लागत र शुल्क छुट्टै देखाइन्छ" : "FX cost separated from explicit fees"}
            </span>
          </div>
        </section>

        {/* FEATURE CARDS */}
        <section className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {featureCards.map((f) => (
            <Link
              key={f.href}
              href={f.href}
              className="card p-4 hover:shadow-md hover:border-[#2563EB]/30 transition group"
            >
              <div className="w-9 h-9 rounded-lg bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center mb-2.5">
                <f.icon size={18} />
              </div>
              <h3 className="font-bold text-sm text-[#0F172A] flex items-center justify-between">
                {isNe ? f.ne : f.en}
                <ArrowRight
                  size={13}
                  className="text-slate-300 group-hover:text-[#2563EB] transition"
                />
              </h3>
              <p className="text-[11px] text-slate-500 mt-1 leading-snug">
                {isNe ? f.descNe : f.descEn}
              </p>
            </Link>
          ))}
        </section>
      </div>
    </main>
  );
}

