"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import Header from "@/components/layout/Header";
import { useLang } from "@/lib/i18n/LanguageContext";
import { CURRENCIES } from "@/lib/currencies";
import { db } from "@/lib/db";
import {
  Plus,
  CheckCircle2,
  Info,
  RefreshCw,
  Printer,
  Copy,
  Receipt,
  Save,
  ArrowRightLeft,
  ArrowRight,
} from "lucide-react";

type Direction = "inbound" | "outbound"; // inbound: Foreign -> Nepal | outbound: Nepal -> Foreign

type ProviderRow = {
  id: string;
  name: string;
  color: string;
  pctFee: number;
  fixedFeeUsd: number;
  fxMarkup: number;
  manualRate?: number;
  isWise?: boolean;
  isRemitly?: boolean;
  isPayoneer?: boolean;
  isSwift?: boolean;
};

const USD_TO_CURRENCY_FALLBACK: Record<string, number> = {
  USD: 1, EUR: 0.92, GBP: 0.79, CHF: 0.88, AUD: 1.52, CAD: 1.36,
  SGD: 1.34, JPY: 149, CNY: 7.24, SAR: 3.75, QAR: 3.64, THB: 35.5,
  AED: 3.67, MYR: 4.7, KRW: 1330, SEK: 10.5, DKK: 6.9, HKD: 7.8,
  KWD: 0.31, BHD: 0.38, OMR: 0.385, INR: 83,
};

const DEFAULTS: ProviderRow[] = [
  { id: "wise", name: "Wise", color: "#2563EB", pctFee: 0.45, fixedFeeUsd: 0, fxMarkup: 0.45, isWise: true },
  { id: "remitly", name: "Remitly", color: "#D97706", pctFee: 0, fixedFeeUsd: 1.99, fxMarkup: 1.2, isRemitly: true },
  { id: "payoneer", name: "Payoneer", color: "#FF4800", pctFee: 4.0, fixedFeeUsd: 0, fxMarkup: 0, isPayoneer: true },
  { id: "swift", name: "SWIFT Bank", color: "#64748B", pctFee: 0.15, fixedFeeUsd: 15, fxMarkup: 0.8, isSwift: true },
];

export default function CalculatorPage() {
  const { t, lang } = useLang();
  const isNe = lang === "ne";

  const [direction, setDirection] = useState<Direction>("inbound");
  const [amountInput, setAmountInput] = useState<string>("500");
  const amount = Number(amountInput) || 0;

  const [currency, setCurrency] = useState("USD"); // foreign currency (inbound: sending | outbound: receiving)
  const [nrbBuy, setNrbBuy] = useState<number | null>(null);
  const [nrbSell, setNrbSell] = useState<number | null>(null);
  const [nrbUnit, setNrbUnit] = useState<number>(1);
  const [nrbDate, setNrbDate] = useState<string>("");
  const [nrbLoading, setNrbLoading] = useState(true);
  const [nrbError, setNrbError] = useState<string>("");
  const [manualNrb, setManualNrb] = useState<string>("");
  const [allNrbRates, setAllNrbRates] = useState<any[]>([]);

  const [providers, setProviders] = useState<ProviderRow[]>(DEFAULTS);
  const [selectedProviderId, setSelectedProviderId] = useState<string>("remitly");
  const [wiseLive, setWiseLive] = useState<{ rate: number; fee: number } | null>(null);
  const [loadingQuotes, setLoadingQuotes] = useState(false);

  const [savedToast, setSavedToast] = useState(false);
  const [copiedToast, setCopiedToast] = useState(false);
  const [now, setNow] = useState<string>("");
  const [receiptLang, setReceiptLang] = useState<"en" | "ne">(lang);
  const [receiptNo, setReceiptNo] = useState<string>("");
  const receiptRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setReceiptLang(lang);
  }, [lang]);

  useEffect(() => {
    setNow(new Date().toLocaleString(lang === "ne" ? "ne-NP" : "en-US"));
    setReceiptNo(
      `WXP-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}-${Math.floor(
        1000 + Math.random() * 9000
      )}`
    );
  }, [lang]);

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
          setNrbSell(null);
          setNrbError("NRB rate not published for this currency. Enter manually.");
        } else {
          setNrbBuy(Number(match.buy));
          setNrbSell(Number(match.sell));
          setNrbUnit(Number(match.currency.unit) || 1);
          setNrbDate(match.date);
        }
      } catch (e: any) {
        if (!cancelled) {
          setNrbBuy(null);
          setNrbSell(null);
          setNrbError(e.message || "NRB fetch failed — enter rate manually");
        }
      } finally {
        if (!cancelled) setNrbLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [currency]);

  // Reference rate: inbound uses NRB buying, outbound uses NRB selling
  const effectiveBuy = nrbBuy ?? (Number(manualNrb) || 0);
  const effectiveSell = nrbSell ?? (Number(manualNrb) || 0);
  const refRateNprPerUnit =
    direction === "inbound"
      ? effectiveBuy / nrbUnit
      : effectiveSell > 0
      ? effectiveSell / nrbUnit
      : 0;

  const usdToSelected = useMemo(() => {
    if (currency === "USD") return 1;
    const usd = allNrbRates.find((r: any) => r.currency.iso3 === "USD");
    const sel = allNrbRates.find((r: any) => r.currency.iso3 === currency);
    if (usd && sel) {
      const u = Number(usd.buy) / (Number(usd.currency.unit) || 1);
      const s = Number(sel.buy) / (Number(sel.currency.unit) || 1);
      if (s > 0) return u / s;
    }
    return USD_TO_CURRENCY_FALLBACK[currency] || 1;
  }, [currency, allNrbRates]);

  async function refreshQuotes() {
    setLoadingQuotes(true);
    try {
      const res = await fetch(`/api/quotes?from=${currency}&to=NPR&amount=${amount}`);
      const json = await res.json();
      if (Array.isArray(json.quotes) && json.quotes.length > 0) {
        const q = json.quotes[0];
        if (Number(q.rate) > 0) {
          setWiseLive({ rate: Number(q.rate), fee: Number(q.fee) || 0 });
        }
      }
    } catch {} finally {
      setLoadingQuotes(false);
    }
  }

  useEffect(() => {
    if (!nrbLoading && amount > 0 && direction === "inbound") refreshQuotes();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currency, amount, nrbLoading, direction]);

  // Calculate results for both directions
  const results = useMemo(() => {
    const isInbound = direction === "inbound";
    const refNpr = amount * refRateNprPerUnit;

    const arr = providers.map((p) => {
      let fixedFee = p.fixedFeeUsd * usdToSelected;

      // Remitly tiered USD fee (single tier now — no delivery mode selector)
      if (p.isRemitly) {
        const usdAmount = amount / usdToSelected;
        const usdFee = usdAmount >= 500 ? 0 : 1.99;
        fixedFee = usdFee * usdToSelected;
      }

      if (p.isSwift) {
        fixedFee = p.fixedFeeUsd * usdToSelected;
      }

      let pctFee = p.pctFee;
      let providerRate = p.manualRate
        ? p.manualRate
        : refRateNprPerUnit * (1 - p.fxMarkup / 100);

      // Wise live quote for inbound only (Wise rate is NPR per unit)
      if (p.isWise && wiseLive && wiseLive.rate > 0 && isInbound) {
        pctFee = 0;
        fixedFee = wiseLive.fee * usdToSelected;
        providerRate = wiseLive.rate;
      }

      const pctFeeAmount = (amount * pctFee) / 100;
      const afterFees = Math.max(0, amount - pctFeeAmount - fixedFee);

      let netReceived: number;
      let effectiveRate: number;
      let diffNpr: number;
      let diffPct: number;

      if (isInbound) {
        // Foreign -> NPR: net NPR received
        netReceived = afterFees * providerRate;
        effectiveRate = amount > 0 ? netReceived / amount : 0;
        diffNpr = netReceived - refNpr;
        diffPct = refNpr > 0 ? (diffNpr / refNpr) * 100 : 0;
      } else {
        // Nepal -> Foreign: NPR sent -> foreign received
        // providerRate is NPR per 1 foreign unit
        netReceived = providerRate > 0 ? afterFees / providerRate : 0;
        effectiveRate = amount > 0 ? netReceived / amount : 0;
        const refForeign = refRateNprPerUnit > 0 ? amount / refRateNprPerUnit : 0;
        diffNpr = netReceived - refForeign; // in foreign units
        diffPct = refForeign > 0 ? (diffNpr / refForeign) * 100 : 0;
      }

      return {
        ...p,
        pctFee,
        fixedFee,
        pctFeeAmount,
        providerRate,
        netReceived,
        effectiveRate,
        diffNpr,
        diffPct,
        gross: amount,
      };
    });

    const sorted = [...arr].sort((a, b) => b.netReceived - a.netReceived);
    return arr.map((r) => ({
      ...r,
      badge:
        sorted[0]?.id === r.id ? "highest" : sorted[1]?.id === r.id ? "second" : null,
    }));
  }, [providers, amount, refRateNprPerUnit, wiseLive, usdToSelected, direction]);

  const refFull = amount * refRateNprPerUnit;
  const bestResult = results.find((r) => r.badge === "highest");
  const selectedResult =
    results.find((r) => r.id === selectedProviderId) || bestResult || results[0];

  const fmt = (n: number, max = 2) =>
    new Intl.NumberFormat(lang === "ne" ? "ne-NP" : "en-US", {
      maximumFractionDigits: max,
    }).format(Number.isFinite(n) ? n : 0);

  const updateProvider = (id: string, patch: Partial<ProviderRow>) =>
    setProviders((ps) => ps.map((p) => (p.id === id ? { ...p, ...patch } : p)));

  const addProvider = () => {
    const id = `p${Date.now()}`;
    setProviders((ps) => [
      ...ps,
      {
        id,
        name: `Method ${String.fromCharCode(65 + ps.length)}`,
        color: "#64748B",
        pctFee: 1,
        fixedFeeUsd: 0,
        fxMarkup: 0.5,
      },
    ]);
  };

  async function saveToTracker() {
    if (!selectedResult) return;
    await db.transfers.add({
      createdAt: new Date().toISOString(),
      sendingCurrency: direction === "inbound" ? currency : "NPR",
      amount,
      providerName: selectedResult.name,
      effectiveRate: selectedResult.effectiveRate,
      netReceivedNpr:
        direction === "inbound" ? selectedResult.netReceived : 0,
      nrbBuy: effectiveBuy,
      nrbUnit,
      nrbDate: nrbDate || new Date().toISOString().slice(0, 10),
      diffFromNrbNpr: selectedResult.diffNpr,
      explicitFeeNpr:
        (selectedResult.pctFeeAmount + selectedResult.fixedFee) * refRateNprPerUnit,
      type: "remit",
    });
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 2500);
  }

  function buildReceiptText() {
    if (!selectedResult) return "";
    const isNeR = receiptLang === "ne";
    const isInbound = direction === "inbound";
    const sendLabel = isInbound ? `${currency} ${fmt(amount)}` : `NPR ${fmt(amount)}`;
    const recvLabel = isInbound
      ? `NPR ${fmt(selectedResult.netReceived)}`
      : `${currency} ${fmt(selectedResult.netReceived)}`;
    return [
      isNeR ? "wiseXP — रेमिट्यान्स भुक्तानी रसिद" : "wiseXP — Remittance Payment Receipt",
      `${isNeR ? "रसिद नं." : "Receipt No."}: ${receiptNo}`,
      `${isNeR ? "मिति" : "Date"}: ${now}`,
      `${isNeR ? "दिशा" : "Direction"}: ${isInbound ? (isNeR ? "विदेश → नेपाल" : "Abroad → Nepal") : isNeR ? "नेपाल → विदेश" : "Nepal → Abroad"}`,
      "----------------------------------------",
      `${isNeR ? "पठाइएको" : "Amount Sent"}: ${sendLabel}`,
      `${isNeR ? "प्रोभाइडर" : "Provider"}: ${selectedResult.name}`,
      `${isNeR ? "% शुल्क" : "% Fee"}: ${fmt(selectedResult.pctFeeAmount)} (${selectedResult.pctFee}%)`,
      `${isNeR ? "स्थिर शुल्क" : "Fixed Fee"}: ${fmt(selectedResult.fixedFee)}`,
      `${isNeR ? "प्रोभाइडर दर" : "Provider FX Rate"}: ${fmt(selectedResult.providerRate, 4)} NPR`,
      `${isNeR ? "NRB सन्दर्भ" : "NRB Reference"}: ${isInbound ? fmt(effectiveBuy) : fmt(effectiveSell)} NPR / ${nrbUnit} (${nrbDate})`,
      "----------------------------------------",
      `${isNeR ? "प्राप्त" : "Net Received"}: ${recvLabel}`,
      `${isNeR ? "प्रभावकारी दर" : "Effective Rate"}: ${fmt(selectedResult.effectiveRate, 4)}`,
      `${isNeR ? "NRB सँग फरक" : "vs NRB"}: ${selectedResult.diffNpr >= 0 ? "+" : ""}${fmt(selectedResult.diffNpr)} (${fmt(selectedResult.diffPct)}%)`,
      "----------------------------------------",
      isNeR
        ? "नोट: यो wiseXP बाट तयार गरिएको अनुमानित हिसाब हो, प्रमाणित बैंक स्टेटमेन्ट होइन।"
        : "Note: Estimate only — user-entered record from wiseXP, not a verified bank statement.",
    ].join("\n");
  }

  async function copyReceipt() {
    try {
      await navigator.clipboard.writeText(buildReceiptText());
      setCopiedToast(true);
      setTimeout(() => setCopiedToast(false), 2000);
    } catch {}
  }

  function printReceipt() {
    const el = document.getElementById("wisexp-receipt-print");
    if (!el) { window.print(); return; }
    const receiptHtml = el.outerHTML;
    const title = receiptLang === "ne" ? "wiseXP — भुक्तानी रसिद" : "wiseXP — Remittance Payment Receipt";
    const win = window.open("", "_blank", "width=820,height=900");
    if (!win) { window.print(); return; }
    win.document.write(`
<!DOCTYPE html>
<html lang="${receiptLang === "ne" ? "ne" : "en"}">
<head>
  <meta charset="utf-8" />
  <title>${title}</title>
  <style>
    @page { size: A4 portrait; margin: 16mm; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    body { font-family: Inter, "Noto Sans Devanagari", system-ui, sans-serif; color: #0F172A; background: #fff; margin: 0; padding: 0; font-size: 12px; line-height: 1.45; }
    #wisexp-receipt-print { width: 100%; max-width: 680px; margin: 0 auto; border: 1px solid #E2E8F0; border-radius: 12px; padding: 20px 22px; }
    .flex { display: flex; } .justify-between { justify-content: space-between; } .items-center { align-items: center; } .items-baseline { align-items: baseline; }
    .space-y-1\\.5 > * + * { margin-top: 6px; } .space-y-2\\.5 > * + * { margin-top: 10px; }
    .border-b { border-bottom: 1px solid #F1F5F9; } .border-t { border-top: 1px solid #E2E8F0; }
    .pt-2 { padding-top: 8px; } .pb-2 { padding-bottom: 8px; } .text-right { text-align: right; }
    .font-extrabold { font-weight: 800; } .font-bold { font-weight: 700; } .font-semibold { font-weight: 600; }
    .font-mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
    .text-\\[\\#0F172A\\] { color: #0F172A; } .text-\\[\\#2563EB\\] { color: #2563EB; }
    .text-slate-500 { color: #64748B; } .text-slate-400 { color: #94A3B8; }
    .text-emerald-600 { color: #059669; } .text-red-600 { color: #DC2626; }
    .text-base { font-size: 15px; } .text-sm { font-size: 13px; } .text-xs { font-size: 12px; }
    .text-\\[10px\\] { font-size: 10px; } .text-\\[11px\\] { font-size: 11px; }
    @media print { body { margin: 0; } #wisexp-receipt-print { page-break-inside: avoid; break-inside: avoid; } }
  </style>
</head>
<body>
  ${receiptHtml}
  <script>
    window.onload = function() {
      window.focus();
      window.print();
      setTimeout(function(){ window.close(); }, 300);
    };
  </script>
</body>
</html>`);
    win.document.close();
  }

  const isInbound = direction === "inbound";
  const sendLabel = isInbound ? `${currency}` : "NPR";
  const receiveLabel = isInbound ? "NPR" : currency;

  return (
    <main className="min-h-screen pb-10">
      <Header title={t.calc.title} subtitle={t.calc.subtitle} />

      <div className="p-5 lg:p-6 max-w-[1440px] mx-auto grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* LEFT: INPUTS */}
        <section className="xl:col-span-5 card p-5 space-y-4">
          {/* Direction toggle */}
          <div className="flex rounded-xl bg-slate-100 p-1 text-xs font-semibold">
            <button
              onClick={() => setDirection("inbound")}
              className={`flex-1 py-2 rounded-lg flex items-center justify-center gap-1.5 transition ${
                direction === "inbound"
                  ? "bg-white text-[#2563EB] shadow-sm"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              <ArrowRight size={13} />
              {isNe ? "विदेश → नेपाल" : "Abroad → Nepal"}
            </button>
            <button
              onClick={() => setDirection("outbound")}
              className={`flex-1 py-2 rounded-lg flex items-center justify-center gap-1.5 transition ${
                direction === "outbound"
                  ? "bg-white text-[#2563EB] shadow-sm"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              <ArrowRightLeft size={13} />
              {isNe ? "नेपाल → विदेश" : "Nepal → Abroad"}
            </button>
          </div>

          <div>
            <label className="text-xs font-medium text-slate-500">
              {isInbound
                ? isNe
                  ? "पठाउने रकम (विदेशी मुद्रा)"
                  : "Amount Sent (foreign currency)"
                : isNe
                ? "पठाउने रकम (NPR)"
                : "Amount Sent (NPR)"}
            </label>
            <div className="flex mt-1 border border-slate-200 rounded-lg overflow-hidden focus-within:ring-2 focus-within:ring-[#2563EB]/20">
              <input
                type="number"
                min={0}
                value={amountInput}
                onChange={(e) => setAmountInput(e.target.value)}
                onFocus={(e) => { if (e.target.value === "0") setAmountInput(""); }}
                onBlur={() => { if (amountInput === "") setAmountInput("0"); }}
                placeholder="0"
                className="flex-1 px-3 py-2.5 outline-none text-base"
              />
              {isInbound ? (
                <select
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                  className="border-l border-slate-200 px-3 bg-slate-50 text-sm font-medium"
                >
                  {CURRENCIES.map((c) => (
                    <option key={c.code} value={c.code}>{c.code}</option>
                  ))}
                </select>
              ) : (
                <span className="border-l border-slate-200 px-3 bg-slate-50 text-sm font-medium flex items-center">
                  NPR
                </span>
              )}
            </div>
          </div>

          {/* Receive currency */}
          <div>
            <label className="text-xs font-medium text-slate-500">
              {isInbound
                ? t.calc.payoutCurrency
                : isNe
                ? "प्राप्त मुद्रा (विदेशी)"
                : "Receive Currency (foreign)"}
            </label>
            {isInbound ? (
              <div className="mt-1 border border-slate-200 rounded-lg px-3 py-2.5 flex items-center justify-between bg-slate-50">
                <span className="text-sm font-semibold text-[#0F172A]">
                  NPR {isNe ? "(नेपाली रुपैयाँ)" : "(Nepalese Rupee)"}
                </span>
                <span className="text-xs text-slate-500">{t.calc.nrbReference}</span>
              </div>
            ) : (
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                className="w-full mt-1 border border-slate-200 rounded-lg px-3 py-2.5 bg-white text-sm font-medium"
              >
                {CURRENCIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.code} - {isNe ? c.ne : c.en}
                  </option>
                ))}
              </select>
            )}
          </div>

          {/* NRB reference */}
          <div>
            <label className="text-xs font-medium text-slate-500">
              {t.calc.nrbReference} (
              {isInbound
                ? t.calc.buyingRate
                : isNe
                ? "बिक्री दर"
                : "Selling rate"}
              )
            </label>
            <div className="mt-1 border border-slate-200 rounded-lg px-3 py-2.5 bg-slate-50 flex items-center justify-between text-sm">
              {nrbLoading ? (
                <span className="text-slate-400 text-xs">{t.common.loading}</span>
              ) : refRateNprPerUnit > 0 ? (
                <>
                  <span className="font-semibold">
                    {fmt(isInbound ? effectiveBuy : effectiveSell)} NPR /{" "}
                    {nrbUnit > 1 ? `${nrbUnit} units` : "unit"}
                  </span>
                  <span className="text-xs text-slate-500">{nrbDate}</span>
                </>
              ) : (
                <input
                  value={manualNrb}
                  onChange={(e) => setManualNrb(e.target.value)}
                  placeholder="Enter NRB rate manually"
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

          {/* Provider fee assumptions */}
          <div className="pt-2 border-t border-slate-100">
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm font-semibold">{t.calc.feeAssumptions}</p>
              {isInbound && (
                <button
                  onClick={refreshQuotes}
                  className="text-xs text-slate-500 hover:text-[#2563EB] flex items-center gap-1"
                  title="Refresh Wise quote"
                >
                  <RefreshCw size={12} className={loadingQuotes ? "animate-spin" : ""} />
                </button>
              )}
            </div>
            <div className="grid grid-cols-[1.3fr_0.7fr_1fr_0.8fr] gap-2 text-xs text-slate-500 mb-1 px-1">
              <span>{t.calc.provider}</span>
              <span>{t.calc.pctFee}</span>
              <span>{isNe ? "स्थिर (USD)" : "Fixed (USD)"}</span>
              <span>{t.calc.fxMarkup}</span>
            </div>
            <div className="space-y-2">
              {providers.map((p) => (
                <div key={p.id} className="grid grid-cols-[1.3fr_0.7fr_1fr_0.8fr] gap-2 items-center">
                  <button
                    type="button"
                    onClick={() => setSelectedProviderId(p.id)}
                    className={`flex items-center gap-1.5 text-xs font-medium truncate text-left px-1.5 py-1 rounded ${
                      selectedProviderId === p.id
                        ? "bg-[#EFF6FF] text-[#2563EB]"
                        : "hover:bg-slate-50"
                    }`}
                    title="Select for receipt"
                  >
                    <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: p.color }} />
                    <span className="truncate">{p.name}</span>
                  </button>
                  <input
                    type="number" step="0.01" value={p.pctFee}
                    onChange={(e) => updateProvider(p.id, { pctFee: Number(e.target.value) })}
                    className="border border-slate-200 rounded px-1.5 py-1.5 text-xs w-full"
                  />
                  <input
                    type="number" step="0.01" value={p.fixedFeeUsd}
                    onChange={(e) => updateProvider(p.id, { fixedFeeUsd: Number(e.target.value) })}
                    className="border border-slate-200 rounded px-1.5 py-1.5 text-xs w-full"
                  />
                  <input
                    type="number" step="0.01" value={p.fxMarkup}
                    onChange={(e) => updateProvider(p.id, { fxMarkup: Number(e.target.value) })}
                    className="border border-slate-200 rounded px-1.5 py-1.5 text-xs w-full"
                  />
                </div>
              ))}
            </div>
            <button
              onClick={addProvider}
              className="mt-3 w-full border border-dashed border-slate-300 rounded-lg py-2 text-xs text-slate-500 hover:bg-slate-50"
            >
              <Plus size={13} className="inline mr-1" /> {isNe ? "प्रोभाइडर थप्नुहोस्" : "Add provider"}
            </button>

            <div className="mt-3 text-[11px] text-slate-500 space-y-1">
              <p className="font-semibold text-slate-600">
                {isNe ? "शुल्क जानकारी:" : "Fee notes:"}
              </p>
              <p><strong>Wise:</strong> {isNe ? "लाइभ API दर + शुल्क (inbound)" : "live API rate + fee (inbound)"}</p>
              <p><strong>Remitly:</strong> {isNe ? "$1.99 (<$500) वा $0 ($500+); USD मा, मुद्रामा रूपान्तरण" : "$1.99 (<$500) or $0 ($500+); USD converted to currency"}</p>
              <p><strong>Payoneer:</strong> {isNe ? "नेपाल withdrawal ~4% प्रभावकारी लागत" : "Nepal withdrawal ~4% effective cost"}</p>
              <p><strong>SWIFT:</strong> {isNe ? "आगमन SWIFT 0% (NRB); प्रेषक ~$15 + 0.15%" : "inward SWIFT 0% (NRB); sender ~$15 + 0.15%"}</p>
            </div>
          </div>
        </section>

        {/* MIDDLE: CARDS + MATRIX */}
        <section className="xl:col-span-4 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            {results.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => setSelectedProviderId(r.id)}
                className={`card p-3.5 border-t-4 text-left transition flex flex-col justify-between ${
                  selectedProviderId === r.id ? "ring-2 ring-[#2563EB]/40" : "hover:shadow-sm"
                }`}
                style={{ borderTopColor: r.color }}
              >
                <div>
                  <p className="text-xs font-semibold flex items-center gap-1.5 text-[#0F172A]">
                    <span className="w-2 h-2 rounded-full" style={{ background: r.color }} />
                    {r.name}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-1.5">
                    {isInbound ? t.calc.netReceived : isNe ? "प्राप्त (विदेशी)" : "Net received (foreign)"}
                  </p>
                  <p className="text-lg font-bold text-[#0F172A] leading-tight">
                    {receiveLabel} {fmt(r.netReceived)}
                  </p>
                  {r.badge && (
                    <span className={r.badge === "highest" ? "pill-highest" : "pill-second"}>
                      {r.badge === "highest" ? t.calc.highest : t.calc.secondHighest}
                    </span>
                  )}
                </div>
                <div className="mt-3 pt-2 border-t border-slate-100">
                  <p className="text-[11px] text-slate-500">{t.calc.effectiveRate}</p>
                  <p className="text-xs font-semibold">{fmt(r.effectiveRate, 4)}</p>
                </div>
              </button>
            ))}
          </div>

          <div className="card overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 text-slate-500">
                <tr>
                  <th className="text-left p-2.5"> </th>
                  {results.map((r) => <th key={r.id} className="text-right p-2.5">{r.name}</th>)}
                </tr>
              </thead>
              <tbody>
                {[
                  [t.calc.gross, (r: any) => fmt(r.gross)],
                  [t.calc.pctFee, (r: any) => fmt(r.pctFeeAmount)],
                  [t.calc.fixedFee, (r: any) => fmt(r.fixedFee)],
                  [t.calc.fxRate, (r: any) => fmt(r.providerRate, 4)],
                  [
                    isInbound ? t.calc.netReceived + " (NPR)" : isNe ? "प्राप्त (" + receiveLabel + ")" : "Net (" + receiveLabel + ")",
                    (r: any) => fmt(r.netReceived),
                  ],
                ].map(([label, fn]: any) => (
                  <tr key={label} className="border-t border-slate-100">
                    <td className="p-2.5 text-slate-500">{label}</td>
                    {results.map((r) => <td key={r.id} className="p-2.5 text-right">{fn(r)}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="card p-3.5 flex items-center justify-between text-xs">
            <div>
              <p className="text-slate-500">
                {t.calc.nrbReference} (
                {isInbound ? t.calc.buyingRate : isNe ? "बिक्री दर" : "Selling rate"})
              </p>
              <p className="font-semibold text-[#0F172A]">
                {isInbound ? "NPR" : currency} {fmt(refFull)} · {nrbDate || "—"} · {t.calc.rateSource}: NRB
              </p>
            </div>
            <span className="text-slate-400">unit: {nrbUnit}</span>
          </div>
        </section>

        {/* RIGHT: RECEIPT */}
        <section className="xl:col-span-3 space-y-4">
          <div className="card p-4 space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold uppercase tracking-wide text-slate-500 flex items-center gap-1.5">
                <Receipt size={15} className="text-[#2563EB]" />
                {isNe ? "भुक्तानी रसिद" : "Payment Receipt"}
              </p>
              <div className="flex rounded-md border border-slate-200 overflow-hidden text-[11px]">
                <button
                  onClick={() => setReceiptLang("en")}
                  className={`px-2 py-1 font-medium ${receiptLang === "en" ? "bg-[#2563EB] text-white" : "bg-white text-slate-600"}`}
                >
                  EN
                </button>
                <button
                  onClick={() => setReceiptLang("ne")}
                  className={`px-2 py-1 font-medium ${receiptLang === "ne" ? "bg-[#2563EB] text-white" : "bg-white text-slate-600"}`}
                >
                  नेपाली
                </button>
              </div>
            </div>

            <div
              id="wisexp-receipt-print"
              ref={receiptRef}
              className="rounded-xl border border-slate-200 bg-white p-3.5 text-xs space-y-2.5"
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <div>
                  <p className="font-extrabold text-[#0F172A] text-sm">
                    wise<span className="text-[#2563EB]">XP</span>
                  </p>
                  <p className="text-[10px] text-slate-400">
                    {receiptLang === "ne" ? "रेमिट्यान्स भुक्तानी रसिद" : "Remittance Payment Receipt"}
                  </p>
                </div>
                <div className="text-right text-[10px] text-slate-500">
                  <p className="font-mono">{receiptNo}</p>
                  <p>{now}</p>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-slate-500">{receiptLang === "ne" ? "दिशा" : "Direction"}</span>
                  <span className="font-semibold">
                    {isInbound
                      ? receiptLang === "ne" ? "विदेश → नेपाल" : "Abroad → Nepal"
                      : receiptLang === "ne" ? "नेपाल → विदेश" : "Nepal → Abroad"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">{receiptLang === "ne" ? "पठाइएको" : "Amount Sent"}</span>
                  <span className="font-semibold">
                    {sendLabel} {fmt(amount)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">{receiptLang === "ne" ? "प्रोभाइडर" : "Provider"}</span>
                  <span className="font-semibold">{selectedResult?.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">{receiptLang === "ne" ? "% शुल्क" : "% Fee"}</span>
                  <span>{fmt(selectedResult?.pctFeeAmount || 0)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">{receiptLang === "ne" ? "स्थिर शुल्क" : "Fixed Fee"}</span>
                  <span>{fmt(selectedResult?.fixedFee || 0)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">{receiptLang === "ne" ? "प्रोभाइडर दर" : "Provider FX Rate"}</span>
                  <span>{fmt(selectedResult?.providerRate || 0, 4)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">NRB ({fmt(isInbound ? effectiveBuy : effectiveSell)}/{nrbUnit})</span>
                  <span>{nrbDate || "—"}</span>
                </div>
              </div>

              <div className="border-t border-slate-200 pt-2 flex justify-between items-baseline">
                <span className="font-bold text-[#0F172A]">
                  {receiptLang === "ne" ? "नेट प्राप्त" : "Net Received"}
                </span>
                <span className="text-base font-extrabold text-[#2563EB]">
                  {receiveLabel} {fmt(selectedResult?.netReceived || 0)}
                </span>
              </div>

              <div className="flex justify-between text-[11px]">
                <span className="text-slate-500">{receiptLang === "ne" ? "प्रभावकारी दर" : "Effective Rate"}</span>
                <span className="font-semibold">{fmt(selectedResult?.effectiveRate || 0, 4)}</span>
              </div>
              <div className="flex justify-between text-[11px]">
                <span className="text-slate-500">{receiptLang === "ne" ? "NRB सँग फरक" : "vs NRB Reference"}</span>
                <span className={(selectedResult?.diffNpr || 0) >= 0 ? "text-emerald-600 font-semibold" : "text-red-600 font-semibold"}>
                  {(selectedResult?.diffNpr || 0) >= 0 ? "+" : ""}{fmt(selectedResult?.diffNpr || 0)} ({fmt(selectedResult?.diffPct || 0)}%)
                </span>
              </div>

              <p className="text-[10px] text-slate-400 border-t border-slate-100 pt-2 leading-snug">
                {receiptLang === "ne"
                  ? "नोट: यो wiseXP बाट तयार गरिएको अनुमानित हिसाब हो, प्रमाणित बैंक स्टेटमेन्ट होइन।"
                  : "Note: Estimate only — user-entered record from wiseXP, not a verified bank statement."}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button onClick={printReceipt} className="btn-primary flex items-center justify-center gap-1.5 text-xs py-2">
                <Printer size={14} /> {isNe ? "प्रिन्ट / PDF" : "Print / PDF"}
              </button>
              <button onClick={copyReceipt} className="border border-slate-200 rounded-lg flex items-center justify-center gap-1.5 text-xs py-2 hover:bg-slate-50 text-slate-700 font-medium">
                <Copy size={14} /> {isNe ? "कपी" : "Copy"}
              </button>
            </div>

            <button onClick={saveToTracker} className="w-full border border-[#2563EB] text-[#2563EB] rounded-lg flex items-center justify-center gap-1.5 text-xs py-2 hover:bg-[#EFF6FF] font-semibold">
              <Save size={14} /> {isNe ? "ट्र्याकरमा सेभ गर्नुहोस्" : "Save to Tracker"}
            </button>

            {savedToast && <p className="text-xs text-emerald-600 text-center">{t.calc.savedToast}</p>}
            {copiedToast && <p className="text-xs text-emerald-600 text-center">{isNe ? "रसिद कपी भयो!" : "Receipt copied!"}</p>}
          </div>

          <div className="card p-3 flex items-center justify-between text-xs text-slate-500">
            <span className="flex items-center gap-2">
              <CheckCircle2 size={14} className="text-emerald-600" /> wiseXP
            </span>
            <RefreshCw size={14} />
          </div>
        </section>
      </div>
    </main>
  );
}
