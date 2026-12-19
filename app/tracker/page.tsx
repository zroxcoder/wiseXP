"use client";
import { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import Header from "@/components/layout/Header";
import { useLang } from "@/lib/i18n/LanguageContext";
import { db, type SavedTransfer } from "@/lib/db";
import { Trash2, Search, Download } from "lucide-react";

export default function TrackerPage() {
  const { t, lang } = useLang();
  const [q, setQ] = useState("");

  const transfers = useLiveQuery(
    () => db.transfers.orderBy("createdAt").reverse().toArray(),
    []
  ) as SavedTransfer[] | undefined;

  const list = transfers ?? [];
  const filtered = list.filter(
    (r) =>
      r.providerName.toLowerCase().includes(q.toLowerCase()) ||
      r.sendingCurrency.toLowerCase().includes(q.toLowerCase())
  );

  const totalSentNpr = list.reduce(
    (s, r) => s + r.amount * (r.nrbBuy / r.nrbUnit),
    0
  );
  const totalReceived = list.reduce((s, r) => s + r.netReceivedNpr, 0);
  const avgRate = list.length
    ? list.reduce((s, r) => s + r.effectiveRate, 0) / list.length
    : 0;

  const fmt = (n: number) =>
    new Intl.NumberFormat(lang === "ne" ? "ne-NP" : "en-US", {
      maximumFractionDigits: 2,
    }).format(n);

  return (
    <main className="min-h-screen">
      <Header title={t.tracker.title} subtitle={t.tracker.subtitle} />

      <section className="px-8 -mt-6 grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: t.tracker.totalSent, value: `NPR ${fmt(totalSentNpr)}` },
          { label: t.tracker.totalReceived, value: `NPR ${fmt(totalReceived)}` },
          { label: t.tracker.avgRate, value: fmt(avgRate) },
          { label: t.tracker.transfersCount, value: fmt(list.length) },
        ].map((k) => (
          <div key={k.label} className="card p-5">
            <p className="text-xs uppercase tracking-wide text-slate-500">
              {k.label}
            </p>
            <p className="text-2xl font-bold mt-1 text-[#0F172A]">{k.value}</p>
          </div>
        ))}
      </section>

      <section className="p-8">
        <div className="card overflow-hidden">
          <div className="flex items-center justify-between p-4 border-b border-slate-100">
            <div className="flex items-center gap-2 bg-slate-50 rounded-lg px-3 py-2 w-72">
              <Search size={16} className="text-slate-400" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder={t.tracker.searchPlaceholder}
                className="bg-transparent text-sm outline-none w-full"
              />
            </div>
            <button
              onClick={() => {
                const csv = [
                  ["Date", "Provider", "Currency", "Amount", "NPR Received", "Effective Rate"],
                  ...filtered.map((r) => [
                    r.createdAt,
                    r.providerName,
                    r.sendingCurrency,
                    r.amount,
                    r.netReceivedNpr,
                    r.effectiveRate,
                  ]),
                ]
                  .map((row) => row.join(","))
                  .join("\n");
                const blob = new Blob([csv], { type: "text/csv" });
                const a = document.createElement("a");
                a.href = URL.createObjectURL(blob);
                a.download = "wisexp-transfers.csv";
                a.click();
              }}
              className="btn-primary flex items-center gap-2 text-sm"
            >
              <Download size={16} /> CSV
            </button>
          </div>

          {filtered.length === 0 ? (
            <p className="p-8 text-center text-slate-500 text-sm">
              {t.tracker.noRecords}
            </p>
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-slate-500">
                <tr>
                  <th className="text-left p-3">{t.tracker.providerCol}</th>
                  <th className="text-left p-3">{t.tracker.amountCol}</th>
                  <th className="text-left p-3">{t.tracker.receivedCol}</th>
                  <th className="text-left p-3">{t.tracker.rateCol}</th>
                  <th className="text-left p-3">{t.tracker.vsNrb}</th>
                  <th className="text-left p-3">{t.tracker.dateCol}</th>
                  <th className="p-3">{t.tracker.actions}</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((r) => (
                  <tr key={r.id} className="border-t border-slate-100">
                    <td className="p-3 font-medium">{r.providerName}</td>
                    <td className="p-3">
                      {r.amount.toLocaleString()} {r.sendingCurrency}
                    </td>
                    <td className="p-3 font-semibold text-[#0F172A]">
                      NPR {fmt(r.netReceivedNpr)}
                    </td>
                    <td className="p-3">{fmt(r.effectiveRate)}</td>
                    <td
                      className={`p-3 ${
                        r.diffFromNrbNpr >= 0 ? "text-emerald-600" : "text-red-600"
                      }`}
                    >
                      {r.diffFromNrbNpr >= 0 ? "+" : ""}
                      {fmt(r.diffFromNrbNpr)}
                    </td>
                    <td className="p-3 text-slate-500">
                      {new Date(r.createdAt).toLocaleDateString(
                        lang === "ne" ? "ne-NP" : "en-US"
                      )}
                    </td>
                    <td className="p-3 flex items-center justify-center gap-2">
                      <button
                        onClick={() => db.transfers.delete(r.id!)}
                        className="text-slate-400 hover:text-red-600"
                      >
                        <Trash2 size={16} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>
    </main>
  );
}
