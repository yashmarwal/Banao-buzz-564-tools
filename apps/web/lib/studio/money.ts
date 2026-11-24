/** Currencies offered by both the Studio brief and the group room. */
export const CURRENCY_CHOICES = [
  { label: '₹ Indian Rupee', value: 'INR' },
  { label: '$ US Dollar', value: 'USD' },
  { label: '€ Euro', value: 'EUR' },
  { label: '£ British Pound', value: 'GBP' },
  { label: 'AED Dirham', value: 'AED' },
  { label: 'SGD Dollar', value: 'SGD' }
];

/** One currency formatter for the whole studio. */
export function money(amount: number, currency = 'INR', fractionDigits = 2): string {
  const value = Number.isFinite(amount) ? amount : 0;
  try {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency,
      maximumFractionDigits: fractionDigits
    }).format(value);
  } catch {
    return `${currency} ${value.toFixed(fractionDigits)}`;
  }
}
