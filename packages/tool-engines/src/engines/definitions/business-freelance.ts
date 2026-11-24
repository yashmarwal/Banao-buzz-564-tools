/**
 * Business, Finance, Freelance & Productivity Tools (100% Client-Side Pure TypeScript)
 */

import { defineTool, ToolUserError } from '../../core/define-tool';
import { formatMoney, currencySymbol } from '../../currency';

const money = (amount: number, currency?: string, min = 0, max = 2) =>
  formatMoney(amount, currency, { minimumFractionDigits: min, maximumFractionDigits: max });

// 1. Freelance Hourly Rate Calculator
export const freelanceHourlyRateTool = defineTool({
  id: 'freelance-hourly-rate-calculator',
  slug: 'freelance-hourly-rate-calculator',
  title: 'Freelance Hourly Rate Calculator',
  summary: 'Calculate the minimum billable hourly rate needed to meet target annual personal income after self-employment taxes, business overhead, and unbillable admin hours.',
  category: 'Business & Freelance',
  categoryId: 'business-finance-freelance-productivity',
  status: 'ready',
  inputs: [
    { id: 'targetNetIncome', label: 'Desired Take-Home Annual Salary', type: 'number', defaultValue: 85000, min: 10000, unit: '₹', required: true },
    { id: 'taxRatePercent', label: 'Estimated Taxes (Income + Self-Employment %)', type: 'number', defaultValue: 28, min: 0, max: 60, unit: '%' },
    { id: 'annualOverhead', label: 'Annual Business Expenses (Software, Gear, Legal)', type: 'number', defaultValue: 7500, min: 0, unit: '₹' },
    { id: 'vacationWeeks', label: 'Vacation / Sick / Holiday Weeks per Year', type: 'number', defaultValue: 4, min: 0, max: 20, unit: 'wks' },
    { id: 'billableHoursPerWeek', label: 'Billable Client Hours per Week', type: 'number', defaultValue: 25, min: 5, max: 60, unit: 'hrs' }
  ],
  examples: [
    { label: '$85k salary, 28% tax, 25 billable hrs/wk', values: { targetNetIncome: 85000, taxRatePercent: 28, annualOverhead: 7500, vacationWeeks: 4, billableHoursPerWeek: 25 } }
  ],
  run(inputs) {
    const net = Number(inputs.targetNetIncome ?? 85000);
    const taxP = Number(inputs.taxRatePercent ?? 28) / 100;
    const overhead = Number(inputs.annualOverhead ?? 7500);
    const vacWeeks = Number(inputs.vacationWeeks ?? 4);
    const billableHrsWk = Number(inputs.billableHoursPerWeek ?? 25);

    // Required gross income to achieve net after tax
    const grossNeeded = (net / (1 - taxP)) + overhead;
    const workingWeeks = 52 - vacWeeks;
    const annualBillableHours = workingWeeks * billableHrsWk;

    if (annualBillableHours <= 0) {
      throw new ToolUserError('Invalid Weeks', 'Working weeks must be greater than zero.', 'Reduce vacation weeks.');
    }

    const hourlyRate = grossNeeded / annualBillableHours;
    const dayRate = hourlyRate * 8;

    return {
      hourlyRate: Math.ceil(hourlyRate),
      dayRate: Math.ceil(dayRate),
      grossNeeded: Math.round(grossNeeded),
      annualBillableHours,
      workingWeeks
    };
  },
  present(output) {
    return {
      headline: `${money(output.hourlyRate, output.currency, 0, 0)} / hour (${money(output.dayRate, output.currency, 0, 0)} / day)`,
      subheadline: `Gross Revenue Needed: ${money(output.grossNeeded, output.currency, 0, 0)} across ${output.annualBillableHours} billable hours/year`,
      badge: `${money(output.hourlyRate, output.currency, 0, 0)}/hr`,
      details: [
        { label: 'Minimum Hourly Rate', value: `${money(output.hourlyRate, output.currency, 0, 0)} / hr` },
        { label: 'Standard Day Rate (8 hrs)', value: `${money(output.dayRate, output.currency, 0, 0)} / day` },
        { label: 'Required Annual Gross', value: money(output.grossNeeded, output.currency, 0, 0) },
        { label: 'Annual Billable Hours', value: `${output.annualBillableHours} hours (${output.workingWeeks} working weeks)` }
      ],
      copyText: `Freelance Rate: ${money(output.hourlyRate, output.currency, 0, 0)}/hr (${money(output.dayRate, output.currency, 0, 0)}/day) to hit income goal`
    };
  }
});

// 2. Break-Even Point & Unit Economics Calculator
export const breakEvenPointTool = defineTool({
  id: 'break-even-point-unit-economics-calculator',
  slug: 'break-even-point-unit-economics-calculator',
  title: 'Break-Even Point & Unit Economics Calculator',
  summary: 'Calculate sales volume (units) and revenue required to cover fixed overhead costs based on contribution margin.',
  category: 'Business & Freelance',
  categoryId: 'business-finance-freelance-productivity',
  status: 'ready',
  inputs: [
    { id: 'fixedCosts', label: 'Monthly Fixed Costs (Rent, Salaries, Software)', type: 'number', defaultValue: 12000, min: 0, unit: '₹', required: true },
    { id: 'salePrice', label: 'Sale Price per Unit', type: 'number', defaultValue: 150, min: 1, unit: '₹', required: true },
    { id: 'variableCost', label: 'Variable Cost per Unit (COGS, Hosting, Shipping)', type: 'number', defaultValue: 30, min: 0, unit: '₹', required: true }
  ],
  examples: [
    { label: '$12k monthly fixed costs, $150 price, $30 COGS', values: { fixedCosts: 12000, salePrice: 150, variableCost: 30 } }
  ],
  run(inputs) {
    const fixed = Number(inputs.fixedCosts ?? 12000);
    const price = Number(inputs.salePrice ?? 150);
    const variable = Number(inputs.variableCost ?? 30);

    const contributionMargin = price - variable;
    if (contributionMargin <= 0) {
      throw new ToolUserError('Zero/Negative Margin', 'Sale price must exceed variable costs per unit.', 'Increase sale price.');
    }

    const breakEvenUnits = Math.ceil(fixed / contributionMargin);
    const breakEvenRevenue = breakEvenUnits * price;
    const marginRatio = (contributionMargin / price) * 100;

    return {
      breakEvenUnits,
      breakEvenRevenue,
      contributionMargin: Number(contributionMargin.toFixed(2)),
      marginRatio: Number(marginRatio.toFixed(1))
    };
  },
  present(output) {
    return {
      headline: `${output.breakEvenUnits} Units (${money(output.breakEvenRevenue, output.currency, 0, 0)} Revenue)`,
      subheadline: `Contribution Margin: ${money(output.contributionMargin, output.currency, 2, 2)}/unit (${output.marginRatio}% margin)`,
      badge: `${output.breakEvenUnits} Units`,
      details: [
        { label: 'Break-Even Volume', value: `${output.breakEvenUnits} units / month` },
        { label: 'Break-Even Revenue', value: `${money(output.breakEvenRevenue, output.currency, 0, 0)} / month` },
        { label: 'Unit Contribution Margin', value: money(output.contributionMargin, output.currency, 2, 2) },
        { label: 'Contribution Margin Ratio', value: `${output.marginRatio}%` }
      ],
      copyText: `Break-even: ${output.breakEvenUnits} units (${money(output.breakEvenRevenue, output.currency, 0, 0)} revenue)`
    };
  }
});

// 3. SaaS Pricing Tier & Churn/LTV Simulator
export const saasMetricsSimulatorTool = defineTool({
  id: 'saas-pricing-tier-churn-ltv-simulator',
  slug: 'saas-pricing-tier-churn-ltv-simulator',
  title: 'SaaS Metrics & Customer Lifetime Value (LTV) Simulator',
  summary: 'Calculate Customer Lifetime Value (LTV = ARPU / Churn), LTV:CAC ratio, and customer lifetime in months.',
  category: 'Business & Freelance',
  categoryId: 'business-finance-freelance-productivity',
  status: 'ready',
  inputs: [
    { id: 'arpu', label: 'Average Monthly Revenue per User (ARPU)', type: 'number', defaultValue: 49, min: 1, unit: '₹', required: true },
    { id: 'churnRate', label: 'Monthly Customer Churn Rate (%)', type: 'number', defaultValue: 3.5, min: 0.1, max: 50, unit: '%', required: true },
    { id: 'cac', label: 'Customer Acquisition Cost (CAC)', type: 'number', defaultValue: 250, min: 1, unit: '₹' }
  ],
  examples: [
    { label: '$49/mo plan with 3.5% churn, $250 CAC', values: { arpu: 49, churnRate: 3.5, cac: 250 } }
  ],
  run(inputs) {
    const arpu = Number(inputs.arpu ?? 49);
    const churn = Number(inputs.churnRate ?? 3.5) / 100;
    const cac = Number(inputs.cac ?? 250);

    const lifetimeMonths = 1 / churn;
    const ltv = arpu / churn;
    const ltvCacRatio = ltv / cac;
    const paybackMonths = cac / arpu;

    return {
      ltv: Math.round(ltv),
      lifetimeMonths: Number(lifetimeMonths.toFixed(1)),
      ltvCacRatio: Number(ltvCacRatio.toFixed(2)),
      paybackMonths: Number(paybackMonths.toFixed(1)),
      arpu
    };
  },
  present(output) {
    return {
      headline: `LTV: ${money(output.ltv, output.currency, 0, 0)} (LTV:CAC = ${output.ltvCacRatio}x)`,
      subheadline: `Average Customer Lifetime: ${output.lifetimeMonths} months • CAC Payback: ${output.paybackMonths} months`,
      badge: `${output.ltvCacRatio}x LTV:CAC`,
      details: [
        { label: 'Customer Lifetime Value (LTV)', value: money(output.ltv, output.currency, 0, 0) },
        { label: 'LTV to CAC Ratio', value: `${output.ltvCacRatio}x (Healthy is > 3x)` },
        { label: 'Average Retention Lifetime', value: `${output.lifetimeMonths} months` },
        { label: 'CAC Payback Period', value: `${output.paybackMonths} months` }
      ],
      copyText: `LTV: ${money(output.ltv, output.currency, 0, 0)}, LTV:CAC: ${output.ltvCacRatio}x, Lifetime: ${output.lifetimeMonths} mo`
    };
  }
});

// 4. GST / VAT Inclusive & Exclusive Bulk Calculator
export const gstVatBulkCalculatorTool = defineTool({
  id: 'gst-vat-inclusive-exclusive-bulk-calculator',
  slug: 'gst-vat-inclusive-exclusive-bulk-calculator',
  title: 'GST / VAT Inclusive & Exclusive Calculator',
  summary: 'Add or reverse tax (GST/VAT) with Indian CGST + SGST (intra-state) or IGST (inter-state) split and rounding rules.',
  category: 'Business & Freelance',
  categoryId: 'business-finance-freelance-productivity',
  status: 'ready',
  inputs: [
    {
      id: 'mode',
      label: 'Calculation Direction',
      type: 'select',
      defaultValue: 'add_tax',
      options: [
        { label: 'Add Tax (Net Amount → Gross Amount)', value: 'add_tax' },
        { label: 'Remove Tax (Gross Amount → Net Base Amount)', value: 'remove_tax' }
      ]
    },
    { id: 'amount', label: 'Input Amount', type: 'number', defaultValue: 10000, min: 0, unit: '₹', required: true },
    {
      id: 'taxRate',
      label: 'GST / VAT Rate (%)',
      type: 'select',
      defaultValue: '18',
      options: [
        { label: '5% (Essential Goods)', value: '5' },
        { label: '12% (Standard Low)', value: '12' },
        { label: '18% (Standard Services / IT)', value: '18' },
        { label: '28% (Luxury / Capital)', value: '28' }
      ]
    },
    { id: 'isInterState', label: 'Inter-State Transaction (IGST instead of CGST/SGST)', type: 'boolean', defaultValue: false }
  ],
  examples: [
    { label: '₹10,000 IT service with 18% GST (CGST/SGST split)', values: { mode: 'add_tax', amount: 10000, taxRate: '18', isInterState: false } }
  ],
  run(inputs) {
    const mode = String(inputs.mode || 'add_tax');
    const amt = Number(inputs.amount ?? 10000);
    const rate = Number(inputs.taxRate ?? 18);
    const isInter = Boolean(inputs.isInterState);

    let net = 0;
    let tax = 0;
    let gross = 0;

    if (mode === 'add_tax') {
      net = amt;
      tax = (net * rate) / 100;
      gross = net + tax;
    } else {
      gross = amt;
      net = gross / (1 + rate / 100);
      tax = gross - net;
    }

    let cgst = 0, sgst = 0, igst = 0;
    if (isInter) {
      igst = tax;
    } else {
      cgst = tax / 2;
      sgst = tax / 2;
    }

    return {
      net: Number(net.toFixed(2)),
      tax: Number(tax.toFixed(2)),
      gross: Number(gross.toFixed(2)),
      rate,
      cgst: Number(cgst.toFixed(2)),
      sgst: Number(sgst.toFixed(2)),
      igst: Number(igst.toFixed(2)),
      isInter
    };
  },
  present(output) {
    const taxDetail = output.isInter
      ? `IGST (${output.rate}%): ${money(output.igst, output.currency)}`
      : `CGST (${output.rate/2}%): ${money(output.cgst, output.currency)} + SGST (${output.rate/2}%): ${money(output.sgst, output.currency)}`;

    return {
      headline: `Total Gross: ${money(output.gross, output.currency)}`,
      subheadline: `Net Base: ${money(output.net, output.currency)} • Tax: ${money(output.tax, output.currency)} (${output.rate}%)`,
      badge: `${output.rate}% GST`,
      details: [
        { label: 'Net Amount', value: money(output.net, output.currency) },
        { label: 'Total Tax', value: money(output.tax, output.currency) },
        { label: 'Gross Invoice Total', value: money(output.gross, output.currency) },
        { label: 'Tax Breakdown', value: taxDetail }
      ],
      copyText: `Gross: ${money(output.gross, output.currency)}, Net: ${money(output.net, output.currency)}, Tax (${output.rate}%): ${money(output.tax, output.currency)} (${taxDetail})`
    };
  }
});

// 5. Emergency Fund & Runway Calculator
export const emergencyFundRunwayTool = defineTool({
  id: 'emergency-fund-runway-calculator',
  slug: 'emergency-fund-runway-calculator',
  title: 'Emergency Fund & Runway Calculator',
  summary: 'Calculate personal or startup runway in months based on cash balance, monthly burn rate, and baseline essentials.',
  category: 'Business & Freelance',
  categoryId: 'business-finance-freelance-productivity',
  status: 'ready',
  inputs: [
    { id: 'cashSavings', label: 'Current Liquid Cash Savings / Bank Balance', type: 'number', defaultValue: 30000, min: 0, unit: '₹', required: true },
    { id: 'monthlyExpenses', label: 'Monthly Essential Expenses / Burn Rate', type: 'number', defaultValue: 4500, min: 100, unit: '₹', required: true },
    { id: 'monthlyIncome', label: 'Monthly Side / Passive Income (if any)', type: 'number', defaultValue: 500, min: 0, unit: '₹' }
  ],
  examples: [
    { label: '$30,000 cash with $4,500 expenses', values: { cashSavings: 30000, monthlyExpenses: 4500, monthlyIncome: 500 } }
  ],
  run(inputs) {
    const cash = Number(inputs.cashSavings ?? 30000);
    const expenses = Number(inputs.monthlyExpenses ?? 4500);
    const income = Number(inputs.monthlyIncome ?? 0);

    const netBurn = Math.max(0, expenses - income);
    const runwayMonths = netBurn > 0 ? (cash / netBurn) : 999;

    return {
      runwayMonths: Number(runwayMonths.toFixed(1)),
      netBurn,
      cash
    };
  },
  present(output) {
    return {
      headline: `${output.runwayMonths} Months of Financial Runway`,
      subheadline: `At a net monthly burn rate of ${money(output.netBurn, output.currency, 0, 0)}/month`,
      badge: `${output.runwayMonths} mo`,
      details: [
        { label: 'Total Liquid Savings', value: money(output.cash, output.currency, 0, 0) },
        { label: 'Net Monthly Burn Rate', value: `${money(output.netBurn, output.currency, 0, 0)} / month` },
        { label: 'Runway Duration', value: `${output.runwayMonths} months` }
      ],
      copyText: `Runway: ${output.runwayMonths} months (Cash: ${money(output.cash, output.currency, 0, 0)}, Burn: ${money(output.netBurn, output.currency, 0, 0)}/mo)`
    };
  }
});

// 6. Splitwise-Style Group Expense Splitter
export const groupExpenseSplitterTool = defineTool({
  id: 'splitwise-style-group-expense-splitter',
  slug: 'splitwise-style-group-expense-splitter',
  title: 'Group Expense & Bill Splitter',
  summary: 'Settle shared trip and roommate expenses by calculating minimum debt transfers between people.',
  category: 'Business & Freelance',
  categoryId: 'business-finance-freelance-productivity',
  status: 'ready',
  inputs: [
    {
      id: 'expenses',
      label: 'Expenses (Person:Amount per line)',
      type: 'textarea',
      defaultValue: 'Alice:120\nBob:60\nCharlie:0\nDavid:20',
      required: true
    }
  ],
  examples: [
    { label: 'Dinner split with 4 friends', values: { expenses: 'Alice:100\nBob:0\nCharlie:0' } }
  ],
  run(inputs) {
    const raw = String(inputs.expenses || '').trim();
    const lines = raw.split(/\r?\n/).filter(Boolean);

    const paid: Record<string, number> = {};
    let total = 0;

    for (const l of lines) {
      const parts = l.split(':');
      if (parts.length >= 2) {
        const name = parts[0].trim();
        const amt = Number(parts[1].trim());
        if (!isNaN(amt)) {
          paid[name] = (paid[name] || 0) + amt;
          total += amt;
        }
      }
    }

    const people = Object.keys(paid);
    if (people.length < 2) {
      throw new ToolUserError('Too Few People', 'Enter expenses for at least 2 people (Name:Amount).', 'Format: Alice:50');
    }

    const perPerson = total / people.length;
    const balances: Record<string, number> = {};
    for (const p of people) {
      balances[p] = paid[p] - perPerson;
    }

    // Transfers
    const debtors = people.filter(p => balances[p] < -0.01).map(p => ({ name: p, amt: -balances[p] }));
    const creditors = people.filter(p => balances[p] > 0.01).map(p => ({ name: p, amt: balances[p] }));

    const settlements: string[] = [];
    const symbol = currencySymbol(inputs.currency);
    let i = 0, j = 0;
    while (i < debtors.length && j < creditors.length) {
      const settleAmt = Math.min(debtors[i].amt, creditors[j].amt);
      settlements.push(`${debtors[i].name} pays ${creditors[j].name} ${symbol}${settleAmt.toFixed(2)}`);
      debtors[i].amt -= settleAmt;
      creditors[j].amt -= settleAmt;
      if (debtors[i].amt < 0.01) i++;
      if (creditors[j].amt < 0.01) j++;
    }

    return {
      total: Number(total.toFixed(2)),
      perPerson: Number(perPerson.toFixed(2)),
      settlementsText: settlements.join('\n') || 'All accounts are balanced!'
    };
  },
  present(output) {
    return {
      headline: `Total Spent: ${money(output.total, output.currency, 2, 2)} (${money(output.perPerson, output.currency, 2, 2)} / person)`,
      subheadline: output.settlementsText.replace(/\n/g, ' • '),
      badge: `${money(output.perPerson, output.currency, 2, 2)}/person`,
      details: [
        { label: 'Total Group Cost', value: money(output.total, output.currency, 2, 2) },
        { label: 'Fair Share per Person', value: money(output.perPerson, output.currency, 2, 2) },
        { label: 'Settlement Actions', value: output.settlementsText.replace(/\n/g, '; ') }
      ],
      copyText: output.settlementsText
    };
  }
});

// 7. Unit Price / Grocery Value Comparator
export const unitPriceComparatorTool = defineTool({
  id: 'unit-price-grocery-value-comparator',
  slug: 'unit-price-grocery-value-comparator',
  title: 'Unit Price & Value Comparator',
  summary: 'Compare two package sizes to find the true cheaper deal per ounce, gram, or piece.',
  category: 'Business & Freelance',
  categoryId: 'business-finance-freelance-productivity',
  status: 'ready',
  inputs: [
    { id: 'priceA', label: 'Item A Price', type: 'number', defaultValue: 4.99, unit: '₹', required: true },
    { id: 'sizeA', label: 'Item A Size / Quantity', type: 'number', defaultValue: 16, unit: 'oz', required: true },
    { id: 'priceB', label: 'Item B Price', type: 'number', defaultValue: 8.49, unit: '₹', required: true },
    { id: 'sizeB', label: 'Item B Size / Quantity', type: 'number', defaultValue: 32, unit: 'oz', required: true }
  ],
  examples: [
    { label: 'Compare 16oz ($4.99) vs 32oz ($8.49)', values: { priceA: 4.99, sizeA: 16, priceB: 8.49, sizeB: 32 } }
  ],
  run(inputs) {
    const pA = Number(inputs.priceA ?? 4.99);
    const sA = Number(inputs.sizeA ?? 16);
    const pB = Number(inputs.priceB ?? 8.49);
    const sB = Number(inputs.sizeB ?? 32);

    const unitA = pA / sA;
    const unitB = pB / sB;

    const diffPercent = Math.abs(((unitA - unitB) / Math.max(unitA, unitB)) * 100);
    const better = unitA < unitB ? 'Item A' : 'Item B';

    return {
      unitA: Number(unitA.toFixed(4)),
      unitB: Number(unitB.toFixed(4)),
      better,
      diffPercent: Number(diffPercent.toFixed(1))
    };
  },
  present(output) {
    return {
      headline: `${output.better} is ${output.diffPercent}% Cheaper!`,
      subheadline: `Item A: ${money(output.unitA, output.currency, 2, 2)}/unit vs Item B: ${money(output.unitB, output.currency, 2, 2)}/unit`,
      badge: `${output.better} Wins`,
      details: [
        { label: 'Item A Unit Price', value: `${money(output.unitA, output.currency, 2, 2)} / unit` },
        { label: 'Item B Unit Price', value: `${money(output.unitB, output.currency, 2, 2)} / unit` },
        { label: 'Savings Margin', value: `${output.diffPercent}% cheaper` }
      ],
      copyText: `${output.better} is cheaper (${money(output.unitA, output.currency, 2, 2)}/unit vs ${money(output.unitB, output.currency, 2, 2)}/unit)`
    };
  }
});

// 8. UPI / Payment Link QR Generator
export const upiPaymentQrTool = defineTool({
  id: 'upi-payment-link-qr-generator',
  slug: 'upi-payment-link-qr-generator',
  title: 'UPI Payment Link & QR Generator',
  summary: 'Generate standardized NPCI UPI payment strings (upi://pay?pa=...&pn=...&am=...) for instant Indian bank payments.',
  category: 'Business & Freelance',
  categoryId: 'business-finance-freelance-productivity',
  status: 'ready',
  inputs: [
    { id: 'vpa', label: 'UPI ID / VPA (e.g. merchant@okaxis)', type: 'text', defaultValue: 'banaobuzz@okhdfcbank', required: true },
    { id: 'name', label: 'Payee Business / Personal Name', type: 'text', defaultValue: 'Banao Buzz', required: true },
    { id: 'amount', label: 'Amount (INR ₹)', type: 'number', defaultValue: 499, min: 1, unit: '₹' },
    { id: 'note', label: 'Payment Note / Invoice Ref', type: 'text', defaultValue: 'Pro Plan Subscription' }
  ],
  examples: [
    { label: '₹499 subscription payment', values: { vpa: 'merchant@upi', name: 'Acme SaaS', amount: 499, note: 'Order #1042' } }
  ],
  run(inputs) {
    const vpa = String(inputs.vpa || '').trim();
    const name = encodeURIComponent(String(inputs.name || 'Merchant').trim());
    const amt = Number(inputs.amount ?? 0);
    const note = encodeURIComponent(String(inputs.note || '').trim());

    if (!vpa.includes('@')) {
      throw new ToolUserError('Invalid VPA', 'UPI ID must contain "@" (e.g. user@bank).', 'Check UPI ID.');
    }

    const upiUri = `upi://pay?pa=${vpa}&pn=${name}&am=${amt.toFixed(2)}&cu=INR${note ? `&tn=${note}` : ''}`;

    return {
      upiUri,
      vpa,
      amount: amt
    };
  },
  present(output) {
    return {
      headline: `₹${output.amount} UPI Payment to ${output.vpa}`,
      subheadline: output.upiUri,
      badge: 'UPI Pay',
      details: [
        { label: 'UPI VPA', value: output.vpa },
        { label: 'Amount', value: `₹${output.amount}` },
        { label: 'UPI Deep Link', value: output.upiUri }
      ],
      copyText: output.upiUri
    };
  }
});
