"use client";
import { useEffect, useState } from "react";
import Sidebar from "@/components/layout/Sidebar";
import Header from "@/components/layout/Header";
import { useLang } from "@/lib/i18n/LanguageContext";
import { CURRENCIES } from "@/lib/currencies";

export default function ProvidersPage() {
  const { t, lang } = useLang();
  const [from, setFrom] = useState("USD");
  const [amount, setAmount] = useState(500);
  const [quotes, setQuotes] = useState<any[]>([]);
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(false);

  async function load() {
    setLoading(true);
    const res = await fetch(`/api/quotes?from=${from}&to=NPR&amount=${amount}`);
    const json = await res.json();
    setQuotes(json.quotes || []);
    setNote(json.note || "");
    setLoading(false);
  }

  useEffect(() => { load(); /* eslint-disable-next-line */ }, [from, amount]);

  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <main className="flex-1">
        <Header title={t.nav.providers} subtitle={t.calc.subtitle} />
        <section className="p-8 space-y-5">
          <div className="card p-5 flex flex-wrap gap-4 items-end">
            <div>
              <label className="text-sm">{t.calc.amount}</label>
              <input
                type="number"
                value={amount}
                onChange={(e) => setAmount(Number(e.target.value))}
                className="block mt-1 border rounded-lg px-3 py-2"
              />
            </div>
            <div>
              <label className="text-sm">Currency</label>
              <select
                value={from}
                onChange={(e) => setFrom(e.target.value)}
                className="block mt-1 border rounded-lg px-3 py-2"
              >
                {CURRENCIES.map((c) => (
                  <option key={c.code} value={c.code}>{c.code}</option>
                ))}
              </select>
            </div>
          </div>

          {note && (
            <p className="text-xs bg-amber-50 border border-amber-200 text-amber-800 rounded-lg px-3 py-2">
              {note}
            </p>
          )}

          <div className="card overflow-x-auto">
            {loading ? (
              <p className="p-6 text-sm text-slate-500">{t.common.loading}</p>
            ) : quotes.length === 0 ? (
              <p className="p-6 text-sm text-slate-500">{t.calc.manualQuoteHint}</p>
            ) : (
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-slate-500">
                  <tr>
                    <th className="text-left p-3">Provider</th>
                    <th className="text-left p-3">Rate</th>
                    <th className="text-left p-3">Fee</th>
                    <th className="text-left p-3">Estimated NPR</th>
                  </tr>
                </thead>
                <tbody>
                  {quotes.map((q, i) => (
                    <tr key={i} className="border-t">
                      <td className="p-3 font-medium">{q.provider || q.name}</td>
                      <td className="p-3">{q.rate}</td>
                      <td className="p-3">{q.fee}</td>
                      <td className="p-3 font-semibold">{q.receive || q.estimatedNpr}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}