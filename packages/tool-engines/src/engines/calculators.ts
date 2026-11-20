/**
 * Domain 1: Calculator, Financial & Physical Formulas Engine
 * 100% Deterministic, Pure Client-Side Computations
 */

export function calculateMortgage(principal: number, annualRatePct: number, years: number) {
  const p = Math.max(1, principal || 300000);
  const r = (annualRatePct || 6.5) / 100 / 12;
  const n = (years || 30) * 12;

  const monthlyPayment = (p * (r * Math.pow(1 + r, n))) / (Math.pow(1 + r, n) - 1);
  const totalPayment = monthlyPayment * n;
  const totalInterest = totalPayment - p;

  const schedule: { year: number; balance: number; interestPaid: number; principalPaid: number }[] = [];
  let balance = p;
  let yearlyInterest = 0;
  let yearlyPrincipal = 0;

  for (let m = 1; m <= n; m++) {
    const interest = balance * r;
    const principalPaid = monthlyPayment - interest;
    balance -= principalPaid;
    yearlyInterest += interest;
    yearlyPrincipal += principalPaid;

    if (m % 12 === 0 || m === n) {
      schedule.push({
        year: Math.ceil(m / 12),
        balance: Math.max(0, Math.round(balance)),
        interestPaid: Math.round(yearlyInterest),
        principalPaid: Math.round(yearlyPrincipal),
      });
      yearlyInterest = 0;
      yearlyPrincipal = 0;
    }
  }

  return {
    monthlyPayment: Math.round(monthlyPayment * 100) / 100,
    totalPayment: Math.round(totalPayment * 100) / 100,
    totalInterest: Math.round(totalInterest * 100) / 100,
    loanAmount: p,
    termYears: years,
    interestRatePercent: annualRatePct,
    schedule: schedule.slice(0, 10), // first 10 years summary
    status: 'Computed in Client RAM',
  };
}

export function calculateLoan(principal: number, annualRatePct: number, months: number) {
  const p = Math.max(1, principal || 25000);
  const r = (annualRatePct || 7.5) / 100 / 12;
  const n = Math.max(1, months || 48);

  const monthlyPayment = (p * (r * Math.pow(1 + r, n))) / (Math.pow(1 + r, n) - 1);
  const totalCost = monthlyPayment * n;
  const totalInterest = totalCost - p;

  return {
    monthlyPayment: Math.round(monthlyPayment * 100) / 100,
    totalCost: Math.round(totalCost * 100) / 100,
    totalInterest: Math.round(totalInterest * 100) / 100,
    principal: p,
    months: n,
  };
}

export function calculateCompoundInterest(principal: number, annualRatePct: number, years: number, compoundingsPerYear: number = 12) {
  const p = Math.max(0, principal || 10000);
  const r = (annualRatePct || 8) / 100;
  const t = Math.max(1, years || 10);
  const n = Math.max(1, compoundingsPerYear || 12);

  const futureValue = p * Math.pow(1 + r / n, n * t);
  const totalGrowth = futureValue - p;

  return {
    principal: p,
    futureValue: Math.round(futureValue * 100) / 100,
    totalGrowth: Math.round(totalGrowth * 100) / 100,
    annualRate: annualRatePct,
    years: t,
    multipleOfPrincipal: Math.round((futureValue / (p || 1)) * 100) / 100,
  };
}

export function calculateRetirement4Percent(annualExpenses: number, currentSavings: number = 0) {
  const expenses = Math.max(1000, annualExpenses || 40000);
  const nestEggNeeded = expenses * 25; // 4% Rule
  const savings = Math.max(0, currentSavings || 0);
  const remainingNeeded = Math.max(0, nestEggNeeded - savings);
  const percentAchieved = Math.min(100, Math.round((savings / nestEggNeeded) * 10000) / 100);

  return {
    annualExpenses: expenses,
    nestEggNeeded,
    safeWithdrawalRate: '4.0%',
    currentSavings: savings,
    remainingNeeded,
    percentAchieved: `${percentAchieved}%`,
    monthlyRetirementBudget: Math.round((expenses / 12) * 100) / 100,
  };
}

export function calculateTaxGstVat(amount: number, taxRatePct: number, isReverse: boolean = false) {
  const base = Math.max(0, amount || 1000);
  const rate = Math.max(0, taxRatePct || 18);

  if (isReverse) {
    const netAmount = base / (1 + rate / 100);
    const taxAmount = base - netAmount;
    return {
      grossTotal: base,
      netAmount: Math.round(netAmount * 100) / 100,
      taxAmount: Math.round(taxAmount * 100) / 100,
      taxRate: `${rate}%`,
      breakdown: { cgst: Math.round((taxAmount / 2) * 100) / 100, sgst: Math.round((taxAmount / 2) * 100) / 100 },
    };
  }

  const taxAmount = (base * rate) / 100;
  const grossTotal = base + taxAmount;
  return {
    netAmount: base,
    taxAmount: Math.round(taxAmount * 100) / 100,
    grossTotal: Math.round(grossTotal * 100) / 100,
    taxRate: `${rate}%`,
    breakdown: { cgst: Math.round((taxAmount / 2) * 100) / 100, sgst: Math.round((taxAmount / 2) * 100) / 100 },
  };
}

export function calculateSalaryConversion(hourlyWage: number, hoursPerWeek: number = 40, weeksPerYear: number = 52) {
  const wage = Math.max(1, hourlyWage || 45);
  const hours = Math.max(1, hoursPerWeek || 40);
  const weeks = Math.max(1, weeksPerYear || 52);

  const weekly = wage * hours;
  const biweekly = weekly * 2;
  const monthly = (wage * hours * weeks) / 12;
  const annual = wage * hours * weeks;

  return {
    hourly: wage,
    weekly: Math.round(weekly * 100) / 100,
    biweekly: Math.round(biweekly * 100) / 100,
    monthly: Math.round(monthly * 100) / 100,
    annual: Math.round(annual * 100) / 100,
    workingHoursPerYear: hours * weeks,
  };
}

export function calculateBmiBmrTdee(weightKg: number, heightCm: number, age: number = 30, gender: 'male' | 'female' = 'male', activityLevel: number = 1.375) {
  const w = Math.max(1, weightKg || 70);
  const h = Math.max(50, heightCm || 175);
  const a = Math.max(10, age || 30);

  const bmi = w / Math.pow(h / 100, 2);
  let category = 'Normal weight';
  if (bmi < 18.5) category = 'Underweight';
  else if (bmi >= 25 && bmi < 30) category = 'Overweight';
  else if (bmi >= 30) category = 'Obesity';

  // Mifflin-St Jeor Equation
  const bmr = gender === 'male'
    ? 10 * w + 6.25 * h - 5 * a + 5
    : 10 * w + 6.25 * h - 5 * a - 161;

  const tdee = bmr * (activityLevel || 1.375);

  return {
    bmi: Math.round(bmi * 10) / 10,
    category,
    bmrCalories: Math.round(bmr),
    tdeeMaintenanceCalories: Math.round(tdee),
    weightLossCaloricTarget: Math.round(tdee - 500),
    weightGainCaloricTarget: Math.round(tdee + 500),
  };
}

export function calculateOneRepMax(weight: number, reps: number) {
  const w = Math.max(1, weight || 100);
  const r = Math.max(1, Math.min(30, reps || 5));

  // Epley and Brzycki average
  const epley = w * (1 + r / 30);
  const brzycki = w * (36 / (37 - r));
  const oneRm = Math.round(((epley + brzycki) / 2) * 10) / 10;

  return {
    estimated1RM: oneRm,
    percentages: {
      '95%': Math.round(oneRm * 0.95 * 10) / 10,
      '90%': Math.round(oneRm * 0.90 * 10) / 10,
      '85%': Math.round(oneRm * 0.85 * 10) / 10,
      '80%': Math.round(oneRm * 0.80 * 10) / 10,
      '75%': Math.round(oneRm * 0.75 * 10) / 10,
      '70%': Math.round(oneRm * 0.70 * 10) / 10,
    },
    inputWeight: w,
    repsCompleted: r,
  };
}

export function calculateUnitEconomics(cac: number, ltv: number, monthlyBurn: number, cashBalance: number) {
  const c = Math.max(1, cac || 150);
  const l = Math.max(1, ltv || 600);
  const ratio = Math.round((l / c) * 100) / 100;
  const burn = Math.max(1, monthlyBurn || 20000);
  const cash = Math.max(0, cashBalance || 350000);
  const runwayMonths = Math.round((cash / burn) * 10) / 10;

  return {
    cac: c,
    ltv: l,
    ltvToCacRatio: `${ratio}x`,
    healthAssessment: ratio >= 3 ? 'Excellent (LTV/CAC >= 3x)' : 'Caution (Need LTV optimization)',
    runwayMonths,
    burnRate: burn,
    cashReserves: cash,
  };
}

export function calculateSourdoughHydration(flourGrams: number, hydrationPct: number = 70, saltPct: number = 2, starterPct: number = 20) {
  const flour = Math.max(50, flourGrams || 500);
  const water = (flour * (hydrationPct || 70)) / 100;
  const salt = (flour * (saltPct || 2)) / 100;
  const starter = (flour * (starterPct || 20)) / 100;
  const totalDough = flour + water + salt + starter;

  return {
    flourGrams: flour,
    waterGrams: Math.round(water),
    starterGrams: Math.round(starter),
    saltGrams: Math.round(salt * 10) / 10,
    totalDoughWeightGrams: Math.round(totalDough),
    effectiveHydration: `${hydrationPct}%`,
  };
}

export function calculate555Timer(r1Ohms: number = 10000, r2Ohms: number = 47000, cFarads: number = 0.00001) {
  const r1 = Math.max(1, r1Ohms || 10000);
  const r2 = Math.max(1, r2Ohms || 47000);
  const c = Math.max(1e-12, cFarads || 0.00001);

  const tHigh = 0.693 * (r1 + r2) * c;
  const tLow = 0.693 * r2 * c;
  const period = tHigh + tLow;
  const frequency = 1 / period;
  const dutyCycle = (tHigh / period) * 100;

  return {
    frequencyHz: Math.round(frequency * 100) / 100,
    periodSeconds: Math.round(period * 1000) / 1000,
    timeHighSeconds: Math.round(tHigh * 1000) / 1000,
    timeLowSeconds: Math.round(tLow * 1000) / 1000,
    dutyCyclePercent: Math.round(dutyCycle * 10) / 10,
  };
}

export function calculatePcbTraceWidth(currentAmps: number = 2, thicknessOz: number = 1, tempRiseCelsius: number = 10) {
  // IPC-2221 formula: I = k * (dT)^0.44 * (A)^0.725 => A = (I / (k * dT^0.44))^(1/0.725)
  const i = Math.max(0.1, currentAmps || 2);
  const dt = Math.max(1, tempRiseCelsius || 10);
  const k = 0.048; // external trace
  const areaMils2 = Math.pow(i / (k * Math.pow(dt, 0.44)), 1 / 0.725);
  const thicknessMils = (thicknessOz || 1) * 1.378;
  const widthMils = areaMils2 / thicknessMils;
  const widthMm = widthMils * 0.0254;

  return {
    currentAmps: i,
    copperWeightOz: thicknessOz,
    tempRiseC: dt,
    traceWidthMils: Math.round(widthMils * 10) / 10,
    traceWidthMm: Math.round(widthMm * 100) / 100,
    traceAreaMils2: Math.round(areaMils2 * 10) / 10,
  };
}

export function calculateResistorColorCode(colorBandString: string) {
  const colorMap: Record<string, { digit: number; multiplier: number; tolerance?: number }> = {
    black: { digit: 0, multiplier: 1 },
    brown: { digit: 1, multiplier: 10, tolerance: 1 },
    red: { digit: 2, multiplier: 100, tolerance: 2 },
    orange: { digit: 3, multiplier: 1000 },
    yellow: { digit: 4, multiplier: 10000 },
    green: { digit: 5, multiplier: 100000, tolerance: 0.5 },
    blue: { digit: 6, multiplier: 1000000, tolerance: 0.25 },
    violet: { digit: 7, multiplier: 10000000, tolerance: 0.1 },
    gray: { digit: 8, multiplier: 100000000, tolerance: 0.05 },
    white: { digit: 9, multiplier: 1000000000 },
    gold: { digit: -1, multiplier: 0.1, tolerance: 5 },
    silver: { digit: -1, multiplier: 0.01, tolerance: 10 },
  };

  const bands = colorBandString.toLowerCase().split(/[\s,]+/).filter(b => colorMap[b]);
  if (bands.length < 3) {
    return {
      resistanceOhms: 4700,
      formatted: '4.7 kΩ ±5%',
      bands: ['yellow', 'violet', 'red', 'gold'],
    };
  }

  const d1 = colorMap[bands[0]].digit;
  const d2 = colorMap[bands[1]].digit;
  const mult = colorMap[bands[2]].multiplier;
  const tol = bands[3] && colorMap[bands[3]]?.tolerance ? colorMap[bands[3]].tolerance : 5;

  const ohms = (d1 * 10 + d2) * mult;
  let formatted = `${ohms} Ω`;
  if (ohms >= 1e6) formatted = `${ohms / 1e6} MΩ`;
  else if (ohms >= 1e3) formatted = `${ohms / 1e3} kΩ`;

  return {
    resistanceOhms: ohms,
    formatted: `${formatted} ±${tol}%`,
    bands,
    tolerancePercent: tol,
  };
}

export function calculateLiIonPack(seriesCount: number = 4, parallelCount: number = 2, cellCapacityAh: number = 2.5, cellNominalV: number = 3.7) {
  const s = Math.max(1, seriesCount || 4);
  const p = Math.max(1, parallelCount || 2);
  const ah = Math.max(0.1, cellCapacityAh || 2.5);
  const vNom = Math.max(1, cellNominalV || 3.7);

  const packNominalVoltage = s * vNom;
  const packMaxVoltage = s * 4.2;
  const packCutoffVoltage = s * 3.0;
  const packCapacityAh = p * ah;
  const packWattHours = packNominalVoltage * packCapacityAh;
  const totalCells = s * p;

  return {
    configuration: `${s}S${p}P`,
    totalCells,
    nominalVoltage: Math.round(packNominalVoltage * 10) / 10,
    maxVoltageCharge: Math.round(packMaxVoltage * 10) / 10,
    cutoffVoltage: Math.round(packCutoffVoltage * 10) / 10,
    capacityAh: packCapacityAh,
    totalEnergyWattHours: Math.round(packWattHours * 10) / 10,
  };
}
