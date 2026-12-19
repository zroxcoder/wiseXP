"use client";
import { useEffect, useMemo, useState } from "react";
import Header from "@/components/layout/Header";
import { useLang } from "@/lib/i18n/LanguageContext";
import { CURRENCIES } from "@/lib/currencies";
import { RefreshCw, Info, Plus } from "lucide-react";

type DeliveryMode = "bank" | "wallet" | "cash";

type PayoutMethod = {
  id: string;
  name: string;
  color: string;
  /** percent fee (applied to invoice amount) */
  pctFee: number;
  /** fixed fee defined in USD (converted to invoice currency using NRB) */
  fixedFeeUsd: number;
  /** fixed fee directly in invoice currency (overrides fixedFeeUsd if > 0) */
  fixedFeeLocal?: number;
  /** FX markup % applied to NRB buying rate */
  fxMarkup: number;
  /** for Wise only */
  isWise?: boolean;
  /** for Remitly tiered fee */
  isRemitly?: boolean;
  /** for SWIFT */
  isSwift?: boolean;
  /** custom notes */
  note?: string;
};

const USD_TO_CURRENCY_FALLBACK: Record<string, number> = {
  USD: 1, EUR: 0.92, GBP: 0.79, CHF: 0.88, AUD: 1.52, CAD: 1.36,
  SGD: 1.34, JPY: 149, CNY: 7.24, SAR: 3.75, QAR: 3.64, THB: 35.5,
  AED: 3.67, MYR: 4.7, KRW: 1330, SEK: 10.5, DKK: 6.9, HKD: 7.8,
  KWD: 0.31, BHD: 0.38, OMR: 0.385, INR: 83,
};

export default function FreelancerPage() {
  const { t, lang } = useLang();
  const isNe = lang === "ne";

  const [amountInput, setAmountInput] = useState<string>("500");
  const amount = Number(amountInput) || 0;
  const [currency, setCurrency] = useState("USD");
  const [hours, setHours] = useState<number | "">("");
  const [deliveryMode, setDeliveryMode] = useState<DeliveryMode>("bank");

  const [nrbBuy, setNrbBuy] = useState<number | null>(null);
  const [nrbSell, setNrbSell] = useState<number | null>(null);
  const [nrbUnit, setNrbUnit] = useState<number>(1);
  const [nrbDate, setNrbDate] = useState<string>("");
  const [nrbLoading, setNrbLoading] = useState(true);
  const [allNrbRates, setAllNrbRates] = useState<any[]>([]);

  const [wiseLive, setWiseLive] = useState<{ rate: number; fee: number } | null>(null);
  const [loadingQuotes, setLoadingQuotes] = useState(false);
  const [note, setNote] = useState("");

  const [methods, setMethods] = useState<PayoutMethod[]>([
    { id: "wise", name: "Wise", color: "#2563EB", pctFee: 0.45, fixedFeeUsd: 0, fxMarkup: 0.45, isWise: true },
    { id: "remitly", name: "Remitly", color: "#D97706", pctFee: 0, fixedFeeUsd: 1.99, fxMarkup: 1.2, isRemitly: true },
    { id: "payoneer", name: "Payoneer", color: "#FF4800", pctFee: 4.0, fixedFeeUsd: 0, fxMarkup: 0 },
    { id: "swift", name: "SWIFT Bank", color: "#64748B", pctFee: 0.15, fixedFeeUsd: 15, fxMarkup: 0.8, isSwift: true },
  ]);

  const fmt = (n: number, max = 2) =>
    new Intl.NumberFormat(isNe ? "ne-NP" : "en-US", {
      maximumFractionDigits: max,
    }).format(Number.isFinite(n) ? n : 0);

  // Load all NRB rates once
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
    return () => { cancelled = true; };
  }, []);

  // NRB rate for selected currency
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
          setNrbSell(Number(match.sell));
          setNrbUnit(Number(match.currency.unit) || 1);
          setNrbDate(match.date);
        } else {
          setNrbBuy(null);
          setNrbSell(null);
          setNrbUnit(1);
          setNrbDate("");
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

  // USD -> selected currency conversion rate for converting USD fixed fees
  const usdToSelected = useMemo(() => {
    if (currency === "USD") return 1;
    // Find USD and selected currency in NRB list to cross-convert
    const usd = allNrbRates.find((r: any) => r.currency.iso3 === "USD");
    const sel = allNrbRates.find((r: any) => r.currency.iso3 === currency);
    if (usd && sel) {
      const usdNpr = Number(usd.buy) / Number(usd.currency.unit || 1);
      const selNpr = Number(sel.buy) / Number(sel.currency.unit || 1);
      if (selNpr > 0) return usdNpr / selNpr;
    }
    return USD_TO_CURRENCY_FALLBACK[currency] || 1;
  }, [currency, allNrbRates]);

  // Wise live quote (public rate + API fee)
  async function refreshQuotes() {
    setLoadingQuotes(true);
    setNote("");
    try {
      const res = await fetch(`/api/quotes?from=${currency}&to=NPR&amount=${amount}`);
      const json = await res.json();
      if (Array.isArray(json.quotes) && json.quotes.length > 0) {
        const q = json.quotes[0];
        if (Number(q.rate) > 0) {
          setWiseLive({ rate: Number(q.rate), fee: Number(q.fee) || 0 });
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
    if (!nrbLoading && amount > 0) refreshQuotes();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currency, amount, nrbLoading]);

  const nrbRefNpr = amount * nrbUnitRate;

  // Fixed fee in local currency for each method
  function fixedFeeInCurrency(m: PayoutMethod): number {
    if (m.fixedFeeLocal && m.fixedFeeLocal > 0) return m.fixedFeeLocal;

    // Remitly tiered USD fee -> convert to local currency
    if (m.isRemitly) {
      const usdAmount = amount / usdToSelected; // invoice value in USD
      let usdFee = 1.99;
      if (deliveryMode === "cash") usdFee = 3.99;
      else if (usdAmount >= 500) usdFee = 0;
      return usdFee * usdToSelected;
    }

    // SWIFT inward Nepal = NIL on receiver side; sender pays flat + %
    if (m.isSwift) {
      return m.fixedFeeUsd * usdToSelected;
    }

    return (m.fixedFeeUsd || 0) * usdToSelected;
  }

  const results = useMemo(() => {
    const arr = methods.map((m) => {
      const pctFeeAmount = (amount * m.pctFee) / 100;
      let fixedFee = fixedFeeInCurrency(m);

      // Wise uses live quote if available
      let pctFee = m.pctFee;
      let rate = nrbUnitRate * (1 - m.fxMarkup / 100);
      if (m.isWise && wiseLive && wiseLive.rate > 0) {
        pctFee = 0;
        fixedFee = wiseLive.fee * usdToSelected; // Wise API fee is usually in source currency (approx)
        rate = wiseLive.rate;
      }

      const afterFees = Math.max(0, amount - pctFeeAmount - fixedFee);
      const netNpr = afterFees * rate;
      const effectiveRate = amount > 0 ? netNpr / amount : 0;
      const diffNpr = netNpr - nrbRefNpr;
      const diffPct = nrbRefNpr > 0 ? (diffNpr / nrbRefNpr) * 100 : 0;

      return {
        ...m,
        pctFeeAmount,
        fixedFee,
        rate,
        netNpr,
        effectiveRate,
        diffNpr,
        diffPct,
        // Special per-method info for notes
        remitlyUsdFee:
          m.isRemitly
            ? deliveryMode === "cash"
              ? 3.99
              : amount / usdToSelected >= 500
              ? 0
              : 1.99
            : undefined,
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
  }, [methods, amount, nrbUnitRate, nrbRefNpr, wiseLive, deliveryMode, usdToSelected]);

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
        fixedFeeUsd: 0,
        fxMarkup: 1,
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
              {isNe ? "रेमिटली डेलिभरी माध्यम" : "Remitly delivery mode"}
            </label>
            <select
              value={deliveryMode}
              onChange={(e) => setDeliveryMode(e.target.value as DeliveryMode)}
              className="w-full mt-1 border border-slate-200 rounded-lg px-3 py-2.5 bg-white"
            >
              <option value="bank">
                {isNe ? "बैंक डिपोजिट" : "Bank deposit"} — {isNe ? "$1.99 (<$500) / $0 ($500+)" : "$1.99 (<$500) / $0 ($500+)"}
              </option>
              <option value="wallet">
                {isNe ? "मोबाइल वालेट" : "Mobile wallet"} — {isNe ? "$1.99 (<$500) / $0 ($500+)" : "$1.99 (<$500) / $0 ($500+)"}
              </option>
              <option value="cash">
                {isNe ? "क्यास पिकअप" : "Cash pickup"} — $3.99
              </option>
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
                {nrbLoading ? t.common.loading : nrbBuy ? `${fmt(nrbBuy)} NPR / ${nrbUnit}` : "—"}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">{isNe ? "NRB अनुमान" : "NRB Estimate"}</span>
              <span className="font-bold text-[#2563EB]">NPR {fmt(nrbRefNpr)}</span>
            </div>
            {wiseLive && (
              <div className="flex justify-between text-slate-600">
                <span>{isNe ? "Wise दर" : "Wise rate"}</span>
                <span className="font-semibold">{fmt(wiseLive.rate)}</span>
              </div>
            )}
            <div className="flex justify-between text-slate-500">
              <span>{isNe ? "USD → " + currency : "USD → " + currency}</span>
              <span>{fmt(usdToSelected, 4)}</span>
            </div>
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
              {isNe ? "प्रोभाइडर शुल्क (सम्पादन योग्य)" : "Provider fees (editable)"}
            </p>
            <div className="grid grid-cols-[1.4fr_0.8fr_1fr_0.9fr] gap-1.5 text-[11px] text-slate-500 mb-1 px-1">
              <span>{isNe ? "माध्यम" : "Method"}</span>
              <span>%</span>
              <span>{isNe ? "स्थिर (USD)" : "Fixed (USD)"}</span>
              <span>Markup</span>
            </div>
            <div className="space-y-1.5">
              {methods.map((m) => (
                <div key={m.id} className="grid grid-cols-[1.4fr_0.8fr_1fr_0.9fr] gap-1.5 items-center">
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
                    type="number" step="0.01" value={m.fixedFeeUsd}
                    onChange={(e) => updateMethod(m.id, { fixedFeeUsd: Number(e.target.value) })}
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

          {/* Provider fee notes */}
          <div className="pt-2 border-t border-slate-100 text-[11px] text-slate-500 space-y-1.5">
            <p className="font-semibold text-slate-600">
              {isNe ? "प्रोभाइडर शुल्क जानकारी:" : "Provider fee notes:"}
            </p>
            <p>
              <strong>Wise:</strong>{" "}
              {isNe
                ? "वास्तविक लाइभ API दर + शुल्क प्रयोग गरिन्छ।"
                : "uses real live API rate & fee."}
            </p>
            <p>
              <strong>Remitly:</strong>{" "}
              {isNe
                ? "बैंक/वालेट: $1.99 (<$500) वा $0 ($500+); क्यास पिकअप: $3.99 (USD मा, तपाईंको मुद्रामा रूपान्तरण)।"
                : "bank/wallet: $1.99 (<$500) or $0 ($500+); cash pickup: $3.99 (USD, converted to your currency)."}
            </p>
            <p>
              <strong>Payoneer:</strong>{" "}
              {isNe
                ? "क्रस-बोर्डर नेपाल withdrawal ~4% प्रभावकारी लागत (FX स्प्रेड सहित)।"
                : "cross-border Nepal withdrawal ~4% effective cost (incl. FX spread)."}
            </p>
            <p>
              <strong>SWIFT Bank:</strong>{" "}
              {isNe
                ? "नेपाल आगमन SWIFT = 0% (NRB); प्रेषक/मध्यस्थ शुल्क ~$15 + 0.15%।"
                : "inward Nepal SWIFT = 0% (NRB); sender/intermediary fee ~$15 + 0.15%."}
            </p>
          </div>
        </section>

        {/* RIGHT: CARDS + MATRIX */}
        <section className="xl:col-span-8 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {results.map((r) => (
              <div
                key={r.id}
                className="card p-4 border-t-4 flex flex-col justify-between"
                style={{ borderTopColor: r.color }}
              >
                <div>
                  <p className="text-sm font-semibold flex items-center gap-2 text-[#0F172A]">
                    <span className="w-2 h-2 rounded-full" style={{ background: r.color }} />
                    {r.name}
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
                </div>
                <div className="mt-3 pt-3 border-t border-slate-100">
                  <p className="text-[11px] text-slate-500">
                    {isNe ? "प्रभावकारी दर" : "Effective rate"}
                  </p>
                  <p className="text-xs font-semibold">{fmt(r.effectiveRate)}</p>
                </div>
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
                    <td key={r.id} className="p-3 text-right">{currency} {fmt(amount)}</td>
                  ))}
                </tr>
                <tr className="border-t border-slate-100">
                  <td className="p-3 text-slate-500">{isNe ? "% शुल्क" : "% Fee"}</td>
                  {results.map((r) => (
                    <td key={r.id} className="p-3 text-right">{currency} {fmt(r.pctFeeAmount)}</td>
                  ))}
                </tr>
                <tr className="border-t border-slate-100">
                  <td className="p-3 text-slate-500">{isNe ? "स्थिर शुल्क" : "Fixed fee"}</td>
                  {results.map((r) => (
                    <td key={r.id} className="p-3 text-right">{currency} {fmt(r.fixedFee)}</td>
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



