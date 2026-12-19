import { NextRequest, NextResponse } from "next/server";

const FINANCE_HINTS = [
  "inflation","interest","bank","finance","money","currency","exchange","remit",
  "swift","payment","tax","loan","credit","debt","invest","stock","equity",
  "budget","saving","salary","wage","gdp","trade","export","import","forex",
  "insurance","pension","mortgage","capital","profit","loss","audit","accounting",
  "nrb","forex","rs","npr","usd","eur","gbp","jpy","loan","deposit","fixed deposit",
  "mutual fund","cit","share","dividend","bond","treasury","wallet","payoneer",
];

function isFinanceQuery(q: string): boolean {
  const lower = q.toLowerCase();
  if (lower.length < 3) return false;
  return FINANCE_HINTS.some((h) => lower.includes(h));
}

async function searchWikipedia(query: string, lang: "en" | "ne") {
  const sUrl = `https://${lang}.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(
    query + " finance OR money OR economics"
  )}&format=json&srlimit=3&origin=*`;
  const sRes = await fetch(sUrl, {
    headers: { "User-Agent": "wiseXP/1.0 (educational finance app)" },
    cache: "force-cache",
  });
  if (!sRes.ok) return [];
  const sJson = await sRes.json();
  const hits: any[] = sJson?.query?.search || [];

  const results: { title: string; extract: string; url: string }[] = [];

  for (const hit of hits.slice(0, 2)) {
    let extract = String(hit.snippet || "")
      .replace(/<[^>]+>/g, "")
      .replace(/&quot;/g, '"')
      .replace(/&amp;/g, "&");

    try {
      const sumUrl = `https://${lang}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(
        hit.title
      )}`;
      const sumRes = await fetch(sumUrl, {
        headers: { "User-Agent": "wiseXP/1.0 (educational finance app)" },
        cache: "force-cache",
      });
      if (sumRes.ok) {
        const sum = await sumRes.json();
        if (sum.extract) extract = sum.extract;
      }
    } catch {}

    results.push({
      title: hit.title,
      extract,
      url: `https://${lang}.wikipedia.org/wiki/${encodeURIComponent(hit.title)}`,
    });
  }
  return results;
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const q = (searchParams.get("q") || "").trim();
  const lang = searchParams.get("lang") === "ne" ? "ne" : "en";

  if (!q || q.length < 3) return NextResponse.json({ results: [] });
  if (!isFinanceQuery(q)) return NextResponse.json({ results: [] });

  try {
    let results = await searchWikipedia(q, lang);
    if (results.length === 0 && lang === "ne") {
      results = await searchWikipedia(q, "en");
    }
    return NextResponse.json({ query: q, results });
  } catch (e: any) {
    return NextResponse.json({ error: e.message, results: [] }, { status: 502 });
  }
}
