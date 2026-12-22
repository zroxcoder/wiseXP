"use client";
import { useEffect, useRef, useState } from "react";
import Header from "@/components/layout/Header";
import { useLang } from "@/lib/i18n/LanguageContext";
import { db } from "@/lib/db";
import {
  Send,
  Sparkles,
  Copy,
  CheckCircle2,
  Trash2,
  Bot,
  User as UserIcon,
  RefreshCw,
} from "lucide-react";

type Msg = {
  role: "user" | "ai";
  text: string;
  time: string;
  provider?: string;
};

function RichText({ text }: { text: string }) {
  const lines = text.split(/\r?\n/);
  const formatInline = (line: string) => {
    const parts = line.split(/(\*\*[^*]+\*\*)/g);
    return parts.map((part, i) => {
      if (part.startsWith("**") && part.endsWith("**")) {
        return (
          <strong key={i} className="font-semibold text-[#0F172A]">
            {part.slice(2, -2)}
          </strong>
        );
      }
      return <span key={i}>{part}</span>;
    });
  };

  return (
    <div className="space-y-1.5">
      {lines.map((line, idx) => {
        const trimmed = line.trim();
        if (!trimmed) return <div key={idx} className="h-1" />;

        
        if (/^[-•*]\s+/.test(trimmed)) {
          return (
            <div key={idx} className="flex gap-2">
              <span className="text-[#2563EB] leading-5">•</span>
              <span className="flex-1">{formatInline(trimmed.replace(/^[-•*]\s+/, ""))}</span>
            </div>
          );
        }

        
        if (/^\d+\.\s+/.test(trimmed)) {
          return (
            <div key={idx} className="flex gap-2">
              <span className="font-semibold text-[#2563EB] min-w-[1.1rem]">
                {trimmed.match(/^\d+\./)?.[0]}
              </span>
              <span className="flex-1">{formatInline(trimmed.replace(/^\d+\.\s+/, ""))}</span>
            </div>
          );
        }

        
        if (/^#{1,3}\s+/.test(trimmed)) {
          return (
            <p key={idx} className="font-bold text-[#0F172A] pt-1">
              {formatInline(trimmed.replace(/^#{1,3}\s+/, ""))}
            </p>
          );
        }

        return <p key={idx}>{formatInline(trimmed)}</p>;
      })}
    </div>
  );
}

export default function AIPage() {
  const { t, lang } = useLang();
  const isNe = lang === "ne";

  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);
  const [lastError, setLastError] = useState<string>("");
  const scrollRef = useRef<HTMLDivElement>(null);

  const nowTime = () =>
    new Date().toLocaleTimeString(isNe ? "ne-NP" : "en-US", {
      hour: "2-digit",
      minute: "2-digit",
    });

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, loading]);

  const starters = isNe
    ? [
        "रेमिट शुल्क कम गर्न के गर्न सकिन्छ?",
        "NRB खरिद र बिक्री दर भनेको के हो?",
        "मेरो परिवारले किन कम पैसा पायो?",
        "पैसा कसरी बचत र लगानी गर्ने?",
        "FX मार्कअप भनेको के हो?",
      ]
    : [
        "How can I save money on remittance fees?",
        "What is the difference between NRB buying and selling rate?",
        "Why did my family receive less than expected?",
        "How should I save and invest my money in Nepal?",
        "Explain FX markup in simple terms",
      ];

  async function buildContext() {
    try {
      const recent = await db.transfers
        .orderBy("createdAt")
        .reverse()
        .limit(3)
        .toArray();

      return {
        recentTransfers: recent.map((r: any) => ({
          date: r.createdAt,
          currency: r.sendingCurrency,
          amount: r.amount,
          provider: r.providerName,
          nrbBuy: r.nrbBuy,
          nrbUnit: r.nrbUnit,
          netReceivedNpr: r.netReceivedNpr,
          effectiveRate: r.effectiveRate,
          diffFromNrbNpr: r.diffFromNrbNpr,
        })),
      };
    } catch {
      return {};
    }
  }

  async function ask(question: string) {
    if (!question.trim() || loading) return;

    const q = question.trim();
    setMessages((m) => [...m, { role: "user", text: q, time: nowTime() }]);
    setInput("");
    setLoading(true);
    setLastError("");

    try {
      const context = await buildContext();
      const res = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: q, lang, context }),
      });

      const json = await res.json();
      if (!res.ok || json.error) {
        const msg = json.error || `Request failed (${res.status})`;
        setLastError(msg);
        setMessages((m) => [
          ...m,
          {
            role: "ai",
            text: isNe
              ? `माफ गर्नुहोस्, AI उत्तर दिन सकेन: ${msg}`
              : `Sorry, AI could not answer: ${msg}`,
            time: nowTime(),
          },
        ]);
      } else {
        setMessages((m) => [
        ...m,
        { role: "ai", text: json.answer, time: nowTime(), provider: json.usedProvider },
      ]);
      }
    } catch (e: any) {
      const msg = e?.message || "Network error";
      setLastError(msg);
      setMessages((m) => [
        ...m,
        {
          role: "ai",
          text: isNe ? `नेटवर्क समस्या: ${msg}` : `Network error: ${msg}`,
          time: nowTime(),
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  async function copyMsg(idx: number, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedIdx(idx);
      setTimeout(() => setCopiedIdx(null), 1500);
    } catch {}
  }

  function clearChat() {
    setMessages([]);
    setLastError("");
  }

  function retryLast() {
    const lastUser = [...messages].reverse().find((m) => m.role === "user");
    if (lastUser) ask(lastUser.text);
  }

  return (
    <main className="min-h-screen pb-10 flex flex-col">
      <Header
        title={isNe ? "wiseXP AI सहायक" : "wiseXP AI"}
        subtitle={
          isNe
            ? "रेमिट, शुल्क, विनिमय दर र पैसा बचतबारे जे पनि सोध्नुहोस्"
            : "Ask anything about transfers, fees, exchange rates, or saving money"
        }
      />

      <div className="p-5 lg:p-6 max-w-4xl w-full mx-auto flex-1 flex flex-col">
        {/* */}
        {messages.length === 0 && (
          <div className="mb-4">
            <p className="text-xs font-medium text-slate-500 mb-2">
              {isNe ? "छिटो प्रश्न छान्नुहोस्:" : "Try a quick question:"}
            </p>
            <div className="flex flex-wrap gap-2">
              {starters.map((s, i) => (
                <button
                  key={i}
                  onClick={() => ask(s)}
                  className="text-xs px-3 py-2 rounded-full bg-white border border-slate-200 hover:border-[#2563EB] hover:text-[#2563EB] text-slate-700 transition text-left"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Chat area */}
        <div
          ref={scrollRef}
          className="card flex-1 p-5 space-y-4 overflow-y-auto min-h-[360px] max-h-[60vh]"
        >
          {messages.length === 0 ? (
            <div className="text-center text-slate-400 py-16">
              <Sparkles className="mx-auto mb-3 text-[#2563EB]" size={28} />
              <p className="text-sm font-medium text-slate-600">
                {isNe
                  ? "कुनै पनि प्रश्न सोध्नुहोस् — अंग्रेजी वा नेपालीमा"
                  : "Ask any question — in English or Nepali"}
              </p>
              <p className="text-xs mt-1 max-w-md mx-auto">
                {isNe
                  ? "जस्तै: शुल्क कसरी बचत गर्ने, पैसा कसरी लगानी गर्ने, वा मेरो ट्रान्सफरको हिसाब बुझाउनुहोस्।"
                  : "e.g. how to save on fees, how to save & invest money, or explain my saved transfer."}
              </p>
            </div>
          ) : (
            messages.map((m, i) => (
              <div
                key={i}
                className={`flex gap-3 ${
                  m.role === "user" ? "justify-end" : "justify-start"
                }`}
              >
                {m.role === "ai" && (
                  <div className="w-8 h-8 rounded-full bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center flex-shrink-0 mt-0.5">
                    <Bot size={16} />
                  </div>
                )}

                <div
                  className={`max-w-[82%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                    m.role === "user"
                      ? "bg-[#2563EB] text-white rounded-br-sm"
                      : "bg-slate-50 border border-slate-200 text-[#0F172A] rounded-bl-sm"
                  }`}
                >
                  {m.role === "ai" ? <RichText text={m.text} /> : <p>{m.text}</p>}

                  <div
                    className={`flex items-center justify-between gap-3 mt-2 pt-2 border-t text-[10px] ${
                      m.role === "user"
                        ? "border-blue-400/30 text-blue-100"
                        : "border-slate-200 text-slate-400"
                    }`}
                  >
                    <span className="flex items-center gap-2">{m.time}{m.role === "ai" && m.provider && (<span className="text-[10px] px-1.5 py-0.5 rounded bg-[#EFF6FF] text-[#2563EB] font-semibold">{m.provider === "ollama" ? "Ollama (local)" : m.provider}</span>)}</span>
                    {m.role === "ai" && (
                      <button
                        onClick={() => copyMsg(i, m.text)}
                        className="hover:text-[#2563EB] flex items-center gap-1"
                      >
                        {copiedIdx === i ? (
                          <>
                            <CheckCircle2 size={12} /> {isNe ? "कपी भयो" : "Copied"}
                          </>
                        ) : (
                          <>
                            <Copy size={12} /> {isNe ? "कपी" : "Copy"}
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>

                {m.role === "user" && (
                  <div className="w-8 h-8 rounded-full bg-[#0F172A] text-white flex items-center justify-center flex-shrink-0 mt-0.5">
                    <UserIcon size={15} />
                  </div>
                )}
              </div>
            ))
          )}

          {loading && (
            <div className="flex gap-3 justify-start">
              <div className="w-8 h-8 rounded-full bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center flex-shrink-0">
                <Bot size={16} />
              </div>
              <div className="bg-slate-50 border border-slate-200 rounded-2xl rounded-bl-sm px-4 py-3 text-xs text-slate-500 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-[#2563EB] animate-bounce" />
                <span
                  className="w-2 h-2 rounded-full bg-[#2563EB] animate-bounce"
                  style={{ animationDelay: "0.15s" }}
                />
                <span
                  className="w-2 h-2 rounded-full bg-[#2563EB] animate-bounce"
                  style={{ animationDelay: "0.3s" }}
                />
                {isNe ? "सोच्दैछ..." : "Thinking..."}
              </div>
            </div>
          )}
        </div>

        {lastError && (
          <div className="mt-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs px-3 py-2 flex items-center justify-between">
            <span>{lastError}</span>
            <button
              onClick={retryLast}
              className="flex items-center gap-1 font-semibold hover:underline"
            >
              <RefreshCw size={12} /> {isNe ? "पुनः प्रयास" : "Retry"}
            </button>
          </div>
        )}

        {/* */}
        <div className="flex gap-2 mt-4">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                ask(input);
              }
            }}
            placeholder={
              isNe
                ? "अंग्रेजी वा नेपालीमा सोध्नुहोस्... जस्तै: पैसा कसरी बचत गर्ने?"
                : "Ask in English or Nepali... e.g. How can I save money?"
            }
            className="flex-1 border border-slate-200 rounded-xl px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-[#2563EB]/20"
          />
          <button
            onClick={() => ask(input)}
            disabled={loading || !input.trim()}
            className="btn-primary flex items-center gap-2 px-5 disabled:opacity-50"
          >
            <Send size={16} /> {isNe ? "पठाउनुहोस्" : "Send"}
          </button>
        </div>

        {/**/}
        <div className="flex items-center justify-between mt-3 text-xs text-slate-400">
          <span>
            {isNe
              ? "सुझाव: रकम र मुद्रा उल्लेख गर्दा राम्रो उत्तर पाइन्छ।"
              : "Tip: include amount and currency for more precise answers."}
          </span>
          {messages.length > 0 && (
            <button
              onClick={clearChat}
              className="flex items-center gap-1 hover:text-red-600"
            >
              <Trash2 size={13} /> {isNe ? "च्याट खाली गर्नुहोस्" : "Clear chat"}
            </button>
          )}
        </div>
      </div>
    </main>
  );
}

