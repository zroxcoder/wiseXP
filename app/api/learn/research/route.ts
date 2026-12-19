import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const query = searchParams.get("q") || "remittance Nepal exchange rate";
  const rows = Number(searchParams.get("rows") || "3");

  const url = `https://api.crossref.org/works?query=${encodeURIComponent(
    query
  )}&rows=${rows}&select=title,author,issued,DOI,container-title,URL`;

  try {
    const res = await fetch(url, {
      headers: {
        "User-Agent": "wiseXP/1.0 (mailto:hello@wisexp.app)",
        Accept: "application/json",
      },
      cache: "no-store",
    });
    if (!res.ok) {
      return NextResponse.json({ error: `Crossref ${res.status}` }, { status: 502 });
    }
    const json = await res.json();
    const items: any[] = json?.message?.items || [];

    const papers = items.map((it) => ({
      title: Array.isArray(it.title) ? it.title[0] : it.title || "",
      authors: (it.author || [])
        .slice(0, 3)
        .map((a: any) => `${a.given || ""} ${a.family || ""}`.trim())
        .filter(Boolean)
        .join(", "),
      year: it.issued?.["date-parts"]?.[0]?.[0] || "",
      journal: Array.isArray(it["container-title"]) ? it["container-title"][0] : "",
      doi: it.DOI,
      url: it.URL || `https://doi.org/${it.DOI}`,
    }));

    return NextResponse.json({ query, papers });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 502 });
  }
}
