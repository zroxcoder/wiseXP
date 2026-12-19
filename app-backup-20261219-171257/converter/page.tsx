"use client";
import { useEffect, useState } from "react";
import Sidebar from "@/components/layout/Sidebar";
import Header from "@/components/layout/Header";
import { useLang } from "@/lib/i18n/LanguageContext";
import { CURRENCIES } from "@/lib/currencies";

export default function ConverterPage() {
  const { t, lang } = useLang();
  const [from, setFrom] = useState("USD");
  const [to, setTo] = useState("NPR");
  const [amount, setAmount] = useState(100);
  const [rate, setRate] = useState<number | null>(null);
  const [source, setSource] = useState("");

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch(`/api/rates/nrb`);
        const json = await res.json();
        if (to === "NPR" && json.rates) {
          const r = json.rates.find((x: any) => x.currency.iso3 === from);
          if (r) {
            setRate(r.buy / r.currency.unit);
            setSource(`NRB • ${r.date}`);
            return;
          }
        }
        // fallback Frankfurter for non-NPR
        const f = await fetch(`/api/rates/history?base=${from}&quote=${to}`);
        const fj = await f.json();
        const v = fj?.rates?.[to];
        if (v) { setRate(v); setSource("Frankfurter"); }
      } catch {
        setRate(null);
      }
    }
    load();
  }, [from, to]);

  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <main className="flex-1">
        <Header title={t.nav.converter} />
        <section className="p-8 max-w-2xl">
          <div className="card p-6 space-y-4">
            <div className="flex gap-3">
              <input
                type="number"
                value={amount}
                onChange={(e) => setAmount(Number(e.target.value))}
                className="border rounded-lg px-3 py-2 flex-1"
              />
              <select value={from} onChange={(e) => setFrom(e.target.value)} className="border rounded-lg px-3">
                {CURRENCIES.map((c) => <option key={c.code}>{c.code}</option>)}
                <option value="NPR">NPR</option>
              </select>
              <span className="self-center">→</span>
              <select value={to} onChange={(e) => setTo(e.target.value)} className="border rounded-lg px-3">
                <option value="NPR">NPR</option>
                {CURRENCIES.map((c) => <option key={c.code}>{c.code}</option>)}
              </select>
            </div>
            <div className="text-3xl font-bold text-[#0F172A]">
              {rate ? `${(amount * rate).toLocaleString()} ${to}` : t.common.loading}
            </div>
            {source && <p className="text-xs text-slate-500">{t.calc.rateSource}: {source}</p>}
          </div>
        </section>
      </main>
    </div>
  );
}