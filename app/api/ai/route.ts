import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

const BodySchema = z.object({
  question: z.string().min(1).max(2000),
  lang: z.enum(["en", "ne"]).default("en"),
  context: z.record(z.string(), z.any()).optional(),
});

// Detect Devanagari script in the question — if present, force Nepali answer
function detectLang(question: string, uiLang: "en" | "ne"): "en" | "ne" {
  if (/[\u0900-\u097F]/.test(question)) return "ne";
  return uiLang;
}

const SYSTEM_PROMPT = (lang: string) => `
You are wiseXP AI, a practical financial & remittance assistant for Nepali users.

LANGUAGE: You MUST reply entirely in ${
  lang === "ne"
    ? "natural, simple Nepali (Devanagari script). Do NOT answer in English when the user asked in Nepali or when lang is 'ne'."
    : "clear, simple English"
}.

YOU CAN AND SHOULD ANSWER:
- General personal finance questions (how to save money, budgeting, emergency funds, fixed deposits / मुद्दती खाता, gold vs savings, remittance tips, freelancer income management, inflation).
- "Where/how should I invest?" style questions — give a helpful structured educational answer listing common Nepali options (savings account, fixed deposit, CIT / नागरिक लगानी कोष, mutual funds, gold, land) with simple risk vs return notes. DO NOT refuse. Do NOT add a disclaimer line at the end.
- Remittance & FX questions (NRB buying/selling rate, FX markup, effective rate, comparing providers, why received amount is lower).
- Freelancer payout questions (Wise, Payoneer, SWIFT, bank charges, withholding).
- Questions using the provided pre-calculated transfer / NRB context.

IMPORTANT:
- NEVER invent exact current exchange rates, provider fees, or transaction results not in context. Cite NRB + date when using NRB context.
- Do NOT add any disclaimer line like "This advice is general..." or "consult a licensed advisor" at the end. End with a short practical tip instead, or just stop after the list.

REPLY FORMAT:
- Short paragraphs and bullet points starting with "- ".
- Use **bold** for key terms/numbers.
- 4–8 concise lines unless a longer list is helpful.
- No markdown code fences, no asterisks outside **bold**.
`.trim();

async function callGroq(
  question: string,
  context: any,
  replyLang: "en" | "ne"
): Promise<string> {
  const key = process.env.GROQ_API_KEY?.trim();
  if (!key) throw new Error("GROQ_API_KEY missing");

  const model = process.env.GROQ_MODEL?.trim() || "openai/gpt-oss-120b";

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 15000);

  try {
    const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      signal: ctrl.signal,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${key}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0.35,
        max_tokens: 800,
        messages: [
          { role: "system", content: SYSTEM_PROMPT(replyLang) },
          {
            role: "user",
            content: `Context (pre-calculated / live reference — do not invent extra numbers):\n${JSON.stringify(
              context ?? {},
              null,
              2
            )}\n\nQuestion: ${question}`,
          },
        ],
      }),
    });

    if (!res.ok) {
      const body = await res.text().catch(() => "");
      throw new Error(`Groq ${res.status}: ${body.slice(0, 300)}`);
    }

    const json = await res.json();
    let text = json?.choices?.[0]?.message?.content || "";
    if (!text) throw new Error(`Groq empty: ${JSON.stringify(json).slice(0, 300)}`);

    // Strip any trailing disclaimer sentence the model might still add
    text = text
      .replace(/\n*\*?This advice is general[^\n]*/gi, "")
      .replace(/\n*\*?For personalized guidance[^\n]*/gi, "")
      .replace(/\n*consult a licensed financial advisor[^\n]*/gi, "")
      .trim();

    return text;
  } finally {
    clearTimeout(timer);
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = BodySchema.parse(await req.json());
    const { question, context, lang } = body;

    const replyLang = detectLang(question, lang);

    let enriched: any = { ...(context || {}) };
    try {
      if (!enriched.nrbRates) {
        const nrbRes = await fetch(
          "https://www.nrb.org.np/api/forex/v1/rates?page=1&per_page=50",
          { cache: "no-store" }
        );
        if (nrbRes.ok) {
          const json = await nrbRes.json();
          const payload = json?.data?.payload || [];
          if (payload.length > 0) {
            const latest = payload[payload.length - 1];
            const usd = latest?.rates?.find((r: any) => r.currency?.iso3 === "USD");
            enriched.nrbSnapshot = {
              date: latest.date,
              source: "Nepal Rastra Bank",
              usdBuy: usd?.buy,
              usdSell: usd?.sell,
            };
          }
        }
      }
    } catch {}

    console.log(`[ai] groq... (replyLang=${replyLang})`);
    const answer = await callGroq(question, enriched, replyLang);
    console.log(`[ai] groq OK (${answer.length} chars)`);

    return NextResponse.json({ answer, usedProvider: "groq", replyLang });
  } catch (e: any) {
    console.error(`[ai] FAILED:`, e?.message || e);
    return NextResponse.json(
      { error: e?.message || String(e) },
      { status: 502 }
    );
  }
}
