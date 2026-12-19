import type { CurrencyCode } from "./currencies";

export type NrbRate = {
  currency: { iso3: CurrencyCode; name: string; unit: number };
  buy: number;
  sell: number;
  date: string;
};

const NRB_BASE =
  process.env.NRB_API_URL || "https://www.nrb.org.np/api/forex/v1/rates";

function ymd(d: Date): string {
  return d.toISOString().slice(0, 10);
}

type NrbDay = { date: string; rates: any[] };

async function fetchRange(from: string, to: string): Promise<NrbDay[]> {
  const params = new URLSearchParams({
    page: "1",
    per_page: "100",
    from,
    to,
  });

  const res = await fetch(`${NRB_BASE}?${params.toString()}`, {
    cache: "no-store",
    headers: {
      Accept: "application/json",
      ...(process.env.NRB_API_KEY
        ? { Authorization: `Bearer ${process.env.NRB_API_KEY}` }
        : {}),
    },
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`NRB fetch failed (${res.status}): ${text.slice(0, 200)}`);
  }

  const json: any = await res.json();
  const payload: any[] =
    json?.data?.payload ??
    json?.data ??
    json?.payload ??
    (Array.isArray(json) ? json : []);

  return (Array.isArray(payload) ? payload : []).filter(
    (d) => d && Array.isArray(d.rates) && d.rates.length > 0
  );
}

/** Fetch latest published NRB rates. Tries today, then walks back up to 7 days. */
export async function fetchNrbRates(): Promise<NrbRate[]> {
  const today = new Date();

  // Try today first, then walk back up to 7 days (weekends/holidays)
  for (let offset = 0; offset <= 7; offset++) {
    const to = new Date(today);
    to.setDate(today.getDate() - offset);
    const from = new Date(to);
    from.setDate(to.getDate() - 3); // 4-day window

    try {
      const days = await fetchRange(ymd(from), ymd(to));
      if (days.length === 0) continue;

      const sorted = [...days].sort(
        (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
      );
      const latest = sorted[0];

      return latest.rates.map((r: any) => ({
        currency: {
          iso3: (r.currency?.iso3 ?? r.iso3 ?? r.code) as CurrencyCode,
          name: r.currency?.name ?? r.name ?? "",
          unit: Number(r.currency?.unit ?? r.unit ?? 1) || 1,
        },
        buy: Number(r.buy),
        sell: Number(r.sell),
        date: latest.date,
      }));
    } catch {
      // try earlier day
    }
  }

  throw new Error("No NRB rates found in the last 7 days");
}

/** Convert foreign amount to NPR reference using NRB buying rate & unit */
export function nrbReferenceNpr(amount: number, rate: NrbRate): number {
  return (amount / rate.currency.unit) * rate.buy;
}