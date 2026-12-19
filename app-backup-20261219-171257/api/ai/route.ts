import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

const BodySchema = z.object({
  question: z.string().min(1).max(2000),
  lang: z.enum(["en", "ne"]).default("en"),
  context: z.record(z.string(), z.any()).optional(),
});

const SYSTEM_PROMPT = (lang: string) => `
You are wiseXP AI, a financial explanation assistant for Nepali remittances and freelancer payouts.
Answer in ${lang === "ne" ? "simple, everyday Nepali (Devanagari)" : "clear, simple English"}.

STRICT RULES:
- NEVER invent exchange rates, provider fees, or transaction results.
- Use ONLY the JSON context values provided to explain results.
- If data is missing, say so clearly and ask for it.
- Mention NRB source/date when referencing a benchmark rate.
- No guaranteed savings claims. No investment advice.
- Keep answers concise (3–6 sentences) unless asked to compare in detail.
`.trim();

async function callGroq(question: string, context: any, lang: string): Promise<string> {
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
        temperature: 0.2,
        max_tokens: 600,
        messages: [
          { role: "system", content: SYSTEM_PROMPT(lang) },
          {
            role: "user",
            content: `Context (pre-calculated, do not recalculate):\n${JSON.stringify(context ?? {}, null, 2)}\n\nQuestion: ${question}`,
          },
        ],
      }),
    });

    if (!res.ok) {
      const body = await res.text().catch(() => "");
      throw new Error(`Groq ${res.status}: ${body.slice(0, 300)}`);
    }

    const json = await res.json();
    const text = json?.choices?.[0]?.message?.content;
    if (!text) throw new Error(`Groq empty: ${JSON.stringify(json).slice(0, 300)}`);
    return text;
  } finally {
    clearTimeout(timer);
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = BodySchema.parse(await req.json());
    const { question, context, lang } = body;

    console.log(`[ai] groq...`);
    const answer = await callGroq(question, context, lang);
    console.log(`[ai] groq OK (${answer.length} chars)`);

    return NextResponse.json({ answer, usedProvider: "groq" });
  } catch (e: any) {
    console.error(`[ai] FAILED:`, e?.message || e);
    return NextResponse.json(
      { error: e?.message || String(e) },
      { status: 502 }
    );
  }
}