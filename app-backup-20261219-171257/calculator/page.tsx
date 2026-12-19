"use client";
import { useEffect, useMemo, useState } from "react";
import Header from "@/components/layout/Header";
import { useLang } from "@/lib/i18n/LanguageContext";
import { CURRENCIES, PROVIDER_SEED } from "@/lib/currencies";
import { db } from "@/lib/db";
import { Plus, Download, BarChart3, CheckCircle2, Info, RefreshCw } from "lucide-react";

type ProviderRow = {
  id: string;
  name: string;
  color: string;
  pctFee: number;
  fixedFee: number;
  fxMarkup: number;
  manualRate?: number;
};

const DEFAULTS: ProviderRow[] = [
  { ...PROVIDER_SEED[0], pctFee: 1.2, fixedFee: 2, fxMarkup: 0.5 },
  { ...PROVIDER_SEED[1], pctFee: 1.0, fixedFee: 0.5, fxMarkup: 0.75 },
  { ...PROVIDER_SEED[2], pctFee: 0.8, fixedFee: 1, fxMarkup: 0.4 },
  { ...PROVIDER_SEED[3], pctFee: 1.5, fixedFee: 0, fxMarkup: 1.0 },
];

export default function CalculatorPage() {
  const { t, lang } = useLang();

  const [amount, setAmount] = useState(500);
  const [currency, setCurrency] = useState("USD");
  const [nrbBuy, setNrbBuy] = useState<number | null>(null);
  const [nrbUnit, setNrbUnit] = useState<number>(1);
  const [nrbDate, setNrbDate] = useState<string>("");
  const [nrbLoading, setNrbLoading] = useState(true);
  const [nrbError, setNrbError] = useState<string>("");
  const [manualNrb, setManualNrb] = useState<string>("");

  const [providers, setProviders] = useState<ProviderRow[]>(DEFAULTS);
  const [savedToast, setSavedToast] = useState(false);
  const [now, setNow] = useState<string>("");

  // Client-side timestamp (avoids Next 16 prerender error)
  useEffect(() => {
    setNow(new Date().toLocaleString(lang === "ne" ? "ne-NP" : "en-US"));
  }, [lang]);

  // ---- Fetch NRB rate for selected currency ----
  useEffect(() => {
    let cancelled = false;
    async function load() {
      setNrbLoading(true);
      setNrbError("");
      try {
        const res = await fetch("/api/rates/nrb");
        const json = await res.json();
        if (cancelled) return;
        if (!res.ok || !json.rates) throw new Error(json.error || "NRB fetch failed");
        const match = json.rates.find((r: any) => r.currency.iso3 === currency);
        if (!match) {
          setNrbBuy(null);
          setNrbError("NRB rate not published for this currency. Enter manually.");
        } else {
          setNrbBuy(match.buy);
          setNrbUnit(match.currency.unit || 1);
          setNrbDate(match.date);
        }
      } catch (e: any) {
        if (!cancelled) {
          setNrbBuy(null);
          setNrbError(e.message || "NRB fetch failed — enter rate manually");
        }
      } finally {
        if (!cancelled) setNrbLoading(false);
      }
    }
    load();
    return () => { cancelled = true; };
  }, [currency]);

  const effectiveNrbBuy = nrbBuy ?? (Number(manualNrb) || 0);
  const nrbUnitRate = effectiveNrbBuy > 0 ? effectiveNrbBuy / nrbUnit : 0;

  // ---- Compute results ----
  const results = useMemo(() => {
    const arr = providers.map((p) => {
      const pctFeeAmount = (amount * p.pctFee) / 100;
      const afterFees = Math.max(0, amount - pctFeeAmount - p.fixedFee);
      const providerRate = p.manualRate
        ? p.manualRate
        : nrbUnitRate * (1 - p.fxMarkup / 100);
      const netReceived = afterFees * providerRate;
      const nrbRefAfterFees = afterFees * nrbUnitRate;
      const fxCost = Math.max(0, nrbRefAfterFees - afterFees * providerRate);
      const effectiveRate = amount > 0 ? netReceived / amount : 0;
      const nrbFullRef = amount * nrbUnitRate;
      const diffNpr = netReceived - nrbFullRef;
      const diffPct = nrbFullRef > 0 ? (diffNpr / nrbFullRef) * 100 : 0;
      return {
        ...p,
        gross: amount,
        pctFeeAmount,
        providerRate,
        fxCost,
        netReceived,
        effectiveRate,
        diffNpr,
        diffPct,
      };
    });
    const sorted = [...arr].sort((a, b) => b.netReceived - a.netReceived);
    return arr.map((r) => ({
      ...r,
      badge:
        sorted[0].id === r.id
          ? "highest"
          : sorted[1].id === r.id
          ? "second"
          : null,
    }));
  }, [providers, amount, nrbUnitRate]);

  const nrbFullRef = amount * nrbUnitRate;
  const bestResult = results.find((r) => r.badge === "highest");

  const fmt = (n: number) =>
    new Intl.NumberFormat(lang === "ne" ? "ne-NP" : "en-US", {
      maximumFractionDigits: 2,
    }).format(Number.isFinite(n) ? n : 0);

  const updateProvider = (id: string, patch: Partial<ProviderRow>) =>
    setProviders((ps) => ps.map((p) => (p.id === id ? { ...p, ...patch } : p)));

  const addProvider = () =>
    setProviders((ps) => [
      ...ps,
      {
        id: `p${Date.now()}`,
        name: `Provider ${String.fromCharCode(65 + ps.length)}`,
        color: "#64748B",
        pctFee: 1,
        fixedFee: 1,
        fxMarkup: 0.5,
      },
    ]);

  // ---- Save to Tracker (IndexedDB) ----
  async function saveToTracker() {
    if (!bestResult) return;
    await db.transfers.add({
      createdAt: new Date().toISOString(),
      sendingCurrency: currency,
      amount,
      providerName: bestResult.name,
      effectiveRate: bestResult.effectiveRate,
      netReceivedNpr: bestResult.netReceived,
      nrbBuy: effectiveNrbBuy,
      nrbUnit,
      nrbDate: nrbDate || new Date().toISOString().slice(0, 10),
      diffFromNrbNpr: bestResult.diffNpr,
      explicitFeeNpr: (bestResult.pctFeeAmount + bestResult.fixedFee) * nrbUnitRate,
      type: "remit",
    });
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 2500);
  }

  // ---- CSV export ----
  function exportCsv() {
    const header = ["Provider", "Gross", "PctFee", "FixedFee", "FX Rate", "FX Cost", "Net NPR", "Effective Rate", "Diff vs NRB", "Diff %"];
    const rows = results.map((r) => [
      r.name, r.gross, r.pctFeeAmount.toFixed(2), r.fixedFee.toFixed(2),
      r.providerRate.toFixed(4), r.fxCost.toFixed(2), r.netReceived.toFixed(2),
      r.effectiveRate.toFixed(4), r.diffNpr.toFixed(2), r.diffPct.toFixed(2),
    ]);
    const csv = [header, ...rows].map((r) => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `wisexp-remit-${currency}-${amount}.csv`;
    a.click();
  }

  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <main className="flex-1">
        <Header title={t.calc.title} subtitle={t.calc.subtitle} />

        <div className="p-6 grid xl:grid-cols-[220px_1fr_220px] gap-6">
          {/* STEP RAIL */}
          <aside className="space-y-3 self-start">
            {[
              { label: t.steps.inputs, sub: t.steps.inputsSub, done: true },
              { label: t.steps.compare, sub: t.steps.compareSub, done: true },
              { label: t.steps.review, sub: t.steps.reviewSub, done: true },
              { label: t.steps.export, sub: t.steps.exportSub, done: false },
            ].map((s, i) => (
              <div key={i} className="card p-3 flex items-start gap-3">
                <div
                  className={`w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 ${
                    s.done ? "bg-emerald-50 text-emerald-600" : "bg-slate-100 text-slate-400"
                  }`}
                >
                  {s.done ? <CheckCircle2 size={18} /> : <span className="text-xs font-bold">{i + 1}</span>}
                </div>
                <div>
                  <p className="text-sm font-semibold">{s.label}</p>
                  <p className="text-xs text-slate-500">{s.sub}</p>
                </div>
              </div>
            ))}
          </aside>

          {/* MAIN WORKSPACE */}
          <div className="space-y-5">
            <div className="card p-5 grid lg:grid-cols-[1.1fr_1fr] gap-6">
              {/* LEFT: Inputs */}
              <div className="space-y-4">
                <div>
                  <label className="text-xs text-slate-500">{t.calc.amount}</label>
                  <div className="flex mt-1 border border-slate-200 rounded-lg overflow-hidden">
                    <input
                      type="number"
                      value={amount}
                      onChange={(e) => setAmount(Number(e.target.value))}
                      className="flex-1 px-3 py-2 outline-none"
                    />
                    <select
                      value={currency}
                      onChange={(e) => setCurrency(e.target.value)}
                      className="border-l border-slate-200 px-3 bg-slate-50 text-sm"
                    >
                      {CURRENCIES.map((c) => (
                        <option key={c.code} value={c.code}>{c.code}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="text-xs text-slate-500">{t.calc.payoutCurrency}</label>
                  <div className="mt-1 border border-slate-200 rounded-lg px-3 py-2 flex items-center justify-between bg-slate-50">
                    <span className="text-sm font-medium">🇳🇵 NPR</span>
                    <span className="text-xs text-slate-500">{t.calc.nrbReference}</span>
                  </div>
                </div>

                <div>
                  <label className="text-xs text-slate-500">{t.calc.nrbReference} ({t.calc.buyingRate})</label>
                  <div className="mt-1 border border-slate-200 rounded-lg px-3 py-2 bg-slate-50 flex items-center justify-between text-sm">
                    {nrbLoading ? (
                      <span className="text-slate-400 text-xs">{t.common.loading}</span>
                    ) : effectiveNrbBuy > 0 ? (
                      <>
                        <span className="font-semibold">
                          {fmt(effectiveNrbBuy)} NPR / {nrbUnit > 1 ? `${nrbUnit} units` : "unit"}
                        </span>
                        <span className="text-xs text-slate-500">{nrbDate}</span>
                      </>
                    ) : (
                      <input
                        value={manualNrb}
                        onChange={(e) => setManualNrb(e.target.value)}
                        placeholder="Enter NRB buy rate manually"
                        className="bg-transparent outline-none w-full text-sm"
                      />
                    )}
                  </div>
                  {nrbError && (
                    <p className="text-xs text-amber-700 mt-1 flex items-center gap-1">
                      <Info size={12} /> {nrbError}
                    </p>
                  )}
                </div>

                <div>
                  <p className="text-sm font-semibold mb-2">{t.calc.feeAssumptions}</p>
                  <div className="grid grid-cols-4 gap-1 text-xs text-slate-500 mb-1 px-1">
                    <span>{t.calc.provider}</span>
                    <span>{t.calc.pctFee}</span>
                    <span>{t.calc.fixedFee}</span>
                    <span>{t.calc.fxMarkup}</span>
                  </div>
                  <div className="space-y-1.5">
                    {providers.map((p) => (
                      <div key={p.id} className="grid grid-cols-4 gap-1 items-center">
                        <span className="flex items-center gap-1 text-xs font-medium truncate">
                          <span className="w-2 h-2 rounded-full" style={{ background: p.color }} />
                          {p.name}
                        </span>
                        <input
                          type="number" step="0.01"
                          value={p.pctFee}
                          onChange={(e) => updateProvider(p.id, { pctFee: Number(e.target.value) })}
                          className="border border-slate-200 rounded px-1 py-1 text-xs"
                        />
                        <input
                          type="number" step="0.01"
                          value={p.fixedFee}
                          onChange={(e) => updateProvider(p.id, { fixedFee: Number(e.target.value) })}
                          className="border border-slate-200 rounded px-1 py-1 text-xs"
                        />
                        <input
                          type="number" step="0.01"
                          value={p.fxMarkup}
                          onChange={(e) => updateProvider(p.id, { fxMarkup: Number(e.target.value) })}
                          className="border border-slate-200 rounded px-1 py-1 text-xs"
                        />
                      </div>
                    ))}
                  </div>
                  <button
                    onClick={addProvider}
                    className="mt-2 w-full border border-dashed border-slate-300 rounded-lg py-1.5 text-xs text-slate-500 hover:bg-slate-50"
                  >
                    <Plus size={12} className="inline mr-1" /> {t.calc.addProvider}
                  </button>
                </div>

                <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-3 flex gap-2">
                  <CheckCircle2 size={16} className="text-emerald-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold text-emerald-800">{t.calc.allGood}</p>
                    <p className="text-xs text-emerald-700">{t.calc.allGoodSub}</p>
                  </div>
                </div>
              </div>

              {/* RIGHT: Provider cards + matrix */}
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  {results.map((r) => (
                    <div key={r.id} className="card p-3 border-t-4" style={{ borderTopColor: r.color }}>
                      <p className="text-xs font-semibold flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full" style={{ background: r.color }} />
                        {r.name}
                      </p>
                      <p className="text-[10px] text-slate-500 mt-1">{t.calc.netReceived}</p>
                      <p className="text-lg font-bold text-[#0F172A] leading-tight">
                        {fmt(r.netReceived)}
                      </p>
                      {r.badge && (
                        <span className={r.badge === "highest" ? "pill-highest" : "pill-second"}>
                          {r.badge === "highest" ? t.calc.highest : t.calc.secondHighest}
                        </span>
                      )}
                      <p className="text-[10px] text-slate-500 mt-2">{t.calc.effectiveRate}</p>
                      <p className="text-xs font-semibold">{fmt(r.effectiveRate)}</p>
                    </div>
                  ))}
                </div>

                <div className="card overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead className="bg-slate-50 text-slate-500">
                      <tr>
                        <th className="text-left p-2"> </th>
                        {results.map((r) => (
                          <th key={r.id} className="text-right p-2">{r.name}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {[
                        [t.calc.gross, (r: any) => fmt(r.gross)],
                        [t.calc.pctFee, (r: any) => fmt(r.pctFeeAmount)],
                        [t.calc.fixedFee, (r: any) => fmt(r.fixedFee)],
                        [t.calc.fxRate, (r: any) => fmt(r.providerRate)],
                        [t.calc.fxCost, (r: any) => fmt(r.fxCost)],
                      ].map(([label, fn]: any) => (
                        <tr key={label} className="border-t border-slate-100">
                          <td className="p-2 text-slate-500">{label}</td>
                          {results.map((r) => (
                            <td key={r.id} className="p-2 text-right">{fn(r)}</td>
                          ))}
                        </tr>
                      ))}
                      <tr className="border-t-2 border-slate-200 bg-slate-50 font-bold">
                        <td className="p-2">{t.calc.netReceived} (NPR)</td>
                        {results.map((r) => (
                          <td key={r.id} className="p-2 text-right text-[#2563EB]">
                            {fmt(r.netReceived)}
                          </td>
                        ))}
                      </tr>
                    </tbody>
                  </table>
                </div>

                <div className="card p-3 flex items-center justify-between text-xs">
                  <div>
                    <p className="text-slate-500">{t.calc.nrbReference} ({t.calc.buyingRate})</p>
                    <p className="font-semibold text-[#0F172A]">
                      NPR {fmt(nrbFullRef)} · {nrbDate || "—"} · {t.calc.rateSource}: NRB
                    </p>
                  </div>
                  <span className="text-slate-400">unit: {nrbUnit}</span>
                </div>
              </div>
            </div>
          </div>

          {/* EXPORT RAIL */}
          <aside className="space-y-3 self-start">
            <div className="card p-4">
              <p className="text-xs font-semibold text-slate-500 mb-2">{t.calc.exportOptions}</p>
              <button onClick={exportCsv} className="w-full text-left text-sm py-1.5 px-2 rounded hover:bg-slate-50 flex items-center gap-2">
                <Download size={14} /> CSV
              </button>
              <button onClick={exportCsv} className="w-full text-left text-sm py-1.5 px-2 rounded hover:bg-slate-50 flex items-center gap-2">
                <Download size={14} /> XLSX
              </button>
              <button onClick={() => window.print()} className="w-full text-left text-sm py-1.5 px-2 rounded hover:bg-slate-50 flex items-center gap-2">
                <Download size={14} /> PDF
              </button>
            </div>

            <div className="card p-4">
              <p className="text-xs font-semibold text-slate-500 mb-2">{t.calc.savedComparison}</p>
              <p className="text-xs text-slate-400">{now || "—"}</p>
              <button onClick={saveToTracker} className="btn-primary w-full mt-3 text-sm">
                {t.common.save}
              </button>
              {savedToast && (
                <p className="text-xs text-emerald-600 mt-2">{t.calc.savedToast}</p>
              )}
            </div>

            <div className="card p-4 flex items-center justify-between text-xs text-slate-500">
              <span className="flex items-center gap-2">
                <BarChart3 size={14} /> wiseXP
              </span>
              <RefreshCw size={14} />
            </div>
          </aside>
        </div>

        <p className="text-xs text-slate-400 px-6 pb-6 flex items-center gap-1">
          <Info size={12} /> {t.calc.disclaimer}
        </p>
      </main>
    </div>
  );
}