"use client";
import { useEffect, useMemo, useState } from "react";
import Header from "@/components/layout/Header";
import { useLang } from "@/lib/i18n/LanguageContext";
import { CURRENCIES, PROVIDER_SEED } from "@/lib/currencies";
import { Plus, RefreshCw, Info } from "lucide-react";

type PayoutMethod = {
  id: string;
  name: string;
  color: string;
  pctFee: number;
  fixedFee: number;
  fxMarkup: number;
  source: "live" | "manual";
};

const SEED_METHODS: PayoutMethod[] = [
  { ...PROVIDER_SEED[3], id: "wise", pctFee: 0.45, fixedFee: 0, fxMarkup: 0.45, source: "manual" },
  { ...PROVIDER_SEED[2], id: "remitly", pctFee: 1.0, fixedFee: 1.99, fxMarkup: 1.2, source: "manual" },
  { id: "payoneer", name: "Payoneer", color: "#FF4800", pctFee: 1.0, fixedFee: 0, fxMarkup: 1.5, source: "manual" },
  { id: "swift", name: "SWIFT Bank", color: "#64748B", pctFee: 0.5, fixedFee: 15, fxMarkup: 0.8, source: "manual" },
];

export default function FreelancerPage() {
  const { t, lang } = useLang();
  const isNe = lang === "ne";

  const [amountInput, setAmountInput] = useState<string>("500");
  const amount = Number(amountInput) || 0;
  const [currency, setCurrency] = useState("USD");
  const [hours, setHours] = useState<number | "">("");

  const [nrbBuy, setNrbBuy] = useState<number | null>(null);
  const [nrbUnit, setNrbUnit] = useState<number>(1);
  const [nrbDate, setNrbDate] = useState<string>("");
  const [nrbLoading, setNrbLoading] = useState(true);

  const [methods, setMethods] = useState<PayoutMethod[]>(SEED_METHODS);
  const [loadingQuotes, setLoadingQuotes] = useState(false);
  const [note, setNote] = useState("");
  const [wiseLive, setWiseLive] = useState<{ rate: number; fee: number } | null>(null);

  const fmt = (n: number) =>
    new Intl.NumberFormat(isNe ? "ne-NP" : "en-US", {
      maximumFractionDigits: 2,
    }).format(Number.isFinite(n) ? n : 0);

  // NRB benchmark
  useEffect(() => {
    let cancelled = false;
    async function loadNrb() {
      setNrbLoading(true);
      try {
        const res = await fetch("/api/rates/nrb");
        const json = await res.json();
        if (cancelled) return;
        const match = json.rates?.find((r: any) => r.currency.iso3 === currency);
        if (match) {
          setNrbBuy(Number(match.buy));
          setNrbUnit(Number(match.currency.unit) || 1);
          setNrbDate(match.date);
        } else {
          setNrbBuy(null);
        }
      } catch {
        if (!cancelled) setNrbBuy(null);
      } finally {
        if (!cancelled) setNrbLoading(false);
      }
    }
    loadNrb();
    return () => { cancelled = true; };
  }, [currency]);

  const nrbUnitRate = nrbBuy ? nrbBuy / nrbUnit : 0;

  // Live quote refresh
  async function refreshQuotes() {
    setLoadingQuotes(true);
    setNote("");
    setWiseLive(null);

    try {
      const res = await fetch(`/api/quotes?from=${currency}&to=NPR&amount=${amount}`);
      const json = await res.json();

      if (Array.isArray(json.quotes) && json.quotes.length > 0) {
        const q = json.quotes[0];
        const wiseRate = Number(q.rate) || 0;
        const wiseFee = Number(q.fee) || 0;
        if (wiseRate > 0) {
          setWiseLive({ rate: wiseRate, fee: wiseFee });
        }
        setNote(json.note || "");
      } else if (json.note) {
        setNote(json.note);
      }
    } catch (e: any) {
      setNote(e.message || "Quote fetch failed");
    } finally {
      setLoadingQuotes(false);
    }
  }

  useEffect(() => {
    if (!nrbLoading && amount > 0) {
      refreshQuotes();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currency, amount, nrbLoading]);

  const nrbRefNpr = amount * nrbUnitRate;

  // Compute results using Wise live if available for the Wise row
  const results = useMemo(() => {
    const arr = methods.map((m) => {
      const isWise = m.id === "wise";
      const pctFeeAmount = isWise && wiseLive ? 0 : (amount * m.pctFee) / 100;
      const fixedFee = isWise && wiseLive ? wiseLive.fee : m.fixedFee;
      const afterFees = Math.max(0, amount - pctFeeAmount - fixedFee);
      const rate =
        isWise && wiseLive && wiseLive.rate > 0
          ? wiseLive.rate
          : nrbUnitRate * (1 - m.fxMarkup / 100);
      const netNpr = afterFees * rate;
      const effectiveRate = amount > 0 ? netNpr / amount : 0;
      const diffNpr = netNpr - nrbRefNpr;
      const diffPct = nrbRefNpr > 0 ? (diffNpr / nrbRefNpr) * 100 : 0;
      return {
        ...m,
        gross: amount,
        pctFeeAmount,
        fixedFee,
        rate,
        netNpr,
        effectiveRate,
        diffNpr,
        diffPct,
        isLiveWise: isWise && !!wiseLive,
      };
    });
    const sorted = [...arr].sort((a, b) => b.netNpr - a.netNpr);
    return arr.map((r) => ({
      ...r,
      badge:
        sorted[0]?.id === r.id
          ? "highest"
          : sorted[1]?.id === r.id
          ? "second"
          : null,
    }));
  }, [methods, amount, nrbUnitRate, nrbRefNpr, wiseLive]);

  const updateMethod = (id: string, patch: Partial<PayoutMethod>) =>
    setMethods((ms) => ms.map((m) => (m.id === id ? { ...m, ...patch } : m)));

  const addMethod = () =>
    setMethods((ms) => [
      ...ms,
      {
        id: `m${Date.now()}`,
        name: `Method ${String.fromCharCode(65 + ms.length)}`,
        color: "#64748B",
        pctFee: 1,
        fixedFee: 0,
        fxMarkup: 1,
        source: "manual",
      },
    ]);

  return (
    <main className="min-h-screen pb-10">
      <Header
        title={isNe ? "फ्रिलान्सर पेआउट सत्य" : "Freelancer Payout Truth"}
        subtitle={
          isNe
            ? "तपाईंको नेपाली बैंक खातामा वास्तवमा कति आउँछ हेर्नुहोस्"
            : "See what actually lands in your Nepali bank account"
        }
      />

      <div className="p-5 lg:p-6 max-w-[1440px] mx-auto grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* LEFT: INPUTS */}
        <section className="xl:col-span-4 card p-5 space-y-4 self-start">
          <div>
            <label className="text-xs font-medium text-slate-500">
              {isNe ? "इनभ्वाइस रकम" : "Invoice amount"}
            </label>
            <input
              type="number"
              min={0}
              value={amountInput}
              onChange={(e) => setAmountInput(e.target.value)}
              onFocus={(e) => { if (e.target.value === "0") setAmountInput(""); }}
              onBlur={() => { if (amountInput === "") setAmountInput("0"); }}
              className="w-full mt-1 border border-slate-200 rounded-lg px-3 py-2.5 text-base"
            />
          </div>

          <div>
            <label className="text-xs font-medium text-slate-500">
              {isNe ? "इनभ्वाइस मुद्रा" : "Invoice currency"}
            </label>
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              className="w-full mt-1 border border-slate-200 rounded-lg px-3 py-2.5 bg-white"
            >
              {CURRENCIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.code} - {isNe ? c.ne : c.en}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-xs font-medium text-slate-500">
              {isNe ? "काम गरेको घण्टा (वैकल्पिक)" : "Hours worked (optional)"}
            </label>
            <input
              type="number"
              value={hours}
              onChange={(e) => setHours(e.target.value === "" ? "" : Number(e.target.value))}
              className="w-full mt-1 border border-slate-200 rounded-lg px-3 py-2.5"
            />
          </div>

          <div className="rounded-lg bg-slate-50 border border-slate-200 p-3 text-xs space-y-1">
            <div className="flex justify-between">
              <span className="text-slate-500">{isNe ? "NRB सन्दर्भ" : "NRB Reference"}</span>
              <span className="font-semibold">
                {nrbLoading
                  ? t.common.loading
                  : nrbBuy
                  ? `${fmt(nrbBuy)} NPR / ${nrbUnit} (${nrbDate})`
                  : "—"}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">{isNe ? "NRB अनुमान" : "NRB Estimate"}</span>
              <span className="font-bold text-[#2563EB]">NPR {fmt(nrbRefNpr)}</span>
            </div>
            {wiseLive && (
              <div className="flex justify-between text-emerald-700">
                <span>{isNe ? "Wise लाइभ दर" : "Wise Live Rate"}</span>
                <span className="font-semibold">{fmt(wiseLive.rate)}</span>
              </div>
            )}
          </div>

          <button
            onClick={refreshQuotes}
            className="btn-primary w-full flex items-center justify-center gap-2 text-sm py-2.5"
          >
            <RefreshCw size={14} className={loadingQuotes ? "animate-spin" : ""} />
            {isNe ? "कोट रिफ्रेस" : "Refresh Quotes"}
          </button>

          {note && (
            <div className="rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-xs px-3 py-2 flex items-start gap-2">
              <Info size={14} className="flex-shrink-0 mt-0.5" /> {note}
            </div>
          )}

          <div className="pt-2 border-t border-slate-100">
            <p className="text-sm font-semibold mb-2">
              {isNe ? "प्रोभाइडर शुल्क विवरण" : "Provider fee assumptions"}
            </p>
            <div className="grid grid-cols-[1.2fr_0.8fr_0.8fr_0.8fr] gap-1.5 text-[11px] text-slate-500 mb-1 px-1">
              <span>{isNe ? "माध्यम" : "Method"}</span>
              <span>%</span>
              <span>{isNe ? "स्थिर" : "Fixed"}</span>
              <span>Markup</span>
            </div>
            <div className="space-y-1.5">
              {methods.map((m) => (
                <div key={m.id} className="grid grid-cols-[1.2fr_0.8fr_0.8fr_0.8fr] gap-1.5 items-center">
                  <span className="flex items-center gap-1 text-xs font-medium truncate">
                    <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: m.color }} />
                    {m.name}
                  </span>
                  <input
                    type="number" step="0.01" value={m.pctFee}
                    onChange={(e) => updateMethod(m.id, { pctFee: Number(e.target.value) })}
                    className="border border-slate-200 rounded px-1.5 py-1 text-xs w-full"
                  />
                  <input
                    type="number" step="0.01" value={m.fixedFee}
                    onChange={(e) => updateMethod(m.id, { fixedFee: Number(e.target.value) })}
                    className="border border-slate-200 rounded px-1.5 py-1 text-xs w-full"
                  />
                  <input
                    type="number" step="0.01" value={m.fxMarkup}
                    onChange={(e) => updateMethod(m.id, { fxMarkup: Number(e.target.value) })}
                    className="border border-slate-200 rounded px-1.5 py-1 text-xs w-full"
                  />
                </div>
              ))}
            </div>
            <button
              onClick={addMethod}
              className="mt-2 w-full border border-dashed border-slate-300 rounded-lg py-1.5 text-xs text-slate-500 hover:bg-slate-50"
            >
              <Plus size={12} className="inline mr-1" />
              {isNe ? "माध्यम थप्नुहोस्" : "Add method"}
            </button>
          </div>
        </section>

        {/* RIGHT: CARDS + MATRIX */}
        <section className="xl:col-span-8 space-y-5">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {results.map((r) => (
              <div
                key={r.id}
                className="card p-4 border-t-4"
                style={{ borderTopColor: r.color }}
              >
                <p className="text-sm font-semibold flex items-center gap-2 text-[#0F172A]">
                  <span className="w-2 h-2 rounded-full" style={{ background: r.color }} />
                  {r.name}
                  {r.isLiveWise && (
                    <span className="text-[9px] px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 font-semibold">
                      LIVE
                    </span>
                  )}
                </p>
                <p className="text-[11px] text-slate-500 mt-2">
                  {isNe ? "नेट प्राप्त" : "Net received"}
                </p>
                <p className="text-xl font-bold text-[#0F172A] leading-tight">
                  NPR {fmt(r.netNpr)}
                </p>
                {r.badge && (
                  <span className={r.badge === "highest" ? "pill-highest" : "pill-second"}>
                    {r.badge === "highest" ? t.calc.highest : t.calc.secondHighest}
                  </span>
                )}
                <p className="text-[11px] text-slate-500 mt-2">
                  {isNe ? "प्रभावकारी दर" : "Effective rate"}
                </p>
                <p className="text-xs font-semibold">{fmt(r.effectiveRate)}</p>
              </div>
            ))}
          </div>

          <div className="card overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 text-slate-500">
                <tr>
                  <th className="text-left p-3"> </th>
                  {results.map((r) => (
                    <th key={r.id} className="text-right p-3">{r.name}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <tr className="border-t border-slate-100">
                  <td className="p-3 text-slate-500">{isNe ? "कुल रकम" : "Gross amount"}</td>
                  {results.map((r) => (
                    <td key={r.id} className="p-3 text-right">{currency} {fmt(r.gross)}</td>
                  ))}
                </tr>
                <tr className="border-t border-slate-100">
                  <td className="p-3 text-slate-500">{isNe ? "% शुल्क" : "% Fee"}</td>
                  {results.map((r) => (
                    <td key={r.id} className="p-3 text-right">{fmt(r.pctFeeAmount)}</td>
                  ))}
                </tr>
                <tr className="border-t border-slate-100">
                  <td className="p-3 text-slate-500">{isNe ? "स्थिर शुल्क" : "Fixed fee"}</td>
                  {results.map((r) => (
                    <td key={r.id} className="p-3 text-right">{fmt(r.fixedFee)}</td>
                  ))}
                </tr>
                <tr className="border-t border-slate-100">
                  <td className="p-3 text-slate-500">{isNe ? "विनिमय दर" : "FX rate used"}</td>
                  {results.map((r) => (
                    <td key={r.id} className="p-3 text-right">{fmt(r.rate)}</td>
                  ))}
                </tr>
                <tr className="border-t border-slate-100">
                  <td className="p-3 text-slate-500">{isNe ? "NRB सँग फरक" : "vs NRB"}</td>
                  {results.map((r) => (
                    <td
                      key={r.id}
                      className={`p-3 text-right font-medium ${
                        r.diffNpr >= 0 ? "text-emerald-600" : "text-red-600"
                      }`}
                    >
                      {r.diffNpr >= 0 ? "+" : ""}{fmt(r.diffNpr)} ({fmt(r.diffPct)}%)
                    </td>
                  ))}
                </tr>
                <tr className="border-t-2 border-slate-200 bg-slate-50 font-bold">
                  <td className="p-3">{isNe ? "नेट प्राप्त (NPR)" : "Net received (NPR)"}</td>
                  {results.map((r) => (
                    <td key={r.id} className="p-3 text-right text-[#2563EB]">{fmt(r.netNpr)}</td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>

          {hours !== "" && hours > 0 && results[0] && (
            <div className="card p-4 bg-[#EFF6FF] border border-blue-200">
              <p className="text-xs text-slate-600">
                {isNe ? "प्रभावकारी घण्टा दर (NPR)" : "Effective hourly rate (NPR)"}
              </p>
              <p className="text-2xl font-bold text-[#2563EB]">
                NPR {fmt(results[0].netNpr / Number(hours))} / hr
              </p>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
