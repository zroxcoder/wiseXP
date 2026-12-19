import { NextRequest, NextResponse } from "next/server";

const WISE_API_KEY =
  process.env.WISE_API_KEY || "ac9507e9-1128-41b1-8f56-848cca86ccd2";

async function wiseQuote(from: string, to: string, amount: number) {
  const headers = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${WISE_API_KEY}`,
  };

  // Step 1: get profile ID
  const profRes = await fetch("https://api.wise.com/v2/profiles", { headers });
  if (!profRes.ok) {
    const body = await profRes.text().catch(() => "");
    throw new Error(`Wise profiles ${profRes.status}: ${body.slice(0, 200)}`);
  }
  const profiles: any[] = await profRes.json();
  const personal = profiles.find((p) => p.type === "PERSONAL") || profiles[0];
  if (!personal?.id) throw new Error("Wise profile not found");

  // Step 2: create quote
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
  if (!qRes.ok) {
    const body = await qRes.text().catch(() => "");
    throw new Error(`Wise quote ${qRes.status}: ${body.slice(0, 200)}`);
  }
  const q: any = await qRes.json();

  const rate = Number(q.rate) || 0;
  const fee =
    Number(q.paymentOptions?.[0]?.fee?.total?.amount) ||
    Number(q.fee?.total?.amount) ||
    0;
  const receive =
    Number(q.targetAmount) ||
    Number(q.paymentOptions?.[0]?.targetAmount) ||
    Math.max(0, (amount - fee) * rate);

  return { rate, fee, receive };
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const from = (searchParams.get("from") || "USD").toUpperCase();
  const to = (searchParams.get("to") || "NPR").toUpperCase();
  const amount = Number(searchParams.get("amount") || "500");

  const errors: string[] = [];

  // 1) Try Wise live quote
  try {
    const q = await wiseQuote(from, to, amount);
    if (q.rate > 0) {
      return NextResponse.json({
        quotes: [
          {
            provider: "Wise",
            rate: q.rate,
            fee: q.fee,
            receive: q.receive,
            source: "wise-live",
          },
        ],
        source: "wise",
        note: "",
      });
    }
  } catch (e: any) {
    errors.push(e.message);
  }

  // 2) Try Wise public rate endpoint (no auth required)
  try {
    const rRes = await fetch(
      `https://wise.com/rates/history+live?source=${from}&target=${to}&length=1&resolution=hourly&unit=day`,
      { cache: "no-store" }
    );
    if (rRes.ok) {
      const arr: any[] = await rRes.json();
      const rate = Number(arr?.[arr.length - 1]?.value) || 0;
      if (rate > 0) {
        return NextResponse.json({
          quotes: [
            {
              provider: "Wise",
              rate,
              fee: 0,
              receive: amount * rate,
              source: "wise-public",
            },
          ],
          source: "wise-public",
          note: "Wise public rate (fee not included) — edit fee manually.",
        });
      }
    }
  } catch (e: any) {
    errors.push(e.message);
  }

  return NextResponse.json({
    quotes: [],
    source: "manual",
    note: `Live quotes unavailable for ${from} to ${to}. Edit rate & fee manually below.`,
    debug: errors,
  });
}
