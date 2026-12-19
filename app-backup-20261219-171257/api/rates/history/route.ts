import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const base = searchParams.get("base") || "USD";
  const quote = searchParams.get("quote") || "NPR"; // Frankfurter has no NPR
  const from = searchParams.get("from");
  const to = searchParams.get("to");

  // NOTE: Frankfurter does NOT include NPR (ECB currencies only).
  // We use Frankfurter for cross-currency history (e.g., USD→EUR)
  // and NRB historical API for NPR series.
  const params = new URLSearchParams();
  if (from) params.set("from", from);
  if (to) params.set("to", to);

  const url = `${process.env.FRANKFURTER_BASE_URL}/v2/rates?base=${base}&quotes=${quote}&${params.toString()}`;
  try {
    const res = await fetch(url, { next: { revalidate: 3600 } });
    if (!res.ok) throw new Error(`Frankfurter ${res.status}`);
    const json = await res.json();
    return NextResponse.json(json);
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 502 });
  }
}