"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import Header from "@/components/layout/Header";
import { useLang } from "@/lib/i18n/LanguageContext";
import { Search, BookOpen, Calculator, Sparkles } from "lucide-react";

type Lesson = {
  cat: "basics" | "fees" | "freelancer" | "safety";
  titleEn: string;
  titleNe: string;
  bodyEn: string;
  bodyNe: string;
  takeawayEn: string;
  takeawayNe: string;
};

const LESSONS: Lesson[] = [
  {
    cat: "basics",
    titleEn: "What is an exchange rate?",
    titleNe: "विनिमय दर भनेको के हो?",
    bodyEn:
      "An exchange rate is the value of one currency against another. Nepal Rastra Bank (NRB) publishes daily buying and selling rates as official references for foreign currencies in NPR.",
    bodyNe:
      "विनिमय दर भनेको एक देशको मुद्रा अर्को देशको मुद्रामा साट्ने दर हो। नेपाल राष्ट्र बैंक (NRB) ले प्रत्येक दिन विदेशी मुद्राको खरिद (buy) र बिक्री (sell) दर प्रकाशित गर्छ।",
    takeawayEn: "NRB daily rate is a benchmark, not the exact rate a remittance provider will give you.",
    takeawayNe: "NRB दैनिक दर एउटा सन्दर्भ मात्र हो — प्रोभाइडरले फरक दर दिन सक्छ।",
  },
  {
    cat: "basics",
    titleEn: "NRB buying vs selling rate",
    titleNe: "NRB खरिद र बिक्री दर",
    bodyEn:
      "The buying rate is when NRB buys foreign currency (relevant when sending foreign currency to Nepal). The selling rate is when NRB sells foreign currency.",
    bodyNe:
      "खरिद दर (buying rate) भनेको NRB ले विदेशी मुद्रा खरिद गर्ने दर हो — नेपालमा विदेशी मुद्रा पठाउँदा यही सन्दर्भ प्रयोग हुन्छ। बिक्री दर (selling rate) NRB ले विदेशी मुद्रा बेच्ने दर हो।",
    takeawayEn: "wiseXP uses the NRB buying rate as the benchmark for foreign → NPR remittances.",
    takeawayNe: "wiseXP ले विदेशी मुद्रा → NPR रेमिटका लागि NRB खरिद दरलाई सन्दर्भ मान्छ।",
  },
  {
    cat: "basics",
    titleEn: "Why JPY, KRW and INR use special units",
    titleNe: "JPY, KRW र INR को इकाइ किन फरक हुन्छ?",
    bodyEn:
      "NRB publishes Japanese Yen per 10 yen, Korean Won per 100 won, and Indian Rupee per 100 rupees. wiseXP always divides by the published unit before calculating NPR.",
    bodyNe:
      "NRB ले जापानी येन १० येनको दरमा, कोरियाली वोन १०० वोनको दरमा र भारतीय रुपैयाँ १०० को दरमा प्रकाशित गर्छ। wiseXP ले NPR हिसाब गर्दा सधैं इकाइ (unit) अनुसार भाग गर्छ।",
    takeawayEn: "Example: 1,000 JPY at 9.13 per 10 yen = NPR 913.",
    takeawayNe: "उदाहरण: १,००० JPY को दर १० येन = ९.१३ भए → NPR ९१३ हुन्छ।",
  },
  {
    cat: "fees",
    titleEn: "Fixed fee vs % fee vs FX markup",
    titleNe: "स्थिर शुल्क, % शुल्क र FX मार्कअप",
    bodyEn:
      "A fixed fee is a flat charge per transfer. A % fee scales with the amount sent. FX markup is a hidden percentage inside the exchange rate. All three reduce what your family receives.",
    bodyNe:
      "स्थिर शुल्क (fixed fee) हरेक ट्रान्सफरमा लाग्ने निश्चित रकम हो। % शुल्क पठाइएको रकमसँगै बढ्छ। FX मार्कअप विनिमय दरभित्र लुकेको प्रतिशत हो। यी तीनवटैले परिवारले पाउने रकम घटाउँछन्।",
    takeawayEn: "Always compare the effective rate (net NPR received ÷ amount sent), not just the advertised fee.",
    takeawayNe: "सधैं प्रभावकारी दर (नेट प्राप्त NPR ÷ पठाइएको रकम) तुलना गर्नुहोस्, सूचित शुल्क मात्र होइन।",
  },
  {
    cat: "fees",
    titleEn: "What is the effective exchange rate?",
    titleNe: "प्रभावकारी विनिमय दर भनेको के हो?",
    bodyEn:
      "Effective rate = net NPR received ÷ amount sent. It captures every fee, markup, and conversion cost in one number, making providers easy to compare.",
    bodyNe:
      "प्रभावकारी दर = नेट प्राप्त NPR ÷ पठाइएको रकम। यसले सबै शुल्क, मार्कअप र रूपान्तरण लागतलाई एउटै संख्यामा समेट्छ, जसले प्रोभाइडर तुलना सजिलो बनाउँछ।",
    takeawayEn: "If the effective rate is lower than NRB buying rate, the gap is your total transfer cost.",
    takeawayNe: "यदि प्रभावकारी दर NRB खरिद दरभन्दा कम छ भने त्यो फरक नै तपाईंको कुल लागत हो।",
  },
  {
    cat: "fees",
    titleEn: "5 ways to save money on remittance fees",
    titleNe: "रेमिट शुल्क बचत गर्ने ५ उपाय",
    bodyEn:
      "1) Compare providers using effective rate. 2) Send larger, less frequent amounts. 3) Avoid cash pickup if bank deposit is cheaper. 4) Use low-markup services like Wise. 5) Check NRB rate daily before confirming.",
    bodyNe:
      "१) प्रभावकारी दरका आधारमा प्रोभाइडर तुलना गर्नुहोस्। २) ठूलो रकम कम पटक पठाउनुहोस्। ३) बैंक डिपोजिट सस्तो भए क्यास पिकअप नगर्नुहोस्। ४) Wise जस्ता कम मार्कअप सेवा प्रयोग गर्नुहोस्। ५) पठाउनुअघि NRB दर जाँच्नुहोस्।",
    takeawayEn: "Fixed fees shrink as a % of transfer when you send larger amounts — but don't stretch beyond your budget.",
    takeawayNe: "ठूलो रकम पठाउँदा स्थिर शुल्कको प्रतिशत घट्छ — तर बजेटभित्रै रहनुहोस्।",
  },
  {
    cat: "freelancer",
    titleEn: "Freelancer payout methods in Nepal",
    titleNe: "नेपालमा फ्रिलान्सर पेआउट माध्यम",
    bodyEn:
      "Wise: low markup, fast. Remitly: fixed tiered fee ($1.99 under $500, $0 at $500+ for bank/wallet; $3.99 cash). Payoneer: ~4% effective cost for NPR withdrawals. SWIFT: inward Nepal often 0% bank fee, but sender + intermediary charges apply.",
    bodyNe:
      "Wise: कम मार्कअप, छिटो। Remitly: स्थिर शुल्क ($500 मुनि $1.99, $500+ मा बैंक/वालेट $0; क्यास $3.99)। Payoneer: NPR withdrawal मा ~4% प्रभावकारी लागत। SWIFT: नेपाल आगमनमा प्रायः ०% बैंक शुल्क, तर प्रेषक/मध्यस्थ शुल्क लाग्छ।",
    takeawayEn: "Always check the actual NPR that lands in your bank — not just the invoice amount.",
    takeawayNe: "इनभ्वाइस रकम मात्र होइन, बैंकमा वास्तवमा आउने NPR जाँच्नुहोस्।",
  },
  {
    cat: "freelancer",
    titleEn: "Withholding tax & invoice deductions",
    titleNe: "रोक्का कर र इनभ्वाइस कटौती",
    bodyEn:
      "Some international clients apply withholding tax (e.g., 15% under W-8BEN). Deduct this before payout fees so you don't overestimate what lands in NPR.",
    bodyNe:
      "केही विदेशी क्लाइन्टले रोक्का कर (जस्तै W-8BEN अन्तर्गत १५%) काट्न सक्छन्। पेआउट शुल्कभन्दा पहिले यो कटौती हेर्नुहोस्, ताकि NPR अनुमान सही होस्।",
    takeawayEn: "Use the Freelancer Payout Truth page to model withholding before comparing payout methods.",
    takeawayNe: "पेआउट माध्यम तुलना गर्नुअघि Freelancer Payout Truth पेजमा withholding राख्नुहोस्।",
  },
  {
    cat: "safety",
    titleEn: "Reading your wiseXP receipt correctly",
    titleNe: "wiseXP रसिद सही तरिकाले पढ्ने",
    bodyEn:
      "The receipt shows amount sent, provider fees, FX rate used, NRB benchmark (buying rate + date + unit), net NPR received, effective rate, and difference vs NRB. It's an estimate — not a bank statement.",
    bodyNe:
      "रसिदमा पठाइएको रकम, प्रोभाइडर शुल्क, विनिमय दर, NRB सन्दर्भ (खरिद दर + मिति + इकाइ), नेट प्राप्त NPR, प्रभावकारी दर र NRB सँगको फरक देखिन्छ। यो अनुमानित हिसाब हो — बैंक स्टेटमेन्ट होइन।",
    takeawayEn: "Share the receipt with family so they can see exactly how much was sent and what landed.",
    takeawayNe: "परिवारलाई रसिद सेयर गर्नुहोस्, ताकि कति पठाइयो र कति आयो स्पष्ट हुन्छ।",
  },
  {
    cat: "safety",
    titleEn: "AI explains — it never invents rates",
    titleNe: "AI ले बुझाउँछ — दर आफैं बनाउँदैन",
    bodyEn:
      "wiseXP AI explains calculations and general financial concepts using the pre-calculated values and live NRB snapshot. It never makes up exchange rates, provider fees, or transaction results.",
    bodyNe:
      "wiseXP AI ले तयार भइसकेको हिसाब र लाइभ NRB सन्दर्भ प्रयोग गरेर बुझाउँछ। यसले कुनै विनिमय दर, शुल्क वा कारोबार नतिजा आफैं बनाउँदैन।",
    takeawayEn: "Ask the AI 'Why did my family receive less?' for a plain-language explanation.",
    takeawayNe: "AI सँग 'मेरो परिवारले किन कम पायो?' सोध्नुहोस् — सरल भाषामा बुझाउँछ।",
  },
];

const CATS = [
  { id: "all", en: "All", ne: "सबै" },
  { id: "basics", en: "Basics", ne: "आधारभूत" },
  { id: "fees", en: "Fees & Rates", ne: "शुल्क र दर" },
  { id: "freelancer", en: "Freelancer", ne: "फ्रिलान्सर" },
  { id: "safety", en: "Receipt & Safety", ne: "रसिद र सुरक्षा" },
];

export default function LearnPage() {
  const { lang } = useLang();
  const isNe = lang === "ne";

  const [search, setSearch] = useState("");
  const [cat, setCat] = useState("all");

  const filtered = useMemo(() => {
    return LESSONS.filter((l) => {
      const matchCat = cat === "all" || l.cat === cat;
      const text = `${l.titleEn} ${l.titleNe} ${l.bodyEn} ${l.bodyNe} ${l.takeawayEn} ${l.takeawayNe}`.toLowerCase();
      const matchQ = !search.trim() || text.includes(search.toLowerCase());
      return matchCat && matchQ;
    });
  }, [search, cat]);

  return (
    <main className="min-h-screen pb-10">
      <Header
        title={isNe ? "सिकाइ केन्द्र" : "Learning Center"}
        subtitle={
          isNe
            ? "विनिमय दर, रेमिट शुल्क र फ्रिलान्सर पेआउटको आधारभूत ज्ञान"
            : "Understand exchange rates, remittance fees, and freelancer payouts"
        }
      />

      <div className="p-5 lg:p-6 max-w-[1300px] mx-auto space-y-5">
        {/* Search + categories */}
        <div className="card p-4 flex flex-wrap gap-3 items-center justify-between">
          <div className="flex items-center gap-2 bg-slate-50 rounded-lg px-3 py-2 w-72">
            <Search size={16} className="text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={isNe ? "पाठ खोज्नुहोस्..." : "Search lessons..."}
              className="bg-transparent text-sm outline-none w-full"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            {CATS.map((c) => (
              <button
                key={c.id}
                onClick={() => setCat(c.id)}
                className={`text-xs px-3 py-1.5 rounded-full font-medium transition ${
                  cat === c.id
                    ? "bg-[#2563EB] text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {isNe ? c.ne : c.en}
              </button>
            ))}
          </div>
        </div>

        {/* Lessons grid */}
        {filtered.length === 0 ? (
          <div className="card p-10 text-center text-sm text-slate-500">
            {isNe ? "कुनै पाठ भेटिएन।" : "No lessons found."}
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-4">
            {filtered.map((l, i) => (
              <article key={i} className="card p-5 space-y-2.5 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] uppercase tracking-wide font-semibold text-[#2563EB] bg-[#EFF6FF] px-2 py-0.5 rounded">
                      {CATS.find((c) => c.id === l.cat)?.[isNe ? "ne" : "en"]}
                    </span>
                    <BookOpen size={14} className="text-slate-300" />
                  </div>

                  <h2 className="font-bold text-lg text-[#0F172A] mt-2">
                    {isNe ? l.titleNe : l.titleEn}
                  </h2>
                  <p className="text-sm text-slate-600 mt-1 leading-relaxed">
                    {isNe ? l.bodyNe : l.bodyEn}
                  </p>
                </div>

                <div className="rounded-lg bg-slate-50 border border-slate-200 p-3 text-xs text-slate-700">
                  <p className="font-semibold text-[#0F172A] mb-0.5">
                    {isNe ? "मुख्य कुरा:" : "Key takeaway:"}
                  </p>
                  <p>{isNe ? l.takeawayNe : l.takeawayEn}</p>
                </div>
              </article>
            ))}
          </div>
        )}

        {/* Quick links */}
        <div className="card p-5 flex flex-wrap items-center justify-between gap-4 bg-gradient-to-r from-[#EFF6FF] to-white">
          <div>
            <p className="font-bold text-[#0F172A]">
              {isNe ? "अब व्यवहारमा लागू गर्नुहोस्" : "Put it into practice"}
            </p>
            <p className="text-xs text-slate-600">
              {isNe
                ? "रेमिट क्यालकुलेटरमा तुलना गर्नुहोस् वा wiseXP AI सँग सोध्नुहोस्।"
                : "Compare in the Remit Calculator or ask wiseXP AI."}
            </p>
          </div>
          <div className="flex gap-2">
            <Link href="/calculator" className="btn-primary text-xs flex items-center gap-1.5">
              <Calculator size={14} /> {isNe ? "क्यालकुलेटर" : "Calculator"}
            </Link>
            <Link
              href="/ai"
              className="border border-slate-200 rounded-lg px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-1.5"
            >
              <Sparkles size={14} /> wiseXP AI
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
