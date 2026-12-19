import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const from = searchParams.get("from") || "USD";
  const to = searchParams.get("to") || "NPR";
  const amount = searchParams.get("amount") || "500";

  const key = process.env.SENDMONEYCOMPARE_API_KEY;
  if (!key) {
    return NextResponse.json({ quotes: [], note: "No SMC key configured" });
  }

  try {
    const res = await fetch(
      `https://api.sendmoneycompare.com/v1/quotes?from=${from}&to=${to}&amount=${amount}`,
      { headers: { Authorization: `Bearer ${key}` }, next: { revalidate: 600 } }
    );
    if (!res.ok) {
      return NextResponse.json({
        quotes: [],
        note: `Live quotes unavailable (${res.status}) — enter manually.`,
      });
    }
    const json = await res.json();
    return NextResponse.json({ quotes: json.quotes ?? json.data ?? [] });
  } catch (e: any) {
    return NextResponse.json({ quotes: [], note: e.message });
  }
}