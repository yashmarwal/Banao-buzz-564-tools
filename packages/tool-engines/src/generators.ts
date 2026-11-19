export interface InvoiceItem {
  description: string;
  quantity: number;
  rate: number;
  taxPercent: number;
}

export interface InvoiceData {
  invoiceNumber: string;
  date: string;
  dueDate: string;
  currency: string;
  currencySymbol: string;
  seller: {
    name: string;
    email: string;
    address: string;
    taxId?: string;
  };
  buyer: {
    name: string;
    email: string;
    address: string;
    taxId?: string;
  };
  items: {
    description: string;
    quantity: number;
    rate: number;
    amount: number;
    taxPercent: number;
    taxAmount: number;
    total: number;
  }[];
  subtotal: number;
  totalTax: number;
  grandTotal: number;
  total?: number;
}

export function generateInvoice(params: {
  invoiceNumber?: string;
  date?: string;
  currency?: string;
  sellerName?: string;
  sellerEmail?: string;
  sellerAddress?: string;
  sellerTaxId?: string;
  seller?: any;
  buyerName?: string;
  buyerEmail?: string;
  buyerAddress?: string;
  buyerTaxId?: string;
  buyer?: any;
  items?: any[];
}): InvoiceData {
  const currency = params.currency || 'USD';
  const symbols: Record<string, string> = {
    USD: '$',
    EUR: '€',
    GBP: '£',
    INR: '₹',
    CAD: 'CA$',
    AUD: 'A$',
    JPY: '¥'
  };
  const currencySymbol = symbols[currency] || '$';

  const defaultItems: InvoiceItem[] = [
    { description: 'Enterprise Software Architecture Consulting', quantity: 40, rate: 125, taxPercent: 18 },
    { description: 'Cloud Infrastructure & Security Audit', quantity: 1, rate: 2500, taxPercent: 18 }
  ];

  const rawItems = (params.items && params.items.length > 0) ? params.items : defaultItems;

  let subtotal = 0;
  let totalTax = 0;

  const processedItems = rawItems.map(item => {
    const qty = Number(item.quantity) || 1;
    const rate = Number(item.rate ?? item.unitPrice ?? item.price ?? 0);
    const taxRate = Number(item.taxPercent ?? item.tax ?? 0);
    const amount = qty * rate;
    const taxAmount = (amount * taxRate) / 100;
    const total = amount + taxAmount;

    subtotal += amount;
    totalTax += taxAmount;

    return {
      description: item.description || 'Service/Product Item',
      quantity: qty,
      rate,
      amount: Math.round(amount * 100) / 100,
      taxPercent: taxRate,
      taxAmount: Math.round(taxAmount * 100) / 100,
      total: Math.round(total * 100) / 100
    };
  });

  const grandTotal = Math.round((subtotal + totalTax) * 100) / 100;
  const now = new Date();
  const dateStr = params.date || now.toISOString().split('T')[0];
  const due = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

  const sellerObj = typeof params.seller === 'object' && params.seller !== null ? params.seller : {};
  const buyerObj = typeof params.buyer === 'object' && params.buyer !== null ? params.buyer : {};

  return {
    invoiceNumber: params.invoiceNumber || `INV-${now.getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
    date: dateStr,
    dueDate: due,
    currency,
    currencySymbol,
    seller: {
      name: params.sellerName || sellerObj.name || 'Acme Global Technologies Inc.',
      email: params.sellerEmail || sellerObj.email || 'billing@acmeglobal.com',
      address: params.sellerAddress || sellerObj.address || '100 Enterprise Way, Suite 400, San Francisco, CA 94107',
      taxId: params.sellerTaxId || sellerObj.taxId || 'US-EIN-98-7654321'
    },
    buyer: {
      name: params.buyerName || buyerObj.name || 'Apex Strategic Solutions LLC',
      email: params.buyerEmail || buyerObj.email || 'accounts@apexsolutions.io',
      address: params.buyerAddress || buyerObj.address || '742 Market Street, Floor 12, San Francisco, CA 94103',
      taxId: params.buyerTaxId || buyerObj.taxId || 'VAT-US-12345678'
    },
    items: processedItems,
    subtotal: Math.round(subtotal * 100) / 100,
    totalTax: Math.round(totalTax * 100) / 100,
    grandTotal,
    total: grandTotal
  };
}

export function generatePomodoroCycle(workMinutes = 25, breakMinutes = 5, cycles = 4) {
  const totalWorkMinutes = workMinutes * cycles;
  const totalBreakMinutes = breakMinutes * (cycles - 1) + 15; // with long break
  return {
    workDurationSeconds: workMinutes * 60,
    breakDurationSeconds: breakMinutes * 60,
    longBreakDurationSeconds: 15 * 60,
    cycles,
    totalEstimatedTimeMinutes: totalWorkMinutes + totalBreakMinutes,
    status: 'Ready'
  };
}
