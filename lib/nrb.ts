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

// ---- In-memory cache (10 minutes) ----
let cached: { at: number; rates: NrbRate[] } | null = null;
let inflight: Promise<NrbRate[]> | null = null;
const CACHE_MS = 10 * 60 * 1000;

async function fetchRange(from: string, to: string): Promise<NrbDay[]> {
  const params = new URLSearchParams({ page: "1", per_page: "100", from, to });

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 12000); // 12s timeout

  try {
    const res = await fetch(`${NRB_BASE}?${params.toString()}`, {
      cache: "no-store",
      signal: ctrl.signal,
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
  } finally {
    clearTimeout(timer);
  }
}

async function fetchLatestFromNrb(): Promise<NrbRate[]> {
  const today = new Date();
  let lastError: any = null;

  for (let offset = 0; offset <= 7; offset++) {
    const to = new Date(today);
    to.setDate(today.getDate() - offset);
    const from = new Date(to);
    from.setDate(to.getDate() - 3);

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
    } catch (e) {
      lastError = e;
    }
  }
  throw lastError || new Error("No NRB rates found in the last 7 days");
}

/**
 * Get NRB rates with cache + dedupe.
 * - Fresh cache (<10 min) returns instantly.
 * - Concurrent callers share one in-flight request.
 * - If NRB fails but stale cache exists, return stale cache (never 502).
 */
export async function fetchNrbRates(): Promise<NrbRate[]> {
  const now = Date.now();

  // 1) Fresh cache
  if (cached && now - cached.at < CACHE_MS) {
    return cached.rates;
  }

  // 2) Shared in-flight request (dedupe parallel calls)
  if (inflight) return inflight;

  inflight = (async () => {
    try {
      const rates = await fetchLatestFromNrb();
      cached = { at: Date.now(), rates };
      return rates;
    } catch (e) {
      // 3) Stale cache fallback — better to show yesterday's rate than 502
      if (cached) return cached.rates;
      throw e;
    } finally {
      inflight = null;
    }
  })();

  return inflight;
}

export function nrbReferenceNpr(amount: number, rate: NrbRate): number {
  return (amount / rate.currency.unit) * rate.buy;
}