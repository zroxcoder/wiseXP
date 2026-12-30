"use client";
import Header from "@/components/layout/Header";
import { useLang } from "@/lib/i18n/LanguageContext";

export default function PrivacyPage() {
  const { lang } = useLang();
  const isNe = lang === "ne";

  const sections = [
    {
      titleEn: "1. Our privacy principle",
      titleNe: "१. हाम्रो गोपनीयता सिद्धान्त",
      bodyEn:
        "wiseXP is built to keep your financial calculations private. You do not need an account, and your saved transfers and invoices stay in your own browser (IndexedDB) — they are not uploaded to our servers.",
      bodyNe:
        "wiseXP तपाईंको वित्तीय हिसाब निजी राख्न बनाइएको हो। खाता चाहिँदैन, र तपाईंका सेभ गरिएका ट्रान्सफर र इनभ्वाइस तपाईंको ब्राउजरमै (IndexedDB) रहन्छन् — हाम्रो सर्भरमा अपलोड हुँदैनन्।",
    },
    {
      titleEn: "2. What we do not collect",
      titleNe: "२. हामी के संकलन गर्दैनौं",
      bodyEn:
        "We do not collect your name, email, phone number, bank details, or government ID for using the MVP. We do not sell personal data.",
      bodyNe:
        "MVP प्रयोग गर्न हामी तपाईंको नाम, इमेल, फोन नम्बर, बैंक विवरण वा सरकारी परिचयपत्र संकलन गर्दैनौं। हामी व्यक्तिगत डाटा बेच्दैनौं।",
    },
    {
      titleEn: "3. What may be processed to run the app",
      titleNe: "३. एप चलाउन के प्रशोधन हुन सक्छ",
      bodyEn:
        "When you use wiseXP AI or Learning Center search, your question and relevant pre-calculated context may be sent to our server route and to the configured AI provider (Groq, or a local Ollama instance). We do not attach personal identity to those requests.",
      bodyNe:
        "wiseXP AI वा सिकाइ खोज प्रयोग गर्दा तपाईंको प्रश्न र सम्बन्धित पहिले नै हिसाब गरिएको सन्दर्भ हाम्रो सर्भर र कन्फिगर गरिएको AI प्रोभाइडर (Groq वा स्थानीय Ollama) मा पठाउन सकिन्छ। हामी ती अनुरोधसँग व्यक्तिगत परिचय जोड्दैनौं।",
    },
    {
      titleEn: "4. External data sources",
      titleNe: "४. बाह्य डाटा स्रोतहरू",
      bodyEn:
        "wiseXP fetches public exchange rates and finance references from Nepal Rastra Bank, Frankfurter, Wikipedia, and Crossref, and (optionally) live quotes from Wise. These requests are made server-side where possible.",
      bodyNe:
        "wiseXP ले नेपाल राष्ट्र बैंक, Frankfurter, Wikipedia र Crossref बाट सार्वजनिक विनिमय दर र वित्तीय सन्दर्भ ल्याउँछ, र (वैकल्पिक रूपमा) Wise बाट लाइभ कोट लिन्छ। यी अनुरोध सम्भव भएसम्म सर्भर-साइडबाट हुन्छन्।",
    },
    {
      titleEn: "5. Local storage & clearing data",
      titleNe: "५. स्थानीय भण्डारण र डाटा मेटाउने",
      bodyEn:
        "Your saved transfers and invoices live in IndexedDB. Clearing your browser data removes them permanently. Because we do not keep a server copy, we cannot recover them.",
      bodyNe:
        "तपाईंका सेभ गरिएका ट्रान्सफर र इनभ्वाइस IndexedDB मा रहन्छन्। ब्राउजर डाटा खाली गर्दा ती स्थायी रूपमा हट्छन्। हामीसँग सर्भर प्रतिलिपि नभएकाले हामी पुनःप्राप्त गर्न सक्दैनौं।",
    },
    {
      titleEn: "6. Cookies & analytics",
      titleNe: "६. कुकीज र एनालिटिक्स",
      bodyEn:
        "The MVP does not require tracking cookies. If we add privacy-friendly analytics in the future, this policy will be updated before launch.",
      bodyNe:
        "MVP लाई ट्र्याकिङ कुकी चाहिँदैन। भविष्यमा गोपनीयता-मैत्री एनालिटिक्स थपेमा प्रक्षेपण अघि यो नीति अद्यावधिक गरिनेछ।",
    },
    {
      titleEn: "7. Contact",
      titleNe: "७. सम्पर्क",
      bodyEn:
        "For privacy questions, contact the wiseXP team at the email listed on the project repository.",
      bodyNe:
        "गोपनीयता सम्बन्धी प्रश्नका लागि परियोजना रिपोजिटरीमा उल्लेख गरिएको इमेलमार्फत wiseXP टोलीलाई सम्पर्क गर्नुहोस्।",
    },
  ];

  return (
    <main className="min-h-screen pb-12">
      <Header
        title={isNe ? "गोपनीयता नीति" : "Privacy Policy"}
        subtitle={
          isNe
            ? "तपाईंको डाटा कहाँ रहन्छ र हामी के गर्दैनौं"
            : "Where your data lives — and what we do not do"
        }
      />
      <div className="p-5 lg:p-8 max-w-[900px] mx-auto space-y-4">
        <div className="rounded-xl bg-[#EFF6FF] border border-blue-100 p-4 text-xs text-slate-700 leading-relaxed">
          {isNe
            ? "अन्तिम अद्यावधिक: MVP प्रक्षेपण। यो नीति सामान्य जानकारीका लागि हो र कानुनी सल्लाह होइन।"
            : "Last updated: MVP launch. This policy is for general transparency and is not legal advice."}
        </div>

        {sections.map((s, i) => (
          <section key={i} className="card p-5">
            <h2 className="font-bold text-[#0F172A] text-base">
              {isNe ? s.titleNe : s.titleEn}
            </h2>
            <p className="text-sm text-slate-600 mt-2 leading-relaxed">
              {isNe ? s.bodyNe : s.bodyEn}
            </p>
          </section>
        ))}
      </div>
    </main>
  );
}
