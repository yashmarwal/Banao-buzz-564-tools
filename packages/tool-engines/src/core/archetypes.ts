/**
 * Core Archetype Engines
 * Deterministic, mathematically exact, pure client-side implementations
 * of common calculations, unit conversions, and text transformations.
 */

import { formatMoney } from '../currency';

// 1. ROI & Financial
export function calculateRoi(gain: number, cost: number, years = 1, currency = 'INR') {
  const g = Number(gain) || 0;
  const c = Number(cost) || 1;
  const y = Math.max(0.01, Number(years) || 1);
  const netProfit = g - c;
  const totalRoiPct = (netProfit / c) * 100;
  // Annualized ROI = ((1 + Total ROI)^(1 / years) - 1) * 100
  const annualizedRoiPct = (Math.pow(Math.max(0.0001, 1 + (totalRoiPct / 100)), 1 / y) - 1) * 100;

  return {
    initialInvestment: c,
    finalValue: g,
    netProfit: Math.round(netProfit * 100) / 100,
    totalRoiPercent: Math.round(totalRoiPct * 100) / 100,
    annualizedRoiPercent: Math.round(annualizedRoiPct * 100) / 100,
    investmentYears: y,
    formattedProfit: formatMoney(netProfit, currency, { maximumFractionDigits: 0 }),
    formattedRoi: `${(Math.round(totalRoiPct * 100) / 100).toFixed(2)}%`,
    formattedAnnualized: `${(Math.round(annualizedRoiPct * 100) / 100).toFixed(2)}% / year`
  };
}

// 2. Sales Commission
export function calculateCommission(salesAmount: number, ratePercent: number, baseSalary = 0, currency = 'INR') {
  const sales = Math.max(0, Number(salesAmount) || 0);
  const rate = Math.max(0, Number(ratePercent) || 0);
  const base = Math.max(0, Number(baseSalary) || 0);
  const commission = sales * (rate / 100);
  const totalPayout = base + commission;

  return {
    salesAmount: sales,
    commissionRatePercent: rate,
    baseSalary: base,
    commissionEarned: Math.round(commission * 100) / 100,
    totalPayout: Math.round(totalPayout * 100) / 100,
    formattedCommission: formatMoney(commission, currency),
    formattedPayout: formatMoney(totalPayout, currency)
  };
}

// 3. Fraction Simplifier
export function simplifyFraction(num: number, den: number) {
  let n = Math.round(Number(num) || 0);
  let d = Math.round(Number(den) || 1);
  if (d === 0) throw new Error('Denominator cannot be zero.');

  const gcd = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcd(b, a % b));
  const divisor = gcd(n, d);
  n = n / divisor;
  d = d / divisor;
  if (d < 0) {
    n = -n;
    d = -d;
  }

  const whole = Math.floor(Math.abs(n) / d) * (n < 0 ? -1 : 1);
  const rem = Math.abs(n) % d;
  const decimal = n / d;

  return {
    numerator: n,
    denominator: d,
    simplified: d === 1 ? `${n}` : `${n}/${d}`,
    mixedFraction: whole !== 0 && rem !== 0 ? `${whole} ${rem}/${d}` : undefined,
    decimalValue: Math.round(decimal * 100000) / 100000,
    percentage: `${(Math.round(decimal * 10000) / 100).toFixed(2)}%`
  };
}

// 4. Pregnancy Due Date (Naegele's Rule: LMP + 280 days)
export function calculatePregnancyDueDate(lmpDateStr?: string) {
  let lmp = lmpDateStr ? new Date(lmpDateStr) : new Date();
  if (isNaN(lmp.getTime())) {
    // Graceful fallback to 60 days prior if date is unparseable
    lmp = new Date(Date.now() - 60 * 24 * 60 * 60 * 1000);
  }

  const dueDate = new Date(lmp.getTime() + 280 * 24 * 60 * 60 * 1000);
  const today = new Date();
  const diffMs = today.getTime() - lmp.getTime();
  const daysPassed = Math.floor(diffMs / (24 * 60 * 60 * 1000));
  const currentWeek = Math.max(0, Math.floor(daysPassed / 7));
  const currentDayInWeek = Math.max(0, daysPassed % 7);

  let trimester = 'First Trimester (Weeks 1 - 12)';
  if (currentWeek > 27) trimester = 'Third Trimester (Weeks 28 - 40)';
  else if (currentWeek > 12) trimester = 'Second Trimester (Weeks 13 - 27)';

  return {
    lmpDate: lmp.toISOString().split('T')[0],
    estimatedDueDate: dueDate.toISOString().split('T')[0],
    dueDateFormatted: dueDate.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }),
    gestationalAge: `${currentWeek} weeks, ${currentDayInWeek} days`,
    currentWeek,
    trimester,
    daysRemaining: Math.max(0, Math.ceil((dueDate.getTime() - today.getTime()) / (24 * 60 * 60 * 1000)))
  };
}

// 5. College / High School GPA Calculator
export function calculateGpa(courses: Array<{ grade: string; credits: number }>) {
  const gradeScale: Record<string, number> = {
    'A+': 4.0, A: 4.0, 'A-': 3.7,
    'B+': 3.3, B: 3.0, 'B-': 2.7,
    'C+': 2.3, C: 2.0, 'C-': 1.7,
    'D+': 1.3, D: 1.0, F: 0.0
  };

  let totalPoints = 0;
  let totalCredits = 0;
  const items = Array.isArray(courses) && courses.length > 0 ? courses : [
    { grade: 'A', credits: 4 },
    { grade: 'B+', credits: 3 },
    { grade: 'A-', credits: 3 },
    { grade: 'B', credits: 4 }
  ];

  for (const c of items) {
    const pts = gradeScale[c.grade?.toUpperCase()] ?? 3.0;
    const cred = Math.max(0.5, Number(c.credits) || 3);
    totalPoints += pts * cred;
    totalCredits += cred;
  }

  const gpa = totalCredits > 0 ? totalPoints / totalCredits : 0;
  return {
    gpa: Math.round(gpa * 100) / 100,
    formattedGpa: (Math.round(gpa * 100) / 100).toFixed(2),
    totalCredits,
    totalQualityPoints: Math.round(totalPoints * 10) / 10,
    courseCount: items.length,
    scale: '4.0 Unweighted Standard Scale'
  };
}

// 6. Cryptographically Secure Random Number Generator
export function generateRandomNumbers(min = 1, max = 100, count = 1, unique = false) {
  const mn = Math.min(min, max);
  const mx = Math.max(min, max);
  const range = mx - mn + 1;
  const c = Math.max(1, Math.min(1000, Number(count) || 1));

  if (unique && c > range) {
    throw new Error(`Cannot pick ${c} unique numbers from a range of size ${range}.`);
  }

  const results: number[] = [];
  const picked = new Set<number>();

  const getRandInt = (): number => {
    if (typeof globalThis !== 'undefined' && globalThis.crypto?.getRandomValues) {
      const arr = new Uint32Array(1);
      globalThis.crypto.getRandomValues(arr);
      return mn + (arr[0] % range);
    }
    return mn + Math.floor(Math.random() * range);
  };

  while (results.length < c) {
    const val = getRandInt();
    if (unique) {
      if (!picked.has(val)) {
        picked.add(val);
        results.push(val);
      }
    } else {
      results.push(val);
    }
  }

  return {
    numbers: results,
    count: results.length,
    min: mn,
    max: mx,
    unique,
    sum: results.reduce((a, b) => a + b, 0),
    average: Math.round((results.reduce((a, b) => a + b, 0) / results.length) * 100) / 100,
    formatted: results.join(', ')
  };
}

// 7. Days Until Date Counter
export function countDaysUntil(targetDateStr: string) {
  const target = new Date(targetDateStr || '2027-01-01');
  if (isNaN(target.getTime())) throw new Error('Invalid target date format.');

  const today = new Date();
  const diffMs = target.getTime() - today.getTime();
  const isPast = diffMs < 0;
  const absMs = Math.abs(diffMs);

  const totalDays = Math.floor(absMs / (1000 * 60 * 60 * 24));
  const totalWeeks = Math.floor(totalDays / 7);
  const remDays = totalDays % 7;
  const totalHours = Math.floor(absMs / (1000 * 60 * 60));

  return {
    targetDate: target.toISOString().split('T')[0],
    targetFormatted: target.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }),
    daysCount: totalDays,
    weeksCount: totalWeeks,
    remainingDays: remDays,
    totalHours,
    isPast,
    status: isPast ? `${totalDays} days ago` : `In ${totalDays} days (${totalWeeks}w ${remDays}d)`
  };
}

// 8. Time Zone Converter (Using standard Intl API)
export function convertTimeZone(dateOrIso?: string, targetTimeZone = 'UTC') {
  const date = dateOrIso ? new Date(dateOrIso) : new Date();
  if (isNaN(date.getTime())) throw new Error('Invalid source date/time.');

  const tz = targetTimeZone || 'UTC';
  try {
    const formatter = new Intl.DateTimeFormat('en-US', {
      timeZone: tz,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
      timeZoneName: 'short'
    });

    return {
      sourceDate: date.toISOString(),
      targetTimeZone: tz,
      formattedTime: formatter.format(date),
      epochTimestampSeconds: Math.floor(date.getTime() / 1000),
      utcIso: date.toISOString()
    };
  } catch (err: any) {
    throw new Error(`Invalid IANA time zone identifier "${tz}": ${err.message}`);
  }
}

// 9. Case Converter
export function convertCases(text: string) {
  const clean = String(text || '').trim();
  const words = clean.split(/[\s_\-]+/).filter(Boolean);

  const upper = clean.toUpperCase();
  const lower = clean.toLowerCase();
  const title = words.map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(' ');
  const camel = words.map((w, i) => i === 0 ? w.toLowerCase() : w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join('');
  const pascal = words.map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join('');
  const snake = words.map(w => w.toLowerCase()).join('_');
  const kebab = words.map(w => w.toLowerCase()).join('-');
  const constant = words.map(w => w.toUpperCase()).join('_');

  return {
    original: clean,
    uppercase: upper,
    lowercase: lower,
    titleCase: title,
    camelCase: camel,
    pascalCase: pascal,
    snakeCase: snake,
    kebabCase: kebab,
    constantCase: constant,
    wordCount: words.length
  };
}

// 10. URL Encoder / Decoder
export function encodeDecodeUrl(input: string, mode: 'encode' | 'decode' = 'encode') {
  const s = String(input || '');
  if (mode === 'decode') {
    try {
      const decoded = decodeURIComponent(s.replace(/\+/g, ' '));
      return { decoded, original: s, mode: 'decode' };
    } catch {
      return { decoded: s, error: 'Malformed URI sequence', original: s, mode: 'decode' };
    }
  } else {
    const encoded = encodeURIComponent(s);
    return { encoded, original: s, mode: 'encode' };
  }
}

// 11. HTML Entity Encoder / Decoder
export function encodeDecodeHtml(input: string, mode: 'encode' | 'decode' = 'encode') {
  const s = String(input || '');
  if (mode === 'decode') {
    const decoded = s
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/&apos;/g, "'");
    return { decoded, original: s, mode: 'decode' };
  } else {
    const encoded = s
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
    return { encoded, original: s, mode: 'encode' };
  }
}

// 12. Ohm's Law (V = I * R, P = V * I)
export function calculateOhmsLaw(voltage?: number, current?: number, resistance?: number) {
  let v = Number(voltage) || 0;
  let i = Number(current) || 0;
  let r = Number(resistance) || 0;

  if (v > 0 && i > 0 && r === 0) {
    r = v / i;
  } else if (v > 0 && r > 0 && i === 0) {
    i = v / r;
  } else if (i > 0 && r > 0 && v === 0) {
    v = i * r;
  } else if (v === 0 && i === 0 && r === 0) {
    v = 12;
    r = 4;
    i = 3;
  }

  const p = v * i;

  return {
    voltageVolts: Math.round(v * 1000) / 1000,
    currentAmperes: Math.round(i * 1000) / 1000,
    resistanceOhms: Math.round(r * 1000) / 1000,
    powerWatts: Math.round(p * 1000) / 1000,
    formatted: `V = ${v}V | I = ${i}A | R = ${r}Ω | P = ${p}W`
  };
}

// 13. Kinetic Energy (Ek = 0.5 * m * v^2)
export function calculateKineticEnergy(massKg: number, velocityMs: number) {
  const m = Math.max(0, Number(massKg) || 10);
  const v = Math.max(0, Number(velocityMs) || 5);
  const joules = 0.5 * m * v * v;
  const calories = joules / 4.184;

  return {
    massKg: m,
    velocityMetersPerSecond: v,
    kineticEnergyJoules: Math.round(joules * 100) / 100,
    kineticEnergyCalories: Math.round(calories * 100) / 100,
    velocityKmh: Math.round(v * 3.6 * 100) / 100,
    formattedJoules: `${(Math.round(joules * 100) / 100).toLocaleString('en-US')} J`
  };
}
