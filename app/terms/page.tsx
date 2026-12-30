"use client";
import Header from "@/components/layout/Header";
import { useLang } from "@/lib/i18n/LanguageContext";

export default function TermsPage() {
  const { lang } = useLang();
  const isNe = lang === "ne";

  const sections = [
    {
      titleEn: "1. What wiseXP is",
      titleNe: "१. wiseXP के हो",
      bodyEn:
        "wiseXP is an independent calculation, comparison, receipt, tracking, and educational tool for remittances and freelancer payouts, primarily focused on Nepal. It is not a bank, money transfer operator, or licensed financial advisor.",
      bodyNe:
        "wiseXP रेमिट्यान्स र फ्रिलान्सर पेआउटका लागि स्वतन्त्र गणना, तुलना, रसिद, ट्र्याकिङ र शैक्षिक उपकरण हो, मुख्यतः नेपालमा केन्द्रित। यो बैंक, मनी ट्रान्सफर अपरेटर वा इजाजतप्राप्त वित्तीय सल्लाहकार होइन।",
    },
    {
      titleEn: "2. Estimates only",
      titleNe: "२. अनुमान मात्र",
      bodyEn:
        "All amounts, fees, effective rates, and receipts shown by wiseXP are estimates based on NRB reference rates and values you enter. Actual provider quotes, bank credits, and taxes may differ. Always confirm the final amount with your provider or bank before sending money.",
      bodyNe:
        "wiseXP ले देखाउने सबै रकम, शुल्क, प्रभावकारी दर र रसिदहरू NRB सन्दर्भ दर र तपाईंले भर्नुभएको मानमा आधारित अनुमान हुन्। वास्तविक प्रोभाइडर कोट, बैंक क्रेडिट र कर फरक हुन सक्छन्। पैसा पठाउनुअघि अन्तिम रकम प्रोभाइडर वा बैंकसँग पक्का गर्नुहोस्।",
    },
    {
      titleEn: "3. No financial or investment advice",
      titleNe: "३. वित्तीय वा लगानी सल्लाह होइन",
      bodyEn:
        "Content in the Learning Center and wiseXP AI is general financial education, not personalized advice. For investment, tax, or legal decisions, consult a licensed professional.",
      bodyNe:
        "सिकाइ केन्द्र र wiseXP AI मा रहेको सामग्री सामान्य वित्तीय शिक्षा हो, व्यक्तिगत सल्लाह होइन। लगानी, कर वा कानुनी निर्णयका लागि इजाजतप्राप्त पेशेवरसँग परामर्श गर्नुहोस्।",
    },
    {
      titleEn: "4. AI limitations",
      titleNe: "४. AI का सीमाहरू",
      bodyEn:
        "wiseXP AI explains pre-calculated values and live NRB snapshots, and answers general finance questions. It can still make mistakes in explanation. Do not rely on it as a sole source for financial decisions or as proof of an actual transfer.",
      bodyNe:
        "wiseXP AI ले पहिले नै हिसाब गरिएका मान र लाइभ NRB स्न्यापसट बुझाउँछ, र सामान्य वित्तीय प्रश्नको उत्तर दिन्छ। बुझाइमा गल्ती हुन सक्छ। वित्तीय निर्णयको एकमात्र स्रोत वा वास्तविक ट्रान्सफरको प्रमाणका रूपमा यसलाई भर पर्नुहोस् न।",
    },
    {
      titleEn: "5. User responsibilities",
      titleNe: "५. प्रयोगकर्ताको जिम्मेवारी",
      bodyEn:
        "You are responsible for the accuracy of the amounts, provider fees, exchange rates, client details, and invoices you enter. Do not use wiseXP to misrepresent transactions or for illegal activity.",
      bodyNe:
        "तपाईंले भर्नुभएको रकम, प्रोभाइडर शुल्क, विनिमय दर, क्लाइन्ट विवरण र इनभ्वाइसको शुद्धताको जिम्मेवारी तपाईंको हो। कारोबारलाई गलत रूपमा प्रस्तुत गर्न वा अवैध गतिविधिका लागि wiseXP प्रयोग नगर्नुहोस्।",
    },
    {
      titleEn: "6. Third-party rates & services",
      titleNe: "६. तेस्रो पक्षका दर र सेवाहरू",
      bodyEn:
        "NRB, Frankfurter, Wise, Wikipedia, Crossref, and AI providers are independent third parties. We do not control their availability, rates, or policies, and we are not responsible for their errors or downtime.",
      bodyNe:
        "NRB, Frankfurter, Wise, Wikipedia, Crossref र AI प्रोभाइडरहरू स्वतन्त्र तेस्रो पक्ष हुन्। हामी तिनीहरूको उपलब्धता, दर वा नीति नियन्त्रण गर्दैनौं, र तिनीहरूको गल्ती वा डाउनटाइमका लागि जिम्मेवार छैनौं।",
    },
    {
      titleEn: "7. Limitation of liability",
      titleNe: "७. दायित्वको सीमा",
      bodyEn:
        "wiseXP is provided “as is” for the MVP. To the maximum extent allowed by law, we are not liable for financial losses, transfer decisions, or damages arising from use of the tool.",
      bodyNe:
        "wiseXP MVP का लागि “जस्ताको तस्तै” उपलब्ध छ। कानुनले अनुमति दिएको अधिकतम सीमासम्म, यो उपकरण प्रयोगबाट हुने वित्तीय नोक्सान, ट्रान्सफर निर्णय वा क्षतिका लागि हामी जिम्मेवार छैनौं।",
    },
    {
      titleEn: "8. Changes",
      titleNe: "८. परिवर्तनहरू",
      bodyEn:
        "We may update these terms as the product evolves. Continued use after updates means you accept the revised terms.",
      bodyNe:
        "उत्पादन विकाससँगै हामी यी सर्तहरू अद्यावधिक गर्न सक्छौं। अद्यावधिकपछि प्रयोग जारी राख्नुभएमा संशोधित सर्तहरू स्वीकार गरेको मानिनेछ।",
    },
  ];

  return (
    <main className="min-h-screen pb-12">
      <Header
        title={isNe ? "सेवा सर्तहरू" : "Terms & Conditions"}
        subtitle={
          isNe
            ? "wiseXP प्रयोग गर्दा लागू हुने सामान्य सर्तहरू"
            : "Simple rules for using wiseXP"
        }
      />
      <div className="p-5 lg:p-8 max-w-[900px] mx-auto space-y-4">
        <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 text-xs text-amber-800 leading-relaxed">
          {isNe
            ? "महत्त्वपूर्ण: wiseXP ले बैंक वा प्रोभाइडरलाई प्रतिस्थापन गर्दैन। अन्तिम रकम सधैं प्रोभाइडर/बैंकसँग पुष्टि गर्नुहोस्।"
            : "Important: wiseXP does not replace your bank or provider. Always confirm the final amount with your provider/bank."}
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
