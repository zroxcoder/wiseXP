"use client";
import Link from "next/link";
import Header from "@/components/layout/Header";
import { useLang } from "@/lib/i18n/LanguageContext";
import { Target, Users, ShieldCheck, Globe, Sparkles, ArrowRight } from "lucide-react";

export default function AboutPage() {
  const { lang } = useLang();
  const isNe = lang === "ne";

  const values = [
    {
      icon: ShieldCheck,
      en: "Transparency first",
      ne: "पारदर्शिता पहिले",
      descEn: "We benchmark every transfer against the official Nepal Rastra Bank rate — no hidden markup, no invented numbers.",
      descNe: "हामी हरेक ट्रान्सफरलाई नेपाल राष्ट्र बैंकको आधिकारिक दरसँग तुलना गर्छौं — कुनै लुकेको मार्कअप वा बनावटी संख्या होइन।",
    },
    {
      icon: Globe,
      en: "Bilingual by design",
      ne: "द्विभाषी डिजाइन",
      descEn: "Every page, receipt, invoice, and AI answer works in English and Nepali.",
      descNe: "हरेक पृष्ठ, रसिद, इनभ्वाइस र AI उत्तर अंग्रेजी र नेपाली दुवैमा काम गर्छ।",
    },
    {
      icon: Users,
      en: "Built for families and freelancers",
      ne: "परिवार र फ्रिलान्सरका लागि",
      descEn: "From a mother receiving money in a village to a developer invoicing a US client — wiseXP speaks to both.",
      descNe: "गाउँमा पैसा पाउने आमादेखि अमेरिकी क्लाइन्टलाई इनभ्वाइस गर्ने डेभलपरसम्म — wiseXP दुवैका लागि।",
    },
    {
      icon: Sparkles,
      en: "AI that explains, never invents",
      ne: "AI ले बुझाउँछ, बनाउँदैन",
      descEn: "All financial math happens in TypeScript. wiseXP AI only explains pre-calculated values and live NRB data.",
      descNe: "सबै वित्तीय हिसाब TypeScript मा हुन्छ। wiseXP AI ले पहिले नै हिसाब गरिएको मान र लाइभ NRB डाटा मात्र बुझाउँछ।",
    },
  ];

  return (
    <main className="min-h-screen pb-12">
      <Header
        title={isNe ? "wiseXP बारे" : "About wiseXP"}
        subtitle={
          isNe
            ? "नेपालको क्रस-बोर्डर पैसाको लागि स्वतन्त्र वित्तीय सत्य तह"
            : "The independent financial truth layer for Nepal's cross-border money"
        }
      />

      <div className="p-5 lg:p-8 max-w-[1100px] mx-auto space-y-8">
        <section className="card p-6 lg:p-8">
          <div className="flex items-center gap-2 text-[#2563EB] text-xs font-bold uppercase tracking-wide mb-2">
            <Target size={15} /> {isNe ? "हाम्रो मिशन" : "Our mission"}
          </div>
          <h2 className="text-2xl lg:text-3xl font-extrabold text-[#0F172A] leading-tight">
            {isNe
              ? "हरेक ट्रान्सफरलाई सार्थक बनाउनुहोस्।"
              : "Make every transfer count."}
          </h2>
          <p className="text-sm lg:text-base text-slate-600 mt-4 leading-relaxed max-w-3xl">
            {isNe
              ? "नेपाल रेमिट्यान्समा निर्भर छ, तर पैसा पठाउने र पाउने मानिसले वास्तविक लागत देख्दैनन्। wiseXP ले आधिकारिक नेपाल राष्ट्र बैंक दरसँग तुलना गरेर शुल्क, FX मार्कअप र प्रभावकारी दर स्पष्ट देखाउँछ — अंग्रेजी र नेपाली दुवैमा।"
              : "Nepal runs on remittances, yet the people sending and receiving money cannot see the real cost. wiseXP compares every transfer against the official Nepal Rastra Bank rate, separates hidden FX markup from fees, and explains it clearly in English and Nepali."}
          </p>
          <p className="text-sm lg:text-base text-slate-600 mt-3 leading-relaxed max-w-3xl">
            {isNe
              ? "हामी रेमिट क्यालकुलेटरबाट सुरु गर्‍यौं र अहिले फ्रिलान्सर पेआउट, ट्रान्सफर ट्र्याकिङ, दर इतिहास, द्विभाषी AI सहायक र सिकाइ केन्द्र समेटिएको एउटै प्लेटफर्म बनाएका छौं।"
              : "We started with a remittance calculator and now offer a connected platform: freelancer payout truth, transfer tracking, rate history, a bilingual AI assistant, and a finance learning center."}
          </p>
        </section>

        <section className="grid md:grid-cols-2 gap-4">
          {values.map((v, i) => (
            <div key={i} className="card p-5">
              <div className="w-10 h-10 rounded-lg bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center mb-3">
                <v.icon size={19} />
              </div>
              <h3 className="font-bold text-[#0F172A]">{isNe ? v.ne : v.en}</h3>
              <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                {isNe ? v.descNe : v.descEn}
              </p>
            </div>
          ))}
        </section>

        <section className="card p-6 space-y-3">
          <h2 className="font-bold text-lg text-[#0F172A]">
            {isNe ? "हामी कसरी काम गर्छौं" : "How we work"}
          </h2>
          <ul className="text-sm text-slate-600 space-y-2 leading-relaxed">
            <li>
              {isNe
                ? "• NRB दैनिक दर आधिकारिक सन्दर्भको रूपमा प्रयोग हुन्छ; JPY/१०, KRW/१००, INR/१०० इकाइ सही रूपमा लागू हुन्छ।"
                : "• NRB daily rates are used as the official benchmark, with correct unit handling (JPY/10, KRW/100, INR/100)."}
            </li>
            <li>
              {isNe
                ? "• सबै गणना TypeScript मा हुन्छ — AI ले कहिल्यै दर वा शुल्क बनाउँदैन।"
                : "• All calculations are done in TypeScript — the AI never invents rates or fees."}
            </li>
            <li>
              {isNe
                ? "• तपाईंको हिसाब र इनभ्वाइस तपाईंको ब्राउजरमै (IndexedDB) सुरक्षित रहन्छ — लगइन चाहिँदैन।"
                : "• Your calculations and invoices stay in your browser (IndexedDB) — no login required."}
            </li>
            <li>
              {isNe
                ? "• wiseXP एक स्वतन्त्र उपकरण हो; हामी कुनै प्रोभाइडरको स्वामित्वमा छैनौं।"
                : "• wiseXP is an independent tool; we are not owned by any remittance provider."}
            </li>
          </ul>
        </section>

        <section className="card p-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="font-bold text-[#0F172A]">
              {isNe ? "सुरु गर्न तयार हुनुहुन्छ?" : "Ready to see the truth?"}
            </p>
            <p className="text-xs text-slate-500">
              {isNe
                ? "आजकै NRB दरसँग तुलना गर्नुहोस्।"
                : "Compare your next transfer against today's NRB rate."}
            </p>
          </div>
          <Link href="/calculator" className="btn-primary text-sm flex items-center gap-1.5">
            {isNe ? "क्यालकुलेटर खोल्नुहोस्" : "Open Calculator"} <ArrowRight size={14} />
          </Link>
        </section>
      </div>
    </main>
  );
}
