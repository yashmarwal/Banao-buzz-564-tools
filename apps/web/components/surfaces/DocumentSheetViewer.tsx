'use client';

import React from 'react';
import { Download } from 'lucide-react';

export interface DocumentSheetResult {
  title: string;
  stamp?: string;
  number?: string;
  symbol: string;
  parties: { label: string; name: string }[];
  meta: { label: string; value: string }[];
  lines: { description: string; amount: number }[];
  totals: { label: string; value: number; strong?: boolean }[];
}

const money = (symbol: string, n: number) => {
  const shown = Math.abs(n).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return `${n < 0 ? '-' : ''}${symbol}${shown}`;
};

/** A receipt or a pay stub as a document: the title, the parties, the lines and the totals. The PDF is the download. */
export function DocumentSheetViewer({ data, onDownload }: { data: DocumentSheetResult; onDownload?: () => void }) {
  const today = new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  return (
    <div className="space-y-4">
      <article aria-label={data.title} className="mx-auto w-full max-w-[680px] rounded-xl border-2 border-pop-ink bg-white p-4 text-[#1B1B1F] shadow-toon-sm dark:border-black sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b-4 border-[#0F62FE] pb-4">
          <div>
            <p className="font-display text-[20px] font-extrabold tracking-tight">{data.title}</p>
            {data.number && <p className="text-[12px] text-[#5D5A66]">No: <span className="font-bold text-[#1B1B1F]">{data.number}</span></p>}
          </div>
          <div className="flex items-center gap-3">
            {data.stamp && (
              <span className="rotate-[-6deg] rounded-md border-[3px] border-[#16A34A] px-3 py-1 font-display text-[16px] font-extrabold tracking-widest text-[#16A34A]">
                {data.stamp}
              </span>
            )}
            <p className="text-[12px] text-[#5D5A66]">Date: <span className="font-bold text-[#1B1B1F]">{today}</span></p>
          </div>
        </div>

        {data.parties.length > 0 && (
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {data.parties.map((p) => (
              <div key={p.label}>
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#5D5A66]">{p.label}</p>
                <p className="mt-0.5 break-words text-[14px] font-bold">{p.name}</p>
              </div>
            ))}
          </div>
        )}

        {data.meta.length > 0 && (
          <dl className="mt-3 grid gap-2 text-[12px] sm:grid-cols-2">
            {data.meta.map((m) => (
              <div key={m.label}>
                <dt className="text-[10px] font-bold uppercase tracking-wider text-[#5D5A66]">{m.label}</dt>
                <dd className="font-semibold">{m.value}</dd>
              </div>
            ))}
          </dl>
        )}

        <div className="mt-6 overflow-x-auto">
          <table className="w-full border-collapse text-[13px]">
            <thead>
              <tr className="border-b border-[#D9DCE3] text-left text-[11px] uppercase tracking-wider text-[#5D5A66]">
                <th className="py-2 pr-2 font-bold">Description</th>
                <th className="py-2 pl-2 text-right font-bold">Amount</th>
              </tr>
            </thead>
            <tbody>
              {data.lines.map((line, i) => (
                <tr key={i} className="border-b border-[#EEF0F4]">
                  <td className="break-words py-2 pr-2">{line.description}</td>
                  <td className="py-2 pl-2 text-right font-semibold tabular-nums whitespace-nowrap">{money(data.symbol, line.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <dl className="mt-4 ml-auto grid w-full max-w-[320px] gap-1.5 text-[13px]">
          {data.totals.map((t) => (
            <div
              key={t.label}
              className={t.strong ? 'mt-2 flex items-center justify-between rounded-lg bg-[#0F62FE] px-3 py-2 text-white' : 'flex justify-between'}
            >
              <dt className={t.strong ? 'text-[12px] font-bold uppercase tracking-wider' : 'opacity-70'}>{t.label}</dt>
              <dd className={t.strong ? 'font-display text-[18px] font-extrabold tabular-nums' : 'tabular-nums'}>{money(data.symbol, t.value)}</dd>
            </div>
          ))}
        </dl>
      </article>

      {onDownload && (
        <div className="flex justify-center">
          <button
            type="button"
            onClick={onDownload}
            className="inline-flex items-center gap-2 rounded-xl border-2 border-pop-ink bg-pop-sun px-4 py-2 text-[13px] font-extrabold text-pop-ink shadow-toon-sm dark:border-black"
          >
            <Download className="h-4 w-4" />
            Download PDF
          </button>
        </div>
      )}
    </div>
  );
}
