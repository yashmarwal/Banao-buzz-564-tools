/**
 * Curated "superpower" playbooks.
 *
 * Each playbook chains real, already-audited tool engines in a fixed order and
 * feeds them from one shared brief. Nothing here is canned: the runner calls the
 * same `runToolEngine` the individual tool pages call, with the values you type.
 */

import { money } from './money';

export type StudioFieldType = 'text' | 'number' | 'select' | 'textarea' | 'date' | 'time' | 'datetime' | 'color';

export interface StudioFieldOption {
  label: string;
  value: string | number;
}

export interface StudioField {
  id: string;
  label: string;
  type: StudioFieldType;
  unit?: string;
  help?: string;
  placeholder?: string;
  defaultValue?: string | number;
  required?: boolean;
  min?: number;
  max?: number;
  step?: number;
  options?: StudioFieldOption[];
}

export type Brief = Record<string, string | number>;

export interface PlaybookStep {
  slug: string;
  /** Short verb used on the step card, e.g. "Quote". */
  role: string;
  /** One plain sentence on what this step adds to the pack. */
  adds: string;
  /** Map the shared brief onto this engine's real field ids. */
  inputs: (brief: Brief) => Record<string, unknown>;
}

export interface DerivedLine {
  label: string;
  value: string;
}

export interface Playbook {
  id: string;
  title: string;
  tagline: string;
  outcome: string;
  accent: 'sun' | 'mint' | 'sky' | 'lilac' | 'coral';
  keywords: string[];
  fields: StudioField[];
  steps: PlaybookStep[];
  derive?: (brief: Brief, outputs: Record<string, any>) => DerivedLine[];
}

const TAX_CHOICES: StudioFieldOption[] = [
  { label: '0% — no tax', value: '0' },
  { label: '5% GST', value: '5' },
  { label: '12% GST', value: '12' },
  { label: '18% GST', value: '18' },
  { label: '28% GST', value: '28' }
];

interface ParsedItem {
  label: string;
  cost: number;
}

/** Accepts "Design:2500" or "Design: 2,500" and keeps the label intact. */
function parseQuoteItems(raw: string): ParsedItem[] {
  return String(raw || '')
    .split(/\r?\n/)
    .map(line => line.trim())
    .filter(Boolean)
    .map(line => {
      const cut = line.lastIndexOf(':');
      const label = (cut > 0 ? line.slice(0, cut) : line).trim() || 'Item';
      const costRaw = cut > 0 ? line.slice(cut + 1) : '0';
      const cost = Number(costRaw.replace(/[^0-9.-]/g, ''));
      return { label, cost: Number.isFinite(cost) ? cost : 0 };
    });
}

function itemsSubtotal(raw: string): number {
  return parseQuoteItems(raw).reduce((sum, item) => sum + item.cost, 0);
}

function stamp(prefix: string): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${prefix}-${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;
}

export const PLAYBOOKS: Playbook[] = [
  {
    id: 'get-paid',
    title: 'Get paid for a project',
    tagline: 'Quote → tax invoice → receipt',
    outcome: 'Three client-ready PDFs from one brief, with the tax already reconciled.',
    accent: 'sun',
    keywords: [
      'invoice', 'quote', 'proposal', 'client', 'freelance', 'bill', 'gst', 'vat',
      'receipt', 'payment', 'paid', 'project', 'agency', 'consult'
    ],
    fields: [
      {
        id: 'client',
        label: 'Client name',
        type: 'text',
        defaultValue: 'Apex Retail Pvt Ltd',
        required: true
      },
      {
        id: 'project',
        label: 'Project',
        type: 'text',
        defaultValue: 'Brand identity + storefront build',
        required: true
      },
      {
        id: 'items',
        label: 'Line items',
        type: 'textarea',
        help: 'One per line, as Item:Cost. These feed both the quote and the invoice.',
        defaultValue: 'Brand identity:12000\nStorefront build:18000\nLaunch support:4500',
        required: true
      },
      {
        id: 'sellerName',
        label: 'Your business name',
        type: 'text',
        defaultValue: 'Buzz Studio Design',
        required: true
      },
      {
        id: 'taxPercent',
        label: 'Tax rate',
        type: 'select',
        options: TAX_CHOICES,
        defaultValue: '18'
      },
      {
        id: 'paymentMethod',
        label: 'How you were paid',
        type: 'select',
        defaultValue: 'UPI / Wallet',
        options: [
          { label: 'UPI / Wallet', value: 'UPI / Wallet' },
          { label: 'Bank transfer', value: 'Bank Transfer' },
          { label: 'Credit / debit card', value: 'Credit Card' },
          { label: 'Cash', value: 'Cash' }
        ]
      }
    ],
    steps: [
      {
        slug: 'freelance-project-quote-proposal-pdf-builder',
        role: 'Quote',
        adds: 'An itemised estimate the client can approve before work starts.',
        inputs: brief => ({
          client: brief.client,
          project: brief.project,
          items: String(brief.items || '')
        })
      },
      {
        slug: 'gst-vat-invoice-generator',
        role: 'Tax invoice',
        adds: 'The same line items as a numbered GST invoice PDF with a tax split.',
        inputs: brief => ({
          sellerName: brief.sellerName,
          buyerName: brief.client,
          invoiceNumber: stamp('INV'),
          taxPercent: Number(brief.taxPercent || 0),
          items: parseQuoteItems(String(brief.items || ''))
            .map(item => `${item.label}, 1, ${item.cost}`)
            .join('\n')
        })
      },
      {
        slug: 'payment-receipt-generator-with-paid-stamp',
        role: 'Receipt',
        adds: 'A stamped proof of payment matching the invoice total.',
        inputs: brief => {
          const subtotal = itemsSubtotal(String(brief.items || ''));
          const tax = Number(brief.taxPercent || 0);
          return {
            receiptNo: stamp('REC'),
            receivedFrom: brief.client,
            amount: Number((subtotal * (1 + tax / 100)).toFixed(2)),
            paymentMethod: brief.paymentMethod,
            purpose: `${brief.project} — invoice ${stamp('INV')}`
          };
        }
      }
    ],
    derive: (brief, outputs) => {
      const subtotal = itemsSubtotal(String(brief.items || ''));
      const tax = Number(brief.taxPercent || 0);
      const taxAmount = subtotal * (tax / 100);
      const gross = subtotal + taxAmount;
      const quote = outputs['freelance-project-quote-proposal-pdf-builder'];
      const invoice = outputs['gst-vat-invoice-generator'];
      const lines: DerivedLine[] = [
        { label: 'Subtotal across all lines', value: money(subtotal) },
        { label: `Tax at ${tax}%`, value: money(taxAmount) },
        { label: 'Invoice total', value: money(gross) }
      ];
      if (quote && typeof quote.total === 'number' && Math.abs(quote.total - subtotal) > 0.01) {
        lines.push({
          label: 'Quote engine total',
          value: `${money(quote.total)} (differs from the invoice lines — check your input)`
        });
      }
      if (invoice && typeof invoice.grandTotal === 'number') {
        lines.push({ label: 'Invoice engine total', value: money(invoice.grandTotal) });
      }
      return lines;
    }
  },
  {
    id: 'price-it',
    title: 'Price a product to profit',
    tagline: 'Margin → discount → break-even',
    outcome: 'Know the margin, the sale price after tax, and how many units cover your costs.',
    accent: 'mint',
    keywords: [
      'price', 'pricing', 'margin', 'markup', 'profit', 'discount', 'sale',
      'break even', 'breakeven', 'units', 'shop', 'product', 'store', 'cogs'
    ],
    fields: [
      { id: 'cost', label: 'Cost per unit (COGS)', type: 'number', unit: '₹', defaultValue: 400, min: 0, required: true },
      { id: 'revenue', label: 'Selling price', type: 'number', unit: '₹', defaultValue: 999, min: 0, required: true },
      { id: 'discountPercent', label: 'Sale discount', type: 'number', unit: '%', defaultValue: 15, min: 0, max: 100 },
      { id: 'taxPercent', label: 'Tax added at checkout', type: 'number', unit: '%', defaultValue: 18, min: 0, max: 100 },
      { id: 'fixedCosts', label: 'Monthly fixed costs', type: 'number', unit: '₹', defaultValue: 45000, min: 0, required: true }
    ],
    steps: [
      {
        slug: 'profit-margin-markup-calculator',
        role: 'Margin',
        adds: 'Gross profit, margin % and the markup you are really charging.',
        inputs: brief => ({ cost: Number(brief.cost), revenue: Number(brief.revenue) })
      },
      {
        slug: 'discount-sale-price-calculator',
        role: 'Sale price',
        adds: 'What the customer pays after your discount and tax.',
        inputs: brief => ({
          originalPrice: Number(brief.revenue),
          discountPercent: Number(brief.discountPercent || 0),
          taxPercent: Number(brief.taxPercent || 0)
        })
      },
      {
        slug: 'break-even-point-unit-economics-calculator',
        role: 'Break-even',
        adds: 'Units and revenue needed each month to cover fixed costs.',
        inputs: brief => ({
          fixedCosts: Number(brief.fixedCosts),
          salePrice: Number(brief.revenue),
          variableCost: Number(brief.cost)
        })
      }
    ],
    derive: brief => {
      const price = Number(brief.revenue || 0);
      const cost = Number(brief.cost || 0);
      const discount = Number(brief.discountPercent || 0);
      const tax = Number(brief.taxPercent || 0);
      const salePrice = price * (1 - discount / 100);
      const customerPays = salePrice * (1 + tax / 100);
      const marginAtSale = salePrice > 0 ? ((salePrice - cost) / salePrice) * 100 : 0;
      return [
        { label: 'Customer pays at checkout', value: money(customerPays) },
        { label: 'Margin after the discount', value: `${marginAtSale.toFixed(1)}%` },
        {
          label: 'Profit per unit at sale price',
          value: money(salePrice - cost)
        }
      ];
    }
  },
  {
    id: 'night-out',
    title: 'Split a night out',
    tagline: 'Bill + tip → who-owes-who',
    outcome: 'A per-head figure everyone can pay, plus the exact settlement transfers.',
    accent: 'coral',
    keywords: [
      'split', 'bill', 'tip', 'dinner', 'restaurant', 'friends', 'group',
      'settle', 'owed', 'share', 'party', 'outing', 'trip', 'roommates'
    ],
    fields: [
      { id: 'billAmount', label: 'Bill subtotal', type: 'number', unit: '₹', defaultValue: 4800, min: 0, required: true },
      { id: 'tipPercent', label: 'Tip / service charge', type: 'number', unit: '%', defaultValue: 10, min: 0, max: 100 },
      { id: 'split', label: 'People splitting', type: 'number', unit: 'people', defaultValue: 4, min: 1, required: true },
      {
        id: 'groupExpenses',
        label: 'Who already paid what',
        type: 'textarea',
        help: 'One per line as Name:Amount, including the tip if one person covered it. This drives the settlement transfers.',
        defaultValue: 'Aisha:5280\nRohan:0\nSana:0\nDev:0',
        required: true
      }
    ],
    steps: [
      {
        slug: 'tip-bill-splitter-calculator',
        role: 'Per head',
        adds: 'Tip amount, grand total and the exact share per person.',
        inputs: brief => ({
          billAmount: Number(brief.billAmount),
          tipPercent: Number(brief.tipPercent || 0),
          split: Number(brief.split || 1)
        })
      },
      {
        slug: 'splitwise-style-group-expense-splitter',
        role: 'Settle up',
        adds: 'The minimum set of transfers that clears what was actually paid.',
        inputs: brief => ({ expenses: String(brief.groupExpenses || '') })
      }
    ],
    derive: brief => {
      const bill = Number(brief.billAmount || 0);
      const tip = Number(brief.tipPercent || 0);
      const people = Math.max(1, Number(brief.split || 1));
      const total = bill * (1 + tip / 100);
      return [
        { label: 'Grand total with tip', value: money(total) },
        { label: 'Each person pays', value: money(total / people) },
        { label: 'Tip collected', value: money(bill * (tip / 100)) }
      ];
    }
  },
  {
    id: 'offer-check',
    title: 'Check an offer before you sign',
    tagline: 'Salary breakdown → loan EMI',
    outcome: 'See the monthly salary, what the EMI really costs, and the load it puts on you.',
    accent: 'sky',
    keywords: [
      'salary', 'offer', 'ctc', 'hike', 'job', 'emi', 'loan', 'afford',
      'monthly', 'annual', 'income', 'car', 'home'
    ],
    fields: [
      { id: 'annualSalary', label: 'Annual salary / CTC', type: 'number', unit: '₹', defaultValue: 1200000, min: 0, required: true },
      { id: 'loanAmount', label: 'Loan you are considering', type: 'number', unit: '₹', defaultValue: 500000, min: 100, required: true },
      { id: 'loanRate', label: 'Interest rate', type: 'number', unit: '%', defaultValue: 9.5, min: 0.01, max: 100, step: 0.1, required: true },
      { id: 'loanYears', label: 'Term', type: 'number', unit: 'years', defaultValue: 5, min: 1, max: 30, required: true }
    ],
    steps: [
      {
        slug: 'salary-converter',
        role: 'Salary',
        adds: 'The same pay expressed hourly, weekly, monthly and yearly.',
        inputs: brief => ({
          amount: Number(brief.annualSalary),
          period: 'annual',
          hoursPerWeek: 40
        })
      },
      {
        slug: 'loan-payment-calculator',
        role: 'Loan',
        adds: 'Monthly EMI, total interest and the full payoff amount.',
        inputs: brief => ({
          principal: Number(brief.loanAmount),
          rate: Number(brief.loanRate),
          years: Number(brief.loanYears)
        })
      }
    ],
    derive: (brief, outputs) => {
      const annual = Number(brief.annualSalary || 0);
      const monthlyGross = annual / 12;
      const loan = outputs['loan-payment-calculator'];
      const emi = loan && typeof loan.monthlyPayment === 'number' ? loan.monthlyPayment : 0;
      const share = monthlyGross > 0 ? (emi / monthlyGross) * 100 : 0;
      return [
        { label: 'Monthly gross salary', value: money(monthlyGross) },
        { label: 'Monthly EMI', value: money(emi) },
        {
          label: 'EMI as a share of gross pay',
          value: `${share.toFixed(1)}% ${share > 40 ? '— tight' : share > 25 ? '— workable' : '— comfortable'}`
        }
      ];
    }
  }
];

/** Cheap keyword scoring — deterministic, explainable, no guessing at run time. */
export function matchPlaybook(query: string): Playbook | null {
  const q = query.toLowerCase().trim();
  if (!q) return null;
  let best: { playbook: Playbook; score: number } | null = null;
  for (const playbook of PLAYBOOKS) {
    let score = 0;
    for (const keyword of playbook.keywords) {
      if (q.includes(keyword)) score += keyword.split(' ').length * 2;
    }
    if (q.includes(playbook.title.toLowerCase())) score += 6;
    if (score > 0 && (!best || score > best.score)) best = { playbook, score };
  }
  return best?.playbook ?? null;
}

export function defaultBrief(playbook: Playbook, currency: string): Brief {
  const brief: Brief = { currency };
  for (const field of playbook.fields) {
    if (field.defaultValue !== undefined) {
      brief[field.id] = field.defaultValue;
    } else if (field.type === 'number') {
      brief[field.id] = 0;
    } else if (field.type === 'select' && field.options?.length) {
      brief[field.id] = field.options[0].value;
    } else {
      brief[field.id] = '';
    }
  }
  return brief;
}
