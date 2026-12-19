"use client";
import Sidebar from "@/components/layout/Sidebar";
import Header from "@/components/layout/Header";
import { useLang } from "@/lib/i18n/LanguageContext";

export default function LearnPage() {
  const { lang } = useLang();

  const articles =
    lang === "ne"
      ? [
          { title: "विनिमय दर भनेको के हो?", body: "विनिमय दर भनेको एक देशको मुद्रा अर्को देशको मुद्रामा साट्ने दर हो। NRB ले दैनिक खरिद (buy) र बिक्री (sell) दर प्रकाशित गर्छ।" },
          { title: "प्रोभाइडरको दर NRB भन्दा किन फरक हुन्छ?", body: "रेमिट कम्पनीहरूले NRB दरमा आफ्नो मार्कअप थप्छन् र सेवा शुल्क लिन्छन्। त्यसैले तपाईंको परिवारले प्राप्त गर्ने रकम NRB सन्दर्भ भन्दा कम हुन सक्छ।" },
          { title: "प्रभावकारी दर (Effective Rate) भनेको के हो?", body: "कुल पठाएको रकम र परिवारले वास्तवमा पाएको रकमको अनुपातलाई प्रभावकारी दर भनिन्छ। यसले सबै शुल्क समावेश गर्छ।" },
          { title: "स्थिर शुल्क र FX मार्कअप", body: "स्थिर शुल्क भनेको प्रत्येक ट्रान्सफरमा लाग्ने निश्चित रकम हो। FX मार्कअप भनेको विनिमय दरमा थपिएको प्रतिशत हो।" },
          { title: "फ्रिलान्सर पेआउट", body: "फ्रिलान्सरहरूले विदेशी मुद्रामा इनभ्वाइस गर्छन्। पेआउट माध्यम अनुसार शुल्क र दर फरक हुन्छ। wiseXP ले प्रत्येक माध्यमको वास्तविक नतिजा देखाउँछ।" },
        ]
      : [
          { title: "What is an exchange rate?", body: "An exchange rate is the value of one currency against another. Nepal Rastra Bank publishes daily buying and selling rates as official references." },
          { title: "Why is my provider's rate different from NRB?", body: "Remittance providers add a markup to the reference rate and charge service fees. That's why your family may receive less than the NRB reference estimate." },
          { title: "What is an effective exchange rate?", body: "The effective rate is the net NPR received divided by the amount sent. It reflects all fees and markups combined." },
          { title: "Fixed fees vs FX markup", body: "A fixed fee is a flat charge per transfer. An FX markup is a percentage added to the exchange rate." },
          { title: "Freelancer payouts", body: "Freelancers invoice in foreign currencies. Each payout method (Wise, Payoneer, SWIFT) has different fees and rates. wiseXP shows what actually lands in NPR." },
        ];

  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <main className="flex-1">
        <Header
          title={lang === "ne" ? "सिकाइ" : "Learn"}
          subtitle={
            lang === "ne"
              ? "विनिमय दर र रेमिट्यान्सका आधारभूत कुरा बुझ्नुहोस्"
              : "Understand the basics of exchange rates and remittances"
          }
        />
        <section className="p-8 grid md:grid-cols-2 gap-4">
          {articles.map((a, i) => (
            <article key={i} className="card p-5">
              <h2 className="font-bold text-lg text-[#0F172A]">{a.title}</h2>
              <p className="text-sm text-slate-600 mt-2 leading-relaxed">{a.body}</p>
            </article>
          ))}
        </section>
      </main>
    </div>
  );
}