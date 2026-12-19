"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import Header from "@/components/layout/Header";
import { useLang } from "@/lib/i18n/LanguageContext";
import { CURRENCIES, PROVIDER_SEED } from "@/lib/currencies";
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
} from "lucide-react";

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

  // Keep amount as string so user can clear input without stuck "0"
  const [amountInput, setAmountInput] = useState<string>("500");
  const amount = Number(amountInput) || 0;

  const [currency, setCurrency] = useState("USD");
  const [nrbBuy, setNrbBuy] = useState<number | null>(null);
  const [nrbUnit, setNrbUnit] = useState<number>(1);
  const [nrbDate, setNrbDate] = useState<string>("");
  const [nrbLoading, setNrbLoading] = useState(true);
  const [nrbError, setNrbError] = useState<string>("");
  const [manualNrb, setManualNrb] = useState<string>("");

  const [providers, setProviders] = useState<ProviderRow[]>(DEFAULTS);
  const [selectedProviderId, setSelectedProviderId] = useState<string>(
    DEFAULTS[2].id
  );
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

  // Fetch NRB rate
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
          setNrbBuy(Number(match.buy));
          setNrbUnit(Number(match.currency.unit) || 1);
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
    return () => {
      cancelled = true;
    };
  }, [currency]);

  const effectiveNrbBuy = nrbBuy ?? (Number(manualNrb) || 0);
  const nrbUnitRate = effectiveNrbBuy > 0 ? effectiveNrbBuy / nrbUnit : 0;

  // Compute results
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
  const selectedResult =
    results.find((r) => r.id === selectedProviderId) || bestResult || results[0];

  const fmt = (n: number) =>
    new Intl.NumberFormat(lang === "ne" ? "ne-NP" : "en-US", {
      maximumFractionDigits: 2,
    }).format(Number.isFinite(n) ? n : 0);

  const updateProvider = (id: string, patch: Partial<ProviderRow>) =>
    setProviders((ps) => ps.map((p) => (p.id === id ? { ...p, ...patch } : p)));

  const addProvider = () => {
    const id = `p${Date.now()}`;
    setProviders((ps) => [
      ...ps,
      {
        id,
        name: `Provider ${String.fromCharCode(65 + ps.length)}`,
        color: "#64748B",
        pctFee: 1,
        fixedFee: 1,
        fxMarkup: 0.5,
      },
    ]);
  };

  async function saveToTracker() {
    if (!selectedResult) return;
    await db.transfers.add({
      createdAt: new Date().toISOString(),
      sendingCurrency: currency,
      amount,
      providerName: selectedResult.name,
      effectiveRate: selectedResult.effectiveRate,
      netReceivedNpr: selectedResult.netReceived,
      nrbBuy: effectiveNrbBuy,
      nrbUnit,
      nrbDate: nrbDate || new Date().toISOString().slice(0, 10),
      diffFromNrbNpr: selectedResult.diffNpr,
      explicitFeeNpr:
        (selectedResult.pctFeeAmount + selectedResult.fixedFee) * nrbUnitRate,
      type: "remit",
    });
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 2500);
  }

  function buildReceiptText() {
    if (!selectedResult) return "";
    const isNe = receiptLang === "ne";
    return [
      isNe ? "wiseXP — रेमिट्यान्स भुक्तानी रसिद" : "wiseXP — Remittance Payment Receipt",
      `${isNe ? "रसिद नं." : "Receipt No."}: ${receiptNo}`,
      `${isNe ? "मिति" : "Date"}: ${now}`,
      "----------------------------------------",
      `${isNe ? "पठाइएको रकम" : "Amount Sent"}: ${currency} ${fmt(amount)}`,
      `${isNe ? "प्रोभाइडर" : "Provider"}: ${selectedResult.name}`,
      `${isNe ? "% शुल्क" : "% Fee"}: ${currency} ${fmt(selectedResult.pctFeeAmount)} (${selectedResult.pctFee}%)`,
      `${isNe ? "स्थिर शुल्क" : "Fixed Fee"}: ${currency} ${fmt(selectedResult.fixedFee)}`,
      `${isNe ? "प्रोभाइडर विनिमय दर" : "Provider FX Rate"}: ${fmt(selectedResult.providerRate)} NPR`,
      `${isNe ? "NRB खरिद दर" : "NRB Buying Rate"}: ${fmt(effectiveNrbBuy)} NPR / ${nrbUnit} (${nrbDate})`,
      `${isNe ? "FX लागत (NRB सन्दर्भ विरुद्ध)" : "FX Cost (vs NRB)"}: NPR ${fmt(selectedResult.fxCost)}`,
      "----------------------------------------",
      `${isNe ? "परिवारले प्राप्त गर्ने (NPR)" : "Net Received by Family (NPR)"}: NPR ${fmt(selectedResult.netReceived)}`,
      `${isNe ? "प्रभावकारी दर" : "Effective Rate"}: ${fmt(selectedResult.effectiveRate)}`,
      `${isNe ? "NRB सन्दर्भसँग फरक" : "Difference vs NRB Ref."}: ${selectedResult.diffNpr >= 0 ? "+" : ""}NPR ${fmt(selectedResult.diffNpr)} (${fmt(selectedResult.diffPct)}%)`,
      "----------------------------------------",
      isNe
        ? "नोट: यो wiseXP बाट तयार गरिएको अनुमानित हिसाब हो, प्रमाणित बैंक स्टेटमेन्ट होइन।"
        : "Note: Estimate only — user-entered record from wiseXP, not a verified bank statement.",
    ].join("\n");
  }

  async function copyReceipt() {
    const text = buildReceiptText();
    try {
      await navigator.clipboard.writeText(text);
      setCopiedToast(true);
      setTimeout(() => setCopiedToast(false), 2000);
    } catch {
      // ignore
    }
  }

  function printReceipt() {
    const el = document.getElementById("wisexp-receipt-print");
    if (!el) {
      window.print();
      return;
    }

    const receiptHtml = el.outerHTML;
    const title = receiptLang === "ne"
      ? "wiseXP — भुक्तानी रसिद"
      : "wiseXP — Remittance Payment Receipt";

    const win = window.open("", "_blank", "width=820,height=900");
    if (!win) {
      window.print();
      return;
    }

    win.document.write(`
<!DOCTYPE html>
<html lang="${receiptLang === "ne" ? "ne" : "en"}">
<head>
  <meta charset="utf-8" />
  <title>${title}</title>
  <style>
    @page { size: A4 portrait; margin: 16mm; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    body {
      font-family: Inter, "Noto Sans Devanagari", system-ui, -apple-system, sans-serif;
      color: #0F172A;
      background: #fff;
      margin: 0;
      padding: 0;
      font-size: 12px;
      line-height: 1.45;
    }
    #wisexp-receipt-print {
      width: 100%;
      max-width: 680px;
      margin: 0 auto;
      padding: 0;
      border: 1px solid #E2E8F0;
      border-radius: 12px;
      padding: 20px 22px;
    }
    .flex { display: flex; }
    .justify-between { justify-content: space-between; }
    .items-center { align-items: center; }
    .items-baseline { align-items: baseline; }
    .space-y-1\\.5 > * + * { margin-top: 6px; }
    .space-y-2\\.5 > * + * { margin-top: 10px; }
    .border-b { border-bottom: 1px solid #F1F5F9; }
    .border-t { border-top: 1px solid #E2E8F0; }
    .pt-2 { padding-top: 8px; }
    .pb-2 { padding-bottom: 8px; }
    .text-right { text-align: right; }
    .font-extrabold { font-weight: 800; }
    .font-bold { font-weight: 700; }
    .font-semibold { font-weight: 600; }
    .font-mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
    .text-\\[\\#0F172A\\] { color: #0F172A; }
    .text-\\[\\#2563EB\\] { color: #2563EB; }
    .text-slate-500 { color: #64748B; }
    .text-slate-400 { color: #94A3B8; }
    .text-emerald-600 { color: #059669; }
    .text-red-600 { color: #DC2626; }
    .text-base { font-size: 15px; }
    .text-sm { font-size: 13px; }
    .text-xs { font-size: 12px; }
    .text-\\[10px\\] { font-size: 10px; }
    .text-\\[11px\\] { font-size: 11px; }
    @media print {
      body { margin: 0; }
      #wisexp-receipt-print { page-break-inside: avoid; break-inside: avoid; }
    }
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
</html>
    `);
    win.document.close();
  }

  const isNe = lang === "ne";

  return (
    <main className="min-h-screen pb-10">
      <style jsx global>{`
        @media print {
          @page {
            size: A4 portrait;
            margin: 14mm;
          }
          html, body {
            height: auto !important;
            overflow: hidden !important;
            background: #fff !important;
          }
        }
      `}</style>

      <Header title={t.calc.title} subtitle={t.calc.subtitle} />

      <div className="p-5 lg:p-6 max-w-[1440px] mx-auto grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* LEFT: INPUTS (5 cols on xl) */}
        <section className="xl:col-span-5 card p-5 space-y-4">
          <div>
            <label className="text-xs font-medium text-slate-500">
              {t.calc.amount}
            </label>
            <div className="flex mt-1 border border-slate-200 rounded-lg overflow-hidden focus-within:ring-2 focus-within:ring-[#2563EB]/20">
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
                placeholder="0"
                className="flex-1 px-3 py-2.5 outline-none text-base"
              />
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                className="border-l border-slate-200 px-3 bg-slate-50 text-sm font-medium"
              >
                {CURRENCIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.code}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="text-xs font-medium text-slate-500">
              {t.calc.payoutCurrency}
            </label>
            <div className="mt-1 border border-slate-200 rounded-lg px-3 py-2.5 flex items-center justify-between bg-slate-50">
              <span className="text-sm font-semibold text-[#0F172A]">
                NPR {isNe ? "(नेपाली रुपैयाँ)" : "(Nepalese Rupee)"}
              </span>
              <span className="text-xs text-slate-500">{t.calc.nrbReference}</span>
            </div>
          </div>

          <div>
            <label className="text-xs font-medium text-slate-500">
              {t.calc.nrbReference} ({t.calc.buyingRate})
            </label>
            <div className="mt-1 border border-slate-200 rounded-lg px-3 py-2.5 bg-slate-50 flex items-center justify-between text-sm">
              {nrbLoading ? (
                <span className="text-slate-400 text-xs">{t.common.loading}</span>
              ) : effectiveNrbBuy > 0 ? (
                <>
                  <span className="font-semibold">
                    {fmt(effectiveNrbBuy)} NPR /{" "}
                    {nrbUnit > 1 ? `${nrbUnit} units` : "unit"}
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

          <div className="pt-2 border-t border-slate-100">
            <p className="text-sm font-semibold mb-2">{t.calc.feeAssumptions}</p>
            <div className="grid grid-cols-[1.3fr_0.8fr_0.9fr_0.8fr] gap-2 text-xs text-slate-500 mb-1 px-1">
              <span>{t.calc.provider}</span>
              <span>{t.calc.pctFee}</span>
              <span>{t.calc.fixedFee}</span>
              <span>{t.calc.fxMarkup}</span>
            </div>
            <div className="space-y-2">
              {providers.map((p) => (
                <div
                  key={p.id}
                  className="grid grid-cols-[1.3fr_0.8fr_0.9fr_0.8fr] gap-2 items-center"
                >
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
                    <span
                      className="w-2 h-2 rounded-full flex-shrink-0"
                      style={{ background: p.color }}
                    />
                    <span className="truncate">{p.name}</span>
                  </button>
                  <input
                    type="number"
                    step="0.01"
                    value={p.pctFee}
                    onChange={(e) =>
                      updateProvider(p.id, { pctFee: Number(e.target.value) })
                    }
                    className="border border-slate-200 rounded px-1.5 py-1.5 text-xs w-full"
                  />
                  <input
                    type="number"
                    step="0.01"
                    value={p.fixedFee}
                    onChange={(e) =>
                      updateProvider(p.id, { fixedFee: Number(e.target.value) })
                    }
                    className="border border-slate-200 rounded px-1.5 py-1.5 text-xs w-full"
                  />
                  <input
                    type="number"
                    step="0.01"
                    value={p.fxMarkup}
                    onChange={(e) =>
                      updateProvider(p.id, { fxMarkup: Number(e.target.value) })
                    }
                    className="border border-slate-200 rounded px-1.5 py-1.5 text-xs w-full"
                  />
                </div>
              ))}
            </div>
            <button
              onClick={addProvider}
              className="mt-3 w-full border border-dashed border-slate-300 rounded-lg py-2 text-xs text-slate-500 hover:bg-slate-50"
            >
              <Plus size={13} className="inline mr-1" /> {t.calc.addProvider}
            </button>
          </div>
        </section>

        {/* MIDDLE: PROVIDER CARDS + MATRIX (4 cols on xl) */}
        <section className="xl:col-span-4 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            {results.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => setSelectedProviderId(r.id)}
                className={`card p-3.5 border-t-4 text-left transition ${
                  selectedProviderId === r.id
                    ? "ring-2 ring-[#2563EB]/40"
                    : "hover:shadow-sm"
                }`}
                style={{ borderTopColor: r.color }}
              >
                <p className="text-xs font-semibold flex items-center gap-1.5 text-[#0F172A]">
                  <span
                    className="w-2 h-2 rounded-full"
                    style={{ background: r.color }}
                  />
                  {r.name}
                </p>
                <p className="text-[11px] text-slate-500 mt-1.5">
                  {t.calc.netReceived}
                </p>
                <p className="text-lg font-bold text-[#0F172A] leading-tight">
                  NPR {fmt(r.netReceived)}
                </p>
                {r.badge && (
                  <span
                    className={
                      r.badge === "highest" ? "pill-highest" : "pill-second"
                    }
                  >
                    {r.badge === "highest"
                      ? t.calc.highest
                      : t.calc.secondHighest}
                  </span>
                )}
                <p className="text-[11px] text-slate-500 mt-2">
                  {t.calc.effectiveRate}
                </p>
                <p className="text-xs font-semibold">{fmt(r.effectiveRate)}</p>
              </button>
            ))}
          </div>

          <div className="card overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 text-slate-500">
                <tr>
                  <th className="text-left p-2.5"> </th>
                  {results.map((r) => (
                    <th key={r.id} className="text-right p-2.5">
                      {r.name}
                    </th>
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
                    <td className="p-2.5 text-slate-500">{label}</td>
                    {results.map((r) => (
                      <td key={r.id} className="p-2.5 text-right">
                        {fn(r)}
                      </td>
                    ))}
                  </tr>
                ))}
                <tr className="border-t-2 border-slate-200 bg-slate-50 font-bold">
                  <td className="p-2.5">{t.calc.netReceived} (NPR)</td>
                  {results.map((r) => (
                    <td
                      key={r.id}
                      className="p-2.5 text-right text-[#2563EB]"
                    >
                      {fmt(r.netReceived)}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>

          <div className="card p-3.5 flex items-center justify-between text-xs">
            <div>
              <p className="text-slate-500">
                {t.calc.nrbReference} ({t.calc.buyingRate})
              </p>
              <p className="font-semibold text-[#0F172A]">
                NPR {fmt(nrbFullRef)} · {nrbDate || "—"} · {t.calc.rateSource}:
                NRB
              </p>
            </div>
            <span className="text-slate-400">unit: {nrbUnit}</span>
          </div>
        </section>

        {/* RIGHT: PAYMENT RECEIPT GENERATOR (3 cols on xl) */}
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
                  className={`px-2 py-1 font-medium ${
                    receiptLang === "en"
                      ? "bg-[#2563EB] text-white"
                      : "bg-white text-slate-600"
                  }`}
                >
                  EN
                </button>
                <button
                  onClick={() => setReceiptLang("ne")}
                  className={`px-2 py-1 font-medium ${
                    receiptLang === "ne"
                      ? "bg-[#2563EB] text-white"
                      : "bg-white text-slate-600"
                  }`}
                >
                  नेपाली
                </button>
              </div>
            </div>

            {/* Printable Receipt Card */}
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
                    {receiptLang === "ne"
                      ? "रेमिट्यान्स भुक्तानी रसिद"
                      : "Remittance Payment Receipt"}
                  </p>
                </div>
                <div className="text-right text-[10px] text-slate-500">
                  <p className="font-mono">{receiptNo}</p>
                  <p>{now}</p>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-slate-500">
                    {receiptLang === "ne" ? "पठाइएको रकम" : "Amount Sent"}
                  </span>
                  <span className="font-semibold">
                    {currency} {fmt(amount)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">
                    {receiptLang === "ne" ? "प्रोभाइडर" : "Provider"}
                  </span>
                  <span className="font-semibold">{selectedResult?.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">
                    {receiptLang === "ne" ? "% शुल्क" : "% Fee"}
                  </span>
                  <span>
                    {currency} {fmt(selectedResult?.pctFeeAmount || 0)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">
                    {receiptLang === "ne" ? "स्थिर शुल्क" : "Fixed Fee"}
                  </span>
                  <span>
                    {currency} {fmt(selectedResult?.fixedFee || 0)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">
                    {receiptLang === "ne" ? "प्रोभाइडर दर" : "Provider FX Rate"}
                  </span>
                  <span>{fmt(selectedResult?.providerRate || 0)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">
                    NRB ({fmt(effectiveNrbBuy)}/{nrbUnit})
                  </span>
                  <span>{nrbDate || "—"}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">
                    {receiptLang === "ne" ? "FX लागत" : "FX Cost"}
                  </span>
                  <span>NPR {fmt(selectedResult?.fxCost || 0)}</span>
                </div>
              </div>

              <div className="border-t border-slate-200 pt-2 flex justify-between items-baseline">
                <span className="font-bold text-[#0F172A]">
                  {receiptLang === "ne" ? "नेट प्राप्त (NPR)" : "Net NPR Received"}
                </span>
                <span className="text-base font-extrabold text-[#2563EB]">
                  NPR {fmt(selectedResult?.netReceived || 0)}
                </span>
              </div>

              <div className="flex justify-between text-[11px]">
                <span className="text-slate-500">
                  {receiptLang === "ne" ? "प्रभावकारी दर" : "Effective Rate"}
                </span>
                <span className="font-semibold">
                  {fmt(selectedResult?.effectiveRate || 0)}
                </span>
              </div>
              <div className="flex justify-between text-[11px]">
                <span className="text-slate-500">
                  {receiptLang === "ne" ? "NRB सँग फरक" : "vs NRB Reference"}
                </span>
                <span
                  className={
                    (selectedResult?.diffNpr || 0) >= 0
                      ? "text-emerald-600 font-semibold"
                      : "text-red-600 font-semibold"
                  }
                >
                  {(selectedResult?.diffNpr || 0) >= 0 ? "+" : ""}NPR{" "}
                  {fmt(selectedResult?.diffNpr || 0)} (
                  {fmt(selectedResult?.diffPct || 0)}%)
                </span>
              </div>

              <p className="text-[10px] text-slate-400 border-t border-slate-100 pt-2 leading-snug">
                {receiptLang === "ne"
                  ? "नोट: यो wiseXP बाट तयार गरिएको अनुमानित हिसाब हो, प्रमाणित बैंक स्टेटमेन्ट होइन।"
                  : "Note: Estimate only — user-entered record from wiseXP, not a verified bank statement."}
              </p>
            </div>

            {/* Receipt Actions */}
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={printReceipt}
                className="btn-primary flex items-center justify-center gap-1.5 text-xs py-2"
              >
                <Printer size={14} />{" "}
                {isNe ? "प्रिन्ट / PDF" : "Print / PDF"}
              </button>
              <button
                onClick={copyReceipt}
                className="border border-slate-200 rounded-lg flex items-center justify-center gap-1.5 text-xs py-2 hover:bg-slate-50 text-slate-700 font-medium"
              >
                <Copy size={14} /> {isNe ? "कपी" : "Copy"}
              </button>
            </div>

            <button
              onClick={saveToTracker}
              className="w-full border border-[#2563EB] text-[#2563EB] rounded-lg flex items-center justify-center gap-1.5 text-xs py-2 hover:bg-[#EFF6FF] font-semibold"
            >
              <Save size={14} />{" "}
              {isNe ? "ट्र्याकरमा सेभ गर्नुहोस्" : "Save to Tracker"}
            </button>

            {savedToast && (
              <p className="text-xs text-emerald-600 text-center">
                {t.calc.savedToast}
              </p>
            )}
            {copiedToast && (
              <p className="text-xs text-emerald-600 text-center">
                {isNe ? "रसिद कपी भयो!" : "Receipt copied!"}
              </p>
            )}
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

