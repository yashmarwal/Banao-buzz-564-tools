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
  const currency = params.currency || 'INR';
  const symbols: Record<string, string> = {
    USD: '$',
    EUR: '€',
    GBP: '£',
    INR: '₹',
    CAD: 'CA$',
    AED: 'AED',
    SGD: 'S$',
    AUD: 'A$',
    JPY: '¥'
  };
  const currencySymbol = symbols[currency] || '₹';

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

export interface CountdownTimerData {
  durationMinutes: number;
  durationSeconds: number;
  formattedTarget: string;
  alarmSound: 'chime' | 'beep' | 'marimba' | 'pulse';
  autoLoop: boolean;
  status: 'Ready';
  presets: { label: string; minutes: number; desc: string }[];
}

export function generateCountdownTimer(
  minutes = 5,
  alarmSound = 'chime',
  autoLoop = false
): CountdownTimerData {
  const m = Math.max(0.1, Number(minutes) || 5);
  const totalSeconds = Math.round(m * 60);
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  const formatted = `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;

  const validSound = ['chime', 'beep', 'marimba', 'pulse'].includes(alarmSound)
    ? (alarmSound as 'chime' | 'beep' | 'marimba' | 'pulse')
    : 'chime';

  return {
    durationMinutes: m,
    durationSeconds: totalSeconds,
    formattedTarget: formatted,
    alarmSound: validSound,
    autoLoop: Boolean(autoLoop),
    status: 'Ready',
    presets: [
      { label: '1m', minutes: 1, desc: 'Quick Check' },
      { label: '3m', minutes: 3, desc: 'Tea / Boiling' },
      { label: '5m', minutes: 5, desc: 'Quick Break' },
      { label: '10m', minutes: 10, desc: 'Standup' },
      { label: '15m', minutes: 15, desc: 'Break' },
      { label: '25m', minutes: 25, desc: 'Pomodoro' },
      { label: '30m', minutes: 30, desc: 'Meeting' },
      { label: '45m', minutes: 45, desc: 'Deep Work' },
      { label: '60m', minutes: 60, desc: '1 Hour' }
    ]
  };
}
