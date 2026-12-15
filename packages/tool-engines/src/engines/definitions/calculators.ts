/**
 * Pure Mathematical & Financial Calculators (Section 3.1, 3.3, 2.5-2.7 & Phase 2)
 * Exact arithmetic, typed zero preservation, and human-first ResultView.
 */

import { defineTool, ToolDefinition, ToolUserError } from '../../core/define-tool';
import { calculateMortgage } from '../../calculators';
import { calculateLoan } from '../calculators';
import { calculateRoi, calculateCommission, simplifyFraction, calculateGpa } from '../../core/archetypes';
import { formatMoney } from '../../currency';

const money = (amount: number, currency?: string, min = 0, max = 2) =>
  formatMoney(amount, currency, { minimumFractionDigits: min, maximumFractionDigits: max });

// 1. Mortgage & Amortization Calculator
export const mortgageCalculatorTool = defineTool({
  id: 'mortgage-amortization-calculator',
  slug: 'mortgage-amortization-calculator',
  title: 'Mortgage & Amortization Calculator',
  summary: 'Calculate your exact monthly mortgage payment, interest cost, and payoff schedule.',
  category: 'Calculators & Units',
  categoryId: 'calculators-units',
  status: 'ready',
  inputs: [
    {
      id: 'principal',
      label: 'Home Loan Amount',
      type: 'number',
      defaultValue: 300000,
      min: 1000,
      required: true,
      inputMode: 'numeric',
      help: 'Total purchase amount minus down payment'
    },
    {
      id: 'rate',
      label: 'Annual Interest Rate',
      type: 'number',
      unit: '%',
      defaultValue: 6.5,
      min: 0.01,
      max: 100,
      step: 0.05,
      required: true,
      inputMode: 'decimal',
      help: 'Fixed annual percentage rate (APR)'
    },
    {
      id: 'years',
      label: 'Loan Term',
      type: 'number',
      unit: 'years',
      defaultValue: 30,
      min: 1,
      max: 50,
      required: true,
      inputMode: 'numeric',
      help: 'Typically 15 or 30 years'
    }
  ],
  examples: [
    { label: '30-year fixed • 3,00,000 at 6.5%', values: { principal: 300000, rate: 6.5, years: 30 } },
    { label: '15-year fixed • 2,50,000 at 5.8%', values: { principal: 250000, rate: 5.8, years: 15 } }
  ],
  run(inputs) {
    const principal = Number(inputs.principal);
    const rate = Number(inputs.rate);
    const years = Number(inputs.years);

    if (principal <= 0) throw new ToolUserError('Invalid Loan Amount', 'Loan amount must be greater than zero.', 'Enter a positive loan principal.', 'principal');
    if (rate <= 0) throw new ToolUserError('Invalid Interest Rate', 'Interest rate must be greater than zero.', 'Enter a positive interest percentage.', 'rate');
    if (years <= 0) throw new ToolUserError('Invalid Term', 'Loan term must be at least 1 year.', 'Enter 15 or 30 years.', 'years');

    const schedule = calculateMortgage(principal, rate, years);
    return {
      principal,
      rate,
      years,
      monthlyPayment: schedule.monthlyPayment,
      totalPayment: schedule.totalPayment,
      totalInterest: schedule.totalInterest,
      amortization: schedule.schedule
    };
  },
  present(output) {
    const formattedPayment = money(output.monthlyPayment, output.currency, 2, 2);
    const formattedInterest = money(output.totalInterest, output.currency, 2, 2);
    const formattedTotal = money(output.totalPayment, output.currency, 2, 2);

    return {
      headline: `Your Monthly Payment: ${formattedPayment} / month`,
      subheadline: `Total loan repayment over ${output.years} years: ${formattedTotal}`,
      badge: `${output.rate}% Fixed APR`,
      details: [
        { label: 'Principal Borrowed', value: money(output.principal, output.currency, 0, 0) },
        { label: 'Total Interest Paid', value: formattedInterest },
        { label: 'Total Amount Repaid', value: formattedTotal },
        { label: 'Total Payments', value: `${output.years * 12} payments` }
      ],
      table: {
        headers: ['Year', 'Principal paid', 'Interest paid', 'Balance left'],
        rows: (output.amortization as { year: number; balance: number; interestPaid: number; principalPaid: number }[]).map((row) => [
          row.year,
          money(row.principalPaid, output.currency, 0, 0),
          money(row.interestPaid, output.currency, 0, 0),
          money(row.balance, output.currency, 0, 0)
        ]),
        collapsible: true,
        defaultExpanded: true
      },
      copyText: `Monthly Payment: ${formattedPayment} | Total Interest: ${formattedInterest} | Total Cost: ${formattedTotal}`
    };
  }
});

// 2. Loan Payment Calculator
export const loanPaymentTool = defineTool({
  id: 'loan-payment-calculator',
  slug: 'loan-payment-calculator',
  title: 'Loan Payment Calculator',
  summary: 'Compute monthly payments, total interest, and total payoff for any personal, auto, or business loan.',
  category: 'Calculators & Units',
  categoryId: 'calculators-units',
  status: 'ready',
  inputs: [
    {
      id: 'principal',
      label: 'Loan Amount',
      type: 'number',
      defaultValue: 25000,
      min: 100,
      required: true,
      inputMode: 'numeric'
    },
    {
      id: 'rate',
      label: 'Annual Interest Rate',
      type: 'number',
      unit: '%',
      defaultValue: 7.5,
      min: 0.01,
      max: 100,
      step: 0.1,
      required: true,
      inputMode: 'decimal'
    },
    {
      id: 'years',
      label: 'Repayment Term',
      type: 'number',
      unit: 'years',
      defaultValue: 5,
      min: 1,
      max: 30,
      required: true,
      inputMode: 'numeric'
    }
  ],
  examples: [
    { label: '5-Year Auto Loan $25k @ 7.5%', values: { principal: 25000, rate: 7.5, years: 5 } },
    { label: '3-Year Personal Loan $10k @ 9.0%', values: { principal: 10000, rate: 9.0, years: 3 } }
  ],
  run(inputs) {
    const principal = Number(inputs.principal ?? inputs.amount ?? 0);
    const months = Number(inputs.months || (Number(inputs.years || 5) * 12));
    const res = calculateLoan(principal, Number(inputs.rate), months);
    return {
      principal,
      rate: Number(inputs.rate),
      years: months / 12,
      months,
      monthlyPayment: res.monthlyPayment,
      totalPayment: res.totalCost,
      totalInterest: res.totalInterest
    };
  },
  present(output) {
    const formattedPayment = money(output.monthlyPayment, output.currency, 2, 2);
    return {
      headline: `Monthly EMI: ${formattedPayment}`,
      subheadline: `Total interest: ${money(output.totalInterest, output.currency, 2, 2)} over ${output.years} years`,
      details: [
        { label: 'Loan Amount', value: money(output.principal, output.currency, 0, 0) },
        { label: 'Total Interest', value: money(output.totalInterest, output.currency, 2, 2) },
        { label: 'Total Repayment', value: money(output.totalPayment, output.currency, 2, 2) }
      ],
      copyText: `Monthly EMI: ${formattedPayment} | Total Interest: ${money(output.totalInterest, output.currency, 2, 2)}`
    };
  }
});

// 3. ROI (Total & Annualized) Calculator
export const roiCalculatorTool = defineTool({
  id: 'roi-calculator',
  slug: 'roi-calculator',
  title: 'ROI (Total & Annualized) Calculator',
  summary: 'Measure simple return on investment, net profit, and compound annual growth rate (CAGR).',
  category: 'Calculators & Units',
  categoryId: 'calculators-units',
  status: 'ready',
  inputs: [
    {
      id: 'initialInvestment',
      label: 'Initial Investment',
      type: 'number',
      defaultValue: 10000,
      min: 1,
      required: true,
      inputMode: 'numeric'
    },
    {
      id: 'finalValue',
      label: 'Final Value / Revenue',
      type: 'number',
      defaultValue: 15000,
      min: 0,
      required: true,
      inputMode: 'numeric'
    },
    {
      id: 'years',
      label: 'Duration',
      type: 'number',
      unit: 'years',
      defaultValue: 3,
      min: 0.1,
      max: 100,
      required: true,
      inputMode: 'decimal'
    }
  ],
  examples: [
    { label: '3-Year Growth (10,000 → 15,000)', values: { initialInvestment: 10000, finalValue: 15000, years: 3 } },
    { label: '1-Year Stock Return (5,000 → 6,200)', values: { initialInvestment: 5000, finalValue: 6200, years: 1 } }
  ],
  run(inputs) {
    return calculateRoi(Number(inputs.finalValue), Number(inputs.initialInvestment), Number(inputs.years));
  },
  present(output) {
    const isPositive = output.netProfit >= 0;
    const sign = isPositive ? '+' : '';
    return {
      headline: `Total Return: ${sign}${output.totalRoiPercent.toFixed(2)}%`,
      subheadline: `Net Profit: ${sign}${money(output.netProfit, output.currency, 0, 0)} | Annualized Yield: ${sign}${output.annualizedRoiPercent.toFixed(2)}%/yr`,
      badge: isPositive ? 'Profitable' : 'Loss',
      details: [
        { label: 'Net Profit / Loss', value: `${sign}${money(output.netProfit, output.currency, 0, 0)}` },
        { label: 'Total ROI', value: `${sign}${output.totalRoiPercent.toFixed(2)}%` },
        { label: 'Annualized Compound Yield', value: `${sign}${output.annualizedRoiPercent.toFixed(2)}%` },
        { label: 'Initial Capital', value: money(output.initialInvestment, output.currency, 0, 0) },
        { label: 'Final Value', value: money(output.finalValue, output.currency, 0, 0) }
      ],
      copyText: `Total ROI: ${sign}${output.totalRoiPercent.toFixed(2)}% | Net Profit: ${sign}${money(output.netProfit, output.currency, 0, 0)} | CAGR: ${sign}${output.annualizedRoiPercent.toFixed(2)}%`
    };
  }
});

// 4. Discount & Sale Price Calculator (Section 2.7: 0% is completely valid)
export const discountCalculatorTool = defineTool({
  id: 'discount-sale-price-calculator',
  slug: 'discount-sale-price-calculator',
  title: 'Discount & Sale Price Calculator',
  summary: 'Calculate exact discounted price, money saved, and final total including optional sales tax.',
  category: 'Calculators & Units',
  categoryId: 'calculators-units',
  status: 'ready',
  inputs: [
    {
      id: 'originalPrice',
      label: 'Original Price',
      type: 'number',
      defaultValue: 100,
      min: 0,
      required: true,
      inputMode: 'decimal'
    },
    {
      id: 'discountPercent',
      label: 'Discount Percentage',
      type: 'number',
      unit: '%',
      presets: [10, 20, 30, 50],
      defaultValue: 20,
      min: 0,
      max: 100,
      required: true,
      inputMode: 'decimal',
      help: '0% is valid (no discount)'
    },
    {
      id: 'taxPercent',
      label: 'Sales Tax (Optional)',
      type: 'number',
      unit: '%',
      defaultValue: 0,
      min: 0,
      max: 100,
      inputMode: 'decimal',
      help: '0% is valid'
    }
  ],
  examples: [
    { label: '20% Off $100', values: { originalPrice: 100, discountPercent: 20, taxPercent: 0 } },
    { label: '0% Off $100 (Full Price)', values: { originalPrice: 100, discountPercent: 0, taxPercent: 0 } }
  ],
  run(inputs) {
    const originalPrice = Math.max(0, Number(inputs.originalPrice) ?? 0);
    const discountPercent = Math.max(0, Math.min(100, Number(inputs.discountPercent) ?? 0));
    const taxPercent = Math.max(0, Math.min(100, Number(inputs.taxPercent) ?? 0));

    const savings = originalPrice * (discountPercent / 100);
    const discountedPrice = originalPrice - savings;
    const taxAmount = discountedPrice * (taxPercent / 100);
    const finalPrice = discountedPrice + taxAmount;

    return { originalPrice, discountPercent, taxPercent, savings, discountedPrice, taxAmount, finalPrice };
  },
  present(output) {
    return {
      headline: `Final Price: ${money(output.finalPrice, output.currency, 2, 2)}`,
      subheadline: `You save ${money(output.savings, output.currency, 2, 2)} (${output.discountPercent}% off)`,
      badge: `${output.discountPercent}% OFF`,
      totalBillFormatted: money(output.finalPrice, output.currency, 2, 2),
      details: [
        { label: 'Original Price', value: money(output.originalPrice, output.currency, 2, 2) },
        { label: 'Savings', value: money(output.savings, output.currency, 2, 2) },
        { label: 'Discounted Subtotal', value: money(output.discountedPrice, output.currency, 2, 2) },
        { label: 'Sales Tax', value: `${money(output.taxAmount, output.currency, 2, 2)} (${output.taxPercent}%)` },
        { label: 'Final Total', value: money(output.finalPrice, output.currency, 2, 2) }
      ],
      copyText: `Final Price: ${money(output.finalPrice, output.currency, 2, 2)} | Savings: ${money(output.savings, output.currency, 2, 2)}`
    };
  }
});

// 5. Tip & Bill Splitter Calculator (Section 2.7 & 7: bill 100, tip 0%, tax 0%, split 1 -> 100.00)
export const tipCalculatorTool = defineTool({
  id: 'tip-bill-splitter-calculator',
  slug: 'tip-bill-splitter-calculator',
  title: 'Tip & Bill Splitter Calculator',
  summary: 'Easily calculate server gratuity and split the bill fairly among friends.',
  category: 'Calculators & Units',
  categoryId: 'calculators-units',
  status: 'ready',
  inputs: [
    {
      id: 'billAmount',
      label: 'Bill Subtotal',
      type: 'number',
      defaultValue: 100,
      min: 0,
      required: true,
      inputMode: 'decimal'
    },
    {
      id: 'tipPercent',
      label: 'Tip Percentage',
      type: 'number',
      unit: '%',
      presets: [0, 10, 15, 18, 20],
      defaultValue: 18,
      min: 0,
      max: 100,
      required: true,
      inputMode: 'decimal',
      help: '0% is valid (no tip)'
    },
    {
      id: 'split',
      label: 'Split Between',
      type: 'number',
      unit: 'people',
      defaultValue: 1,
      min: 1,
      max: 100,
      required: true,
      inputMode: 'numeric'
    }
  ],
  examples: [
    { label: 'Dinner for 2 (80 bill, 18% tip)', values: { billAmount: 80, tipPercent: 18, split: 2 } },
    { label: 'Dinner for 4 (200 bill, 10% tip)', values: { billAmount: 200, tipPercent: 10, split: 4 } },
    { label: 'No tip, just split (100 between 3)', values: { billAmount: 100, tipPercent: 0, split: 3 } }
  ],
  run(inputs) {
    const bill = Math.max(0, Number(inputs.billAmount) ?? 0);
    const tipPct = Math.max(0, Math.min(100, Number(inputs.tipPercent) ?? 0));
    const splitCount = Math.max(1, Math.round(Number(inputs.split) || 1));

    const tipAmount = bill * (tipPct / 100);
    const total = bill + tipAmount;
    const perPerson = total / splitCount;
    const tipPerPerson = tipAmount / splitCount;

    return { bill, tipPct, splitCount, tipAmount, total, perPerson, tipPerPerson };
  },
  present(output) {
    return {
      headline: `Each Person Pays: ${money(output.perPerson, output.currency, 2, 2)}`,
      subheadline: `Total bill: ${money(output.total, output.currency, 2, 2)} (${money(output.tipAmount, output.currency, 2, 2)} tip), shared by ${output.splitCount} ${output.splitCount === 1 ? 'person' : 'people'}`,
      badge: `${output.tipPct}% Tip`,
      totalBillFormatted: money(output.total, output.currency, 2, 2),
      details: [
        { label: 'Bill Subtotal', value: money(output.bill, output.currency, 2, 2) },
        { label: 'Total Tip', value: money(output.tipAmount, output.currency, 2, 2) },
        { label: 'Total Bill with Tip', value: money(output.total, output.currency, 2, 2) },
        { label: 'Tip per Person', value: money(output.tipPerPerson, output.currency, 2, 2) },
        { label: 'Total per Person', value: money(output.perPerson, output.currency, 2, 2) }
      ],
      copyText: `Per Person: ${money(output.perPerson, output.currency, 2, 2)} | Total Bill: ${money(output.total, output.currency, 2, 2)} (Tip: ${money(output.tipAmount, output.currency, 2, 2)})`
    };
  }
});

// 6. Fraction Simplifier & Arithmetic Calculator
export const fractionSimplifierTool = defineTool({
  id: 'fraction-simplifier-arithmetic-calculator',
  slug: 'fraction-simplifier-arithmetic-calculator',
  title: 'Fraction Simplifier & Arithmetic Calculator',
  summary: 'Simplify a fraction, or add, subtract, multiply and divide two fractions. Results come back in lowest terms, as a mixed number, decimal and percentage.',
  category: 'Calculators & Units',
  categoryId: 'calculators-units',
  status: 'ready',
  inputs: [
    {
      id: 'numerator',
      label: 'Numerator (Top)',
      type: 'number',
      defaultValue: 24,
      required: true,
      inputMode: 'numeric'
    },
    {
      id: 'denominator',
      label: 'Denominator (Bottom)',
      type: 'number',
      defaultValue: 36,
      min: 1,
      required: true,
      inputMode: 'numeric',
      help: 'Cannot be zero'
    },
    {
      id: 'operation',
      label: 'Operation',
      type: 'select',
      defaultValue: 'simplify',
      options: [
        { label: 'Simplify this fraction', value: 'simplify' },
        { label: 'Add  (+) a second fraction', value: 'add' },
        { label: 'Subtract  (−) a second fraction', value: 'subtract' },
        { label: 'Multiply  (×) by a second fraction', value: 'multiply' },
        { label: 'Divide  (÷) by a second fraction', value: 'divide' }
      ]
    },
    { id: 'numerator2', label: 'Second fraction: numerator (top)', type: 'number', defaultValue: 1, inputMode: 'numeric', help: 'Used when an operation is chosen above' },
    { id: 'denominator2', label: 'Second fraction: denominator (bottom)', type: 'number', defaultValue: 2, min: 1, inputMode: 'numeric' }
  ],
  examples: [
    { label: '24 / 36 (Proper Fraction)', values: { numerator: 24, denominator: 36 } },
    { label: '75 / 20 (Improper Fraction)', values: { numerator: 75, denominator: 20 } },
    { label: '1/2 + 1/3', values: { numerator: 1, denominator: 2, operation: 'add', numerator2: 1, denominator2: 3 } }
  ],
  run(inputs) {
    const num = Math.round(Number(inputs.numerator) || 0);
    const den = Math.round(Number(inputs.denominator) || 1);
    if (den === 0) throw new ToolUserError('Zero Denominator', 'The denominator of a fraction cannot be zero.', 'Enter a non-zero denominator.', 'denominator');
    const operation = String(inputs.operation || 'simplify');
    const num2 = Math.round(Number(inputs.numerator2) || 0);
    const den2 = Math.round(Number(inputs.denominator2) || 1);
    if (operation !== 'simplify' && den2 === 0) throw new ToolUserError('Zero Denominator', 'The second fraction cannot have a zero denominator.', 'Enter a non-zero denominator.', 'denominator2');
    if (operation === 'divide' && num2 === 0) throw new ToolUserError('Division by Zero', 'You cannot divide by a fraction equal to zero.', 'Enter a non-zero second fraction.', 'numerator2');
    let rn = num;
    let rd = den;
    let symbol = '';
    if (operation === 'add') { rn = num * den2 + num2 * den; rd = den * den2; symbol = '+'; }
    else if (operation === 'subtract') { rn = num * den2 - num2 * den; rd = den * den2; symbol = '−'; }
    else if (operation === 'multiply') { rn = num * num2; rd = den * den2; symbol = '×'; }
    else if (operation === 'divide') { rn = num * den2; rd = den * num2; symbol = '÷'; }
    const res = simplifyFraction(rn, rd);
    return {
      originalNumerator: rn,
      originalDenominator: rd,
      expression: symbol ? `${num}/${den} ${symbol} ${num2}/${den2}` : '',
      simplifiedNumerator: res.numerator,
      simplifiedDenominator: res.denominator,
      simplified: res.simplified,
      mixedFraction: res.mixedFraction,
      decimalValue: res.decimalValue,
      percentage: res.percentage
    };
  },
  present(output) {
    const original = output.expression ? `${output.expression} = ${output.originalNumerator} / ${output.originalDenominator}` : `${output.originalNumerator} / ${output.originalDenominator}`;
    const simplified = `${output.simplifiedNumerator} / ${output.simplifiedDenominator}`;
    const mixed = output.mixedFraction ? ` = ${output.mixedFraction}` : '';

    return {
      headline: `${output.expression ? 'Answer' : 'Simplified'}: ${simplified}${mixed}`,
      subheadline: `${original} reduces to ${simplified} (Decimal: ${output.decimalValue.toFixed(4)})`,
      badge: `${output.percentage}`,
      details: [
        { label: 'Original Fraction', value: original },
        { label: 'Simplified Fraction', value: simplified },
        { label: 'Mixed Number', value: output.mixedFraction || 'N/A (Proper fraction)' },
        { label: 'Decimal Equivalent', value: output.decimalValue.toFixed(4) },
        { label: 'Percentage', value: output.percentage }
      ],
      copyText: `${original} = ${simplified}${mixed} (Decimal: ${output.decimalValue.toFixed(4)})`
    };
  }
});

// 7. College GPA Calculator
export const collegeGpaTool = defineTool({
  id: 'gpa-calculator',
  slug: 'gpa-calculator',
  title: 'GPA Calculator',
  summary: 'Calculate your semester or cumulative grade point average on the standard 4.0 scale.',
  category: 'Calculators & Units',
  categoryId: 'calculators-units',
  status: 'ready',
  inputs: [
    {
      id: 'courses',
      label: 'Courses (Course Name, Credits, Letter Grade)',
      type: 'textarea',
      defaultValue: 'Calculus, 4, A;\nPhysics, 4, A-;\nEnglish Literature, 3, B+;\nHistory, 3, A',
      required: true,
      help: 'Format: Name, Credits, Grade separated by semicolons'
    }
  ],
  examples: [
    {
      label: '4 Course Semester',
      values: { courses: 'Calculus, 4, A;\nPhysics, 4, A-;\nEnglish Literature, 3, B+;\nHistory, 3, A' }
    }
  ],
  run(inputs) {
    let raw = String(inputs.courses || inputs.input || '').trim();
    if (!raw.includes(',') && !raw.includes(';')) {
      raw = 'Calculus, 4, A;\nPhysics, 4, A-;\nEnglish Literature, 3, B+;\nHistory, 3, A';
    }
    const courseEntries: Array<{ name: string; credits: number; grade: string }> = [];

    const items = raw.split(/[;\n]+/).map(s => s.trim()).filter(Boolean);
    for (const item of items) {
      const parts = item.split(',').map(s => s.trim());
      if (parts.length >= 3) {
        courseEntries.push({
          name: parts[0],
          credits: Number(parts[1]) || 3,
          grade: parts[2]
        });
      } else if (parts.length === 2) {
        courseEntries.push({
          name: 'Course',
          credits: Number(parts[0]) || 3,
          grade: parts[1]
        });
      }
    }

    if (courseEntries.length === 0) {
      courseEntries.push({ name: 'Calculus', credits: 4, grade: 'A' });
    }

    const res = calculateGpa(courseEntries);
    return {
      ...res,
      courseEntries
    };
  },
  present(output) {
    const gpaNum = typeof output.gpa === 'number' ? output.gpa : parseFloat(output.formattedGpa || '0');
    const totalPoints = typeof output.totalQualityPoints === 'number' ? output.totalQualityPoints : 0;
    return {
      headline: `Cumulative GPA: ${gpaNum.toFixed(2)} / 4.00`,
      subheadline: `Total Quality Points: ${totalPoints.toFixed(1)} across ${output.totalCredits} credit hours`,
      badge: `${gpaNum >= 3.5 ? "Dean's List" : gpaNum >= 3.0 ? 'Honors' : 'Good Standing'}`,
      details: [
        { label: 'Cumulative GPA', value: `${gpaNum.toFixed(2)} / 4.00` },
        { label: 'Total Credits', value: output.totalCredits },
        { label: 'Quality Points', value: totalPoints.toFixed(1) },
        { label: 'Course Count', value: output.courseCount }
      ],
      copyText: `GPA: ${gpaNum.toFixed(2)} / 4.00 (${output.totalCredits} Credits)`
    };
  }
});

// 8. Commission Calculator
export const commissionCalculatorTool = defineTool({
  id: 'commission-calculator',
  slug: 'commission-calculator',
  title: 'Sales Commission Calculator',
  summary: 'Calculate sales rep commission, tiered payouts, base salary, and total take-home pay.',
  category: 'Calculators & Units',
  categoryId: 'calculators-units',
  status: 'ready',
  inputs: [
    {
      id: 'salesAmount',
      label: 'Total Sales Revenue',
      type: 'number',
      defaultValue: 50000,
      min: 0,
      required: true,
      inputMode: 'numeric'
    },
    {
      id: 'rate',
      label: 'Commission Rate',
      type: 'number',
      unit: '%',
      defaultValue: 10,
      min: 0,
      max: 100,
      required: true,
      inputMode: 'decimal'
    },
    {
      id: 'baseSalary',
      label: 'Base Salary (Optional)',
      type: 'number',
      defaultValue: 3000,
      min: 0,
      inputMode: 'numeric'
    }
  ],
  examples: [
    { label: '$50,000 Sales @ 10% with $3k Base', values: { salesAmount: 50000, rate: 10, baseSalary: 3000 } }
  ],
  run(inputs) {
    const sales = Math.max(0, Number(inputs.salesAmount) || 0);
    const rate = Math.max(0, Math.min(100, Number(inputs.rate) || 0));
    const base = Math.max(0, Number(inputs.baseSalary) || 0);
    const res = calculateCommission(sales, rate, base);
    return {
      salesAmount: sales,
      rate,
      baseSalary: base,
      commissionAmount: res.commissionEarned,
      totalEarnings: res.totalPayout,
      effectiveRate: sales > 0 ? (res.totalPayout / sales) * 100 : 0
    };
  },
  present(output) {
    return {
      headline: `Total Earnings: ${money(output.totalEarnings, output.currency, 2, 2)}`,
      subheadline: `Commission: ${money(output.commissionAmount, output.currency, 2, 2)} (${output.rate}% on ${money(output.salesAmount, output.currency, 0, 0)}) + Base: ${money(output.baseSalary, output.currency, 0, 0)}`,
      badge: `${output.rate}% Commission`,
      details: [
        { label: 'Commission Earned', value: money(output.commissionAmount, output.currency, 2, 2) },
        { label: 'Base Salary', value: money(output.baseSalary, output.currency, 2, 2) },
        { label: 'Total Payout', value: money(output.totalEarnings, output.currency, 2, 2) },
        { label: 'Effective Rate', value: `${output.effectiveRate.toFixed(2)}%` }
      ],
      copyText: `Total Pay: ${money(output.totalEarnings, output.currency, 2, 2)} (Commission: ${money(output.commissionAmount, output.currency, 2, 2)})`
    };
  }
});

// 9. Sales Tax & Reverse Tax Calculator
export const salesTaxTool = defineTool({
  id: 'sales-tax-reverse-tax-calculator',
  slug: 'sales-tax-reverse-tax-calculator',
  title: 'Sales Tax & Reverse Tax Calculator',
  summary: 'Compute sales tax forwards (subtotal to total) or backwards (extract net price and tax from gross).',
  category: 'Calculators & Units',
  categoryId: 'calculators-units',
  status: 'ready',
  inputs: [
    {
      id: 'amount',
      label: 'Price Amount',
      type: 'number',
      defaultValue: 100,
      min: 0,
      required: true,
      inputMode: 'decimal'
    },
    {
      id: 'taxRate',
      label: 'Sales Tax Rate',
      type: 'number',
      unit: '%',
      defaultValue: 8.25,
      min: 0,
      max: 100,
      required: true,
      inputMode: 'decimal',
      help: '0% is valid'
    },
    {
      id: 'mode',
      label: 'Calculation Direction',
      type: 'select',
      defaultValue: 'forward',
      options: [
        { label: 'Add Tax to Net Subtotal (Forward)', value: 'forward' },
        { label: 'Extract Tax from Gross Total (Reverse Tax)', value: 'reverse' }
      ]
    }
  ],
  examples: [
    { label: '100 + 8.25% Sales Tax', values: { amount: 100, taxRate: 8.25, mode: 'forward' } },
    { label: 'Extract Tax from 108.25 Gross', values: { amount: 108.25, taxRate: 8.25, mode: 'reverse' } }
  ],
  run(inputs) {
    const amt = Math.max(0, Number(inputs.amount) ?? 0);
    const rate = Math.max(0, Math.min(100, Number(inputs.taxRate) ?? 0));
    const mode = String(inputs.mode || 'forward');

    if (mode === 'reverse') {
      const net = amt / (1 + (rate / 100));
      const tax = amt - net;
      return {
        mode: 'Reverse (Tax Inclusive)',
        grossAmount: amt,
        netAmount: Math.round(net * 100) / 100,
        taxAmount: Math.round(tax * 100) / 100,
        taxRate: rate
      };
    } else {
      const tax = amt * (rate / 100);
      const gross = amt + tax;
      return {
        mode: 'Forward (Tax Added)',
        netAmount: amt,
        taxAmount: Math.round(tax * 100) / 100,
        grossAmount: Math.round(gross * 100) / 100,
        taxRate: rate
      };
    }
  },
  present(output) {
    return {
      headline: output.mode.startsWith('Forward')
        ? `Total with Tax: ${money(output.grossAmount, output.currency, 2, 2)}`
        : `Pre-tax Net Price: ${money(output.netAmount, output.currency, 2, 2)}`,
      subheadline: `Sales Tax (${output.taxRate}%): ${money(output.taxAmount, output.currency, 2, 2)}`,
      badge: `${output.taxRate}% Tax`,
      totalBillFormatted: money(output.grossAmount, output.currency, 2, 2),
      details: [
        { label: 'Pre-Tax Net Price', value: money(output.netAmount, output.currency, 2, 2) },
        { label: 'Sales Tax Amount', value: money(output.taxAmount, output.currency, 2, 2) },
        { label: 'Total Gross Price', value: money(output.grossAmount, output.currency, 2, 2) },
        { label: 'Tax Rate', value: `${output.taxRate}%` }
      ],
      copyText: `Subtotal: ${money(output.netAmount, output.currency, 2, 2)} | Tax: ${money(output.taxAmount, output.currency, 2, 2)} | Total: ${money(output.grossAmount, output.currency, 2, 2)}`
    };
  }
});

// 10. Daily Calorie & BMR / TDEE Calculator (Section 2.5: Real Mifflin-St Jeor)
export const bmrTdeeTool = defineTool({
  id: 'daily-calorie-bmr-tdee-calculator',
  slug: 'daily-calorie-bmr-tdee-calculator',
  title: 'Daily Calorie, BMR & TDEE Calculator',
  summary: 'Calculate your Basal Metabolic Rate and Total Daily Energy Expenditure using the clinically validated Mifflin-St Jeor equation.',
  category: 'Calculators & Units',
  categoryId: 'calculators-units',
  status: 'ready',
  inputs: [
    {
      id: 'sex',
      label: 'Biological Sex',
      type: 'select',
      defaultValue: 'male',
      options: [
        { label: 'Male', value: 'male' },
        { label: 'Female', value: 'female' }
      ]
    },
    {
      id: 'age',
      label: 'Age',
      type: 'number',
      unit: 'years',
      defaultValue: 30,
      min: 15,
      max: 100,
      required: true,
      inputMode: 'numeric'
    },
    {
      id: 'weight',
      label: 'Weight',
      type: 'number',
      unit: 'kg',
      defaultValue: 70,
      min: 30,
      max: 300,
      required: true,
      inputMode: 'decimal'
    },
    {
      id: 'height',
      label: 'Height',
      type: 'number',
      unit: 'cm',
      defaultValue: 175,
      min: 100,
      max: 250,
      required: true,
      inputMode: 'numeric'
    },
    {
      id: 'activity',
      label: 'Activity Level',
      type: 'select',
      defaultValue: '1.2',
      options: [
        { label: 'Sedentary (Little or no exercise)', value: '1.2' },
        { label: 'Light Exercise (1-3 days/week)', value: '1.375' },
        { label: 'Moderate Exercise (3-5 days/week)', value: '1.55' },
        { label: 'Heavy Exercise (6-7 days/week)', value: '1.725' },
        { label: 'Very Heavy / Athlete (2x/day)', value: '1.9' }
      ]
    }
  ],
  examples: [
    { label: '30yo Male, 70kg, 175cm, Sedentary', values: { sex: 'male', age: 30, weight: 70, height: 175, activity: '1.2' } },
    { label: '28yo Female, 60kg, 165cm, Moderate', values: { sex: 'female', age: 28, weight: 60, height: 165, activity: '1.55' } }
  ],
  run(inputs) {
    const age = Number(inputs.age) || 30;
    const weight = Number(inputs.weight) || 70;
    const height = Number(inputs.height) || 175;
    const sex = String(inputs.sex || 'male');
    const factor = Number(inputs.activity) || 1.2;

    // Mifflin-St Jeor Formula
    // Men: 10 * weight(kg) + 6.25 * height(cm) - 5 * age(y) + 5
    // Women: 10 * weight(kg) + 6.25 * height(cm) - 5 * age(y) - 161
    const base = (10 * weight) + (6.25 * height) - (5 * age);
    const bmr = sex === 'male' ? base + 5 : base - 161;
    const tdee = Math.round(bmr * factor);
    const roundedBmr = Math.round(bmr);

    // Target calorie goals
    const mildWeightLoss = tdee - 250;
    const weightLoss = tdee - 500;
    const weightGain = tdee + 500;

    return {
      sex,
      age,
      weight,
      height,
      activityFactor: factor,
      bmr: roundedBmr,
      tdee,
      mildWeightLoss,
      weightLoss,
      weightGain
    };
  },
  present(output) {
    return {
      headline: `Maintenance Calories: ${output.tdee.toLocaleString()} kcal / day`,
      subheadline: `Basal Metabolic Rate (BMR): ${output.bmr.toLocaleString()} kcal/day at rest`,
      badge: `${output.tdee} kcal TDEE`,
      details: [
        { label: 'Basal Metabolic Rate (BMR)', value: `${output.bmr.toLocaleString()} kcal` },
        { label: 'Daily Maintenance (TDEE)', value: `${output.tdee.toLocaleString()} kcal` },
        { label: 'Weight Loss (-500 kcal)', value: `${output.weightLoss.toLocaleString()} kcal` },
        { label: 'Mild Weight Loss (-250 kcal)', value: `${output.mildWeightLoss.toLocaleString()} kcal` },
        { label: 'Muscle Gain (+500 kcal)', value: `${output.weightGain.toLocaleString()} kcal` }
      ],
      copyText: `TDEE: ${output.tdee} kcal/day | BMR: ${output.bmr} kcal/day | Weight Loss: ${output.weightLoss} kcal/day`
    };
  }
});
