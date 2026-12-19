import { NextRequest, NextResponse } from "next/server";

const WISE_API_KEY =
  process.env.WISE_API_KEY || "ac9507e9-1128-41b1-8f56-848cca86ccd2";

async function wiseQuote(from: string, to: string, amount: number) {
  const headers = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${WISE_API_KEY}`,
  };

  // Try public Wise rate (no auth, reliable)
  let publicRate = 0;
  try {
    const rRes = await fetch(
      `https://wise.com/rates/history+live?source=${from}&target=${to}&length=1&resolution=hourly&unit=day`,
      { cache: "no-store" }
    );
    if (rRes.ok) {
      const arr: any[] = await rRes.json();
      publicRate = Number(arr?.[arr.length - 1]?.value) || 0;
    }
  } catch {}

  // Try authenticated quote (profile + quote)
  try {
    const profRes = await fetch("https://api.wise.com/v2/profiles", { headers });
    if (profRes.ok) {
      const profiles: any[] = await profRes.json();
      const personal = profiles.find((p) => p.type === "PERSONAL") || profiles[0];
      if (personal?.id) {
        const qRes = await fetch("https://api.wise.com/v3/quotes", {
          method: "POST",
          headers,
          body: JSON.stringify({
            profile: personal.id,
            sourceCurrency: from,
            targetCurrency: to,
            sourceAmount: amount,
            payOut: "BANK_TRANSFER",
          }),
        });
        if (qRes.ok) {
          const q: any = await qRes.json();
          const rate = Number(q.rate) || publicRate;
          const fee =
            Number(q.paymentOptions?.[0]?.fee?.total?.amount) ||
            Number(q.fee?.total?.amount) ||
            0;
          const receive =
            Number(q.targetAmount) ||
            Number(q.paymentOptions?.[0]?.targetAmount) ||
            Math.max(0, (amount - fee) * rate);
          if (rate > 0) {
            return { rate, fee, receive, source: "wise-api" };
          }
        }
      }
    }
  } catch {}

  // Fallback to public rate
  if (publicRate > 0) {
    return {
      rate: publicRate,
      fee: 0,
      receive: amount * publicRate,
      source: "wise-public",
    };
  }

  return null;
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const from = (searchParams.get("from") || "USD").toUpperCase();
  const to = (searchParams.get("to") || "NPR").toUpperCase();
  const amount = Number(searchParams.get("amount") || "500");

  const errors: string[] = [];
  try {
    const q = await wiseQuote(from, to, amount);
    if (q && q.rate > 0) {
      return NextResponse.json({
        quotes: [
          {
            provider: "Wise",
            rate: q.rate,
            fee: q.fee,
            receive: q.receive,
            source: q.source,
          },
        ],
        source: q.source,
        note: "",
      });
    }
  } catch (e: any) {
    errors.push(e.message);
  }

  return NextResponse.json({
    quotes: [],
    source: "manual",
    note: `Live Wise quote unavailable for ${from} -> ${to}. Edit rate & fee manually below.`,
    debug: errors,
  });
}
