"use client";
import { useEffect, useState } from "react";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import Sidebar from "@/components/layout/Sidebar";
import Header from "@/components/layout/Header";
import { useLang } from "@/lib/i18n/LanguageContext";
import { CURRENCIES } from "@/lib/currencies";

export default function RateHistoryPage() {
  const { t } = useLang();
  const [code, setCode] = useState("USD");
  const [data, setData] = useState<any[]>([]);

  useEffect(() => {
    async function load() {
      // NRB historical endpoint supports from/to; using 30-day window
      const to = new Date();
      const from = new Date(Date.now() - 30 * 864e5);
      const fmt = (d: Date) => d.toISOString().slice(0, 10);
      const res = await fetch(
        `/api/rates/nrb/history?code=${code}&from=${fmt(from)}&to=${fmt(to)}`
      );
      const json = await res.json();
      setData(json.series || []);
    }
    load();
  }, [code]);

  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <main className="flex-1">
        <Header title={t.nav.rateHistory} />
        <section className="p-8">
          <div className="card p-6">
            <div className="mb-4 flex items-center gap-3">
              <select value={code} onChange={(e) => setCode(e.target.value)} className="border rounded-lg px-3 py-2">
                {CURRENCIES.map((c) => <option key={c.code}>{c.code}</option>)}
              </select>
              <span className="text-xs text-slate-500">NRB buying rate (30 days)</span>
            </div>
            <div className="h-72">
              <ResponsiveContainer>
                <LineChart data={data}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="date" fontSize={11} />
                  <YAxis fontSize={11} />
                  <Tooltip />
                  <Line type="monotone" dataKey="buy" stroke="#2563EB" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}