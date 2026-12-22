"use client";
import { useEffect, useMemo, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import Header from "@/components/layout/Header";
import { useLang } from "@/lib/i18n/LanguageContext";
import { CURRENCIES } from "@/lib/currencies";
import { db, type SavedInvoice } from "@/lib/db";
import {
  RefreshCw,
  Info,
  Plus,
  FileText,
  Printer,
  Trash2,
  Eye,
  X,
  Save,
  CheckCircle2,
} from "lucide-react";

type PayoutMethod = {
  id: string;
  name: string;
  color: string;
  pctFee: number;
  fixedFeeUsd: number;
  fxMarkup: number;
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

const SEED_METHODS: PayoutMethod[] = [
  { id: "wise", name: "Wise", color: "#2563EB", pctFee: 0.45, fixedFeeUsd: 0, fxMarkup: 0.45, isWise: true },
  { id: "remitly", name: "Remitly", color: "#D97706", pctFee: 0, fixedFeeUsd: 1.99, fxMarkup: 1.2, isRemitly: true },
  { id: "payoneer", name: "Payoneer", color: "#FF4800", pctFee: 4.0, fixedFeeUsd: 0, fxMarkup: 0, isPayoneer: true },
  { id: "swift", name: "SWIFT Bank", color: "#64748B", pctFee: 0.15, fixedFeeUsd: 15, fxMarkup: 0.8, isSwift: true },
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
  const [allNrbRates, setAllNrbRates] = useState<any[]>([]);

  const [methods, setMethods] = useState<PayoutMethod[]>(SEED_METHODS);
  const [loadingQuotes, setLoadingQuotes] = useState(false);
  const [note, setNote] = useState("");
  const [wiseLive, setWiseLive] = useState<{ rate: number; fee: number } | null>(null);

  // Invoice form
  const [invoiceLang, setInvoiceLang] = useState<"en" | "ne">(lang);
  const [clientName, setClientName] = useState("");
  const [clientCountry, setClientCountry] = useState("");
  const [invoiceDate, setInvoiceDate] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [description, setDescription] = useState("");
  const [invoiceNotes, setInvoiceNotes] = useState("");
  const [previewInvoiceNo, setPreviewInvoiceNo] = useState("INV-00000000-0000");
  const [viewingInvoice, setViewingInvoice] = useState<SavedInvoice | null>(null);
  const [invoiceSavedToast, setInvoiceSavedToast] = useState(false);

  const invoices = useLiveQuery(
    () => db.invoices.orderBy("createdAt").reverse().toArray(),
    []
  ) as SavedInvoice[] | undefined;

  useEffect(() => {
    setInvoiceLang(lang);
  }, [lang]);

  useEffect(() => {
    if (!invoiceDate) setInvoiceDate(new Date().toISOString().slice(0, 10));
    if (!dueDate)
      setDueDate(new Date(Date.now() + 14 * 864e5).toISOString().slice(0, 10));
    setPreviewInvoiceNo(makeInvoiceNo());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fmt = (n: number, max = 2) =>
    new Intl.NumberFormat(isNe ? "ne-NP" : "en-US", {
      maximumFractionDigits: max,
    }).format(Number.isFinite(n) ? n : 0);

  // Load all NRB rates
  useEffect(() => {
    let cancelled = false;
    async function loadAll() {
      try {
        const res = await fetch("/api/rates/nrb");
        const json = await res.json();
        if (!cancelled && Array.isArray(json.rates)) setAllNrbRates(json.rates);
      } catch {}
    }
    loadAll();
    return () => { cancelled = true; };
  }, []);

  // NRB rate for currency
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
      } else if (json.note) setNote(json.note);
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

  function fixedFeeInCurrency(m: PayoutMethod): number {
    if (m.isRemitly) {
      const usdAmount = amount / usdToSelected;
      const usdFee = usdAmount >= 500 ? 0 : 1.99;
      return usdFee * usdToSelected;
    }
    if (m.isSwift) return m.fixedFeeUsd * usdToSelected;
    return (m.fixedFeeUsd || 0) * usdToSelected;
  }

  const results = useMemo(() => {
    const arr = methods.map((m) => {
      let fixedFee = fixedFeeInCurrency(m);
      let pctFee = m.pctFee;
      let rate = nrbUnitRate * (1 - m.fxMarkup / 100);

      if (m.isWise && wiseLive && wiseLive.rate > 0) {
        pctFee = 0;
        fixedFee = wiseLive.fee * usdToSelected;
        rate = wiseLive.rate;
      }

      const pctFeeAmount = (amount * pctFee) / 100;
      const afterFees = Math.max(0, amount - pctFeeAmount - fixedFee);
      const netNpr = afterFees * rate;
      const effectiveRate = amount > 0 ? netNpr / amount : 0;
      const diffNpr = netNpr - nrbRefNpr;
      const diffPct = nrbRefNpr > 0 ? (diffNpr / nrbRefNpr) * 100 : 0;

      return {
        ...m,
        pctFee,
        pctFeeAmount,
        fixedFee,
        rate,
        netNpr,
        effectiveRate,
        diffNpr,
        diffPct,
        gross: amount,
      };
    });

    const sorted = [...arr].sort((a, b) => b.netNpr - a.netNpr);
    return arr.map((r) => ({
      ...r,
      badge:
        sorted[0]?.id === r.id ? "highest" : sorted[1]?.id === r.id ? "second" : null,
    }));
  }, [methods, amount, nrbUnitRate, nrbRefNpr, wiseLive, usdToSelected]);

  const best = results.find((r) => r.badge === "highest");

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

  function makeInvoiceNo() {
    const d = new Date().toISOString().slice(0, 10).replace(/-/g, "");
    const rnd = Math.floor(1000 + Math.random() * 9000);
    return `INV-${d}-${rnd}`;
  }

  async function saveInvoice() {
    if (!clientName.trim() || amount <= 0) return;
    const invoiceNo = makeInvoiceNo();
    await db.invoices.add({
      createdAt: "preview",
      invoiceNo,
      clientName: clientName.trim(),
      clientCountry: clientCountry.trim(),
      invoiceDate: invoiceDate || new Date().toISOString().slice(0, 10),
      dueDate: dueDate || new Date().toISOString().slice(0, 10),
      currency,
      amount,
      description: description.trim(),
      notes: invoiceNotes.trim(),
    });
    setPreviewInvoiceNo(makeInvoiceNo());
    setInvoiceSavedToast(true);
    setTimeout(() => setInvoiceSavedToast(false), 2500);
    setDescription("");
    setInvoiceNotes("");
  }

  function buildInvoiceHtml(inv: SavedInvoice, previewLang: "en" | "ne" = invoiceLang) {
    const isNeR = previewLang === "ne";
    const bestNet = best ? best.netNpr : 0;
    const effRate = best ? best.effectiveRate : 0;
    const fmtNum = (n: number) =>
      new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 }).format(
        Number.isFinite(n) ? n : 0
      );

    return `
<div style="max-width:720px;margin:0 auto;background:#fff;color:#0F172A;font-family:Inter,'Noto Sans Devanagari',system-ui,sans-serif;font-size:12px;line-height:1.5;border:1px solid #E2E8F0;border-radius:12px;overflow:hidden;">
  <div style="background:#0F172A;color:#fff;padding:20px 24px;display:flex;justify-content:space-between;align-items:flex-start;">
    <div>
      <div style="font-size:20px;font-weight:800;letter-spacing:-0.02em;">wise<span style="color:#60A5FA;">XP</span></div>
      <div style="font-size:10px;color:#94A3B8;margin-top:2px;text-transform:uppercase;letter-spacing:0.08em;">${isNeR ? "फ्रिलान्स इनभ्वाइस" : "Freelance Invoice"}</div>
    </div>
    <div style="text-align:right;font-size:11px;color:#CBD5E1;">
      <div style="font-family:monospace;color:#fff;font-size:12px;">${inv.invoiceNo}</div>
      <div>${isNeR ? "जारी" : "Issued"}: ${inv.invoiceDate}</div>
      <div>${isNeR ? "म्याद" : "Due"}: ${inv.dueDate}</div>
    </div>
  </div>

  <div style="padding:22px 24px;">
    <div style="display:flex;justify-content:space-between;gap:16px;padding-bottom:16px;border-bottom:1px solid #F1F5F9;">
      <div>
        <div style="font-size:10px;text-transform:uppercase;letter-spacing:0.06em;color:#94A3B8;margin-bottom:3px;">${isNeR ? "बिल प्राप्तकर्ता" : "Billed To"}</div>
        <div style="font-size:13px;font-weight:700;">${inv.clientName || "—"}</div>
        <div style="color:#64748B;font-size:11px;">${inv.clientCountry || ""}</div>
      </div>
      <div style="text-align:right;">
        <div style="font-size:10px;text-transform:uppercase;letter-spacing:0.06em;color:#94A3B8;margin-bottom:3px;">${isNeR ? "भुक्तानी" : "Payment"}</div>
        <div style="font-weight:700;">${inv.currency} ${fmtNum(inv.amount)}</div>
      </div>
    </div>

    <table style="width:100%;border-collapse:collapse;margin-top:16px;">
      <thead>
        <tr style="font-size:10px;text-transform:uppercase;letter-spacing:0.06em;color:#94A3B8;">
          <th style="text-align:left;padding:8px 0;border-bottom:1px solid #E2E8F0;">${isNeR ? "विवरण" : "Description"}</th>
          <th style="text-align:right;padding:8px 0;border-bottom:1px solid #E2E8F0;">${isNeR ? "रकम" : "Amount"}</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td style="padding:12px 0;border-bottom:1px solid #F1F5F9;">${inv.description || (isNeR ? "फ्रिलान्स सेवा" : "Freelance services")}</td>
          <td style="padding:12px 0;text-align:right;border-bottom:1px solid #F1F5F9;">${inv.currency} ${fmtNum(inv.amount)}</td>
        </tr>
      </tbody>
    </table>

    <div style="display:flex;justify-content:flex-end;margin-top:14px;">
      <div style="min-width:220px;">
        <div style="display:flex;justify-content:space-between;padding:6px 0;font-size:11px;color:#64748B;">
          <span>${isNeR ? "उप-कुल" : "Subtotal"}</span>
          <span>${inv.currency} ${fmtNum(inv.amount)}</span>
        </div>
        <div style="display:flex;justify-content:space-between;padding:8px 0;border-top:1px solid #E2E8F0;font-size:13px;font-weight:800;">
          <span>${isNeR ? "कुल" : "Total Due"}</span>
          <span style="color:#2563EB;">${inv.currency} ${fmtNum(inv.amount)}</span>
        </div>
      </div>
    </div>

    <div style="margin-top:18px;padding:12px 14px;background:#F8FAFC;border:1px solid #E2E8F0;border-radius:10px;">
      <div style="font-size:10px;text-transform:uppercase;letter-spacing:0.06em;color:#64748B;margin-bottom:5px;">${isNeR ? "तपाईंको खातामा अनुमानित प्राप्त" : "Estimated bank payout"}</div>
      <div style="font-size:11px;color:#475569;">${isNeR ? "उत्कृष्ट माध्यम" : "Best method"}: <b style="color:#0F172A;">${best ? best.name : "—"}</b></div>
      <div style="font-size:11px;color:#475569;">${isNeR ? "अनुमानित NPR" : "Estimated NPR"}: <b style="color:#2563EB;">NPR ${fmtNum(bestNet)}</b> · ${isNeR ? "प्रभावकारी दर" : "effective rate"} ${effRate.toFixed(2)}</div>
    </div>

    ${inv.notes ? `<div style="margin-top:14px;font-size:11px;color:#475569;"><b>${isNeR ? "नोट" : "Notes"}:</b> ${inv.notes}</div>` : ""}

    <div style="margin-top:18px;padding-top:12px;border-top:1px solid #F1F5F9;font-size:10px;color:#94A3B8;">
      ${isNeR
        ? "यो wiseXP बाट तयार गरिएको अनुमानित इनभ्वाइस हो। वास्तविक भुक्तानी क्लाइन्ट र बैंकमा निर्भर हुन्छ।"
        : "Generated with wiseXP. Payout estimates are indicative; actual bank credit depends on client and bank."}
    </div>
  </div>
</div>`;
  }

  function printInvoice(inv: SavedInvoice) {
    const html = buildInvoiceHtml(inv);
    const win = window.open("", "_blank", "width=820,height=900");
    if (!win) return;
    win.document.write(`
<!DOCTYPE html>
<html lang="${invoiceLang === "ne" ? "ne" : "en"}">
<head>
  <meta charset="utf-8" />
  <title>${inv.invoiceNo}</title>
  <style>
    @page { size: A4 portrait; margin: 16mm; }
    body { margin: 0; background: #fff; }
  </style>
</head>
<body>
  ${html}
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

  const previewInv: SavedInvoice = {
    createdAt: "preview",
    invoiceNo: previewInvoiceNo,
    clientName: clientName || (isNe ? "क्लाइन्टको नाम" : "Client name"),
    clientCountry,
    invoiceDate: invoiceDate || "",
    dueDate: dueDate || "",
    currency,
    amount,
    description,
    notes: invoiceNotes,
  };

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
        {/* LEFT */}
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
              {isNe ? "काम गरेको घण्टा" : "Hours worked"}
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
              <div className="flex justify-between text-slate-600">
                <span>{isNe ? "Wise दर" : "Wise rate"}</span>
                <span className="font-semibold">{fmt(wiseLive.rate, 4)}</span>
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

          <div className="pt-2 border-t border-slate-100 text-[11px] text-slate-500 space-y-1.5">
            <p className="font-semibold text-slate-600">
              {isNe ? "शुल्क जानकारी:" : "Fee notes:"}
            </p>
            <p><strong>Wise:</strong> {isNe ? "लाइभ API दर + शुल्क" : "live API rate + fee"}</p>
            <p><strong>Remitly:</strong> {isNe ? "$1.99 (<$500) वा $0 ($500+)" : "$1.99 (<$500) or $0 ($500+)"}</p>
            <p><strong>Payoneer:</strong> {isNe ? "नेपाल withdrawal ~4% प्रभावकारी लागत" : "Nepal withdrawal ~4% effective cost"}</p>
            <p><strong>SWIFT:</strong> {isNe ? "आगमन SWIFT 0% (NRB); प्रेषक ~$15 + 0.15%" : "inward SWIFT 0% (NRB); sender ~$15 + 0.15%"}</p>
          </div>
        </section>

        {/* RIGHT */}
        <section className="xl:col-span-8 space-y-5">
          {/* Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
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

          {/* Matrix */}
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
                    <td key={r.id} className="p-3 text-right">{fmt(r.rate, 4)}</td>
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

          {hours !== "" && Number(hours) > 0 && results[0] && (
            <div className="card p-4 bg-[#EFF6FF] border border-blue-200">
              <p className="text-xs text-slate-600">
                {isNe ? "प्रभावकारी घण्टा दर (NPR)" : "Effective hourly rate (NPR)"}
              </p>
              <p className="text-2xl font-bold text-[#2563EB]">
                NPR {fmt(results[0].netNpr / Number(hours))} / hr
              </p>
            </div>
          )}

          {/* Invoice Generator */}
          <div className="card overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3 bg-slate-50/60">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-[#0F172A] text-white flex items-center justify-center">
                  <FileText size={17} />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-[#0F172A]">
                    {isNe ? "इनभ्वाइस जेनेरेटर" : "Invoice Generator"}
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    {isNe
                      ? "क्लाइन्टलाई पठाउन व्यावसायिक इनभ्वाइस बनाउनुहोस्"
                      : "Build a professional invoice for your client"}
                  </p>
                </div>
              </div>
              <div className="flex rounded-lg border border-slate-200 overflow-hidden text-[11px] bg-white">
                <button
                  onClick={() => setInvoiceLang("en")}
                  className={`px-3 py-1.5 font-semibold ${
                    invoiceLang === "en" ? "bg-[#2563EB] text-white" : "text-slate-600"
                  }`}
                >
                  EN
                </button>
                <button
                  onClick={() => setInvoiceLang("ne")}
                  className={`px-3 py-1.5 font-semibold ${
                    invoiceLang === "ne" ? "bg-[#2563EB] text-white" : "text-slate-600"
                  }`}
                >
                  नेपाली
                </button>
              </div>
            </div>

            <div className="p-5 grid lg:grid-cols-12 gap-6">
              {/* FORM */}
              <div className="lg:col-span-6 space-y-4">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400 mb-2">
                    {isNe ? "क्लाइन्ट विवरण" : "Client details"}
                  </p>
                  <div className="grid sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-[11px] font-medium text-slate-500">
                        {isNe ? "क्लाइन्टको नाम" : "Client name"}
                      </label>
                      <input
                        value={clientName}
                        onChange={(e) => setClientName(e.target.value)}
                        placeholder={isNe ? "जस्तै: Acme Inc." : "e.g. Acme Inc."}
                        className="w-full mt-1 border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[#2563EB]/20"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-medium text-slate-500">
                        {isNe ? "देश" : "Country"}
                      </label>
                      <input
                        value={clientCountry}
                        onChange={(e) => setClientCountry(e.target.value)}
                        placeholder={isNe ? "जस्तै: USA" : "e.g. USA"}
                        className="w-full mt-1 border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[#2563EB]/20"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400 mb-2">
                    {isNe ? "मितिहरू" : "Dates"}
                  </p>
                  <div className="grid sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-[11px] font-medium text-slate-500">
                        {isNe ? "इनभ्वाइस मिति" : "Invoice date"}
                      </label>
                      <input
                        type="date"
                        value={invoiceDate}
                        onChange={(e) => setInvoiceDate(e.target.value)}
                        className="w-full mt-1 border border-slate-200 rounded-lg px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-medium text-slate-500">
                        {isNe ? "भुक्तानी म्याद" : "Due date"}
                      </label>
                      <input
                        type="date"
                        value={dueDate}
                        onChange={(e) => setDueDate(e.target.value)}
                        className="w-full mt-1 border border-slate-200 rounded-lg px-3 py-2 text-sm"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400 mb-2">
                    {isNe ? "सेवा विवरण" : "Service details"}
                  </p>
                  <input
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder={
                      isNe
                        ? "जस्तै: वेब डेभलपमेन्ट — डिसेम्बर २०२६"
                        : "e.g. Web development — December 2026"
                    }
                    className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
                  />
                  <input
                    value={invoiceNotes}
                    onChange={(e) => setInvoiceNotes(e.target.value)}
                    placeholder={
                      isNe
                        ? "भुक्तानी सर्त वा नोट (वैकल्पिक)"
                        : "Payment terms or note (optional)"
                    }
                    className="w-full mt-2 border border-slate-200 rounded-lg px-3 py-2 text-sm"
                  />
                </div>

                <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 flex items-center justify-between">
                  <div>
                    <p className="text-[11px] text-slate-500">
                      {isNe ? "बिल रकम" : "Invoice amount"}
                    </p>
                    <p className="text-lg font-bold text-[#0F172A]">
                      {currency} {fmt(amount)}
                    </p>
                  </div>
                  <button
                    onClick={saveInvoice}
                    disabled={!clientName.trim() || amount <= 0}
                    className="btn-primary flex items-center gap-1.5 text-xs py-2 px-4 disabled:opacity-50"
                  >
                    <Save size={14} /> {isNe ? "सेभ गर्नुहोस्" : "Save invoice"}
                  </button>
                </div>

                {invoiceSavedToast && (
                  <p className="text-xs text-emerald-600 flex items-center gap-1">
                    <CheckCircle2 size={13} /> {isNe ? "इनभ्वाइस सेभ भयो!" : "Invoice saved!"}
                  </p>
                )}
              </div>

              {/* LIVE PREVIEW */}
              <div className="lg:col-span-6">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400 mb-2">
                  {isNe ? "प्रिभ्यू" : "Preview"}
                </p>
                <div
                  className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden"
                  dangerouslySetInnerHTML={{
                    __html: buildInvoiceHtml(previewInv, invoiceLang),
                  }}
                />
              </div>
            </div>

            {(invoices?.length || 0) > 0 && (
              <div className="border-t border-slate-100 px-5 py-4">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400 mb-2">
                  {isNe ? "सेभ गरिएका इनभ्वाइस" : "Saved invoices"}
                </p>
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {(invoices || []).map((inv) => (
                    <div
                      key={inv.id}
                      className="rounded-xl border border-slate-200 bg-white p-3 hover:border-[#2563EB]/40 transition"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-[11px] font-mono text-slate-400">
                            {inv.invoiceNo}
                          </p>
                          <p className="text-sm font-semibold text-[#0F172A] truncate">
                            {inv.clientName}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            {inv.currency} {fmt(inv.amount)} · {inv.invoiceDate}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 flex-shrink-0">
                          <button
                            onClick={() => setViewingInvoice(inv)}
                            className="w-7 h-7 rounded-lg border border-slate-200 flex items-center justify-center text-slate-500 hover:text-[#2563EB] hover:border-[#2563EB]/40"
                            title="View"
                          >
                            <Eye size={14} />
                          </button>
                          <button
                            onClick={() => printInvoice(inv)}
                            className="w-7 h-7 rounded-lg border border-slate-200 flex items-center justify-center text-slate-500 hover:text-[#2563EB] hover:border-[#2563EB]/40"
                            title="Print"
                          >
                            <Printer size={14} />
                          </button>
                          <button
                            onClick={() => db.invoices.delete(inv.id!)}
                            className="w-7 h-7 rounded-lg border border-slate-200 flex items-center justify-center text-slate-500 hover:text-red-600 hover:border-red-200"
                            title="Delete"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Invoice preview modal */}
      {viewingInvoice && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-5 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <p className="font-bold text-[#0F172A]">
                {isNe ? "इनभ्वाइस प्रिभ्यू" : "Invoice Preview"}
              </p>
              <button
                onClick={() => setViewingInvoice(null)}
                className="text-slate-400 hover:text-slate-700"
              >
                <X size={18} />
              </button>
            </div>

            <div
              dangerouslySetInnerHTML={{
                __html: buildInvoiceHtml(viewingInvoice, invoiceLang),
              }}
            />

            <div className="flex gap-2">
              <button
                onClick={() => printInvoice(viewingInvoice)}
                className="btn-primary flex-1 flex items-center justify-center gap-1.5 text-xs py-2"
              >
                <Printer size={14} /> {isNe ? "प्रिन्ट / PDF" : "Print / PDF"}
              </button>
              <button
                onClick={() => setViewingInvoice(null)}
                className="border border-slate-200 rounded-lg px-4 text-xs font-medium hover:bg-slate-50"
              >
                {isNe ? "बन्द" : "Close"}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

