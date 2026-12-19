"use client";
import { useMemo, useState } from "react";
import Sidebar from "@/components/layout/Sidebar";
import Header from "@/components/layout/Header";
import { useLang } from "@/lib/i18n/LanguageContext";
import { CURRENCIES, PROVIDER_SEED } from "@/lib/currencies";
import { Plus } from "lucide-react";

type Method = {
  id: string;
  name: string;
  color: string;
  pctFee: number;
  fixedFee: number;
  fxMarkup: number;
  withholdingPct?: number;
};

const DEFAULT_METHODS: Method[] = [
  { ...PROVIDER_SEED[3], pctFee: 0.4, fixedFee: 0, fxMarkup: 0.45 },
  { ...PROVIDER_SEED[2], pctFee: 1.0, fixedFee: 1.99, fxMarkup: 1.2 },
  { id: "payoneer", name: "Payoneer", color: "#FF4800", pctFee: 1.0, fixedFee: 0, fxMarkup: 1.5 },
  { id: "swift", name: "SWIFT Bank", color: "#64748B", pctFee: 0.5, fixedFee: 15, fxMarkup: 0.8 },
];

export default function FreelancerPage() {
  const { t, lang } = useLang();
  const [amount, setAmount] = useState(2000);
  const [currency, setCurrency] = useState("USD");
  const [hours, setHours] = useState<number | "">("");
  const [nrbBuy, setNrbBuy] = useState(147.4); // later: fetched from /api/rates/nrb
  const [methods, setMethods] = useState<Method[]>(DEFAULT_METHODS);

  const results = useMemo(() => {
    const afterWithhold = (m: Method) => amount * (1 - (m.withholdingPct ?? 0) / 100);
    const calc = (m: Method) => {
      const gross = afterWithhold(m);
      const pctFee = (gross * m.pctFee) / 100;
      const afterFees = Math.max(0, gross - pctFee - m.fixedFee);
      const rate = nrbBuy * (1 - m.fxMarkup / 100);
      const netNpr = afterFees * rate;
      return {
        ...m,
        gross,
        pctFee,
        rate,
        netNpr,
        effectiveRate: netNpr / amount,
        fxCost: afterFees * (nrbBuy - rate),
      };
    };
    const arr = methods.map(calc);
    const sorted = [...arr].sort((a, b) => b.netNpr - a.netNpr);
    return arr.map((r) => ({
      ...r,
      badge:
        sorted[0].id === r.id
          ? "highest"
          : sorted[1].id === r.id
          ? "second"
          : null,
    }));
  }, [amount, nrbBuy, methods]);

  const fmt = (n: number) =>
    new Intl.NumberFormat(lang === "ne" ? "ne-NP" : "en-US", {
      maximumFractionDigits: 2,
    }).format(n);

  const updateMethod = (id: string, patch: Partial<Method>) =>
    setMethods((ms) => ms.map((m) => (m.id === id ? { ...m, ...patch } : m)));

  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <main className="flex-1">
        <Header title={t.freelancer.title} subtitle={t.freelancer.subtitle} />

        <div className="p-8 grid xl:grid-cols-[380px_1fr] gap-6">
          {/* LEFT: Inputs */}
          <div className="card p-6 space-y-4 self-start">
            <div>
              <label className="text-sm font-medium">{t.freelancer.invoiceAmount}</label>
              <input
                type="number"
                value={amount}
                onChange={(e) => setAmount(Number(e.target.value))}
                className="w-full mt-1 border border-slate-200 rounded-lg px-3 py-2"
              />
            </div>
            <div>
              <label className="text-sm font-medium">{t.freelancer.invoiceCurrency}</label>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                className="w-full mt-1 border border-slate-200 rounded-lg px-3 py-2"
              >
                {CURRENCIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.code} — {lang === "ne" ? c.ne : c.en}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-sm font-medium">{t.freelancer.hoursWorked}</label>
              <input
                type="number"
                value={hours}
                onChange={(e) => setHours(e.target.value === "" ? "" : Number(e.target.value))}
                className="w-full mt-1 border border-slate-200 rounded-lg px-3 py-2"
              />
            </div>

            <div className="pt-2 border-t border-slate-100 space-y-2">
              <p className="text-sm font-semibold">{t.calc.feeAssumptions}</p>
              {methods.map((m) => (
                <div key={m.id} className="grid grid-cols-4 gap-1 items-center text-xs">
                  <span className="flex items-center gap-1 font-medium truncate">
                    <span className="w-2 h-2 rounded-full" style={{ background: m.color }} />
                    {m.name}
                  </span>
                  <input
                    type="number"
                    value={m.pctFee}
                    onChange={(e) => updateMethod(m.id, { pctFee: Number(e.target.value) })}
                    className="border rounded px-1 py-1"
                  />
                  <input
                    type="number"
                    value={m.fixedFee}
                    onChange={(e) => updateMethod(m.id, { fixedFee: Number(e.target.value) })}
                    className="border rounded px-1 py-1"
                  />
                  <input
                    type="number"
                    value={m.fxMarkup}
                    onChange={(e) => updateMethod(m.id, { fxMarkup: Number(e.target.value) })}
                    className="border rounded px-1 py-1"
                  />
                </div>
              ))}
              <button
                onClick={() =>
                  setMethods((ms) => [
                    ...ms,
                    {
                      id: `m${Date.now()}`,
                      name: "Custom",
                      color: "#64748B",
                      pctFee: 0,
                      fixedFee: 0,
                      fxMarkup: 0,
                    },
                  ])
                }
                className="w-full border border-dashed border-slate-300 rounded-lg py-2 text-sm text-slate-500"
              >
                <Plus size={14} className="inline mr-1" /> {t.calc.addProvider}
              </button>
            </div>

            {hours !== "" && hours > 0 && (
              <div className="rounded-lg bg-[#EFF6FF] p-3 text-sm">
                <p className="text-slate-600">{t.freelancer.effectiveHourly}</p>
                <p className="font-bold text-[#2563EB]">
                  NPR {fmt(results[0]?.netNpr / Number(hours))} / hr
                </p>
              </div>
            )}
          </div>

          {/* RIGHT: Cards + Matrix */}
          <div className="space-y-5">
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {results.map((r) => (
                <div key={r.id} className="card p-4 border-t-4" style={{ borderTopColor: r.color }}>
                  <p className="text-sm font-semibold flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full" style={{ background: r.color }} />
                    {r.name}
                  </p>
                  <p className="text-xs text-slate-500 mt-2">{t.calc.netReceived}</p>
                  <p className="text-xl font-bold text-[#0F172A]">NPR {fmt(r.netNpr)}</p>
                  {r.badge && (
                    <span className={r.badge === "highest" ? "pill-highest" : "pill-second"}>
                      {r.badge === "highest" ? t.calc.highest : t.calc.secondHighest}
                    </span>
                  )}
                  <p className="text-xs text-slate-500 mt-3">{t.calc.effectiveRate}</p>
                  <p className="font-semibold">{fmt(r.effectiveRate)}</p>
                </div>
              ))}
            </div>

            <div className="card overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-slate-500">
                  <tr>
                    <th className="text-left p-3"> </th>
                    {results.map((r) => (
                      <th key={r.id} className="text-right p-3">{r.name}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {[
                    [t.calc.gross, (r: any) => `${currency} ${fmt(r.gross)}`],
                    [t.calc.pctFee, (r: any) => fmt(r.pctFee)],
                    [t.calc.fixedFee, (r: any) => fmt(r.fixedFee)],
                    [t.calc.fxRate, (r: any) => fmt(r.rate)],
                    [t.calc.fxCost, (r: any) => `NPR ${fmt(r.fxCost)}`],
                  ].map(([label, fn]: any) => (
                    <tr key={label} className="border-t border-slate-100">
                      <td className="p-3 text-slate-500">{label}</td>
                      {results.map((r) => (
                        <td key={r.id} className="p-3 text-right">{fn(r)}</td>
                      ))}
                    </tr>
                  ))}
                  <tr className="border-t-2 border-slate-200 font-bold bg-slate-50">
                    <td className="p-3">{t.calc.netReceived} (NPR)</td>
                    {results.map((r) => (
                      <td key={r.id} className="p-3 text-right">
                        {fmt(r.netNpr)}
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}