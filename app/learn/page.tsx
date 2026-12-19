"use client";
import Header from "@/components/layout/Header";
import { useLang } from "@/lib/i18n/LanguageContext";

export default function LearnPage() {
  const { lang } = useLang();

  const articles =
    lang === "ne"
      ? [
          { title: "à¤µà¤¿à¤¨à¤¿à¤®à¤¯ à¤¦à¤° à¤­à¤¨à¥‡à¤•à¥‹ à¤•à¥‡ à¤¹à¥‹?", body: "à¤µà¤¿à¤¨à¤¿à¤®à¤¯ à¤¦à¤° à¤­à¤¨à¥‡à¤•à¥‹ à¤à¤• à¤¦à¥‡à¤¶à¤•à¥‹ à¤®à¥à¤¦à¥à¤°à¤¾ à¤…à¤°à¥à¤•à¥‹ à¤¦à¥‡à¤¶à¤•à¥‹ à¤®à¥à¤¦à¥à¤°à¤¾à¤®à¤¾ à¤¸à¤¾à¤Ÿà¥à¤¨à¥‡ à¤¦à¤° à¤¹à¥‹à¥¤ NRB à¤²à¥‡ à¤¦à¥ˆà¤¨à¤¿à¤• à¤–à¤°à¤¿à¤¦ (buy) à¤° à¤¬à¤¿à¤•à¥à¤°à¥€ (sell) à¤¦à¤° à¤ªà¥à¤°à¤•à¤¾à¤¶à¤¿à¤¤ à¤—à¤°à¥à¤›à¥¤" },
          { title: "à¤ªà¥à¤°à¥‹à¤­à¤¾à¤‡à¤¡à¤°à¤•à¥‹ à¤¦à¤° NRB à¤­à¤¨à¥à¤¦à¤¾ à¤•à¤¿à¤¨ à¤«à¤°à¤• à¤¹à¥à¤¨à¥à¤›?", body: "à¤°à¥‡à¤®à¤¿à¤Ÿ à¤•à¤®à¥à¤ªà¤¨à¥€à¤¹à¤°à¥‚à¤²à¥‡ NRB à¤¦à¤°à¤®à¤¾ à¤†à¤«à¥à¤¨à¥‹ à¤®à¤¾à¤°à¥à¤•à¤…à¤ª à¤¥à¤ªà¥à¤›à¤¨à¥ à¤° à¤¸à¥‡à¤µà¤¾ à¤¶à¥à¤²à¥à¤• à¤²à¤¿à¤¨à¥à¤›à¤¨à¥à¥¤ à¤¤à¥à¤¯à¤¸à¥ˆà¤²à¥‡ à¤¤à¤ªà¤¾à¤ˆà¤‚à¤•à¥‹ à¤ªà¤°à¤¿à¤µà¤¾à¤°à¤²à¥‡ à¤ªà¥à¤°à¤¾à¤ªà¥à¤¤ à¤—à¤°à¥à¤¨à¥‡ à¤°à¤•à¤® NRB à¤¸à¤¨à¥à¤¦à¤°à¥à¤­ à¤­à¤¨à¥à¤¦à¤¾ à¤•à¤® à¤¹à¥à¤¨ à¤¸à¤•à¥à¤›à¥¤" },
          { title: "à¤ªà¥à¤°à¤­à¤¾à¤µà¤•à¤¾à¤°à¥€ à¤¦à¤° (Effective Rate) à¤­à¤¨à¥‡à¤•à¥‹ à¤•à¥‡ à¤¹à¥‹?", body: "à¤•à¥à¤² à¤ªà¤ à¤¾à¤à¤•à¥‹ à¤°à¤•à¤® à¤° à¤ªà¤°à¤¿à¤µà¤¾à¤°à¤²à¥‡ à¤µà¤¾à¤¸à¥à¤¤à¤µà¤®à¤¾ à¤ªà¤¾à¤à¤•à¥‹ à¤°à¤•à¤®à¤•à¥‹ à¤…à¤¨à¥à¤ªà¤¾à¤¤à¤²à¤¾à¤ˆ à¤ªà¥à¤°à¤­à¤¾à¤µà¤•à¤¾à¤°à¥€ à¤¦à¤° à¤­à¤¨à¤¿à¤¨à¥à¤›à¥¤ à¤¯à¤¸à¤²à¥‡ à¤¸à¤¬à¥ˆ à¤¶à¥à¤²à¥à¤• à¤¸à¤®à¤¾à¤µà¥‡à¤¶ à¤—à¤°à¥à¤›à¥¤" },
          { title: "à¤¸à¥à¤¥à¤¿à¤° à¤¶à¥à¤²à¥à¤• à¤° FX à¤®à¤¾à¤°à¥à¤•à¤…à¤ª", body: "à¤¸à¥à¤¥à¤¿à¤° à¤¶à¥à¤²à¥à¤• à¤­à¤¨à¥‡à¤•à¥‹ à¤ªà¥à¤°à¤¤à¥à¤¯à¥‡à¤• à¤Ÿà¥à¤°à¤¾à¤¨à¥à¤¸à¤«à¤°à¤®à¤¾ à¤²à¤¾à¤—à¥à¤¨à¥‡ à¤¨à¤¿à¤¶à¥à¤šà¤¿à¤¤ à¤°à¤•à¤® à¤¹à¥‹à¥¤ FX à¤®à¤¾à¤°à¥à¤•à¤…à¤ª à¤­à¤¨à¥‡à¤•à¥‹ à¤µà¤¿à¤¨à¤¿à¤®à¤¯ à¤¦à¤°à¤®à¤¾ à¤¥à¤ªà¤¿à¤à¤•à¥‹ à¤ªà¥à¤°à¤¤à¤¿à¤¶à¤¤ à¤¹à¥‹à¥¤" },
          { title: "à¤«à¥à¤°à¤¿à¤²à¤¾à¤¨à¥à¤¸à¤° à¤ªà¥‡à¤†à¤‰à¤Ÿ", body: "à¤«à¥à¤°à¤¿à¤²à¤¾à¤¨à¥à¤¸à¤°à¤¹à¤°à¥‚à¤²à¥‡ à¤µà¤¿à¤¦à¥‡à¤¶à¥€ à¤®à¥à¤¦à¥à¤°à¤¾à¤®à¤¾ à¤‡à¤¨à¤­à¥à¤µà¤¾à¤‡à¤¸ à¤—à¤°à¥à¤›à¤¨à¥à¥¤ à¤ªà¥‡à¤†à¤‰à¤Ÿ à¤®à¤¾à¤§à¥à¤¯à¤® à¤…à¤¨à¥à¤¸à¤¾à¤° à¤¶à¥à¤²à¥à¤• à¤° à¤¦à¤° à¤«à¤°à¤• à¤¹à¥à¤¨à¥à¤›à¥¤ wiseXP à¤²à¥‡ à¤ªà¥à¤°à¤¤à¥à¤¯à¥‡à¤• à¤®à¤¾à¤§à¥à¤¯à¤®à¤•à¥‹ à¤µà¤¾à¤¸à¥à¤¤à¤µà¤¿à¤• à¤¨à¤¤à¤¿à¤œà¤¾ à¤¦à¥‡à¤–à¤¾à¤‰à¤à¤›à¥¤" },
        ]
      : [
          { title: "What is an exchange rate?", body: "An exchange rate is the value of one currency against another. Nepal Rastra Bank publishes daily buying and selling rates as official references." },
          { title: "Why is my provider's rate different from NRB?", body: "Remittance providers add a markup to the reference rate and charge service fees. That's why your family may receive less than the NRB reference estimate." },
          { title: "What is an effective exchange rate?", body: "The effective rate is the net NPR received divided by the amount sent. It reflects all fees and markups combined." },
          { title: "Fixed fees vs FX markup", body: "A fixed fee is a flat charge per transfer. An FX markup is a percentage added to the exchange rate." },
          { title: "Freelancer payouts", body: "Freelancers invoice in foreign currencies. Each payout method (Wise, Payoneer, SWIFT) has different fees and rates. wiseXP shows what actually lands in NPR." },
        ];

  return (
    <main className="min-h-screen">
        <Header
          title={lang === "ne" ? "à¤¸à¤¿à¤•à¤¾à¤‡" : "Learn"}
          subtitle={
            lang === "ne"
              ? "à¤µà¤¿à¤¨à¤¿à¤®à¤¯ à¤¦à¤° à¤° à¤°à¥‡à¤®à¤¿à¤Ÿà¥à¤¯à¤¾à¤¨à¥à¤¸à¤•à¤¾ à¤†à¤§à¤¾à¤°à¤­à¥‚à¤¤ à¤•à¥à¤°à¤¾ à¤¬à¥à¤à¥à¤¨à¥à¤¹à¥‹à¤¸à¥"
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
  );
}
