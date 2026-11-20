/**
 * Core Financial & Physical Health Calculators (Phase 3 Launch Set)
 * 100% Client-side pure deterministic computation.
 * Normal-user UX: plain English headlines, unit tags, zero raw JSON.
 */

import { defineTool, ToolDefinition, ToolUserError } from '../../core/define-tool';

function formatLocaleNumber(num: number, locale = 'en-US', maxDecimals = 2): string {
  if (isNaN(num)) return '0';
  return num.toLocaleString(locale, {
    minimumFractionDigits: 0,
    maximumFractionDigits: maxDecimals
  });
}

function formatCurrency(amount: number, currency = 'USD', locale = 'en-US'): string {
  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: currency,
      maximumFractionDigits: 2
    }).format(amount);
  } catch (e) {
    return `${currency} ${formatLocaleNumber(amount, locale, 2)}`;
  }
}

// 1. Percentage Calculator
export const percentageCalculatorTool = defineTool({
  id: 'percentage-calculator',
  slug: 'percentage-calculator',
  title: 'Percentage Calculator',
  summary: 'Calculate percentages, percentage increase or decrease, and proportions instantly.',
  category: 'Calculators & Units',
  categoryId: 'calculators-units',
  status: 'ready',
  inputs: [
    {
      id: 'mode',
      label: 'Calculation Type',
      type: 'select',
      defaultValue: 'percent_of',
      options: [
        { label: 'What is X% of Y?', value: 'percent_of' },
        { label: 'X is what % of Y?', value: 'is_what_percent' },
        { label: 'Percentage Increase / Decrease from X to Y', value: 'percentage_change' }
      ]
    },
    {
      id: 'val1',
      label: 'First Value (X)',
      type: 'number',
      defaultValue: 15,
      required: true,
      inputMode: 'decimal'
    },
    {
      id: 'val2',
      label: 'Second Value (Y)',
      type: 'number',
      defaultValue: 200,
      required: true,
      inputMode: 'decimal'
    }
  ],
  examples: [
    { label: '15% of 200', values: { mode: 'percent_of', val1: 15, val2: 200 } },
    { label: '50 is what % of 250?', values: { mode: 'is_what_percent', val1: 50, val2: 250 } },
    { label: 'Change from 80 to 100', values: { mode: 'percentage_change', val1: 80, val2: 100 } }
  ],
  run(inputs) {
    const mode = String(inputs.mode || 'percent_of');
    const x = Number(inputs.val1 ?? 15);
    const y = Number(inputs.val2 ?? 200);

    if (isNaN(x) || isNaN(y)) {
      throw new ToolUserError('Invalid Numbers', 'Please enter valid numerical values.', 'Provide valid numbers for X and Y.');
    }

    if (mode === 'percent_of') {
      const result = (x / 100) * y;
      return {
        mode,
        x,
        y,
        answer: result,
        explanation: `${x}% of ${y} is ${formatLocaleNumber(result, 'en-US', 4)}`
      };
    } else if (mode === 'is_what_percent') {
      if (y === 0) {
        throw new ToolUserError('Division by Zero', 'Second value (Y) cannot be zero when finding percentage proportion.', 'Enter a non-zero denominator.');
      }
      const pct = (x / y) * 100;
      return {
        mode,
        x,
        y,
        answer: pct,
        explanation: `${x} is ${formatLocaleNumber(pct, 'en-US', 2)}% of ${y}`
      };
    } else {
      if (x === 0) {
        throw new ToolUserError('Base Value Zero', 'Base value (X) cannot be zero to compute percentage change.', 'Enter a non-zero starting value.');
      }
      const change = ((y - x) / x) * 100;
      const type = change >= 0 ? 'Increase' : 'Decrease';
      return {
        mode,
        x,
        y,
        answer: Math.abs(change),
        isIncrease: change >= 0,
        explanation: `${Math.abs(change).toFixed(2)}% ${type} from ${x} to ${y}`
      };
    }
  },
  present(output) {
    let headline = '';
    let subheadline = '';
    if (output.mode === 'percent_of') {
      headline = `${formatLocaleNumber(output.answer, 'en-US', 2)}`;
      subheadline = `${output.x}% of ${output.y}`;
    } else if (output.mode === 'is_what_percent') {
      headline = `${formatLocaleNumber(output.answer, 'en-US', 2)}%`;
      subheadline = `${output.x} out of ${output.y}`;
    } else {
      headline = `${output.isIncrease ? '+' : '-'}${formatLocaleNumber(output.answer, 'en-US', 2)}%`;
      subheadline = `${output.isIncrease ? 'Increase' : 'Decrease'} from ${output.x} to ${output.y}`;
    }

    return {
      headline: `Result: ${headline}`,
      subheadline,
      badge: 'Percentage',
      details: [
        { label: 'Calculation Formula', value: output.explanation },
        { label: 'Value X', value: String(output.x) },
        { label: 'Value Y', value: String(output.y) }
      ],
      copyText: `${headline} (${output.explanation})`
    };
  }
});

// 2. Investment & Compound Growth Calculator
export const investmentCompoundCalculatorTool = defineTool({
  id: 'investment-compound-growth-calculator',
  slug: 'investment-compound-growth-calculator',
  title: 'Investment & Compound Growth Calculator',
  summary: 'Simulate future investment wealth with recurring contributions and compound interest.',
  category: 'Calculators & Units',
  categoryId: 'calculators-units',
  status: 'ready',
  inputs: [
    {
      id: 'principal',
      label: 'Initial Investment',
      type: 'number',
      unit: '$',
      defaultValue: 10000,
      min: 0,
      required: true,
      inputMode: 'decimal'
    },
    {
      id: 'annualContribution',
      label: 'Monthly Contribution',
      type: 'number',
      unit: '$/mo',
      defaultValue: 500,
      min: 0,
      required: true,
      inputMode: 'decimal'
    },
    {
      id: 'interestRate',
      label: 'Estimated Annual Return (%)',
      type: 'number',
      unit: '%',
      defaultValue: 8,
      min: 0,
      max: 100,
      required: true,
      inputMode: 'decimal'
    },
    {
      id: 'years',
      label: 'Investment Period (Years)',
      type: 'number',
      unit: 'years',
      defaultValue: 10,
      min: 1,
      max: 60,
      required: true,
      inputMode: 'numeric'
    },
    {
      id: 'currency',
      label: 'Currency & Locale',
      type: 'select',
      defaultValue: 'USD',
      options: [
        { label: 'USD ($) - US Dollar', value: 'USD' },
        { label: 'INR (₹) - Indian Rupee (Lakh/Crore)', value: 'INR' },
        { label: 'EUR (€) - Euro', value: 'EUR' },
        { label: 'GBP (£) - British Pound', value: 'GBP' }
      ]
    }
  ],
  examples: [
    { label: '$10k lump sum at 8% for 10 years (no additions)', values: { principal: 10000, annualContribution: 0, interestRate: 8, years: 10, currency: 'USD' } },
    { label: '$10k + $500/mo at 8% for 20 years', values: { principal: 10000, annualContribution: 500, interestRate: 8, years: 20, currency: 'USD' } }
  ],
  run(inputs) {
    const P = Math.max(0, Number(inputs.principal ?? 10000));
    const monthlyPMT = Math.max(0, Number(inputs.annualContribution ?? 500));
    const annualRate = Math.max(0, Number(inputs.interestRate ?? 8)) / 100;
    const years = Math.max(1, Math.min(60, Number(inputs.years ?? 10)));
    const currency = String(inputs.currency || 'USD');
    const locale = currency === 'INR' ? 'en-IN' : 'en-US';

    const rMonthly = annualRate / 12;
    const totalMonths = years * 12;

    let balance = P;
    let totalInvested = P;

    const yearlySchedule: Array<[number, string, string, string]> = [];

    for (let m = 1; m <= totalMonths; m++) {
      balance = balance * (1 + rMonthly) + monthlyPMT;
      totalInvested += monthlyPMT;

      if (m % 12 === 0) {
        const y = m / 12;
        const interestSoFar = balance - totalInvested;
        yearlySchedule.push([
          y,
          formatCurrency(totalInvested, currency, locale),
          formatCurrency(interestSoFar, currency, locale),
          formatCurrency(balance, currency, locale)
        ]);
      }
    }

    const totalInterest = Math.max(0, balance - totalInvested);

    return {
      futureValue: Math.round(balance * 100) / 100,
      totalInvested: Math.round(totalInvested * 100) / 100,
      totalInterest: Math.round(totalInterest * 100) / 100,
      years,
      currency,
      locale,
      schedule: yearlySchedule
    };
  },
  present(output) {
    const formattedTotal = formatCurrency(output.futureValue, output.currency, output.locale);
    const formattedInvested = formatCurrency(output.totalInvested, output.currency, output.locale);
    const formattedInterest = formatCurrency(output.totalInterest, output.currency, output.locale);

    return {
      headline: `Future Value: ${formattedTotal}`,
      subheadline: `Total Invested: ${formattedInvested} • Interest Earned: ${formattedInterest}`,
      badge: `${output.years} Year Projection`,
      details: [
        { label: 'Total Invested Capital', value: formattedInvested },
        { label: 'Compound Interest Generated', value: formattedInterest },
        { label: 'Ending Portfolio Balance', value: formattedTotal }
      ],
      table: {
        headers: ['Year', 'Principal Invested', 'Total Interest', 'Ending Balance'],
        rows: output.schedule,
        collapsible: true,
        defaultExpanded: false
      },
      copyText: `Estimated Future Portfolio: ${formattedTotal} (Invested: ${formattedInvested}, Interest: ${formattedInterest})`
    };
  }
});

// 3. Retirement Savings Projector (4% Rule)
export const retirementSavingsProjectorTool = defineTool({
  id: 'retirement-savings-projector',
  slug: 'retirement-savings-projector',
  title: 'Retirement Savings & 4% Rule Projector',
  summary: 'Plan your retirement portfolio target and safe annual withdrawal rate (Trinity 4% Rule).',
  category: 'Calculators & Units',
  categoryId: 'calculators-units',
  status: 'ready',
  inputs: [
    {
      id: 'currentAge',
      label: 'Current Age',
      type: 'number',
      unit: 'years',
      defaultValue: 30,
      min: 18,
      max: 80,
      required: true
    },
    {
      id: 'retirementAge',
      label: 'Target Retirement Age',
      type: 'number',
      unit: 'years',
      defaultValue: 60,
      min: 25,
      max: 90,
      required: true
    },
    {
      id: 'currentSavings',
      label: 'Current Retirement Savings',
      type: 'number',
      unit: '$',
      defaultValue: 25000,
      min: 0,
      required: true
    },
    {
      id: 'monthlySavings',
      label: 'Monthly Savings Amount',
      type: 'number',
      unit: '$/mo',
      defaultValue: 800,
      min: 0,
      required: true
    },
    {
      id: 'returnRate',
      label: 'Estimated Annual Return (%)',
      type: 'number',
      unit: '%',
      defaultValue: 7,
      min: 0,
      max: 15,
      required: true
    }
  ],
  examples: [
    { label: 'Age 30 to 60 with $800/mo at 7%', values: { currentAge: 30, retirementAge: 60, currentSavings: 25000, monthlySavings: 800, returnRate: 7 } }
  ],
  run(inputs) {
    const curAge = Number(inputs.currentAge ?? 30);
    const retAge = Number(inputs.retirementAge ?? 60);
    if (retAge <= curAge) {
      throw new ToolUserError('Invalid Retirement Age', 'Target retirement age must be greater than current age.', 'Increase target retirement age.');
    }
    const years = retAge - curAge;
    const P = Math.max(0, Number(inputs.currentSavings ?? 25000));
    const PMT = Math.max(0, Number(inputs.monthlySavings ?? 800));
    const r = Math.max(0, Number(inputs.returnRate ?? 7)) / 100 / 12;
    const months = years * 12;

    let balance = P;
    let totalDeposited = P;

    for (let m = 1; m <= months; m++) {
      balance = balance * (1 + r) + PMT;
      totalDeposited += PMT;
    }

    const safeAnnualWithdrawal = balance * 0.04; // 4% Rule
    const safeMonthlyIncome = safeAnnualWithdrawal / 12;

    return {
      years,
      nestEgg: Math.round(balance),
      totalDeposited: Math.round(totalDeposited),
      growthFromInterest: Math.round(balance - totalDeposited),
      safeAnnualWithdrawal: Math.round(safeAnnualWithdrawal),
      safeMonthlyIncome: Math.round(safeMonthlyIncome)
    };
  },
  present(output) {
    const nestEgg = formatCurrency(output.nestEgg, 'USD');
    const annualSafe = formatCurrency(output.safeAnnualWithdrawal, 'USD');
    const monthlySafe = formatCurrency(output.safeMonthlyIncome, 'USD');

    return {
      headline: `Estimated Nest Egg: ${nestEgg}`,
      subheadline: `Safe Monthly Income at 4% Rule: ${monthlySafe} / month`,
      badge: 'Retirement Projection',
      details: [
        { label: 'Years Until Retirement', value: `${output.years} years` },
        { label: 'Total Contributions', value: formatCurrency(output.totalDeposited, 'USD') },
        { label: 'Investment Growth', value: formatCurrency(output.growthFromInterest, 'USD') },
        { label: 'Safe Annual Withdrawal (4% Rule)', value: `${annualSafe} / year` },
        { label: 'Safe Monthly Spending', value: `${monthlySafe} / month` }
      ],
      copyText: `Retirement Nest Egg: ${nestEgg} • Safe Monthly Income: ${monthlySafe}/mo`
    };
  }
});

// 4. Salary Converter (Hourly, Weekly, Monthly, Annual + Indian Lakh/Crore)
export const salaryConverterTool = defineTool({
  id: 'salary-converter',
  slug: 'salary-converter',
  title: 'Salary Converter (Hourly / Weekly / Monthly / Annual)',
  summary: 'Equate wages between hourly, weekly, bi-weekly, monthly, and annual salaries with custom work hours.',
  category: 'Calculators & Units',
  categoryId: 'calculators-units',
  status: 'ready',
  inputs: [
    {
      id: 'amount',
      label: 'Salary / Wage Amount',
      type: 'number',
      defaultValue: 35,
      required: true,
      min: 0,
      inputMode: 'decimal'
    },
    {
      id: 'period',
      label: 'Payment Frequency',
      type: 'select',
      defaultValue: 'hourly',
      options: [
        { label: 'Per Hour', value: 'hourly' },
        { label: 'Per Week', value: 'weekly' },
        { label: 'Per Month', value: 'monthly' },
        { label: 'Per Year (Annual)', value: 'annual' }
      ]
    },
    {
      id: 'hoursPerWeek',
      label: 'Work Hours per Week',
      type: 'number',
      unit: 'hrs/wk',
      defaultValue: 40,
      min: 1,
      max: 168
    },
    {
      id: 'currency',
      label: 'Currency',
      type: 'select',
      defaultValue: 'USD',
      options: [
        { label: 'USD ($)', value: 'USD' },
        { label: 'INR (₹)', value: 'INR' },
        { label: 'EUR (€)', value: 'EUR' },
        { label: 'GBP (£)', value: 'GBP' }
      ]
    }
  ],
  examples: [
    { label: '$35/hour for 40 hrs/wk', values: { amount: 35, period: 'hourly', hoursPerWeek: 40, currency: 'USD' } },
    { label: '$75,000/year annual', values: { amount: 75000, period: 'annual', hoursPerWeek: 40, currency: 'USD' } },
    { label: '₹12,00,000/year (12 LPA)', values: { amount: 1200000, period: 'annual', hoursPerWeek: 40, currency: 'INR' } }
  ],
  run(inputs) {
    const amt = Math.max(0, Number(inputs.amount ?? 35));
    const period = String(inputs.period || 'hourly');
    const hrs = Math.max(1, Math.min(168, Number(inputs.hoursPerWeek ?? 40)));
    const currency = String(inputs.currency || 'USD');
    const locale = currency === 'INR' ? 'en-IN' : 'en-US';

    let annual = 0;
    if (period === 'hourly') {
      annual = amt * hrs * 52;
    } else if (period === 'weekly') {
      annual = amt * 52;
    } else if (period === 'monthly') {
      annual = amt * 12;
    } else {
      annual = amt;
    }

    const hourly = annual / (hrs * 52);
    const weekly = annual / 52;
    const biweekly = annual / 26;
    const monthly = annual / 12;

    return {
      currency,
      locale,
      hourly,
      weekly,
      biweekly,
      monthly,
      annual
    };
  },
  present(output) {
    const hourlyStr = formatCurrency(output.hourly, output.currency, output.locale);
    const monthlyStr = formatCurrency(output.monthly, output.currency, output.locale);
    const annualStr = formatCurrency(output.annual, output.currency, output.locale);

    return {
      headline: `Annual Equivalent: ${annualStr}`,
      subheadline: `${monthlyStr} / month • ${hourlyStr} / hour`,
      badge: 'Salary Conversion',
      details: [
        { label: 'Hourly Wage', value: `${hourlyStr} / hr` },
        { label: 'Weekly Pay', value: `${formatCurrency(output.weekly, output.currency, output.locale)} / wk` },
        { label: 'Bi-Weekly Pay', value: `${formatCurrency(output.biweekly, output.currency, output.locale)} / 2 wks` },
        { label: 'Monthly Salary', value: `${monthlyStr} / mo` },
        { label: 'Annual Salary', value: `${annualStr} / yr` }
      ],
      copyText: `Salary: ${annualStr}/yr = ${monthlyStr}/mo = ${hourlyStr}/hr`
    };
  }
});

// 5. Paycheck & Tax Deduction Estimator
export const paycheckTaxEstimatorTool = defineTool({
  id: 'paycheck-tax-deduction-estimator',
  slug: 'paycheck-tax-deduction-estimator',
  title: 'Paycheck & Tax Deduction Estimator',
  summary: 'Estimate take-home pay after standard tax brackets and FICA (Social Security & Medicare).',
  category: 'Calculators & Units',
  categoryId: 'calculators-units',
  status: 'ready',
  inputs: [
    {
      id: 'grossSalary',
      label: 'Gross Annual Salary',
      type: 'number',
      unit: '$',
      defaultValue: 65000,
      min: 0,
      required: true
    },
    {
      id: 'payFrequency',
      label: 'Paycheck Frequency',
      type: 'select',
      defaultValue: 'biweekly',
      options: [
        { label: 'Bi-Weekly (26 paychecks/yr)', value: 'biweekly' },
        { label: 'Semi-Monthly (24 paychecks/yr)', value: 'semimonthly' },
        { label: 'Monthly (12 paychecks/yr)', value: 'monthly' },
        { label: 'Weekly (52 paychecks/yr)', value: 'weekly' }
      ]
    },
    {
      id: 'preTaxDeductions',
      label: 'Annual Pre-Tax Deductions (401k / Health)',
      type: 'number',
      unit: '$',
      defaultValue: 3000,
      min: 0
    }
  ],
  examples: [
    { label: '$65,000 bi-weekly paycheck', values: { grossSalary: 65000, payFrequency: 'biweekly', preTaxDeductions: 3000 } }
  ],
  run(inputs) {
    const gross = Math.max(0, Number(inputs.grossSalary ?? 65000));
    const preTax = Math.max(0, Number(inputs.preTaxDeductions ?? 0));
    const freq = String(inputs.payFrequency || 'biweekly');
    const payPeriods = freq === 'weekly' ? 52 : freq === 'biweekly' ? 26 : freq === 'semimonthly' ? 24 : 12;

    const taxableIncome = Math.max(0, gross - preTax);

    // Progressive Federal Income Tax Brackets (Single Filer standard model)
    // 10% up to $11,600, 12% to $47,150, 22% to $100,525
    let federalTax = 0;
    if (taxableIncome > 47150) {
      federalTax = (11600 * 0.10) + ((47150 - 11600) * 0.12) + ((taxableIncome - 47150) * 0.22);
    } else if (taxableIncome > 11600) {
      federalTax = (11600 * 0.10) + ((taxableIncome - 11600) * 0.12);
    } else {
      federalTax = taxableIncome * 0.10;
    }

    // FICA: Social Security 6.2% up to wage base, Medicare 1.45%
    const socialSecurity = Math.min(gross, 168600) * 0.062;
    const medicare = gross * 0.0145;
    const totalFica = socialSecurity + medicare;

    const totalAnnualDeductions = preTax + federalTax + totalFica;
    const annualNetPay = Math.max(0, gross - totalAnnualDeductions);

    const paycheckGross = gross / payPeriods;
    const paycheckNet = annualNetPay / payPeriods;
    const paycheckTaxes = (federalTax + totalFica) / payPeriods;

    return {
      gross,
      paycheckGross,
      paycheckNet,
      paycheckTaxes,
      federalTax,
      socialSecurity,
      medicare,
      annualNetPay,
      effectiveTaxRate: gross > 0 ? ((federalTax + totalFica) / gross) * 100 : 0
    };
  },
  present(output) {
    const netFormatted = formatCurrency(output.paycheckNet, 'USD');
    const grossFormatted = formatCurrency(output.paycheckGross, 'USD');

    return {
      headline: `Take-Home Paycheck: ${netFormatted}`,
      subheadline: `Gross: ${grossFormatted} • Effective Tax Rate: ${output.effectiveTaxRate.toFixed(1)}%`,
      badge: 'Net Paycheck',
      details: [
        { label: 'Paycheck Net Pay', value: netFormatted },
        { label: 'Paycheck Gross Pay', value: grossFormatted },
        { label: 'Federal Income Tax (Est.)', value: formatCurrency(output.federalTax, 'USD') + ' / yr' },
        { label: 'Social Security (6.2%)', value: formatCurrency(output.socialSecurity, 'USD') + ' / yr' },
        { label: 'Medicare (1.45%)', value: formatCurrency(output.medicare, 'USD') + ' / yr' },
        { label: 'Annual Net Take-Home', value: formatCurrency(output.annualNetPay, 'USD') + ' / yr' }
      ],
      copyText: `Estimated Paycheck Take-Home: ${netFormatted} (Gross: ${grossFormatted})`
    };
  }
});

// 6. Profit Margin & Markup Calculator
export const profitMarginMarkupCalculatorTool = defineTool({
  id: 'profit-margin-markup-calculator',
  slug: 'profit-margin-markup-calculator',
  title: 'Profit Margin & Markup Calculator',
  summary: 'Calculate gross profit, profit margin percentage, and required markup from cost and revenue.',
  category: 'Calculators & Units',
  categoryId: 'calculators-units',
  status: 'ready',
  inputs: [
    {
      id: 'cost',
      label: 'Cost Price (Cost of Goods Sold)',
      type: 'number',
      unit: '$',
      defaultValue: 40,
      min: 0,
      required: true,
      inputMode: 'decimal'
    },
    {
      id: 'revenue',
      label: 'Selling Price (Revenue)',
      type: 'number',
      unit: '$',
      defaultValue: 100,
      min: 0,
      required: true,
      inputMode: 'decimal'
    }
  ],
  examples: [
    { label: 'Cost $40, Selling $100', values: { cost: 40, revenue: 100 } }
  ],
  run(inputs) {
    const cost = Number(inputs.cost ?? 40);
    const revenue = Number(inputs.revenue ?? 100);

    if (isNaN(cost) || isNaN(revenue) || cost < 0 || revenue < 0) {
      throw new ToolUserError('Invalid Prices', 'Please provide valid non-negative numbers for cost and revenue.', 'Cost and revenue must be >= 0.');
    }

    const grossProfit = revenue - cost;
    const margin = revenue > 0 ? (grossProfit / revenue) * 100 : 0;
    const markup = cost > 0 ? (grossProfit / cost) * 100 : 0;

    return {
      cost,
      revenue,
      grossProfit,
      marginPercent: Math.round(margin * 100) / 100,
      markupPercent: Math.round(markup * 100) / 100
    };
  },
  present(output) {
    const profitFormatted = formatCurrency(output.grossProfit, 'USD');

    return {
      headline: `Profit Margin: ${output.marginPercent}%`,
      subheadline: `Gross Profit: ${profitFormatted} • Markup: ${output.markupPercent}%`,
      badge: 'Profitability',
      details: [
        { label: 'Gross Profit', value: profitFormatted },
        { label: 'Profit Margin', value: `${output.marginPercent}%` },
        { label: 'Markup Percentage', value: `${output.markupPercent}%` },
        { label: 'Cost Price', value: formatCurrency(output.cost, 'USD') },
        { label: 'Revenue / Selling Price', value: formatCurrency(output.revenue, 'USD') }
      ],
      copyText: `Profit Margin: ${output.marginPercent}% (Gross Profit: ${profitFormatted}, Markup: ${output.markupPercent}%)`
    };
  }
});

// 7. BMI Calculator
export const bmiCalculatorTool = defineTool({
  id: 'bmi-calculator',
  slug: 'bmi-calculator',
  title: 'BMI (Body Mass Index) Calculator',
  summary: 'Calculate Body Mass Index and identify healthy weight ranges according to WHO criteria.',
  category: 'Calculators & Units',
  categoryId: 'calculators-units',
  status: 'ready',
  inputs: [
    {
      id: 'weight',
      label: 'Weight (Kilograms or Pounds)',
      type: 'number',
      defaultValue: 70,
      min: 1,
      required: true,
      inputMode: 'decimal'
    },
    {
      id: 'height',
      label: 'Height (Centimeters or Inches)',
      type: 'number',
      defaultValue: 175,
      min: 1,
      required: true,
      inputMode: 'decimal'
    },
    {
      id: 'unitSystem',
      label: 'Measurement Units',
      type: 'select',
      defaultValue: 'metric',
      options: [
        { label: 'Metric (kg / cm)', value: 'metric' },
        { label: 'Imperial (lbs / inches)', value: 'imperial' }
      ]
    }
  ],
  examples: [
    { label: '70 kg, 175 cm (Metric)', values: { weight: 70, height: 175, unitSystem: 'metric' } },
    { label: '154 lbs, 69 inches (Imperial)', values: { weight: 154, height: 69, unitSystem: 'imperial' } }
  ],
  run(inputs) {
    const w = Number(inputs.weight ?? 70);
    const h = Number(inputs.height ?? 175);
    const system = String(inputs.unitSystem || 'metric');

    if (isNaN(w) || isNaN(h) || w <= 0 || h <= 0) {
      throw new ToolUserError('Invalid Measurements', 'Height and weight must be positive numbers.', 'Enter values greater than 0.');
    }

    let bmi = 0;
    let heightM = 0;

    if (system === 'metric') {
      heightM = h / 100;
      bmi = w / (heightM * heightM);
    } else {
      heightM = (h * 2.54) / 100;
      bmi = (703 * w) / (h * h);
    }

    const roundedBmi = Math.round(bmi * 10) / 10;

    let category = '';
    if (roundedBmi < 18.5) category = 'Underweight';
    else if (roundedBmi < 25.0) category = 'Normal weight';
    else if (roundedBmi < 30.0) category = 'Overweight';
    else category = 'Obese';

    const minHealthyKg = Math.round(18.5 * heightM * heightM);
    const maxHealthyKg = Math.round(24.9 * heightM * heightM);

    return {
      bmi: roundedBmi,
      category,
      minHealthyKg,
      maxHealthyKg,
      system
    };
  },
  present(output) {
    return {
      headline: `BMI: ${output.bmi} (${output.category})`,
      subheadline: `WHO Healthy Weight Range: ${output.minHealthyKg} kg – ${output.maxHealthyKg} kg`,
      badge: output.category,
      details: [
        { label: 'Body Mass Index (BMI)', value: String(output.bmi) },
        { label: 'Weight Category', value: output.category },
        { label: 'Healthy Weight Range', value: `${output.minHealthyKg} kg – ${output.maxHealthyKg} kg` }
      ],
      copyText: `BMI: ${output.bmi} (${output.category})`
    };
  }
});

// 8. Word & Character Counter
export const wordCharacterCounterTool = defineTool({
  id: 'word-character-counter',
  slug: 'word-character-counter',
  title: 'Word & Character Counter',
  summary: 'Count words, characters with/without spaces, sentences, paragraphs, and reading time in real time.',
  category: 'Writing & Text Analysis',
  categoryId: 'writing-text-analysis',
  status: 'ready',
  inputs: [
    {
      id: 'text',
      label: 'Input Text',
      type: 'textarea',
      defaultValue: 'Banao Buzz is an open-source, 100% free progressive utility suite. Every tool executes directly on your device with zero server latency.',
      placeholder: 'Type or paste text here...',
      required: true
    }
  ],
  examples: [
    { label: 'Sample Paragraph', values: { text: 'Banao Buzz is an open-source, 100% free progressive utility suite. Every tool executes directly on your device with zero server latency.' } }
  ],
  run(inputs) {
    const text = String(inputs.text ?? '');
    const charsWithSpaces = text.length;
    const charsWithoutSpaces = text.replace(/\s+/g, '').length;

    const words = text.trim() === '' ? 0 : (text.trim().match(/\S+/g) || []).length;
    const sentences = text.trim() === '' ? 0 : (text.match(/[^.!?]+[.!?]+(\s|$)/g) || [text]).length;
    const paragraphs = text.trim() === '' ? 0 : text.split(/\n+/).filter(p => p.trim().length > 0).length;

    const readingTimeMin = Math.ceil(words / 225);
    const speakingTimeMin = Math.ceil(words / 130);

    return {
      words,
      charsWithSpaces,
      charsWithoutSpaces,
      sentences,
      paragraphs,
      readingTimeMin,
      speakingTimeMin
    };
  },
  present(output) {
    return {
      headline: `${output.words.toLocaleString()} Words • ${output.charsWithSpaces.toLocaleString()} Characters`,
      subheadline: `${output.sentences} Sentences • ${output.paragraphs} Paragraphs • ~${output.readingTimeMin} min read`,
      badge: 'Text Stats',
      details: [
        { label: 'Total Words', value: output.words.toLocaleString() },
        { label: 'Characters (with spaces)', value: output.charsWithSpaces.toLocaleString() },
        { label: 'Characters (no spaces)', value: output.charsWithoutSpaces.toLocaleString() },
        { label: 'Sentences', value: output.sentences.toLocaleString() },
        { label: 'Paragraphs', value: output.paragraphs.toLocaleString() },
        { label: 'Estimated Reading Time', value: `~${output.readingTimeMin} min` },
        { label: 'Estimated Speaking Time', value: `~${output.speakingTimeMin} min` }
      ],
      copyText: `${output.words} words, ${output.charsWithSpaces} characters, ${output.sentences} sentences`
    };
  }
});
