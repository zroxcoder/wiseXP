import { NextRequest, NextResponse } from "next/server";

// Built-in fallback definitions so cards never show "unavailable"
const FALLBACK: Record<string, { en: string; ne: string; url: string }> = {
  "exchange rate": {
    en: "An exchange rate is the rate at which one currency is exchanged for another. Nepal Rastra Bank (NRB) publishes daily buying and selling rates as official references.",
    ne: "विनिमय दर भनेको एक मुद्रालाई अर्को मुद्रामा साट्ने दर हो। नेपाल राष्ट्र बैंकले दैनिक खरिद र बिक्री दर प्रकाशित गर्छ।",
    url: "https://en.wikipedia.org/wiki/Exchange_rate",
  },
  "nepal rastra bank": {
    en: "Nepal Rastra Bank is the central bank of Nepal. It issues the Nepalese rupee, manages monetary policy, and publishes daily foreign exchange reference rates.",
    ne: "नेपाल राष्ट्र बैंक नेपालको केन्द्रीय बैंक हो। यसले नेपाली रुपैयाँ जारी गर्छ र दैनिक विदेशी विनिमय दर प्रकाशित गर्छ।",
    url: "https://en.wikipedia.org/wiki/Nepal_Rastra_Bank",
  },
  "japanese yen": {
    en: "The Japanese yen (JPY) is the official currency of Japan. NRB quotes it per 10 yen, so divide the amount by 10 before applying the published rate.",
    ne: "जापानी येन (JPY) जापानको आधिकारिक मुद्रा हो। NRB ले १० येनको दरमा प्रकाशित गर्छ, त्यसैले रकमलाई १० ले भाग गरेर दर लागू गर्नुपर्छ।",
    url: "https://en.wikipedia.org/wiki/Japanese_yen",
  },
  "remittance": {
    en: "A remittance is money sent by a migrant worker back to their home country. Fees and FX markups reduce the amount actually received by the family.",
    ne: "रेमिट्यान्स भनेको विदेशमा काम गर्ने व्यक्तिले स्वदेशमा पठाउने पैसा हो। शुल्क र FX मार्कअपले परिवारले पाउने रकम घटाउँछ।",
    url: "https://en.wikipedia.org/wiki/Remittance",
  },
  "effective exchange rate": {
    en: "Effective exchange rate compares the net NPR received with the amount sent. It captures all fees and markups in one number.",
    ne: "प्रभावकारी विनिमय दरले नेट प्राप्त NPR र पठाइएको रकम तुलना गर्छ। यसले सबै शुल्क र मार्कअपलाई एउटै संख्यामा समेट्छ।",
    url: "https://en.wikipedia.org/wiki/Effective_exchange_rate",
  },
  "freelancer": {
    en: "A freelancer works independently for clients, often across borders. Getting paid in Nepal involves payout methods like Wise, Remitly, Payoneer, and SWIFT.",
    ne: "फ्रिलान्सर भनेको स्वतन्त्र रूपमा क्लाइन्टका लागि काम गर्ने व्यक्ति हो। नेपालमा भुक्तानी लिँदा Wise, Remitly, Payoneer र SWIFT जस्ता माध्यम प्रयोग हुन्छन्।",
    url: "https://en.wikipedia.org/wiki/Freelancer",
  },
  "withholding tax": {
    en: "Withholding tax is tax deducted at source by the payer. Some international clients deduct tax (e.g. 15% under W-8BEN) before paying freelancers.",
    ne: "रोक्का कर भनेको भुक्तानी गर्दा स्रोतमै काटिने कर हो। केही विदेशी क्लाइन्टले फ्रिलान्सरलाई भुक्तानी गर्दा कर काट्न सक्छन्।",
    url: "https://en.wikipedia.org/wiki/Withholding_tax",
  },
  "bank statement": {
    en: "A bank statement is a record of transactions in a bank account. wiseXP receipts are estimates, not verified bank statements.",
    ne: "बैंक स्टेटमेन्ट भनेको बैंक खाताको कारोबार रेकर्ड हो। wiseXP रसिद अनुमानित हिसाब हो, प्रमाणित बैंक स्टेटमेन्ट होइन।",
    url: "https://en.wikipedia.org/wiki/Bank_statement",
  },
  "financial literacy": {
    en: "Financial literacy is the ability to understand and use financial concepts such as budgeting, saving, and exchange rates to make better decisions.",
    ne: "वित्तीय साक्षरता भनेको बजेट, बचत र विनिमय दर जस्ता वित्तीय अवधारणा बुझेर राम्रो निर्णय लिन सक्ने क्षमता हो।",
    url: "https://en.wikipedia.org/wiki/Financial_literacy",
  },
};

async function fetchSummary(lang: "en" | "ne", topic: string) {
  const url = `https://${lang}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(
    topic
  )}`;
  const res = await fetch(url, {
    headers: { "User-Agent": "wiseXP/1.0 (educational finance app)" },
    cache: "force-cache",
  });
  if (!res.ok) return null;
  return res.json();
}

async function searchTitle(lang: "en" | "ne", query: string): Promise<string | null> {
  const url = `https://${lang}.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(
    query
  )}&format=json&srlimit=1&origin=*`;
  const res = await fetch(url, {
    headers: { "User-Agent": "wiseXP/1.0 (educational finance app)" },
    cache: "force-cache",
  });
  if (!res.ok) return null;
  const json = await res.json();
  return json?.query?.search?.[0]?.title || null;
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const topic = (searchParams.get("topic") || "Exchange rate").trim();
  const lang = searchParams.get("lang") === "ne" ? "ne" : "en";

  const key = topic.toLowerCase();
  const localFallback = FALLBACK[key];

  try {
    let data = await fetchSummary(lang, topic);

    if (!data || !data.extract) {
      const foundNe = await searchTitle(lang, topic);
      if (foundNe) data = await fetchSummary(lang, foundNe);
    }

    if (!data || !data.extract) {
      const foundEn = await searchTitle("en", topic);
      if (foundEn) data = await fetchSummary("en", foundEn);
      if (!data) data = await fetchSummary("en", topic);
    }

    if (data && data.extract) {
      return NextResponse.json({
        title: data.title || topic,
        extract: data.extract,
        url:
          data.content_urls?.desktop?.page ||
          `https://${lang}.wikipedia.org/wiki/${encodeURIComponent(topic)}`,
        source: "wikipedia",
      });
    }

    if (localFallback) {
      return NextResponse.json({
        title: topic,
        extract: lang === "ne" ? localFallback.ne : localFallback.en,
        url: localFallback.url,
        source: "builtin",
      });
    }

    return NextResponse.json(
      { error: `No Wikipedia article found for "${topic}"` },
      { status: 404 }
    );
  } catch (e: any) {
    if (localFallback) {
      return NextResponse.json({
        title: topic,
        extract: lang === "ne" ? localFallback.ne : localFallback.en,
        url: localFallback.url,
        source: "builtin",
      });
    }
    return NextResponse.json({ error: e.message }, { status: 502 });
  }
}
