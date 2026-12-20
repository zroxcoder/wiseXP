import { NextResponse } from "next/server";
import { fetchNrbRates } from "@/lib/nrb";

export async function GET() {
  try {
    const rates = await fetchNrbRates();
    return NextResponse.json({
      source: "Nepal Rastra Bank",
      fetchedAt: new Date().toISOString(),
      rates,
    });
  } catch (e: any) {
    return NextResponse.json(
      { error: e?.message || "NRB fetch failed" },
      { status: 502 }
    );
  }
}
