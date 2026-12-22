"use client";
import { useEffect, useRef, useState } from "react";
import Header from "@/components/layout/Header";
import { useLang } from "@/lib/i18n/LanguageContext";
import {
  BookOpen,
  ExternalLink,
  GraduationCap,
  ChevronDown,
  ChevronUp,
  Globe,
  MessageCircle,
  X,
  Send,
  Sparkles,
} from "lucide-react";

type Lesson = {
  cat: string;
  titleEn: string;
  titleNe: string;
  bodyEn: string;
  bodyNe: string;
  takeawayEn: string;
  takeawayNe: string;
  wikiTopicEn: string;
  wikiTopicNe?: string;
  researchQuery: string;
  keywords: string[];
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
    wikiTopicEn: "Exchange rate",
    wikiTopicNe: "विनिमय दर",
    researchQuery: "exchange rate determination Nepal",
    keywords: ["exchange rate", "forex", "currency", "विनिमय दर", "dollar", "rupee"],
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
    wikiTopicEn: "Nepal Rastra Bank",
    wikiTopicNe: "नेपाल राष्ट्र बैंक",
    researchQuery: "Nepal Rastra Bank foreign exchange rate policy",
    keywords: ["nrb", "buying", "selling", "buy", "sell", "नेपाल राष्ट्र बैंक", "राष्ट्र बैंक"],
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
    wikiTopicEn: "Japanese yen",
    wikiTopicNe: "जापानी येन",
    researchQuery: "foreign exchange quotation conventions currency units",
    keywords: ["jpy", "yen", "krw", "won", "inr", "unit", "इकाइ"],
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
    wikiTopicEn: "Remittance",
    wikiTopicNe: "रेमिट्यान्स",
    researchQuery: "remittance fees exchange rate markup migrant workers",
    keywords: ["fee", "fees", "markup", "fixed fee", "percent", "शुल्क", "मार्कअप"],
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
    wikiTopicEn: "Effective exchange rate",
    wikiTopicNe: "विनिमय दर",
    researchQuery: "effective exchange rate measurement remittance cost",
    keywords: ["effective rate", "effective exchange", "प्रभावकारी दर", "effective"],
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
    wikiTopicEn: "Remittance",
    wikiTopicNe: "रेमिट्यान्स",
    researchQuery: "remittance costs savings remittance corridors",
    keywords: ["save money", "saving", "remit", "remittance", "cheap", "बचत", "रेमिट"],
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
    wikiTopicEn: "Freelancer",
    wikiTopicNe: "फ्रिलान्सर",
    researchQuery: "freelancer cross border payments Nepal digital platforms",
    keywords: ["freelancer", "payout", "swift", "wise", "remitly", "payoneer", "फ्रिलान्सर", "पेआउट"],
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
    wikiTopicEn: "Withholding tax",
    wikiTopicNe: "कर",
    researchQuery: "withholding tax cross border services W-8BEN",
    keywords: ["tax", "withholding", "w8ben", "invoice", "कर", "रोक्का"],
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
    wikiTopicEn: "Bank statement",
    wikiTopicNe: "बैंक",
    researchQuery: "remittance receipt transparency financial literacy migrants",
    keywords: ["receipt", "statement", "रसिद", "बैंक स्टेटमेन्ट"],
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
    wikiTopicEn: "Financial literacy",
    wikiTopicNe: "वित्तीय साक्षरता",
    researchQuery: "financial literacy remittance decisions migrants",
    keywords: ["ai", "financial literacy", "साक्षरता", "wisexp ai"],
  },
];

type WikiState = {
  loading: boolean;
  title?: string;
  extract?: string;
  url?: string;
  source?: string;
  error?: string;
};
type Paper = { title: string; authors: string; year: string | number; journal: string; url: string };
type FinderResult = { title: string; extract: string; url: string };
type FinderMsg = {
  role: "user" | "bot";
  text: string;
  results?: FinderResult[];
  lessonMatch?: Lesson;
  provider?: string;
};

function isGreeting(q: string) {
  const t = q.trim().toLowerCase();
  return /^(hi|hello|hey|ok|okay|thanks|thank you|bye|नमस्ते|नमस्कार|हेलो|धन्यवाद|हो)$/.test(t);
}

export default function LearnPage() {
  const { lang } = useLang();
  const isNe = lang === "ne";

  const [wiki, setWiki] = useState<Record<number, WikiState>>({});
  const [papers, setPapers] = useState<Record<number, Paper[] | "loading" | "error">>({});
  const [showRefs, setShowRefs] = useState<Record<number, boolean>>({});

  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [finderMsgs, setFinderMsgs] = useState<FinderMsg[]>([]);
  const [finding, setFinding] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [finderMsgs, finding, open]);

  useEffect(() => {
    let cancelled = false;
    async function loadAll() {
      for (let i = 0; i < LESSONS.length; i++) {
        if (cancelled) return;
        const l = LESSONS[i];
        const topic = isNe && l.wikiTopicNe ? l.wikiTopicNe : l.wikiTopicEn;
        setWiki((w) => ({ ...w, [i]: { loading: true } }));
        try {
          const res = await fetch(
            `/api/learn/wiki?topic=${encodeURIComponent(topic)}&lang=${isNe ? "ne" : "en"}`
          );
          const json = await res.json();
          if (cancelled) return;
          setWiki((w) => ({
            ...w,
            [i]: {
              loading: false,
              title: json.title,
              extract: json.extract,
              url: json.url,
              source: json.source,
              error: json.error,
            },
          }));
        } catch (e: any) {
          if (!cancelled) setWiki((w) => ({ ...w, [i]: { loading: false, error: e.message } }));
        }
        await new Promise((r) => setTimeout(r, 250));
      }
    }
    loadAll();
    return () => { cancelled = true; };
  }, [isNe]);

  async function toggleRefs(idx: number) {
    const isOpen = !!showRefs[idx];
    setShowRefs((s) => ({ ...s, [idx]: !isOpen }));
    if (!isOpen && !papers[idx]) {
      setPapers((p) => ({ ...p, [idx]: "loading" }));
      try {
        const res = await fetch(
          `/api/learn/research?q=${encodeURIComponent(LESSONS[idx].researchQuery)}&rows=3`
        );
        const json = await res.json();
        setPapers((p) => ({ ...p, [idx]: json.papers || [] }));
      } catch {
        setPapers((p) => ({ ...p, [idx]: "error" }));
      }
    }
  }

  // RAG Flow: greeting → lesson → Wikipedia → Ollama/Groq synthesis
  async function runFinder(query: string) {
    const text = query.trim();
    if (!text || finding) return;
    setQ("");
    setFinderMsgs((m) => [...m, { role: "user", text }]);
    setFinding(true);

    const lower = text.toLowerCase();

    if (isGreeting(text)) {
      setFinderMsgs((m) => [
        ...m,
        {
          role: "bot",
          text: isNe
            ? "नमस्ते! वित्तीय शब्द लेख्नुहोस् — जस्तै: inflation, SWIFT, fixed deposit, remittance, mutual fund।"
            : "Hello! Type a finance term — e.g. inflation, SWIFT, fixed deposit, remittance, mutual fund.",
        },
      ]);
      setFinding(false);
      return;
    }

    const matched = LESSONS.find((l) => {
      const kw = l.keywords || [];
      return (
        kw.some((k) => lower.includes(k.toLowerCase())) ||
        l.titleEn.toLowerCase().includes(lower) ||
        l.titleNe.toLowerCase().includes(lower)
      );
    });

    let wikiContext: any = null;
    let lessonContext: any = null;

    if (matched) {
      lessonContext = {
        lesson: {
          title: isNe ? matched.titleNe : matched.titleEn,
          body: isNe ? matched.bodyNe : matched.bodyEn,
          takeaway: isNe ? matched.takeawayNe : matched.takeawayEn,
        },
      };
      setFinderMsgs((m) => [
        ...m,
        {
          role: "bot",
          text: isNe
            ? `सिकाइ केन्द्रको यो पाठ सम्बन्धित छ: "${matched.titleNe}"`
            : `This lesson in the Learning Center is related: "${matched.titleEn}"`,
          lessonMatch: matched,
        },
      ]);
    } else {
      try {
        const res = await fetch(
          `/api/learn/finder?q=${encodeURIComponent(text)}&lang=${isNe ? "ne" : "en"}`
        );
        const json = await res.json();
        const results: FinderResult[] = json.results || [];
        if (results.length > 0) {
          wikiContext = {
            wiki: results.slice(0, 2).map((r) => ({
              title: r.title,
              extract: r.extract,
            })),
          };
          setFinderMsgs((m) => [
            ...m,
            {
              role: "bot",
              text: isNe
                ? `Wikipedia मा "${text}" सँग सम्बन्धित नतिजा:`
                : `Wikipedia results related to "${text}":`,
              results: results.slice(0, 2),
            },
          ]);
        }
      } catch {}
    }

    // Ask Ollama (local) or Groq to synthesize an answer
    try {
      const res = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: text,
          lang: isNe ? "ne" : "en",
          context: {
            ...(lessonContext || {}),
            ...(wikiContext || {}),
            source: "learn-finder",
          },
        }),
      });
      const json = await res.json();
      if (json.answer) {
        setFinderMsgs((m) => [
          ...m,
          {
            role: "bot",
            text: json.answer,
            provider: json.usedProvider,
          },
        ]);
      } else if (!matched && !wikiContext) {
        setFinderMsgs((m) => [
          ...m,
          {
            role: "bot",
            text: isNe
              ? `"${text}" का लागि कुनै वित्तीय परिभाषा भेटिएन। जस्तै: inflation, SWIFT, fixed deposit, mutual fund प्रयास गर्नुहोस्।`
              : `No finance definition found for "${text}". Try terms like inflation, SWIFT, fixed deposit, mutual fund.`,
          },
        ]);
      }
    } catch {
      if (!matched && !wikiContext) {
        setFinderMsgs((m) => [
          ...m,
          { role: "bot", text: isNe ? "खोजी गर्न सकिएन।" : "Search failed." },
        ]);
      }
    } finally {
      setFinding(false);
    }
  }

  return (
    <main className="min-h-screen pb-24">
      <Header
        title={isNe ? "सिकाइ केन्द्र" : "Learning Center"}
        subtitle={
          isNe
            ? "विनिमय दर, रेमिट शुल्क र फ्रिलान्सर पेआउटको आधारभूत ज्ञान"
            : "Understand exchange rates, remittance fees, and freelancer payouts"
        }
      />

      <div className="p-5 lg:p-6 max-w-[1300px] mx-auto">
        <div className="grid md:grid-cols-2 gap-4">
          {LESSONS.map((l, i) => {
            const w = wiki[i];
            const p = papers[i];
            const refsOpen = !!showRefs[i];
            return (
              <article key={i} className="card p-5 space-y-3 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] uppercase tracking-wide font-semibold text-[#2563EB] bg-[#EFF6FF] px-2 py-0.5 rounded">
                      {l.cat}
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

                <div className="rounded-lg border border-slate-200 p-3 text-xs bg-white">
                  <p className="font-semibold text-[#0F172A] flex items-center gap-1.5 mb-1">
                    <Globe size={13} className="text-[#2563EB]" />
                    {isNe ? "विकिपिडिया परिभाषा" : "Wikipedia definition"}
                  </p>
                  {w?.loading ? (
                    <p className="text-slate-400">{isNe ? "लोड हुँदैछ..." : "Loading..."}</p>
                  ) : w?.extract ? (
                    <>
                      <p className="text-slate-600 leading-relaxed line-clamp-4">{w.extract}</p>
                      {w.url && (
                        <a
                          href={w.url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-[#2563EB] hover:underline mt-1 font-medium"
                        >
                          {isNe ? "विकिपिडियामा पढ्नुहोस्" : "Read on Wikipedia"}
                          <ExternalLink size={11} />
                        </a>
                      )}
                    </>
                  ) : (
                    <p className="text-slate-400">
                      {isNe ? "परिभाषा उपलब्ध छैन" : "Definition unavailable"}
                    </p>
                  )}
                </div>

                <div>
                  <button
                    onClick={() => toggleRefs(i)}
                    className="text-xs font-medium text-slate-600 hover:text-[#2563EB] flex items-center gap-1.5"
                  >
                    <GraduationCap size={14} />
                    {isNe ? "अनुसन्धान सन्दर्भहरू" : "Academic references"}
                    {refsOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                  </button>

                  {refsOpen && (
                    <div className="mt-2 rounded-lg bg-slate-50 border border-slate-200 p-3 text-xs space-y-2">
                      {p === "loading" ? (
                        <p className="text-slate-400">
                          {isNe ? "सन्दर्भ लोड हुँदैछ..." : "Loading references..."}
                        </p>
                      ) : p === "error" ? (
                        <p className="text-red-500">
                          {isNe ? "सन्दर्भ लोड गर्न सकिएन" : "Failed to load references"}
                        </p>
                      ) : Array.isArray(p) && p.length === 0 ? (
                        <p className="text-slate-400">
                          {isNe ? "कुनै सन्दर्भ भेटिएन" : "No references found"}
                        </p>
                      ) : (
                        (p as Paper[]).map((paper, k) => (
                          <div key={k} className="border-l-2 border-[#2563EB]/30 pl-2">
                            <a
                              href={paper.url}
                              target="_blank"
                              rel="noreferrer"
                              className="font-medium text-[#0F172A] hover:text-[#2563EB] inline-flex items-start gap-1"
                            >
                              {paper.title}
                              <ExternalLink size={10} className="mt-0.5 flex-shrink-0" />
                            </a>
                            <p className="text-[10px] text-slate-500 mt-0.5">
                              {paper.authors}
                              {paper.authors && paper.year ? " · " : ""}
                              {paper.year}
                              {paper.journal ? ` · ${paper.journal}` : ""}
                            </p>
                          </div>
                        ))
                      )}
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </div>

      {/* Floating Finance Finder Bot (RAG via Ollama/Groq) */}
      <div className="fixed bottom-5 right-5 z-40 flex flex-col items-end gap-3">
        {open && (
          <div className="w-[360px] max-w-[calc(100vw-2rem)] bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col">
            <div className="bg-gradient-to-r from-[#2563EB] to-[#1D4ED8] text-white px-4 py-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles size={16} />
                <div>
                  <p className="text-sm font-semibold">
                    {isNe ? "फाइनान्स फाइन्डर" : "Finance Topic Finder"}
                  </p>
                  <p className="text-[10px] text-blue-100">
                    {isNe
                      ? "शब्द खोज्नुहोस् — Wikipedia + AI सँग"
                      : "Search finance terms — Wikipedia + AI"}
                  </p>
                </div>
              </div>
              <button onClick={() => setOpen(false)} className="text-blue-100 hover:text-white">
                <X size={18} />
              </button>
            </div>

            <div ref={scrollRef} className="p-3 h-72 overflow-y-auto space-y-3 bg-slate-50">
              {finderMsgs.length === 0 && (
                <div className="text-xs text-slate-500 space-y-2">
                  <p>
                    {isNe
                      ? "कुनै पनि वित्तीय शब्द लेख्नुहोस् — जस्तै:"
                      : "Type any finance term — e.g.:"}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {(isNe
                      ? ["मुद्रास्फीति", "SWIFT", "मुद्दती खाता", "रेमिट्यान्स", "सेयर बजार"]
                      : ["Inflation", "SWIFT", "Fixed deposit", "Remittance", "Stock market"]
                    ).map((s) => (
                      <button
                        key={s}
                        onClick={() => runFinder(s)}
                        className="px-2 py-1 rounded-full bg-white border border-slate-200 hover:border-[#2563EB] hover:text-[#2563EB] text-[11px]"
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {finderMsgs.map((m, i) => (
                <div
                  key={i}
                  className={`text-xs rounded-xl px-3 py-2 max-w-[90%] ${
                    m.role === "user"
                      ? "bg-[#2563EB] text-white ml-auto"
                      : "bg-white border border-slate-200 text-slate-700"
                  }`}
                >
                  <p className="whitespace-pre-wrap">{m.text}</p>

                  {m.lessonMatch && (
                    <div className="mt-2 pt-2 border-t border-slate-100 text-[11px] text-slate-600">
                      <p className="font-semibold text-[#0F172A]">
                        {isNe ? m.lessonMatch.titleNe : m.lessonMatch.titleEn}
                      </p>
                      <p className="mt-0.5">
                        {isNe ? m.lessonMatch.takeawayNe : m.lessonMatch.takeawayEn}
                      </p>
                    </div>
                  )}

                  {m.results && m.results.length > 0 && (
                    <div className="mt-2 space-y-2">
                      {m.results.map((r, k) => (
                        <div key={k} className="bg-slate-50 rounded-lg p-2 border border-slate-100">
                          <a
                            href={r.url}
                            target="_blank"
                            rel="noreferrer"
                            className="font-semibold text-[#2563EB] hover:underline inline-flex items-center gap-1"
                          >
                            {r.title}
                            <ExternalLink size={10} />
                          </a>
                          <p className="text-[11px] text-slate-600 mt-1 line-clamp-4">{r.extract}</p>
                        </div>
                      ))}
                    </div>
                  )}

                  {m.provider && (
                    <span className="inline-block mt-1.5 text-[9px] px-1.5 py-0.5 rounded bg-[#EFF6FF] text-[#2563EB] font-semibold">
                      {m.provider === "ollama" ? "Ollama (local)" : m.provider}
                    </span>
                  )}
                </div>
              ))}

              {finding && (
                <div className="text-xs text-slate-400 flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#2563EB] animate-bounce" />
                  <span className="w-1.5 h-1.5 rounded-full bg-[#2563EB] animate-bounce" style={{ animationDelay: "0.15s" }} />
                  <span className="w-1.5 h-1.5 rounded-full bg-[#2563EB] animate-bounce" style={{ animationDelay: "0.3s" }} />
                  {isNe ? "खोज्दैछ..." : "Searching..."}
                </div>
              )}
            </div>

            <div className="p-2.5 border-t border-slate-200 flex gap-2 bg-white">
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && runFinder(q)}
                placeholder={isNe ? "वित्तीय शब्द खोज्नुहोस्..." : "Search finance term..."}
                className="flex-1 border border-slate-200 rounded-lg px-3 py-2 text-xs outline-none focus:ring-2 focus:ring-[#2563EB]/20"
              />
              <button
                onClick={() => runFinder(q)}
                disabled={finding || !q.trim()}
                className="btn-primary text-xs px-3 flex items-center gap-1 disabled:opacity-50"
              >
                <Send size={13} />
              </button>
            </div>
          </div>
        )}

        <button
          onClick={() => setOpen((o) => !o)}
          className="w-14 h-14 rounded-full bg-[#2563EB] text-white shadow-lg hover:bg-[#1D4ED8] flex items-center justify-center transition"
          title={isNe ? "फाइनान्स फाइन्डर" : "Finance Topic Finder"}
        >
          {open ? <X size={22} /> : <MessageCircle size={22} />}
        </button>
      </div>
    </main>
  );
}
