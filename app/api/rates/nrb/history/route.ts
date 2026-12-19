import { NextRequest, NextResponse } from "next/server";

const NRB_BASE =
  process.env.NRB_API_URL || "https://www.nrb.org.np/api/forex/v1/rates";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const code = (searchParams.get("code") || "USD").toUpperCase();
  const to =
    searchParams.get("to") || new Date().toISOString().slice(0, 10);
  const fromDefault = new Date();
  fromDefault.setDate(fromDefault.getDate() - 30);
  const from = searchParams.get("from") || fromDefault.toISOString().slice(0, 10);

  const params = new URLSearchParams({
    page: "1",
    per_page: "100",
    from,
    to,
  });

  try {
    const res = await fetch(`${NRB_BASE}?${params.toString()}`, {
      cache: "no-store",
      headers: { Accept: "application/json" },
    });
    if (!res.ok) throw new Error(`NRB ${res.status}`);
    const json: any = await res.json();
    const payload: any[] = json?.data?.payload ?? [];

    const series = payload
      .map((day: any) => {
        const r = day.rates?.find(
          (x: any) =>
            (x.currency?.iso3 ?? x.iso3 ?? "").toUpperCase() === code
        );
        if (!r) return null;
        const unit = Number(r.currency?.unit ?? r.unit ?? 1) || 1;
        return {
          date: day.date,
          buy: Number(r.buy) / unit,
          sell: Number(r.sell) / unit,
        };
      })
      .filter(Boolean)
      .sort(
        (a: any, b: any) =>
          new Date(a.date).getTime() - new Date(b.date).getTime()
      );

    return NextResponse.json({ code, series });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 502 });
  }
}