"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { useLiveQuery } from "dexie-react-hooks";
import Header from "@/components/layout/Header";
import { useLang } from "@/lib/i18n/LanguageContext";
import { db, type SavedTransfer } from "@/lib/db";
import {
  Trash2,
  Search,
  Download,
  Eye,
  Printer,
  Calculator,
  Briefcase,
  X,
  CheckCircle2,
} from "lucide-react";

type FilterType = "all" | "remit" | "freelancer";

export default function TrackerPage() {
  const { t, lang } = useLang();
  const isNe = lang === "ne";

  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<FilterType>("all");
  const [viewing, setViewing] = useState<SavedTransfer | null>(null);
  const [receiptLang, setReceiptLang] = useState<"en" | "ne">(lang);

  const transfers = useLiveQuery(
    () => db.transfers.orderBy("createdAt").reverse().toArray(),
    []
  ) as SavedTransfer[] | undefined;

  const list = transfers ?? [];

  const filtered = useMemo(() => {
    return list.filter((r) => {
      const matchType = filter === "all" || r.type === filter;
      const matchQ =
        r.providerName.toLowerCase().includes(q.toLowerCase()) ||
        r.sendingCurrency.toLowerCase().includes(q.toLowerCase());
      return matchType && matchQ;
    });
  }, [list, q, filter]);

  const totalSentNpr = list.reduce(
    (s, r) => s + r.amount * (r.nrbBuy / r.nrbUnit),
    0
  );
  const totalReceived = list.reduce((s, r) => s + r.netReceivedNpr, 0);
  const avgRate = list.length
    ? list.reduce((s, r) => s + r.effectiveRate, 0) / list.length
    : 0;
  const totalFees = list.reduce((s, r) => s + r.explicitFeeNpr, 0);

  const fmt = (n: number) =>
    new Intl.NumberFormat(isNe ? "ne-NP" : "en-US", {
      maximumFractionDigits: 2,
    }).format(Number.isFinite(n) ? n : 0);

  function exportCsv() {
    const csv = [
      ["Date", "Type", "Provider", "Currency", "Amount", "NPR Received", "Effective Rate", "vs NRB"],
      ...filtered.map((r) => [
        r.createdAt,
        r.type,
        r.providerName,
        r.sendingCurrency,
        r.amount,
        r.netReceivedNpr,
        r.effectiveRate,
        r.diffFromNrbNpr,
      ]),
    ]
      .map((row) => row.join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "wisexp-transfers.csv";
    a.click();
  }

  function printSavedReceipt(r: SavedTransfer) {
    const isNeR = receiptLang === "ne";
    const html = `
<!DOCTYPE html>
<html lang="${isNeR ? "ne" : "en"}">
<head>
  <meta charset="utf-8" />
  <title>${isNeR ? "wiseXP — भुक्तानी रसिद" : "wiseXP — Payment Receipt"}</title>
  <style>
    @page { size: A4 portrait; margin: 16mm; }
    * { box-sizing: border-box; }
    body { font-family: Inter, "Noto Sans Devanagari", system-ui, sans-serif; color: #0F172A; margin: 0; padding: 0; font-size: 12px; }
    .card { max-width: 680px; margin: 0 auto; border: 1px solid #E2E8F0; border-radius: 12px; padding: 22px; }
    .row { display: flex; justify-content: space-between; margin-top: 8px; }
    .muted { color: #64748B; }
    .bold { font-weight: 700; }
    .blue { color: #2563EB; }
    .emerald { color: #059669; }
    .red { color: #DC2626; }
    h1 { font-size: 16px; margin: 0; }
    .head { display: flex; justify-content: space-between; border-bottom: 1px solid #F1F5F9; padding-bottom: 10px; }
    .total { display: flex; justify-content: space-between; border-top: 1px solid #E2E8F0; margin-top: 12px; padding-top: 10px; font-size: 14px; }
    .note { font-size: 10px; color: #94A3B8; border-top: 1px solid #F1F5F9; margin-top: 12px; padding-top: 8px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="head">
      <div>
        <h1>wise<span class="blue">XP</span></h1>
        <div class="muted">${isNeR ? "रेमिट्यान्स भुक्तानी रसिद" : "Remittance Payment Receipt"}</div>
      </div>
      <div style="text-align:right" class="muted">
        <div>${new Date(r.createdAt).toLocaleString(isNeR ? "ne-NP" : "en-US")}</div>
        <div>${r.type === "freelancer" ? (isNeR ? "फ्रिलान्सर पेआउट" : "Freelancer Payout") : (isNeR ? "रेमिट" : "Remittance")}</div>
      </div>
    </div>
    <div class="row"><span class="muted">${isNeR ? "पठाइएको रकम" : "Amount Sent"}</span><span class="bold">${r.sendingCurrency} ${r.amount.toLocaleString()}</span></div>
    <div class="row"><span class="muted">${isNeR ? "प्रोभाइडर" : "Provider"}</span><span class="bold">${r.providerName}</span></div>
    <div class="row"><span class="muted">${isNeR ? "NRB खरिद दर" : "NRB Buying Rate"}</span><span>${r.nrbBuy} NPR / ${r.nrbUnit} (${r.nrbDate})</span></div>
    <div class="row"><span class="muted">${isNeR ? "प्रभावकारी दर" : "Effective Rate"}</span><span>${r.effectiveRate.toFixed(4)}</span></div>
    <div class="row"><span class="muted">${isNeR ? "NRB सन्दर्भसँग फरक" : "Difference vs NRB"}</span><span class="${r.diffFromNrbNpr >= 0 ? "emerald" : "red"} bold">${r.diffFromNrbNpr >= 0 ? "+" : ""}NPR ${r.diffFromNrbNpr.toFixed(2)}</span></div>
    <div class="total"><span class="bold">${isNeR ? "नेट प्राप्त (NPR)" : "Net NPR Received"}</span><span class="bold blue">NPR ${r.netReceivedNpr.toFixed(2)}</span></div>
    <div class="note">${isNeR ? "नोट: यो wiseXP बाट तयार गरिएको अनुमानित हिसाब हो, प्रमाणित बैंक स्टेटमेन्ट होइन।" : "Note: Estimate only — user-entered record from wiseXP, not a verified bank statement."}</div>
  </div>
</body>
</html>`;
    const win = window.open("", "_blank", "width=820,height=900");
    if (!win) return;
    win.document.write(html);
    win.document.close();
    win.focus();
    win.print();
  }

  return (
    <main className="min-h-screen pb-10">
      <Header
        title={isNe ? "मेरा ट्रान्सफरहरू" : "My Transfers"}
        subtitle={
          isNe
            ? "तपाईंले हिसाब गरेका सबै ट्रान्सफर ट्र्याक र बुझ्नुहोस्"
            : "Track and understand every transfer you've calculated"
        }
      />

      {/* KPI Cards */}
      <section className="px-5 lg:px-6 -mt-4 grid grid-cols-2 lg:grid-cols-4 gap-4 max-w-[1440px] mx-auto">
        {[
          { label: isNe ? "कुल पठाइएको" : "Total Sent", value: `NPR ${fmt(totalSentNpr)}` },
          { label: isNe ? "कुल प्राप्त NPR" : "Total NPR Received", value: `NPR ${fmt(totalReceived)}` },
          { label: isNe ? "औसत प्रभावकारी दर" : "Avg Effective Rate", value: fmt(avgRate) },
          { label: isNe ? "ट्र्याक गरिएका" : "Transfers Tracked", value: fmt(list.length) },
        ].map((k) => (
          <div key={k.label} className="card p-5">
            <p className="text-xs uppercase tracking-wide text-slate-500">{k.label}</p>
            <p className="text-2xl font-bold mt-1 text-[#0F172A]">{k.value}</p>
          </div>
        ))}
      </section>

      {/* Table */}
      <section className="p-5 lg:p-6 max-w-[1440px] mx-auto">
        <div className="card overflow-hidden">
          {/* Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3 p-4 border-b border-slate-100">
            <div className="flex items-center gap-2 bg-slate-50 rounded-lg px-3 py-2 w-64">
              <Search size={16} className="text-slate-400" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder={isNe ? "प्रोभाइडर वा मुद्रा खोज्नुहोस्..." : "Search by provider or currency..."}
                className="bg-transparent text-sm outline-none w-full"
              />
            </div>

            <div className="flex items-center gap-2">
              {[
                { id: "all", label: isNe ? "सबै" : "All" },
                { id: "remit", label: isNe ? "रेमिट" : "Remittance" },
                { id: "freelancer", label: isNe ? "फ्रिलान्सर" : "Freelancer" },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setFilter(tab.id as FilterType)}
                  className={`text-xs px-3 py-1.5 rounded-lg font-medium transition ${
                    filter === tab.id
                      ? "bg-[#2563EB] text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <button
              onClick={exportCsv}
              className="btn-primary flex items-center gap-2 text-xs py-2 px-3"
            >
              <Download size={14} /> CSV
            </button>
          </div>

          {filtered.length === 0 ? (
            <div className="p-10 text-center space-y-4">
              <p className="text-sm text-slate-500">
                {isNe
                  ? "अहिलेसम्म कुनै ट्रान्सफर सेभ छैन। पहिले हिसाब गर्नुहोस्!"
                  : "No transfers saved yet. Calculate one first!"}
              </p>
              <div className="flex justify-center gap-3">
                <Link
                  href="/calculator"
                  className="btn-primary text-xs flex items-center gap-1.5"
                >
                  <Calculator size={14} /> {t.nav.calculator}
                </Link>
                <Link
                  href="/freelancer"
                  className="border border-slate-200 rounded-lg px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-1.5"
                >
                  <Briefcase size={14} /> {t.nav.freelancer}
                </Link>
              </div>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-slate-500">
                  <tr>
                    <th className="text-left p-3">{isNe ? "प्रकार" : "Type"}</th>
                    <th className="text-left p-3">{isNe ? "प्रोभाइडर" : "Provider"}</th>
                    <th className="text-left p-3">{isNe ? "रकम" : "Amount"}</th>
                    <th className="text-left p-3">{isNe ? "प्राप्त NPR" : "NPR Received"}</th>
                    <th className="text-left p-3">{isNe ? "प्रभावकारी दर" : "Effective Rate"}</th>
                    <th className="text-left p-3">{isNe ? "NRB सँग" : "vs NRB"}</th>
                    <th className="text-left p-3">{isNe ? "मिति" : "Date"}</th>
                    <th className="text-center p-3">{isNe ? "कार्य" : "Actions"}</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((r) => (
                    <tr key={r.id} className="border-t border-slate-100 hover:bg-slate-50/50">
                      <td className="p-3">
                        <span
                          className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                            r.type === "freelancer"
                              ? "bg-indigo-50 text-indigo-700"
                              : "bg-blue-50 text-blue-700"
                          }`}
                        >
                          {r.type === "freelancer"
                            ? isNe
                              ? "फ्रिलान्सर"
                              : "Freelancer"
                            : isNe
                            ? "रेमिट"
                            : "Remittance"}
                        </span>
                      </td>
                      <td className="p-3 font-medium">{r.providerName}</td>
                      <td className="p-3">
                        {r.amount.toLocaleString()} {r.sendingCurrency}
                      </td>
                      <td className="p-3 font-semibold text-[#0F172A]">
                        NPR {fmt(r.netReceivedNpr)}
                      </td>
                      <td className="p-3">{fmt(r.effectiveRate)}</td>
                      <td
                        className={`p-3 font-medium ${
                          r.diffFromNrbNpr >= 0 ? "text-emerald-600" : "text-red-600"
                        }`}
                      >
                        {r.diffFromNrbNpr >= 0 ? "+" : ""}
                        {fmt(r.diffFromNrbNpr)}
                      </td>
                      <td className="p-3 text-slate-500">
                        {new Date(r.createdAt).toLocaleDateString(
                          isNe ? "ne-NP" : "en-US"
                        )}
                      </td>
                      <td className="p-3">
                        <div className="flex items-center justify-center gap-2">
                          <button
                            onClick={() => setViewing(r)}
                            className="text-slate-400 hover:text-[#2563EB]"
                            title="View receipt"
                          >
                            <Eye size={16} />
                          </button>
                          <button
                            onClick={() => {
                              if (confirm(isNe ? "मेटाउने हो?" : "Delete this record?")) {
                                db.transfers.delete(r.id!);
                              }
                            }}
                            className="text-slate-400 hover:text-red-600"
                            title="Delete"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

      {/* View Receipt Modal */}
      {viewing && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <p className="font-bold text-[#0F172A] flex items-center gap-2">
                <CheckCircle2 size={18} className="text-emerald-600" />
                {isNe ? "सुरक्षित ट्रान्सफर रसिद" : "Saved Transfer Receipt"}
              </p>
              <button
                onClick={() => setViewing(null)}
                className="text-slate-400 hover:text-slate-700"
              >
                <X size={18} />
              </button>
            </div>

            <div className="rounded-xl border border-slate-200 p-4 text-xs space-y-2">
              <div className="flex justify-between">
                <span className="text-slate-500">{isNe ? "मिति" : "Date"}</span>
                <span>{new Date(viewing.createdAt).toLocaleString(isNe ? "ne-NP" : "en-US")}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">{isNe ? "प्रकार" : "Type"}</span>
                <span className="font-semibold">
                  {viewing.type === "freelancer" ? "Freelancer" : "Remittance"}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">{isNe ? "पठाइएको रकम" : "Amount Sent"}</span>
                <span className="font-semibold">
                  {viewing.sendingCurrency} {fmt(viewing.amount)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">{isNe ? "प्रोभाइडर" : "Provider"}</span>
                <span className="font-semibold">{viewing.providerName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">{isNe ? "प्रभावकारी दर" : "Effective Rate"}</span>
                <span>{fmt(viewing.effectiveRate)}</span>
              </div>
              <div className="flex justify-between border-t border-slate-100 pt-2">
                <span className="font-bold">{isNe ? "नेट प्राप्त NPR" : "Net NPR Received"}</span>
                <span className="font-extrabold text-[#2563EB]">
                  NPR {fmt(viewing.netReceivedNpr)}
                </span>
              </div>
            </div>

            <div className="flex gap-2">
              <button
                onClick={() => printSavedReceipt(viewing)}
                className="btn-primary flex-1 flex items-center justify-center gap-1.5 text-xs py-2"
              >
                <Printer size={14} /> {isNe ? "प्रिन्ट / PDF" : "Print / PDF"}
              </button>
              <button
                onClick={() => setViewing(null)}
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
