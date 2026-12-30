"use client";
import Link from "next/link";
import Header from "@/components/layout/Header";
import { useLang } from "@/lib/i18n/LanguageContext";
import { Info, ArrowRight } from "lucide-react";

export default function DisclaimerPage() {
  const { lang } = useLang();
  const isNe = lang === "ne";

  return (
    <main className="min-h-screen pb-12">
      <Header
        title={isNe ? "अस्वीकरण" : "Disclaimer"}
        subtitle={
          isNe
            ? "wiseXP का अनुमान र AI उत्तरबारे स्पष्ट जानकारी"
            : "Clear notes on wiseXP estimates and AI answers"
        }
      />
      <div className="p-5 lg:p-8 max-w-[900px] mx-auto space-y-4">
        <section className="card p-6 space-y-4">
          <div className="flex items-center gap-2 text-[#2563EB] font-bold text-sm">
            <Info size={16} />
            {isNe ? "अनुमानित हिसाब" : "Estimates, not verified statements"}
          </div>
          <p className="text-sm text-slate-600 leading-relaxed">
            {isNe
              ? "wiseXP मा देखाइएका रकम, रसिद र इनभ्वाइसहरू तपाईंले भर्नुभएको विवरण र NRB सन्दर्भ दरमा आधारित अनुमान हुन्। यी प्रमाणित बैंक स्टेटमेन्ट वा वास्तविक कारोबार प्रमाण होइनन्।"
              : "All amounts, receipts, and invoices shown in wiseXP are estimates based on the details you enter and the official NRB reference rate. They are not verified bank statements or proof of an actual transaction."}
          </p>
          <p className="text-sm text-slate-600 leading-relaxed">
            {isNe
              ? "वास्तविक प्रोभाइडर कोट, शुल्क, विनिमय दर, बैंक क्रेडिट र कर फरक हुन सक्छन्। पैसा पठाउनु वा इनभ्वाइस पठाउनुअघि आफ्नो प्रोभाइडर, बैंक वा क्लाइन्टसँग पुष्टि गर्नुहोस्।"
              : "Actual provider quotes, fees, exchange rates, bank credits, and taxes may differ. Confirm with your provider, bank, or client before sending money or issuing an invoice."}
          </p>
        </section>

        <section className="card p-6 space-y-3">
          <h2 className="font-bold text-[#0F172A]">
            {isNe ? "NRB सन्दर्भ दर" : "NRB benchmark rate"}
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            {isNe
              ? "नेपाल राष्ट्र बैंकको दैनिक खरिद/बिक्री दर सन्दर्भको रूपमा मात्र प्रयोग हुन्छ। NRB ले प्रकाशित गरेको इकाइ (JPY/१०, KRW/१००, INR/१००) अनुसार हामी हिसाब गर्छौं। NRB दर आफैंमा प्रोभाइडरको अन्तिम दर होइन।"
              : "Nepal Rastra Bank's daily buying/selling rate is used as a reference only. We respect the published unit (JPY/10, KRW/100, INR/100). The NRB rate itself is not the final provider rate."}
          </p>
        </section>

        <section className="card p-6 space-y-3">
          <h2 className="font-bold text-[#0F172A]">
            {isNe ? "wiseXP AI" : "wiseXP AI"}
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            {isNe
              ? "wiseXP AI ले पहिले नै हिसाब गरिएको मान र लाइभ NRB स्न्यापसट प्रयोग गरेर बुझाउँछ। यसले दर वा शुल्क आफैं बनाउँदैन, तर बुझाइमा गल्ती हुन सक्छ। AI का उत्तरहरू वित्तीय वा लगानी सल्लाह होइनन्।"
              : "wiseXP AI explains pre-calculated values and a live NRB snapshot. It does not invent rates or fees, but explanations can still contain mistakes. AI answers are not financial or investment advice."}
          </p>
        </section>

        <section className="card p-6 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-slate-600">
            {isNe
              ? "सर्तहरू र गोपनीयता नीति पनि पढ्नुहोस्।"
              : "Also read our Terms and Privacy Policy."}
          </p>
          <div className="flex gap-2">
            <Link href="/terms" className="border border-slate-200 rounded-lg px-3 py-2 text-xs font-medium hover:bg-slate-50">
              {isNe ? "सर्तहरू" : "Terms"}
            </Link>
            <Link href="/privacy" className="border border-slate-200 rounded-lg px-3 py-2 text-xs font-medium hover:bg-slate-50">
              {isNe ? "गोपनीयता" : "Privacy"}
            </Link>
            <Link href="/" className="btn-primary text-xs flex items-center gap-1">
              {isNe ? "गृहपृष्ठ" : "Home"} <ArrowRight size={13} />
            </Link>
          </div>
        </section>
      </div>
    </main>
  );
}
