"use client";
import { useState } from "react";
import Sidebar from "@/components/layout/Sidebar";
import Header from "@/components/layout/Header";
import { useLang } from "@/lib/i18n/LanguageContext";
import { Send, Sparkles } from "lucide-react";

type Msg = { role: "user" | "ai"; text: string };

export default function AIPage() {
  const { t, lang } = useLang();
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);

  async function send() {
    if (!input.trim()) return;
    const q = input;
    setMessages((m) => [...m, { role: "user", text: q }]);
    setInput("");
    setLoading(true);
    try {
      const res = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: q,
          lang,
          context: { note: "No calculator context attached yet" },
        }),
      });
      const json = await res.json();
      setMessages((m) => [
        ...m,
        { role: "ai", text: json.answer || json.error || "No response" },
      ]);
    } catch {
      setMessages((m) => [...m, { role: "ai", text: "Network error" }]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <main className="flex-1 flex flex-col">
        <Header title={t.ai.title} subtitle={t.ai.subtitle} />

        <div className="p-6 flex-1 flex flex-col max-w-4xl w-full mx-auto">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs text-slate-500">{t.ai.disclaimer}</span>
          </div>

          <div className="card flex-1 p-5 space-y-3 overflow-y-auto min-h-[300px]">
            {messages.length === 0 && (
              <div className="text-center text-slate-400 py-12">
                <Sparkles className="mx-auto mb-2" />
                <p className="text-sm">{t.ai.placeholder}</p>
              </div>
            )}
            {messages.map((m, i) => (
              <div
                key={i}
                className={`max-w-[80%] rounded-xl px-4 py-2 text-sm ${
                  m.role === "user"
                    ? "bg-[#2563EB] text-white ml-auto"
                    : "bg-slate-100 text-[#0F172A]"
                }`}
              >
                {m.text}
              </div>
            ))}
            {loading && <p className="text-xs text-slate-400">{t.common.loading}</p>}
          </div>

          <div className="flex gap-2 mt-3">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && send()}
              placeholder={t.ai.placeholder}
              className="flex-1 border border-slate-200 rounded-lg px-4 py-2.5 text-sm"
            />
            <button onClick={send} className="btn-primary flex items-center gap-2">
              <Send size={16} /> {t.ai.send}
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}