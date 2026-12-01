'use client';

import React from 'react';
import { Download } from 'lucide-react';

export interface InvoiceSheetItem {
  description: string;
  qty: number;
  unitPrice: number;
  total: number;
}

export interface InvoiceSheetResult {
  template?: string;
  invoiceNumber: string;
  symbol: string;
  seller: { name: string };
  buyer: { name: string };
  items: InvoiceSheetItem[];
  subtotal: number;
  taxRate: number;
  taxAmount: number;
  cgst: number;
  sgst: number;
  grandTotal: number;
}

const money = (symbol: string, n: number) =>
  `${symbol}${n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/** The four looks: each changes the fonts, the rules, the header and the total. */
const LOOKS: Record<string, { sheet: string; title: string; header: string; rule: string; head: string; total: string; totalLabel: string }> = {
  modern: {
    sheet: 'font-sans text-[#1B1B1F]',
    title: 'font-display text-[22px] font-extrabold tracking-tight',
    header: 'border-b-4 border-[#0F62FE]',
    rule: 'border-[#EEF0F4]',
    head: 'border-[#D9DCE3] text-[#5D5A66]',
    total: 'rounded-lg bg-[#0F62FE] px-3 py-2 text-white',
    totalLabel: 'text-[12px] font-bold uppercase tracking-wider'
  },
  classic: {
    sheet: 'font-serif text-black',
    title: 'text-center text-[24px] font-bold uppercase tracking-[0.2em]',
    header: 'border-b-2 border-black pb-3',
    rule: 'border-black/30',
    head: 'border-black text-black',
    total: 'border-2 border-black px-3 py-2',
    totalLabel: 'text-[12px] font-bold uppercase tracking-wider'
  },
  minimal: {
    sheet: 'font-sans text-[#2A2A2A] shadow-none border-0',
    title: 'text-[18px] font-semibold tracking-tight',
    header: 'pb-3',
    rule: 'border-[#E5E5E5]',
    head: 'border-[#E5E5E5] text-[#8A8A8A]',
    total: 'border-t border-[#2A2A2A] pt-2',
    totalLabel: 'text-[11px] font-semibold uppercase tracking-widest text-[#8A8A8A]'
  },
  bold: {
    sheet: 'font-sans text-[#1B1B1F]',
    title: 'font-display text-[24px] font-black uppercase tracking-tight',
    header: '-mx-4 -mt-4 rounded-t-xl bg-[#1B1B1F] px-4 pb-4 pt-4 text-white sm:-mx-6 sm:-mt-6 sm:px-6 sm:pt-6',
    rule: 'border-[#E0E0E0]',
    head: 'border-[#1B1B1F] text-[#1B1B1F]',
    total: 'rounded-lg bg-[#FFD23F] px-3 py-2 text-[#1B1B1F]',
    totalLabel: 'text-[12px] font-black uppercase tracking-wider'
  }
};

/** The invoice as a page: who it is from and to, every line, the tax and the total. The PDF is the download. */
export function InvoiceSheetViewer({ data, onDownload }: { data: InvoiceSheetResult; onDownload?: () => void }) {
  const today = new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  const s = data.symbol;
  const look = LOOKS[data.template ?? 'modern'] ?? LOOKS.modern;

  return (
    <div className="space-y-4">
      <article aria-label={`Invoice ${data.invoiceNumber}`} className={`mx-auto w-full max-w-[680px] rounded-xl border-2 border-pop-ink bg-white p-4 shadow-toon-sm dark:border-black sm:p-6 ${look.sheet}`}>
        <div className={`flex flex-wrap items-start justify-between gap-3 ${look.header}`}>
          <div>
            <p className={look.title}>{data.template === 'classic' ? 'Invoice' : 'TAX INVOICE'}</p>
            <p className="text-[12px] opacity-70">Invoice No: <span className="font-bold opacity-100">{data.invoiceNumber}</span></p>
          </div>
          <p className="text-[12px] opacity-70">Date: <span className="font-bold opacity-100">{today}</span></p>
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider opacity-60">From</p>
            <p className="mt-0.5 break-words text-[14px] font-bold">{data.seller.name}</p>
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider opacity-60">Bill to</p>
            <p className="mt-0.5 break-words text-[14px] font-bold">{data.buyer.name}</p>
          </div>
        </div>

        <div className="mt-6 overflow-x-auto">
          <table className="w-full border-collapse text-[12px] sm:text-[13px]">
            <thead>
              <tr className={`border-b text-left text-[11px] uppercase tracking-wider ${look.head}`}>
                <th className="py-2 pr-2 font-bold">Description</th>
                <th className="py-2 px-1 text-right font-bold">Qty</th>
                <th className="py-2 px-1 text-right font-bold">Price</th>
                <th className="py-2 pl-1 text-right font-bold">Amount</th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((item, i) => (
                <tr key={i} className={`border-b ${look.rule}`}>
                  <td className="break-words py-2 pr-2">{item.description}</td>
                  <td className="py-2 px-1 text-right tabular-nums">{item.qty}</td>
                  <td className="py-2 px-1 text-right tabular-nums whitespace-nowrap">{money(s, item.unitPrice)}</td>
                  <td className="py-2 pl-1 text-right font-semibold tabular-nums whitespace-nowrap">{money(s, item.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <dl className="mt-4 ml-auto grid w-full max-w-[300px] gap-1.5 text-[13px]">
          <div className="flex justify-between"><dt className="opacity-70">Subtotal</dt><dd className="tabular-nums">{money(s, data.subtotal)}</dd></div>
          <div className="flex justify-between"><dt className="opacity-70">CGST ({data.taxRate / 2}%)</dt><dd className="tabular-nums">{money(s, data.cgst)}</dd></div>
          <div className="flex justify-between"><dt className="opacity-70">SGST ({data.taxRate / 2}%)</dt><dd className="tabular-nums">{money(s, data.sgst)}</dd></div>
          <div className={`mt-2 flex items-center justify-between ${look.total}`}>
            <dt className={look.totalLabel}>Total due</dt>
            <dd className="font-display text-[18px] font-extrabold tabular-nums">{money(s, data.grandTotal)}</dd>
          </div>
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
