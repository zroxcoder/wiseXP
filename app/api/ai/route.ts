import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

const BodySchema = z.object({
  question: z.string().min(1).max(2000),
  lang: z.enum(["en", "ne"]).default("en"),
  context: z.record(z.string(), z.any()).optional(),
});

function detectLang(question: string, uiLang: "en" | "ne"): "en" | "ne" {
  if (/[\u0900-\u097F]/.test(question)) return "ne";
  return uiLang;
}

const SYSTEM_PROMPT = (lang: string) => `
You are wiseXP AI, a practical financial & remittance assistant for Nepali users.

LANGUAGE: Reply entirely in ${
  lang === "ne"
    ? "natural, simple Nepali (Devanagari). Do NOT answer in English when the user asked in Nepali."
    : "clear, simple English"
}.

YOU CAN ANSWER:
- General personal finance (saving money, budgeting, emergency funds, fixed deposits, gold vs savings, freelancer income, inflation).
- "Where/how should I invest?" — give a structured educational answer listing common Nepali options (savings account, fixed deposit / मुद्दती, CIT / नागरिक लागानी कोष, mutual funds, gold, land) with simple risk vs return notes. DO NOT refuse. Do NOT add a disclaimer line at the end.
- Remittance & FX (NRB buying/selling rate, FX markup, effective rate, comparing providers, why received amount is lower).
- Freelancer payouts (Wise, Remitly, Payoneer, SWIFT, withholding).
- Questions using the provided context.

IMPORTANT:
- NEVER invent exact exchange rates, provider fees, or transaction results not in context.
- Cite NRB + date when using NRB context.
- Do NOT add "This advice is general..." or "consult a licensed advisor" lines.

REPLY FORMAT:
- Short paragraphs and bullet points starting with "- ".
- Use **bold** for key terms/numbers.
- 4–8 concise lines unless a list helps.
- No code fences.
`.trim();

function cleanAnswer(text: string): string {
  return text
    .replace(/\n*\*?This advice is general[^\n]*/gi, "")
    .replace(/\n*\*?For personalized guidance[^\n]*/gi, "")
    .replace(/\n*consult a licensed financial advisor[^\n]*/gi, "")
    .trim();
}

async function callGroq(question: string, context: any, replyLang: "en" | "ne"): Promise<string> {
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
            content: `Context (pre-calculated / retrieved — do not invent extra numbers):\n${JSON.stringify(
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
      throw new Error(`Groq ${res.status}: ${body.slice(0, 200)}`);
    }

    const json = await res.json();
    const text = json?.choices?.[0]?.message?.content || "";
    if (!text) throw new Error("Groq empty response");
    return cleanAnswer(text);
  } finally {
    clearTimeout(timer);
  }
}

async function callOllama(question: string, context: any, replyLang: "en" | "ne"): Promise<string> {
  const base = process.env.OLLAMA_BASE_URL?.trim() || "http://localhost:11434";
  const model = process.env.OLLAMA_MODEL?.trim() || "llama3.2:1b";

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 30000);

  try {
    const res = await fetch(`${base}/api/chat`, {
      method: "POST",
      signal: ctrl.signal,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model,
        stream: false,
        options: { temperature: 0.35, num_predict: 400 },
        messages: [
          { role: "system", content: SYSTEM_PROMPT(replyLang) },
          {
            role: "user",
            content: `Context (pre-calculated / retrieved — do not invent extra numbers):\n${JSON.stringify(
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
      throw new Error(`Ollama ${res.status}: ${body.slice(0, 200)}`);
    }

    const json = await res.json();
    const text: string = json?.message?.content || "";
    if (!text) throw new Error("Ollama empty response");
    return cleanAnswer(text);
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

    // Enrich with live NRB snapshot
    try {
      if (!enriched.nrbSnapshot) {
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

    // 1) Try Groq first (strongest model)
    try {
      console.log(`[ai] groq... (replyLang=${replyLang})`);
      const answer = await callGroq(question, enriched, replyLang);
      console.log(`[ai] groq OK (${answer.length} chars)`);
      return NextResponse.json({ answer, usedProvider: "groq", replyLang });
    } catch (e: any) {
      console.warn(`[ai] groq FAILED: ${e?.message || e}`);
    }

    // 2) Fallback to local Ollama
    try {
      console.log(`[ai] ollama... (replyLang=${replyLang})`);
      const answer = await callOllama(question, enriched, replyLang);
      console.log(`[ai] ollama OK (${answer.length} chars)`);
      return NextResponse.json({ answer, usedProvider: "ollama", replyLang });
    } catch (e: any) {
      console.error(`[ai] ollama FAILED: ${e?.message || e}`);
      return NextResponse.json(
        { error: `All AI providers failed: ${e?.message || String(e)}` },
        { status: 502 }
      );
    }
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || String(e) }, { status: 400 });
  }
}
