export function calculateMortgage(principal: number, annualRate: number, years: number): {
  monthlyPayment: number;
  totalPayment: number;
  totalInterest: number;
  amortizationSummary: { year: number; balance: number; interestPaid: number; principalPaid: number }[];
  schedule: { year: number; balance: number; interestPaid: number; principalPaid: number }[];
} {
  const monthlyRate = (annualRate / 100) / 12;
  const numberOfPayments = years * 12;

  let monthlyPayment = 0;
  if (monthlyRate === 0) {
    monthlyPayment = principal / numberOfPayments;
  } else {
    monthlyPayment = (principal * monthlyRate * Math.pow(1 + monthlyRate, numberOfPayments)) /
      (Math.pow(1 + monthlyRate, numberOfPayments) - 1);
  }

  const totalPayment = monthlyPayment * numberOfPayments;
  const totalInterest = totalPayment - principal;

  const amortizationSummary = [];
  let balance = principal;
  for (let year = 1; year <= years; year++) {
    let yearInterest = 0;
    let yearPrincipal = 0;
    for (let month = 1; month <= 12; month++) {
      const interest = balance * monthlyRate;
      const principalPart = monthlyPayment - interest;
      yearInterest += interest;
      yearPrincipal += principalPart;
      balance = Math.max(0, balance - principalPart);
    }
    amortizationSummary.push({
      year,
      balance: Math.round(balance),
      interestPaid: Math.round(yearInterest),
      principalPaid: Math.round(yearPrincipal)
    });
  }

  return {
    monthlyPayment: Math.round(monthlyPayment * 100) / 100,
    totalPayment: Math.round(totalPayment * 100) / 100,
    totalInterest: Math.round(totalInterest * 100) / 100,
    amortizationSummary,
    schedule: amortizationSummary
  };
}

export function calculatePercentage(type: 'of' | 'increase' | 'ratio', val1: number, val2: number): number {
  if (type === 'of') {
    // What is val1 % of val2?
    return (val1 / 100) * val2;
  }
  if (type === 'increase') {
    // Percentage change from val1 to val2
    if (val1 === 0) return 0;
    return ((val2 - val1) / val1) * 100;
  }
  if (type === 'ratio') {
    // val1 is what % of val2?
    if (val2 === 0) return 0;
    return (val1 / val2) * 100;
  }
  return 0;
}

export function calculateProfitMargin(cost: number, revenue: number): {
  grossProfit: number;
  marginPercent: number;
  markupPercent: number;
} {
  const grossProfit = revenue - cost;
  const marginPercent = revenue > 0 ? (grossProfit / revenue) * 100 : 0;
  const markupPercent = cost > 0 ? (grossProfit / cost) * 100 : 0;

  return {
    grossProfit: Math.round(grossProfit * 100) / 100,
    marginPercent: Math.round(marginPercent * 100) / 100,
    markupPercent: Math.round(markupPercent * 100) / 100
  };
}

export function calculateBMI(weightKg: number, heightCm: number): {
  bmi: number;
  category: string;
} {
  if (heightCm <= 0 || weightKg <= 0) return { bmi: 0, category: 'Invalid' };
  const heightM = heightCm / 100;
  const bmi = Math.round((weightKg / (heightM * heightM)) * 10) / 10;

  let category = 'Normal weight';
  if (bmi < 18.5) category = 'Underweight';
  else if (bmi >= 25 && bmi < 29.9) category = 'Overweight';
  else if (bmi >= 30) category = 'Obese';

  return { bmi, category };
}

export function calculateSalesTax(amount: number, taxRatePercent: number, isReverse = false): {
  netAmount: number;
  taxAmount: number;
  grossAmount: number;
} {
  if (isReverse) {
    // amount is gross
    const netAmount = amount / (1 + taxRatePercent / 100);
    const taxAmount = amount - netAmount;
    return {
      netAmount: Math.round(netAmount * 100) / 100,
      taxAmount: Math.round(taxAmount * 100) / 100,
      grossAmount: amount
    };
  } else {
    // amount is net
    const taxAmount = (amount * taxRatePercent) / 100;
    const grossAmount = amount + taxAmount;
    return {
      netAmount: amount,
      taxAmount: Math.round(taxAmount * 100) / 100,
      grossAmount: Math.round(grossAmount * 100) / 100
    };
  }
}
