"use client";
import { useEffect, useMemo, useState } from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Legend,
} from "recharts";
import Header from "@/components/layout/Header";
import { useLang } from "@/lib/i18n/LanguageContext";
import { CURRENCIES } from "@/lib/currencies";
import { ArrowRightLeft, Copy, CheckCircle2, RefreshCw } from "lucide-react";

type HistoryPoint = { date: string; buy: number; sell?: number };

export default function ConverterPage() {
  const { t, lang } = useLang();
  const isNe = lang === "ne";

  const [amountInput, setAmountInput] = useState<string>("100");
  const amount = Number(amountInput) || 0;

  const [from, setFrom] = useState("USD");
  const [to, setTo] = useState("NPR");
  const [rate, setRate] = useState<number | null>(null);
  const [buyRate, setBuyRate] = useState<number | null>(null);
  const [sellRate, setSellRate] = useState<number | null>(null);
  const [unit, setUnit] = useState<number>(1);
  const [publishedDate, setPublishedDate] = useState<string>("");
  const [source, setSource] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  const [history, setHistory] = useState<HistoryPoint[]>([]);
  const [allNrbRates, setAllNrbRates] = useState<any[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  const fmt = (n: number, max = 2) =>
    new Intl.NumberFormat(isNe ? "ne-NP" : "en-US", {
      maximumFractionDigits: max,
    }).format(Number.isFinite(n) ? n : 0);

  // Load all NRB rates once (for quick table + NPR pairs)
  useEffect(() => {
    let cancelled = false;
    async function loadAll() {
      try {
        const res = await fetch("/api/rates/nrb");
        const json = await res.json();
        if (!cancelled && Array.isArray(json.rates)) {
          setAllNrbRates(json.rates);
        }
      } catch {}
    }
    loadAll();
    return () => {
      cancelled = true;
    };
  }, []);

  // Load conversion rate whenever from/to changes
  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setSource("");
      try {
        // Case A: to === NPR -> use NRB buying rate
        if (to === "NPR" && from !== "NPR") {
          const res = await fetch("/api/rates/nrb");
          const json = await res.json();
          if (cancelled) return;
          const match = json.rates?.find((r: any) => r.currency.iso3 === from);
          if (match) {
            const u = Number(match.currency.unit) || 1;
            setBuyRate(Number(match.buy));
            setSellRate(Number(match.sell));
            setUnit(u);
            setRate(Number(match.buy) / u);
            setPublishedDate(match.date);
            setSource(isNe ? "NRB खरिद दर" : "NRB Buying Rate");
          } else {
            setRate(null);
          }
          return;
        }

        // Case B: from === NPR -> invert NRB buying rate of target currency
        if (from === "NPR" && to !== "NPR") {
          const res = await fetch("/api/rates/nrb");
          const json = await res.json();
          if (cancelled) return;
          const match = json.rates?.find((r: any) => r.currency.iso3 === to);
          if (match) {
            const u = Number(match.currency.unit) || 1;
            const buyPerUnit = Number(match.sell) / u;
            setBuyRate(Number(match.buy));
            setSellRate(Number(match.sell));
            setUnit(u);
            setRate(buyPerUnit > 0 ? 1 / buyPerUnit : 0);
            setPublishedDate(match.date);
            setSource(isNe ? "NRB बिक्री दर (उल्टो)" : "NRB Selling Rate (inverse)");
          } else {
            setRate(null);
          }
          return;
        }

        // Case C: cross currency (neither NPR) -> Frankfurter
        if (from !== "NPR" && to !== "NPR") {
          const res = await fetch(`/api/rates/history?base=${from}&quote=${to}`);
          const json = await res.json();
          if (cancelled) return;
          const v = json?.rates?.[to] ?? null;
          setRate(v);
          setBuyRate(null);
          setSellRate(null);
          setUnit(1);
          setPublishedDate(new Date().toISOString().slice(0, 10));
          setSource("Frankfurter (ECB)");
          return;
        }

        setRate(1);
      } catch {
        if (!cancelled) setRate(null);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [from, to, isNe]);

  // Load 30-day history for chart
  useEffect(() => {
    let cancelled = false;
    async function loadHistory() {
      setHistoryLoading(true);
      try {
        const toDate = new Date();
        const fromDate = new Date(Date.now() - 30 * 864e5);
        const fmtD = (d: Date) => d.toISOString().slice(0, 10);

        if (to === "NPR" && from !== "NPR") {
          const res = await fetch(
            `/api/rates/nrb/history?code=${from}&from=${fmtD(fromDate)}&to=${fmtD(toDate)}`
          );
          const json = await res.json();
          if (!cancelled && Array.isArray(json.series)) {
            setHistory(
              json.series.map((p: any) => ({
                date: p.date,
                buy: Number(p.buy),
                sell: Number(p.sell),
              }))
            );
          }
        } else if (from === "NPR" && to !== "NPR") {
          const res = await fetch(
            `/api/rates/nrb/history?code=${to}&from=${fmtD(fromDate)}&to=${fmtD(toDate)}`
          );
          const json = await res.json();
          if (!cancelled && Array.isArray(json.series)) {
            setHistory(
              json.series.map((p: any) => ({
                date: p.date,
                buy: p.sell > 0 ? 1 / p.sell : 0,
                sell: p.buy > 0 ? 1 / p.buy : 0,
              }))
            );
          }
        } else if (from !== "NPR" && to !== "NPR") {
          const res = await fetch(
            `/api/rates/history?base=${from}&quote=${to}&from=${fmtD(fromDate)}&to=${fmtD(toDate)}`
          );
          const json = await res.json();
          if (!cancelled && json?.rates) {
            const series = Object.entries(json.rates).map(([date, obj]: any) => ({
              date,
              buy: Number(obj?.[to]) || 0,
            }));
            setHistory(series);
          } else {
            setHistory([]);
          }
        } else {
          setHistory([]);
        }
      } catch {
        if (!cancelled) setHistory([]);
      } finally {
        if (!cancelled) setHistoryLoading(false);
      }
    }
    loadHistory();
    return () => {
      cancelled = true;
    };
  }, [from, to]);

  const converted = rate !== null ? amount * rate : 0;

  const stats = useMemo(() => {
    if (history.length === 0) return null;
    const buys = history.map((h) => h.buy).filter((n) => n > 0);
    const high = Math.max(...buys);
    const low = Math.min(...buys);
    const first = buys[0];
    const last = buys[buys.length - 1];
    const changePct = first > 0 ? ((last - first) / first) * 100 : 0;
    return { high, low, first, last, changePct };
  }, [history]);

  function swap() {
    setFrom(to);
    setTo(from);
  }

  async function copyResult() {
    const text =
      isNe
        ? `${fmt(amount)} ${from} = ${fmt(converted)} ${to} (स्रोत: ${source})`
        : `${fmt(amount)} ${from} = ${fmt(converted)} ${to} (Source: ${source})`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {}
  }

  return (
    <main className="min-h-screen pb-10">
      <Header
        title={isNe ? "मुद्रा परिवर्तक र दर इतिहास" : "Currency Converter & Rate History"}
        subtitle={
          isNe
            ? "कुनै पनि मुद्रा रूपान्तरण गर्नुहोस् र ३० दिनको दर प्रवृत्ति हेर्नुहोस्"
            : "Convert any currency and view 30-day exchange rate trends"
        }
      />

      <div className="p-5 lg:p-6 max-w-[1440px] mx-auto space-y-5">
        {/* TOP: CONVERTER CARD */}
        <section className="card p-5 lg:p-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-end">
            <div className="lg:col-span-3">
              <label className="text-xs font-medium text-slate-500">
                {isNe ? "रकम" : "Amount"}
              </label>
              <input
                type="number"
                min={0}
                value={amountInput}
                onChange={(e) => setAmountInput(e.target.value)}
                onFocus={(e) => {
                  if (e.target.value === "0") setAmountInput("");
                }}
                onBlur={() => {
                  if (amountInput === "") setAmountInput("0");
                }}
                className="w-full mt-1 border border-slate-200 rounded-lg px-3 py-2.5 text-base"
              />
            </div>

            <div className="lg:col-span-3">
              <label className="text-xs font-medium text-slate-500">
                {isNe ? "बाट" : "From"}
              </label>
              <select
                value={from}
                onChange={(e) => setFrom(e.target.value)}
                className="w-full mt-1 border border-slate-200 rounded-lg px-3 py-2.5 bg-white"
              >
                <option value="NPR">NPR - {isNe ? "नेपाली रुपैयाँ" : "Nepalese Rupee"}</option>
                {CURRENCIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.code} - {isNe ? c.ne : c.en}
                  </option>
                ))}
              </select>
            </div>

            <div className="lg:col-span-1 flex justify-center">
              <button
                onClick={swap}
                title="Swap"
                className="w-11 h-11 rounded-full border border-slate-200 bg-white hover:bg-[#EFF6FF] hover:text-[#2563EB] flex items-center justify-center transition"
              >
                <ArrowRightLeft size={18} />
              </button>
            </div>

            <div className="lg:col-span-3">
              <label className="text-xs font-medium text-slate-500">
                {isNe ? "मा" : "To"}
              </label>
              <select
                value={to}
                onChange={(e) => setTo(e.target.value)}
                className="w-full mt-1 border border-slate-200 rounded-lg px-3 py-2.5 bg-white"
              >
                <option value="NPR">NPR - {isNe ? "नेपाली रुपैयाँ" : "Nepalese Rupee"}</option>
                {CURRENCIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.code} - {isNe ? c.ne : c.en}
                  </option>
                ))}
              </select>
            </div>

            <div className="lg:col-span-2 flex gap-2">
              <button
                onClick={copyResult}
                className="flex-1 border border-slate-200 rounded-lg py-2.5 text-xs font-medium hover:bg-slate-50 flex items-center justify-center gap-1.5 text-slate-700"
              >
                {copied ? <CheckCircle2 size={14} className="text-emerald-600" /> : <Copy size={14} />}
                {copied ? (isNe ? "कपी भयो" : "Copied") : (isNe ? "कपी" : "Copy")}
              </button>
            </div>
          </div>

          {/* Quick amount chips */}
          <div className="flex flex-wrap gap-2 mt-4">
            {[100, 500, 1000, 5000].map((v) => (
              <button
                key={v}
                onClick={() => setAmountInput(String(v))}
                className={`text-xs px-3 py-1 rounded-full border transition ${
                  amountInput === String(v)
                    ? "bg-[#2563EB] text-white border-[#2563EB]"
                    : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                }`}
              >
                {fmt(v)}
              </button>
            ))}
          </div>

          {/* Result + summary */}
          <div className="mt-5 pt-5 border-t border-slate-100 grid lg:grid-cols-12 gap-5 items-center">
            <div className="lg:col-span-7">
              <p className="text-xs text-slate-500">
                {fmt(amount)} {from} ={" "}
              </p>
              <p className="text-3xl lg:text-4xl font-extrabold text-[#0F172A] mt-1">
                {loading ? t.common.loading : `${fmt(converted)} ${to}`}
              </p>
              <p className="text-xs text-slate-500 mt-2">
                1 {from} = {rate !== null ? fmt(rate, 4) : "—"} {to}
                {source && (
                  <>
                    {" · "}
                    {isNe ? "स्रोत" : "Source"}: {source}
                    {publishedDate ? ` · ${publishedDate}` : ""}
                  </>
                )}
              </p>
            </div>

            <div className="lg:col-span-5 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="rounded-lg bg-slate-50 border border-slate-200 p-3">
                <p className="text-slate-500">{isNe ? "NRB खरिद" : "NRB Buy"}</p>
                <p className="font-bold text-[#0F172A] mt-1">
                  {buyRate !== null ? fmt(buyRate) : "—"}
                </p>
              </div>
              <div className="rounded-lg bg-slate-50 border border-slate-200 p-3">
                <p className="text-slate-500">{isNe ? "NRB बिक्री" : "NRB Sell"}</p>
                <p className="font-bold text-[#0F172A] mt-1">
                  {sellRate !== null ? fmt(sellRate) : "—"}
                </p>
              </div>
              <div className="rounded-lg bg-slate-50 border border-slate-200 p-3">
                <p className="text-slate-500">{isNe ? "इकाइ" : "Unit"}</p>
                <p className="font-bold text-[#0F172A] mt-1">{unit}</p>
              </div>
              <div className="rounded-lg bg-slate-50 border border-slate-200 p-3">
                <p className="text-slate-500">{isNe ? "३० दिन परिवर्तन" : "30d Change"}</p>
                <p
                  className={`font-bold mt-1 ${
                    stats && stats.changePct >= 0 ? "text-emerald-600" : "text-red-600"
                  }`}
                >
                  {stats
                    ? `${stats.changePct >= 0 ? "+" : ""}${fmt(stats.changePct)}%`
                    : "—"}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* MIDDLE: 30-DAY HISTORY CHART */}
        <section className="card p-5 lg:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-sm font-bold text-[#0F172A]">
                {isNe ? "३० दिनको विनिमय दर प्रवृत्ति" : "30-Day Exchange Rate Trend"}
              </h2>
              <p className="text-xs text-slate-500">
                {from} → {to} ·{" "}
                {to === "NPR" || from === "NPR"
                  ? isNe
                    ? "NRB दैनिक दर"
                    : "NRB daily rate"
                  : isNe
                  ? "Frankfurter (ECB)"
                  : "Frankfurter (ECB)"}
              </p>
            </div>

            {stats && (
              <div className="flex gap-4 text-xs">
                <div>
                  <span className="text-slate-500">{isNe ? "उच्च" : "High"}: </span>
                  <span className="font-semibold">{fmt(stats.high, 4)}</span>
                </div>
                <div>
                  <span className="text-slate-500">{isNe ? "न्यून" : "Low"}: </span>
                  <span className="font-semibold">{fmt(stats.low, 4)}</span>
                </div>
                <div>
                  <span className="text-slate-500">{isNe ? "पहिलो" : "Start"}: </span>
                  <span className="font-semibold">{fmt(stats.first, 4)}</span>
                </div>
                <div>
                  <span className="text-slate-500">{isNe ? "अन्तिम" : "Latest"}: </span>
                  <span className="font-semibold">{fmt(stats.last, 4)}</span>
                </div>
              </div>
            )}
          </div>

          <div className="h-72">
            {historyLoading ? (
              <p className="text-xs text-slate-400">{t.common.loading}</p>
            ) : history.length === 0 ? (
              <p className="text-xs text-slate-400">
                {isNe ? "डाटा उपलब्ध छैन" : "No historical data available"}
              </p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={history}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="date" fontSize={11} />
                  <YAxis fontSize={11} domain={["auto", "auto"]} />
                  <Tooltip
                    formatter={(value: any) => Number(value).toFixed(4)}
                    labelFormatter={(label) => `Date: ${label}`}
                  />
                  <Legend />
                  <Line
                    type="monotone"
                    dataKey="buy"
                    name={isNe ? "खरिद दर" : "Buying Rate"}
                    stroke="#2563EB"
                    strokeWidth={2}
                    dot={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="sell"
                    name={isNe ? "बिक्री दर" : "Selling Rate"}
                    stroke="#059669"
                    strokeWidth={1.5}
                    dot={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>
        </section>

        {/* BOTTOM: QUICK MULTI-CURRENCY TABLE */}
        {allNrbRates.length > 0 && (
          <section className="card p-5 lg:p-6 overflow-x-auto">
            <h2 className="text-sm font-bold text-[#0F172A] mb-3">
              {isNe
                ? `${fmt(amount)} ${from} अन्य मुद्रामा`
                : `${fmt(amount)} ${from} in other currencies`}
            </h2>
            <table className="w-full text-xs">
              <thead className="bg-slate-50 text-slate-500">
                <tr>
                  <th className="text-left p-2.5">{isNe ? "मुद्रा" : "Currency"}</th>
                  <th className="text-right p-2.5">{isNe ? "NRB खरिद" : "NRB Buy"}</th>
                  <th className="text-right p-2.5">{isNe ? "NRB बिक्री" : "NRB Sell"}</th>
                  <th className="text-right p-2.5">{isNe ? "इकाइ" : "Unit"}</th>
                  <th className="text-right p-2.5">
                    {isNe ? `${fmt(amount)} ${from} बराबर` : `${fmt(amount)} ${from} equals`}
                  </th>
                </tr>
              </thead>
              <tbody>
                {allNrbRates.map((r: any) => {
                  const code = r.currency.iso3;
                  const u = Number(r.currency.unit) || 1;
                  const buy = Number(r.buy);
                  const sell = Number(r.sell);
                  const nprPerUnitBuy = buy / u;

                  // only meaningful when from === NPR; otherwise skip complex cross
                  const eq =
                    from === "NPR"
                      ? nprPerUnitBuy > 0
                        ? amount / nprPerUnitBuy
                        : 0
                      : null;

                  return (
                    <tr key={code} className="border-t border-slate-100">
                      <td className="p-2.5 font-medium">
                        {code} · {r.currency.name}
                      </td>
                      <td className="p-2.5 text-right">{fmt(buy)}</td>
                      <td className="p-2.5 text-right">{fmt(sell)}</td>
                      <td className="p-2.5 text-right">{u}</td>
                      <td className="p-2.5 text-right font-semibold text-[#2563EB]">
                        {eq !== null ? `${fmt(eq)} ${code}` : "—"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </section>
        )}
      </div>
    </main>
  );
}
