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

import { formatMoney } from './currency';

export function calculateInvestmentGrowth(
  initialPrincipal: number,
  monthlyContribution: number,
  annualRatePercent: number,
  years: number,
  currency: string = 'INR'
): {
  finalBalance: number;
  totalContributed: number;
  totalInterestEarned: number;
  formattedBalance: string;
  formattedInterest: string;
  formattedPrincipal: string;
} {
  const r = (annualRatePercent / 100) / 12;
  const totalMonths = years * 12;
  let balance = initialPrincipal;
  let totalContributed = initialPrincipal;

  for (let m = 1; m <= totalMonths; m++) {
    balance = balance * (1 + r) + monthlyContribution;
    totalContributed += monthlyContribution;
  }

  const totalInterest = Math.max(0, balance - totalContributed);
  return {
    finalBalance: Math.round(balance * 100) / 100,
    totalContributed: Math.round(totalContributed * 100) / 100,
    totalInterestEarned: Math.round(totalInterest * 100) / 100,
    formattedBalance: formatMoney(balance, currency, { maximumFractionDigits: 0 }),
    formattedInterest: formatMoney(totalInterest, currency, { maximumFractionDigits: 0 }),
    formattedPrincipal: formatMoney(totalContributed, currency, { maximumFractionDigits: 0 })
  };
}

export function calculateSalary(
  hourlyRate: number,
  hoursPerWeek = 40,
  weeksPerYear = 52,
  currency: string = 'INR'
): {
  hourlyRate: number;
  weeklyPay: number;
  biweeklyPay: number;
  monthlyPay: number;
  annualSalary: number;
  formattedAnnual: string;
  formattedMonthly: string;
  formattedWeekly: string;
} {
  const annualSalary = hourlyRate * hoursPerWeek * weeksPerYear;
  const monthlyPay = annualSalary / 12;
  const weeklyPay = annualSalary / weeksPerYear;
  const biweeklyPay = weeklyPay * 2;

  return {
    hourlyRate,
    weeklyPay: Math.round(weeklyPay * 100) / 100,
    biweeklyPay: Math.round(biweeklyPay * 100) / 100,
    monthlyPay: Math.round(monthlyPay * 100) / 100,
    annualSalary: Math.round(annualSalary * 100) / 100,
    formattedAnnual: formatMoney(annualSalary, currency, { maximumFractionDigits: 0 }),
    formattedMonthly: formatMoney(monthlyPay, currency, { maximumFractionDigits: 0 }),
    formattedWeekly: formatMoney(weeklyPay, currency, { maximumFractionDigits: 0 })
  };
}


export function calculateBMRAndTDEE(
  weightKg: number,
  heightCm: number,
  age = 30,
  sex: 'male' | 'female' = 'male',
  activityLevel: 'sedentary' | 'light' | 'moderate' | 'active' | 'athlete' = 'moderate'
) {
  const w = Math.max(10, weightKg || 70);
  const h = Math.max(50, heightCm || 175);
  const a = Math.max(10, Math.min(120, age || 30));
  const isMale = sex !== 'female';

  // Mifflin-St Jeor formula
  const bmr = isMale
    ? 10 * w + 6.25 * h - 5 * a + 5
    : 10 * w + 6.25 * h - 5 * a - 161;

  const multipliers: Record<string, number> = {
    sedentary: 1.2,
    light: 1.375,
    moderate: 1.55,
    active: 1.725,
    athlete: 1.9,
  };

  const mult = multipliers[activityLevel] || 1.55;
  const tdee = bmr * mult;

  return {
    bmr: Math.round(bmr),
    tdee: Math.round(tdee),
    weightKg: w,
    heightCm: h,
    age: a,
    sex: isMale ? 'Male' : 'Female',
    activityLevel,
    weightLossDeficit250: Math.round(tdee - 250),
    weightLossDeficit500: Math.round(tdee - 500),
    weightGainSurplus300: Math.round(tdee + 300),
    formattedBMR: `${Math.round(bmr)} kcal/day`,
    formattedTDEE: `${Math.round(tdee)} kcal/day`,
  };
}
