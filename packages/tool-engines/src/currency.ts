/**
 * Currency support for every money-producing tool.
 * Default is INR (rupee) — the app is India-first — and every tool accepts a
 * `currency` value so users can switch from the header picker.
 */

export interface CurrencyOption {
  code: string;
  symbol: string;
  locale: string;
  label: string;
}

export const CURRENCIES: CurrencyOption[] = [
  { code: 'INR', symbol: '₹', locale: 'en-IN', label: 'INR (₹) — Indian Rupee' },
  { code: 'USD', symbol: '$', locale: 'en-US', label: 'USD ($) — US Dollar' },
  { code: 'EUR', symbol: '€', locale: 'de-DE', label: 'EUR (€) — Euro' },
  { code: 'GBP', symbol: '£', locale: 'en-GB', label: 'GBP (£) — British Pound' },
  { code: 'AED', symbol: 'AED', locale: 'en-AE', label: 'AED (د.إ) — UAE Dirham' },
  { code: 'CAD', symbol: 'CA$', locale: 'en-CA', label: 'CAD (CA$) — Canadian Dollar' },
  { code: 'AUD', symbol: 'A$', locale: 'en-AU', label: 'AUD (A$) — Australian Dollar' },
  { code: 'SGD', symbol: 'S$', locale: 'en-SG', label: 'SGD (S$) — Singapore Dollar' },
  { code: 'JPY', symbol: '¥', locale: 'ja-JP', label: 'JPY (¥) — Japanese Yen' }
];

export const DEFAULT_CURRENCY = 'INR';

/**
 * Tools whose output is money. The currency picker only appears on these pages,
 * never globally. Keep this list in sync with the engine sweep.
 */
export const MONEY_TOOL_SLUGS: readonly string[] = [
  'freelance-hourly-rate-calculator',
  'break-even-point-unit-economics-calculator',
  'saas-pricing-tier-churn-ltv-simulator',
  'gst-vat-inclusive-exclusive-bulk-calculator',
  'emergency-fund-runway-calculator',
  'splitwise-style-group-expense-splitter',
  'unit-price-grocery-value-comparator',
  'mortgage-amortization-calculator',
  'loan-payment-calculator',
  'roi-calculator',
  'discount-sale-price-calculator',
  'tip-bill-splitter-calculator',
  'commission-calculator',
  'sales-tax-reverse-tax-calculator',
  'investment-compound-growth-calculator',
  'retirement-savings-projector',
  'salary-converter',
  'paycheck-tax-deduction-estimator',
  'profit-margin-markup-calculator',
  'freelance-project-quote-proposal-pdf-builder',
  'purchase-order-proforma-invoice-generator',
  'billable-time-tracker-timesheet-csv-pdf-exporter',
  'subscription-recurring-cost-auditor',
  'cash-drawer-currency-denomination-counter',
  '3d-print-filament-cost-weight-estimator',
  'woodworking-board-foot-48-plywood-cut-list-optimizer',
  'fuel-economy-road-trip-cost-splitter',
  'gst-vat-invoice-generator',
  'payment-receipt-generator-with-paid-stamp',
  'pay-stub-generator'
];

const MONEY_TOOL_SET = new Set(MONEY_TOOL_SLUGS);

/** True when this tool prints money, so it should offer the currency picker. */
export function toolUsesCurrency(slug?: string): boolean {
  return MONEY_TOOL_SET.has(String(slug || '').trim().toLowerCase());
}

export const CURRENCY_OPTIONS = CURRENCIES.map((c) => ({ label: c.label, value: c.code }));

export function normalizeCurrency(code?: unknown): string {
  const upper = String(code ?? '').trim().toUpperCase();
  return CURRENCIES.some((c) => c.code === upper) ? upper : DEFAULT_CURRENCY;
}

export function currencyMeta(code?: unknown): CurrencyOption {
  const normalized = normalizeCurrency(code);
  return CURRENCIES.find((c) => c.code === normalized) ?? CURRENCIES[0];
}

export function currencySymbol(code?: unknown): string {
  return currencyMeta(code).symbol;
}

/**
 * PDF standard fonts are WinAnsi-only, so non-Latin symbols (₹, د.إ) cannot be
 * embedded. Use the ISO code there instead of corrupting the document.
 */
export function pdfCurrencyLabel(code?: unknown): string {
  const meta = currencyMeta(code);
  return /^[\x20-\x7E]+$/.test(meta.symbol) ? meta.symbol : `${meta.code} `;
}

export interface MoneyFormatOptions {
  minimumFractionDigits?: number;
  maximumFractionDigits?: number;
}

/**
 * Format an amount in the chosen currency using the right locale grouping
 * (₹12,34,567 for INR, $1,234,567 for USD).
 */
export function formatMoney(
  amount: number,
  currency?: unknown,
  options: MoneyFormatOptions = {}
): string {
  const meta = currencyMeta(currency);
  const safe = Number.isFinite(amount) ? amount : 0;
  const decimals =
    options.maximumFractionDigits ?? (meta.code === 'JPY' ? 0 : 2);

  try {
    return new Intl.NumberFormat(meta.locale, {
      style: 'currency',
      currency: meta.code,
      minimumFractionDigits: options.minimumFractionDigits ?? 0,
      maximumFractionDigits: decimals
    }).format(safe);
  } catch {
    return `${meta.symbol}${safe.toLocaleString('en-US', {
      maximumFractionDigits: decimals
    })}`;
  }
}
