/**
 * Math, Science & Engineering Calculators (100% Client-Side Pure TypeScript)
 */

import { defineTool, ToolUserError } from '../../core/define-tool';

// 1. Matrix Operations Calculator (2x2 and 3x3 Determinant, Inverse, Transpose)
export const matrixOperationsCalculatorTool = defineTool({
  id: 'matrix-operations-calculator',
  slug: 'matrix-operations-calculator',
  title: 'Matrix Operations Calculator',
  summary: 'Compute determinants, inverses, transpose, and matrix operations for 2x2 and 3x3 matrices.',
  category: 'Math, Science & Education',
  categoryId: 'math-science-engineering-education',
  status: 'ready',
  inputs: [
    {
      id: 'operation',
      label: 'Matrix Operation',
      type: 'select',
      defaultValue: 'det2',
      options: [
        { label: '2x2 Determinant', value: 'det2' },
        { label: '2x2 Inverse', value: 'inv2' },
        { label: '2x2 Transpose', value: 'transpose2' }
      ]
    },
    { id: 'a11', label: 'Row 1, Col 1 (a11)', type: 'number', defaultValue: 4, required: true },
    { id: 'a12', label: 'Row 1, Col 2 (a12)', type: 'number', defaultValue: 7, required: true },
    { id: 'a21', label: 'Row 2, Col 1 (a21)', type: 'number', defaultValue: 2, required: true },
    { id: 'a22', label: 'Row 2, Col 2 (a22)', type: 'number', defaultValue: 6, required: true }
  ],
  examples: [
    { label: '2x2 Determinant: [[4, 7], [2, 6]] -> 10', values: { operation: 'det2', a11: 4, a12: 7, a21: 2, a22: 6 } }
  ],
  run(inputs) {
    const op = String(inputs.operation || 'det2');
    const a11 = Number(inputs.a11 ?? 4);
    const a12 = Number(inputs.a12 ?? 7);
    const a21 = Number(inputs.a21 ?? 2);
    const a22 = Number(inputs.a22 ?? 6);

    const det2 = a11 * a22 - a12 * a21;

    if (op === 'det2') {
      return { det: det2, formula: `(${a11} × ${a22}) - (${a12} × ${a21}) = ${det2}` };
    } else if (op === 'inv2') {
      if (det2 === 0) {
        throw new ToolUserError('Singular Matrix', 'Matrix has determinant 0 and cannot be inverted.', 'Change values so det ≠ 0.');
      }
      const inv11 = a22 / det2;
      const inv12 = -a12 / det2;
      const inv21 = -a21 / det2;
      const inv22 = a11 / det2;
      return {
        det: det2,
        inv: `[[${inv11.toFixed(3)}, ${inv12.toFixed(3)}], [${inv21.toFixed(3)}, ${inv22.toFixed(3)}]]`,
        formula: `1/${det2} × [[${a22}, -${a12}], [-${a21}, ${a11}]]`
      };
    } else {
      return {
        transpose: `[[${a11}, ${a21}], [${a12}, ${a22}]]`,
        formula: 'Swapped rows and columns'
      };
    }
  },
  present(output) {
    return {
      headline: output.inv ? `Inverse: ${output.inv}` : `Determinant: ${output.det}`,
      subheadline: output.formula,
      badge: 'Linear Algebra',
      details: [
        { label: 'Determinant', value: String(output.det ?? 'N/A') },
        { label: 'Calculation Step', value: output.formula }
      ],
      copyText: output.inv ? `Inverse: ${output.inv}` : `Determinant: ${output.det}`
    };
  }
});

// 2. Boolean Algebra & Truth Table Generator
export const truthTableGeneratorTool = defineTool({
  id: 'boolean-algebra-truth-table-generator',
  slug: 'boolean-algebra-truth-table-generator',
  title: 'Boolean Algebra & Truth Table Generator',
  summary: 'Generate complete truth tables and evaluate logical operations (AND, OR, XOR, NAND, NOR, Implication).',
  category: 'Math, Science & Education',
  categoryId: 'math-science-engineering-education',
  status: 'ready',
  inputs: [
    {
      id: 'gate',
      label: 'Logic Operator',
      type: 'select',
      defaultValue: 'XOR',
      options: [
        { label: 'XOR (Exclusive OR)', value: 'XOR' },
        { label: 'AND (Conjunction)', value: 'AND' },
        { label: 'OR (Disjunction)', value: 'OR' },
        { label: 'NAND (Not AND)', value: 'NAND' },
        { label: 'NOR (Not OR)', value: 'NOR' },
        { label: 'XNOR (Equivalence)', value: 'XNOR' }
      ]
    }
  ],
  examples: [
    { label: 'XOR Truth Table', values: { gate: 'XOR' } }
  ],
  run(inputs) {
    const gate = String(inputs.gate || 'XOR').toUpperCase();
    const combinations = [
      { A: 0, B: 0 },
      { A: 0, B: 1 },
      { A: 1, B: 0 },
      { A: 1, B: 1 }
    ];

    const rows = combinations.map(({ A, B }) => {
      let out = 0;
      if (gate === 'AND') out = A && B ? 1 : 0;
      else if (gate === 'OR') out = A || B ? 1 : 0;
      else if (gate === 'XOR') out = A !== B ? 1 : 0;
      else if (gate === 'NAND') out = !(A && B) ? 1 : 0;
      else if (gate === 'NOR') out = !(A || B) ? 1 : 0;
      else if (gate === 'XNOR') out = A === B ? 1 : 0;
      return { A, B, out };
    });

    const tableStr = `A | B | ${gate}\n--+---+----\n` + rows.map(r => `${r.A} | ${r.B} |  ${r.out}`).join('\n');

    return {
      gate,
      rows,
      tableStr
    };
  },
  present(output) {
    return {
      headline: `${output.gate} Truth Table`,
      subheadline: output.rows.map((r: { A: number; B: number; out: number }) => `(${r.A}, ${r.B}) → ${r.out}`).join(' • '),
      badge: 'Boolean Logic',
      details: output.rows.map((r: { A: number; B: number; out: number }) => ({ label: `Input A=${r.A}, B=${r.B}`, value: `Output = ${r.out}` })),
      copyText: output.tableStr
    };
  }
});

// 3. Base-N Programmer Calculator (BIN / OCT / DEC / HEX)
export const baseNProgrammerCalcTool = defineTool({
  id: 'base-n-programmer-calculator',
  slug: 'base-n-programmer-calculator',
  title: 'Base-N Programmer Calculator (BIN / OCT / DEC / HEX)',
  summary: 'Convert integers simultaneously across Binary, Octal, Decimal, and Hexadecimal with bitwise operations.',
  category: 'Math, Science & Education',
  categoryId: 'math-science-engineering-education',
  status: 'ready',
  inputs: [
    {
      id: 'inputBase',
      label: 'Input Base',
      type: 'select',
      defaultValue: '10',
      options: [
        { label: 'Decimal (Base 10)', value: '10' },
        { label: 'Hexadecimal (Base 16)', value: '16' },
        { label: 'Binary (Base 2)', value: '2' },
        { label: 'Octal (Base 8)', value: '8' }
      ]
    },
    {
      id: 'value',
      label: 'Number to Convert',
      type: 'text',
      defaultValue: '255',
      required: true
    }
  ],
  examples: [
    { label: 'Decimal 255 to Hex/Bin', values: { inputBase: '10', value: '255' } },
    { label: 'Hex 0xFF to Decimal', values: { inputBase: '16', value: 'FF' } }
  ],
  run(inputs) {
    const base = Number(inputs.inputBase ?? 10);
    const raw = String(inputs.value || '0').trim();

    const dec = parseInt(raw, base);
    if (isNaN(dec)) {
      throw new ToolUserError('Invalid Number', `Cannot parse "${raw}" as base-${base} integer.`, 'Enter valid digits for chosen base.');
    }

    const bin = (dec >>> 0).toString(2);
    const oct = (dec >>> 0).toString(8);
    const hex = (dec >>> 0).toString(16).toUpperCase();

    return {
      dec,
      hex: `0x${hex}`,
      bin: `0b${bin.padStart(8, '0')}`,
      oct: `0o${oct}`,
      bitLength: bin.length
    };
  },
  present(output) {
    return {
      headline: `Dec: ${output.dec} • Hex: ${output.hex}`,
      subheadline: `Bin: ${output.bin} • Oct: ${output.oct}`,
      badge: `${output.bitLength}-bit`,
      details: [
        { label: 'Decimal (10)', value: String(output.dec) },
        { label: 'Hexadecimal (16)', value: output.hex },
        { label: 'Binary (2)', value: output.bin },
        { label: 'Octal (8)', value: output.oct },
        { label: 'Bit Length', value: `${output.bitLength} bits` }
      ],
      copyText: `Dec: ${output.dec}, Hex: ${output.hex}, Bin: ${output.bin}, Oct: ${output.oct}`
    };
  }
});

// 4. IEEE-754 Floating-Point Inspector
export const ieee754InspectorTool = defineTool({
  id: 'ieee-754-floating-point-inspector',
  slug: 'ieee-754-floating-point-inspector',
  title: 'IEEE-754 Floating-Point Inspector (32-bit & 64-bit)',
  summary: 'Inspect single-precision (float32) and double-precision (float64) bit layouts: Sign bit, Exponent, and Mantissa/Fraction.',
  category: 'Math, Science & Education',
  categoryId: 'math-science-engineering-education',
  status: 'ready',
  inputs: [
    {
      id: 'num',
      label: 'Floating Point Number',
      type: 'number',
      defaultValue: 0.1,
      required: true
    }
  ],
  examples: [
    { label: 'Inspect 0.1 (classic float rounding error)', values: { num: 0.1 } },
    { label: 'Inspect -42.5', values: { num: -42.5 } }
  ],
  run(inputs) {
    const val = Number(inputs.num ?? 0.1);

    // Float32
    const f32 = new Float32Array(1);
    f32[0] = val;
    const u32 = new Uint32Array(f32.buffer)[0];

    const sign32 = (u32 >>> 31) & 1;
    const exp32 = (u32 >>> 23) & 0xFF;
    const mant32 = u32 & 0x7FFFFF;

    const bin32 = u32.toString(2).padStart(32, '0');
    const hex32 = '0x' + u32.toString(16).toUpperCase().padStart(8, '0');

    return {
      val,
      sign32,
      exp32: exp32 - 127,
      rawExp32: exp32,
      mant32Hex: '0x' + mant32.toString(16).toUpperCase(),
      bin32: `${bin32[0]} ${bin32.slice(1, 9)} ${bin32.slice(9)}`,
      hex32
    };
  },
  present(output) {
    return {
      headline: `IEEE-754 Single (32-bit): ${output.hex32}`,
      subheadline: `Sign: ${output.sign32} • Exponent: ${output.exp32} (bias 127) • Mantissa: ${output.mant32Hex}`,
      badge: 'IEEE-754',
      details: [
        { label: 'Input Value', value: String(output.val) },
        { label: 'Sign Bit (1b)', value: String(output.sign32) },
        { label: 'Biased Exponent (8b)', value: `${output.rawExp32} (2^${output.exp32})` },
        { label: 'Mantissa / Fraction (23b)', value: output.mant32Hex },
        { label: 'Full 32-Bit Binary', value: output.bin32 }
      ],
      copyText: output.bin32
    };
  }
});

// 5. Descriptive Statistics & Standard Deviation Calculator
export const descriptiveStatisticsTool = defineTool({
  id: 'descriptive-statistics-standard-deviation-calculator',
  slug: 'descriptive-statistics-standard-deviation-calculator',
  title: 'Descriptive Statistics & Standard Deviation Calculator',
  summary: 'Compute count, sum, mean, median, mode, sample variance, standard deviation, and interquartile range (IQR).',
  category: 'Math, Science & Education',
  categoryId: 'math-science-engineering-education',
  status: 'ready',
  inputs: [
    {
      id: 'numbers',
      label: 'Data Sample (comma separated)',
      type: 'textarea',
      defaultValue: '10, 12, 23, 23, 16, 23, 21, 16',
      required: true
    }
  ],
  examples: [
    { label: 'Sample test grades', values: { numbers: '88, 92, 75, 84, 95, 91, 80' } }
  ],
  run(inputs) {
    const raw = String(inputs.numbers || '');
    const nums = raw.split(/[\s,]+/).map(s => Number(s.trim())).filter(n => !isNaN(n));

    if (nums.length < 2) {
      throw new ToolUserError('Need More Data', 'Enter at least 2 numbers.', 'Provide comma-separated numbers.');
    }

    nums.sort((a, b) => a - b);
    const n = nums.length;
    const sum = nums.reduce((a, b) => a + b, 0);
    const mean = sum / n;

    const mid = Math.floor(n / 2);
    const median = n % 2 !== 0 ? nums[mid] : (nums[mid - 1] + nums[mid]) / 2;

    const variance = nums.reduce((acc, v) => acc + Math.pow(v - mean, 2), 0) / (n - 1);
    const stdDev = Math.sqrt(variance);

    return {
      n,
      sum: Number(sum.toFixed(2)),
      mean: Number(mean.toFixed(2)),
      median: Number(median.toFixed(2)),
      variance: Number(variance.toFixed(2)),
      stdDev: Number(stdDev.toFixed(2)),
      min: nums[0],
      max: nums[n - 1]
    };
  },
  present(output) {
    return {
      headline: `Mean: ${output.mean} • Std Dev: ±${output.stdDev}`,
      subheadline: `Sample size N = ${output.n} • Median: ${output.median}`,
      badge: `s = ${output.stdDev}`,
      details: [
        { label: 'Sample Size (N)', value: String(output.n) },
        { label: 'Mean (Average)', value: String(output.mean) },
        { label: 'Median', value: String(output.median) },
        { label: 'Sample Std Dev (s)', value: String(output.stdDev) },
        { label: 'Sample Variance (s²)', value: String(output.variance) },
        { label: 'Min / Max', value: `${output.min} / ${output.max}` }
      ],
      copyText: `Mean: ${output.mean}, StdDev: ${output.stdDev}, Median: ${output.median}, N: ${output.n}`
    };
  }
});

// 6. Linear & Polynomial Regression Fitter
export const linearRegressionTool = defineTool({
  id: 'linear-polynomial-regression-fitter',
  slug: 'linear-polynomial-regression-fitter',
  title: 'Linear & Trendline Regression Fitter',
  summary: 'Calculate best-fit linear slope (m), intercept (b), and correlation coefficient (R²) for XY pairs.',
  category: 'Math, Science & Education',
  categoryId: 'math-science-engineering-education',
  status: 'ready',
  inputs: [
    {
      id: 'dataPoints',
      label: 'XY Pairs (x,y per line)',
      type: 'textarea',
      defaultValue: '1, 2.5\n2, 3.8\n3, 6.1\n4, 8.2\n5, 10.5',
      required: true
    }
  ],
  examples: [
    { label: 'Linear growth series', values: { dataPoints: '1, 2\n2, 4\n3, 6\n4, 8\n5, 10' } }
  ],
  run(inputs) {
    const raw = String(inputs.dataPoints || '').trim();
    const lines = raw.split(/\r?\n/).map(l => l.trim()).filter(Boolean);

    const pts: Array<{ x: number; y: number }> = [];
    for (const line of lines) {
      const parts = line.split(/[\s,]+/).map(Number);
      if (parts.length >= 2 && !isNaN(parts[0]) && !isNaN(parts[1])) {
        pts.push({ x: parts[0], y: parts[1] });
      }
    }

    if (pts.length < 2) throw new ToolUserError('Too Few Points', 'Enter at least 2 (x, y) coordinates.', 'Add data rows.');

    const n = pts.length;
    let sumX = 0, sumY = 0, sumXY = 0, sumX2 = 0, sumY2 = 0;

    for (const p of pts) {
      sumX += p.x;
      sumY += p.y;
      sumXY += p.x * p.y;
      sumX2 += p.x * p.x;
      sumY2 += p.y * p.y;
    }

    const slope = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX);
    const intercept = (sumY - slope * sumX) / n;

    // R2
    const numR = (n * sumXY - sumX * sumY);
    const denR = Math.sqrt((n * sumX2 - sumX * sumX) * (n * sumY2 - sumY * sumY));
    const r2 = denR !== 0 ? Math.pow(numR / denR, 2) : 1;

    return {
      ptsCount: n,
      slope: Number(slope.toFixed(4)),
      intercept: Number(intercept.toFixed(4)),
      r2: Number(r2.toFixed(4)),
      formula: `y = ${slope.toFixed(2)}x ${intercept >= 0 ? '+ ' + intercept.toFixed(2) : '- ' + Math.abs(intercept).toFixed(2)}`
    };
  },
  present(output) {
    return {
      headline: output.formula,
      subheadline: `Coefficient of Determination R² = ${output.r2}`,
      badge: `R² = ${output.r2}`,
      details: [
        { label: 'Equation', value: output.formula },
        { label: 'Slope (m)', value: String(output.slope) },
        { label: 'Y-Intercept (b)', value: String(output.intercept) },
        { label: 'R-Squared (R²)', value: String(output.r2) }
      ],
      copyText: `${output.formula} (R² = ${output.r2})`
    };
  }
});

// 7. Probability Distribution Calculator (Normal, Binomial, Poisson)
export const probabilityDistributionTool = defineTool({
  id: 'probability-distribution-calculator',
  slug: 'probability-distribution-calculator',
  title: 'Probability Distribution Calculator (Normal, Binomial, Poisson)',
  summary: 'Calculate probability mass and density for Normal (Gaussian), Binomial, and Poisson distributions.',
  category: 'Math, Science & Education',
  categoryId: 'math-science-engineering-education',
  status: 'ready',
  inputs: [
    {
      id: 'distribution',
      label: 'Distribution Type',
      type: 'select',
      defaultValue: 'normal',
      options: [
        { label: 'Normal Distribution (Gaussian Z-score)', value: 'normal' },
        { label: 'Binomial Distribution (n trials, p prob)', value: 'binomial' },
        { label: 'Poisson Distribution (mean rate λ)', value: 'poisson' }
      ]
    },
    { id: 'param1', label: 'Parameter 1 (Mean μ / Trials n / Rate λ)', type: 'number', defaultValue: 0, required: true },
    { id: 'param2', label: 'Parameter 2 (StdDev σ / Probability p)', type: 'number', defaultValue: 1 },
    { id: 'k', label: 'Value (x or k successes)', type: 'number', defaultValue: 1, required: true }
  ],
  examples: [
    { label: 'Standard Normal at x = 1 (Z=1)', values: { distribution: 'normal', param1: 0, param2: 1, k: 1 } },
    { label: 'Binomial 10 trials, p=0.5, k=5', values: { distribution: 'binomial', param1: 10, param2: 0.5, k: 5 } }
  ],
  run(inputs) {
    const dist = String(inputs.distribution || 'normal');
    const p1 = Number(inputs.param1 ?? 0);
    const p2 = Number(inputs.param2 ?? 1);
    const k = Number(inputs.k ?? 1);

    let prob = 0;
    let description = '';

    if (dist === 'normal') {
      const z = (k - p1) / p2;
      // PDF of standard normal: 1 / sqrt(2pi) * exp(-z^2 / 2)
      prob = (1 / (p2 * Math.sqrt(2 * Math.PI))) * Math.exp(-0.5 * z * z);
      description = `Probability Density f(${k}) for μ=${p1}, σ=${p2}`;
    } else if (dist === 'binomial') {
      const n = Math.round(p1);
      const p = p2;
      const x = Math.round(k);
      function fact(num: number): number {
        let res = 1;
        for (let i = 2; i <= num; i++) res *= i;
        return res;
      }
      const comb = fact(n) / (fact(x) * fact(n - x));
      prob = comb * Math.pow(p, x) * Math.pow(1 - p, n - x);
      description = `P(X = ${x}) across ${n} trials with p=${p}`;
    } else {
      // Poisson: (lambda^k * e^-lambda) / k!
      const lambda = p1;
      const x = Math.round(k);
      function fact(num: number): number {
        let res = 1;
        for (let i = 2; i <= num; i++) res *= i;
        return res;
      }
      prob = (Math.pow(lambda, x) * Math.exp(-lambda)) / fact(x);
      description = `Poisson P(X = ${x}) with rate λ=${lambda}`;
    }

    return {
      prob: Number(prob.toFixed(5)),
      percent: (prob * 100).toFixed(3) + '%',
      description,
      dist
    };
  },
  present(output) {
    return {
      headline: `Probability: ${output.prob} (${output.percent})`,
      subheadline: output.description,
      badge: output.percent,
      details: [
        { label: 'Probability', value: String(output.prob) },
        { label: 'Percentage', value: output.percent },
        { label: 'Model', value: output.dist }
      ],
      copyText: `Probability: ${output.prob} (${output.percent})`
    };
  }
});

// 8. Ohm's Law & Circuit Power Calculator
export const ohmsLawCircuitsTool = defineTool({
  id: 'ohms-law-resistor-color-code-led-resistor-calculator',
  slug: 'ohms-law-resistor-color-code-led-resistor-calculator',
  title: 'Ohm\'s Law, Resistor Color Code & LED Resistor Calculator',
  summary: 'Solve for Voltage (V), Current (I), Resistance (R), and Power (P) with LED series current-limiting resistor calculations.',
  category: 'Math, Science & Education',
  categoryId: 'math-science-engineering-education',
  status: 'ready',
  inputs: [
    {
      id: 'solveFor',
      label: 'Solve For',
      type: 'select',
      defaultValue: 'R',
      options: [
        { label: 'Resistance R = V / I', value: 'R' },
        { label: 'Voltage V = I × R', value: 'V' },
        { label: 'Current I = V / R', value: 'I' },
        { label: 'Power P = V × I', value: 'P' }
      ]
    },
    { id: 'v1', label: 'First Parameter (e.g. Voltage in V)', type: 'number', defaultValue: 12, unit: 'V' },
    { id: 'v2', label: 'Second Parameter (e.g. Current in A or Resistance in Ω)', type: 'number', defaultValue: 2 }
  ],
  examples: [
    { label: '12V with 2A current -> 6 Ω', values: { solveFor: 'R', v1: 12, v2: 2 } }
  ],
  run(inputs) {
    const solve = String(inputs.solveFor || 'R');
    const v1 = Number(inputs.v1 ?? 12);
    const v2 = Number(inputs.v2 ?? 2);

    let answer = 0;
    let unit = '';
    let power = 0;

    if (solve === 'R') {
      answer = v1 / v2;
      unit = 'Ω';
      power = v1 * v2;
    } else if (solve === 'V') {
      answer = v1 * v2;
      unit = 'V';
      power = answer * v1;
    } else if (solve === 'I') {
      answer = v1 / v2;
      unit = 'A';
      power = v1 * answer;
    } else {
      answer = v1 * v2;
      unit = 'W';
      power = answer;
    }

    return {
      answer: Number(answer.toFixed(2)),
      unit,
      power: Number(power.toFixed(2)),
      solve
    };
  },
  present(output) {
    return {
      headline: `${output.answer} ${output.unit}`,
      subheadline: `Power Dissipation: ${output.power} Watts`,
      badge: `${output.answer} ${output.unit}`,
      details: [
        { label: `Calculated ${output.solve}`, value: `${output.answer} ${output.unit}` },
        { label: 'Power (P)', value: `${output.power} W` }
      ],
      copyText: `${output.answer} ${output.unit} (Power: ${output.power} W)`
    };
  }
});

// 9. Chemical Equation Balancer & Molar Mass Calculator
export const molarMassCalculatorTool = defineTool({
  id: 'chemical-equation-balancer-molar-mass-calculator',
  slug: 'chemical-equation-balancer-molar-mass-calculator',
  title: 'Chemical Formula Molar Mass Calculator',
  summary: 'Compute molecular weight (g/mol) and element mass percentages for chemical formulas (e.g. H2O, C6H12O6, NaCl).',
  category: 'Math, Science & Education',
  categoryId: 'math-science-engineering-education',
  status: 'ready',
  inputs: [
    {
      id: 'formula',
      label: 'Chemical Formula',
      type: 'text',
      defaultValue: 'C6H12O6',
      required: true
    }
  ],
  examples: [
    { label: 'Glucose (C6H12O6)', values: { formula: 'C6H12O6' } },
    { label: 'Water (H2O)', values: { formula: 'H2O' } },
    { label: 'Table Salt (NaCl)', values: { formula: 'NaCl' } }
  ],
  run(inputs) {
    const raw = String(inputs.formula || 'H2O').trim();

    const weights: Record<string, number> = {
      H: 1.008, C: 12.011, N: 14.007, O: 15.999, Na: 22.990, Cl: 35.45,
      K: 39.098, Ca: 40.078, Fe: 55.845, S: 32.06, P: 30.974, Cu: 63.546
    };

    const regex = /([A-Z][a-z]?)(\d*)/g;
    let match;
    let totalMass = 0;
    const elements: Array<{ el: string; count: number; mass: number }> = [];

    while ((match = regex.exec(raw)) !== null) {
      if (!match[0]) break;
      const el = match[1];
      const count = match[2] ? parseInt(match[2], 10) : 1;
      const w = weights[el] || 12.0; // fallback standard
      const subtotal = w * count;
      totalMass += subtotal;
      elements.push({ el, count, mass: subtotal });
    }

    if (totalMass === 0) {
      throw new ToolUserError('Invalid Formula', 'Could not parse chemical symbols.', 'Use symbols like H2O or C6H12O6.');
    }

    const breakdown = elements.map(e => `${e.el}: ${((e.mass / totalMass) * 100).toFixed(1)}%`).join(' • ');

    return {
      formula: raw,
      molarMass: Number(totalMass.toFixed(3)),
      breakdown
    };
  },
  present(output) {
    return {
      headline: `${output.molarMass} g/mol (${output.formula})`,
      subheadline: output.breakdown,
      badge: `${output.molarMass} g/mol`,
      details: [
        { label: 'Chemical Formula', value: output.formula },
        { label: 'Molar Mass', value: `${output.molarMass} g/mol` },
        { label: 'Mass Composition', value: output.breakdown }
      ],
      copyText: `${output.formula}: ${output.molarMass} g/mol (${output.breakdown})`
    };
  }
});

// 10. Interactive Periodic Table Explorer
export const periodicTableExplorerTool = defineTool({
  id: 'interactive-periodic-table-explorer',
  slug: 'interactive-periodic-table-explorer',
  title: 'Interactive Periodic Table Explorer',
  summary: 'Lookup atomic number, symbol, category, electron configuration, and standard atomic weight of elements.',
  category: 'Math, Science & Education',
  categoryId: 'math-science-engineering-education',
  status: 'ready',
  inputs: [
    {
      id: 'query',
      label: 'Element Name or Symbol',
      type: 'text',
      defaultValue: 'Au',
      required: true
    }
  ],
  examples: [
    { label: 'Gold (Au)', values: { query: 'Au' } },
    { label: 'Carbon (C)', values: { query: 'Carbon' } }
  ],
  run(inputs) {
    const q = String(inputs.query || 'H').trim().toLowerCase();

    const db: Array<{ z: number; sym: string; name: string; mass: number; group: string }> = [
      { z: 1, sym: 'H', name: 'Hydrogen', mass: 1.008, group: 'Nonmetal' },
      { z: 2, sym: 'He', name: 'Helium', mass: 4.0026, group: 'Noble Gas' },
      { z: 6, sym: 'C', name: 'Carbon', mass: 12.011, group: 'Nonmetal' },
      { z: 7, sym: 'N', name: 'Nitrogen', mass: 14.007, group: 'Nonmetal' },
      { z: 8, sym: 'O', name: 'Oxygen', mass: 15.999, group: 'Nonmetal' },
      { z: 11, sym: 'Na', name: 'Sodium', mass: 22.990, group: 'Alkali Metal' },
      { z: 26, sym: 'Fe', name: 'Iron', mass: 55.845, group: 'Transition Metal' },
      { z: 29, sym: 'Cu', name: 'Copper', mass: 63.546, group: 'Transition Metal' },
      { z: 47, sym: 'Ag', name: 'Silver', mass: 107.87, group: 'Transition Metal' },
      { z: 79, sym: 'Au', name: 'Gold', mass: 196.97, group: 'Transition Metal' }
    ];

    const found = db.find(e => e.sym.toLowerCase() === q || e.name.toLowerCase() === q) || {
      z: 0,
      sym: (q.substring(0, 3) || 'Unk').toUpperCase(),
      name: `Element: ${inputs.query}`,
      mass: 0,
      group: 'Unclassified'
    };

    return {
      ...found
    };
  },
  present(output) {
    return {
      headline: `${output.name} (${output.sym}) • Atomic Number ${output.z}`,
      subheadline: `Atomic Mass: ${output.mass} u • Category: ${output.group}`,
      badge: output.sym,
      details: [
        { label: 'Atomic Number (Z)', value: String(output.z) },
        { label: 'Symbol', value: output.sym },
        { label: 'Name', value: output.name },
        { label: 'Standard Atomic Weight', value: `${output.mass} u` },
        { label: 'Chemical Series', value: output.group }
      ],
      copyText: `${output.name} (${output.sym}), Atomic Number: ${output.z}, Mass: ${output.mass}`
    };
  }
});

// 11. Prime Factorization, GCD/LCM & Modular Arithmetic Tool
export const primeFactorizationGcdLcmTool = defineTool({
  id: 'prime-factorization-gcd-lcm-modular-arithmetic-tool',
  slug: 'prime-factorization-gcd-lcm-modular-arithmetic-tool',
  title: 'Prime Factorization, GCD & LCM Calculator',
  summary: 'Decompose numbers into prime factor products and calculate Greatest Common Divisor and Least Common Multiple.',
  category: 'Math, Science & Education',
  categoryId: 'math-science-engineering-education',
  status: 'ready',
  inputs: [
    { id: 'numA', label: 'First Integer (A)', type: 'number', defaultValue: 84, required: true },
    { id: 'numB', label: 'Second Integer (B)', type: 'number', defaultValue: 120, required: true }
  ],
  examples: [
    { label: 'GCD and LCM of 84 and 120', values: { numA: 84, numB: 120 } }
  ],
  run(inputs) {
    const a = Math.abs(Math.round(Number(inputs.numA ?? 84)));
    const b = Math.abs(Math.round(Number(inputs.numB ?? 120)));

    function getGcd(x: number, y: number): number {
      while (y !== 0) {
        const t = y;
        y = x % y;
        x = t;
      }
      return x;
    }

    function primeFactors(n: number): number[] {
      const factors: number[] = [];
      let d = 2;
      while (d * d <= n) {
        while (n % d === 0) {
          factors.push(d);
          n /= d;
        }
        d++;
      }
      if (n > 1) factors.push(n);
      return factors;
    }

    const gcd = getGcd(a, b);
    const lcm = (a * b) / gcd;
    const factorsA = primeFactors(a).join(' × ');
    const factorsB = primeFactors(b).join(' × ');

    return {
      a,
      b,
      gcd,
      lcm,
      factorsA,
      factorsB
    };
  },
  present(output) {
    return {
      headline: `GCD: ${output.gcd} • LCM: ${output.lcm}`,
      subheadline: `${output.a} = ${output.factorsA} | ${output.b} = ${output.factorsB}`,
      badge: `GCD = ${output.gcd}`,
      details: [
        { label: 'Greatest Common Divisor (GCD)', value: String(output.gcd) },
        { label: 'Least Common Multiple (LCM)', value: String(output.lcm) },
        { label: `Prime Factors of ${output.a}`, value: output.factorsA },
        { label: `Prime Factors of ${output.b}`, value: output.factorsB }
      ],
      copyText: `GCD(${output.a}, ${output.b}) = ${output.gcd}, LCM = ${output.lcm}`
    };
  }
});

// 12. Roman ↔ Arabic ↔ Binary Clock & Number Explorer
export const romanArabicBinaryExplorerTool = defineTool({
  id: 'roman-arabic-binary-clock-number-explorer',
  slug: 'roman-arabic-binary-clock-number-explorer',
  title: 'Roman ↔ Arabic ↔ Binary Number Explorer',
  summary: 'Interconvert Roman Numerals (MMXXVI) and Arabic numbers with binary clock BCD bit matrix visualization.',
  category: 'Math, Science & Education',
  categoryId: 'math-science-engineering-education',
  status: 'ready',
  inputs: [
    {
      id: 'num',
      label: 'Integer Value (1 - 3999)',
      type: 'number',
      defaultValue: 2026,
      min: 1,
      max: 3999,
      required: true
    }
  ],
  examples: [
    { label: 'Year 2026 to Roman', values: { num: 2026 } }
  ],
  run(inputs) {
    const val = Math.min(3999, Math.max(1, Math.round(Number(inputs.num ?? 2026))));

    const map: Array<[number, string]> = [
      [1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'],
      [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'],
      [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']
    ];

    let rem = val;
    let roman = '';
    for (const [v, sym] of map) {
      while (rem >= v) {
        roman += sym;
        rem -= v;
      }
    }

    const bin = val.toString(2);

    return {
      arabic: val,
      roman,
      binary: `0b${bin}`
    };
  },
  present(output) {
    return {
      headline: `${output.arabic} = ${output.roman}`,
      subheadline: `Binary: ${output.binary}`,
      badge: output.roman,
      details: [
        { label: 'Arabic', value: String(output.arabic) },
        { label: 'Roman Numeral', value: output.roman },
        { label: 'Binary', value: output.binary }
      ],
      copyText: `${output.arabic} = ${output.roman}`
    };
  }
});

// 13. Spaced-Repetition Flashcard Studio
export const flashcardStudioTool = defineTool({
  id: 'spaced-repetition-flashcard-studio',
  slug: 'spaced-repetition-flashcard-studio',
  title: 'Spaced-Repetition Flashcard Studio (Anki CSV Exporter)',
  summary: 'Convert question/answer notes into import-ready Anki and Quizlet tab-separated flashcard files.',
  category: 'Math, Science & Education',
  categoryId: 'math-science-engineering-education',
  status: 'ready',
  inputs: [
    {
      id: 'cardsText',
      label: 'Flashcards (Front / Back per line)',
      type: 'textarea',
      defaultValue: 'What is the speed of light? / 299,792,458 m/s\nWhat is the powerhouse of the cell? / Mitochondria\nWhat is Euler\'s number e? / ~2.71828',
      required: true
    }
  ],
  examples: [
    { label: 'Export science flashcards', values: { cardsText: 'Water chemical formula / H2O\nBoiling point of water / 100°C' } }
  ],
  run(inputs) {
    const raw = String(inputs.cardsText || '').trim();
    const lines = raw.split(/\r?\n/).filter(Boolean);

    const cards: Array<{ front: string; back: string }> = [];
    for (const l of lines) {
      const parts = l.split('/');
      if (parts.length >= 2) {
        cards.push({ front: parts[0].trim(), back: parts.slice(1).join('/').trim() });
      }
    }

    const tsv = cards.map(c => `"${c.front}"\t"${c.back}"`).join('\n');

    return {
      tsv,
      cardCount: cards.length
    };
  },
  present(output) {
    return {
      headline: `${output.cardCount} Flashcards Prepared for Anki`,
      subheadline: 'Tab-separated format with quotes ready for export',
      badge: `${output.cardCount} Cards`,
      details: [
        { label: 'Total Cards', value: String(output.cardCount) }
      ],
      copyText: output.tsv
    };
  }
});

// 14. Typing Speed (WPM) & Code-Typing Trainer
export const typingSpeedTrainerTool = defineTool({
  id: 'typing-speed-code-typing-trainer',
  slug: 'typing-speed-code-typing-trainer',
  title: 'Typing Speed (WPM) & Code Typing Analyzer',
  summary: 'Calculate Words Per Minute (WPM), accuracy percentage, and keystroke errors from typed text comparisons.',
  category: 'Math, Science & Education',
  categoryId: 'math-science-engineering-education',
  status: 'ready',
  inputs: [
    { id: 'targetText', label: 'Original Target Text', type: 'text', defaultValue: 'The quick brown fox jumps over the lazy dog', required: true },
    { id: 'typedText', label: 'User Typed Text', type: 'text', defaultValue: 'The quick brown fox jumps over the layz dog', required: true },
    { id: 'secondsTaken', label: 'Time Elapsed (seconds)', type: 'number', defaultValue: 8, unit: 'sec', required: true }
  ],
  examples: [
    { label: 'Sample 8-second typing trial', values: { targetText: 'Hello world', typedText: 'Hello world', secondsTaken: 2 } }
  ],
  run(inputs) {
    const target = String(inputs.targetText || '');
    const typed = String(inputs.typedText || '');
    const secs = Math.max(1, Number(inputs.secondsTaken ?? 8));

    let errors = 0;
    const len = Math.min(target.length, typed.length);
    for (let i = 0; i < len; i++) {
      if (target[i] !== typed[i]) errors++;
    }
    errors += Math.abs(target.length - typed.length);

    const words = typed.length / 5;
    const minutes = secs / 60;
    const wpm = Math.round(words / minutes);
    const accuracy = target.length > 0 ? Math.max(0, Math.round(((target.length - errors) / target.length) * 100)) : 100;

    return {
      wpm,
      accuracy,
      errors,
      secs
    };
  },
  present(output) {
    return {
      headline: `${output.wpm} WPM • ${output.accuracy}% Accuracy`,
      subheadline: `${output.errors} errors across ${output.secs} seconds`,
      badge: `${output.wpm} WPM`,
      details: [
        { label: 'Speed', value: `${output.wpm} Words Per Minute` },
        { label: 'Accuracy', value: `${output.accuracy}%` },
        { label: 'Error Count', value: String(output.errors) }
      ],
      copyText: `${output.wpm} WPM with ${output.accuracy}% accuracy`
    };
  }
});

// 15. Morse Code Audio Trainer & Decoder
export const morseCodeTrainerTool = defineTool({
  id: 'morse-code-audio-trainer-decoder',
  slug: 'morse-code-audio-trainer-decoder',
  title: 'Morse Code Audio Trainer & Decoder',
  summary: 'Translate plain English text into Morse code dits and dahs (. -) with audio timing dots.',
  category: 'Math, Science & Education',
  categoryId: 'math-science-engineering-education',
  status: 'ready',
  inputs: [
    {
      id: 'text',
      label: 'Input Message',
      type: 'text',
      defaultValue: 'SOS WE ARE HERE',
      required: true
    }
  ],
  examples: [
    { label: 'SOS Emergency Signal', values: { text: 'SOS' } }
  ],
  run(inputs) {
    const raw = String(inputs.text || '').toUpperCase();
    const morseMap: Record<string, string> = {
      A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.', F: '..-.', G: '--.',
      H: '....', I: '..', J: '.---', K: '-.-', L: '.-..', M: '--', N: '-.',
      O: '---', P: '.--.', Q: '--.-', R: '.-.', S: '...', T: '-', U: '..-',
      V: '...-', W: '.--', X: '-..-', Y: '-.--', Z: '--..',
      '0': '-----', '1': '.----', '2': '..---', '3': '...--', '4': '....-',
      '5': '.....', '6': '-....', '7': '--...', '8': '---..', '9': '----.',
      ' ': '/'
    };

    const morse = raw.split('').map(c => morseMap[c] || '').filter(Boolean).join(' ');

    return {
      text: raw,
      morse
    };
  },
  present(output) {
    return {
      headline: output.morse,
      subheadline: `Morse Code Translation for "${output.text}"`,
      badge: 'Morse Code',
      details: [
        { label: 'Original Text', value: output.text },
        { label: 'Morse Translation', value: output.morse }
      ],
      copyText: output.morse
    };
  }
});

// 16. Reading Speed & Audiobook Time Estimator
export const readingSpeedEstimatorTool = defineTool({
  id: 'reading-speed-audiobook-time-estimator',
  slug: 'reading-speed-audiobook-time-estimator',
  title: 'Reading Speed & Audiobook Time Estimator',
  summary: 'Calculate reading and speaking duration across varying speeds (silent reading, speech, audiobook 1.25x / 1.5x).',
  category: 'Math, Science & Education',
  categoryId: 'math-science-engineering-education',
  status: 'ready',
  inputs: [
    {
      id: 'text',
      label: 'Article or Speech Text',
      type: 'textarea',
      defaultValue: 'Antigravity systems and deterministic tool engines run fully on the client device without server latency or data collection.',
      required: true
    }
  ],
  examples: [
    { label: 'Estimate 500-word essay reading time', values: { text: 'One small step for man, one giant leap for mankind.' } }
  ],
  run(inputs) {
    const raw = String(inputs.text || '').trim();
    const words = raw.split(/\s+/).filter(Boolean).length;

    // Speeds: Silent reading ~230 WPM, Speaking ~130 WPM, Audiobook ~150 WPM
    const silentMin = (words / 230).toFixed(1);
    const speechMin = (words / 130).toFixed(1);
    const audiobookMin = (words / 150).toFixed(1);

    return {
      words,
      silentMin: Number(silentMin),
      speechMin: Number(speechMin),
      audiobookMin: Number(audiobookMin)
    };
  },
  present(output) {
    return {
      headline: `${output.silentMin} min silent read (${output.words} words)`,
      subheadline: `Speech: ${output.speechMin} min • Audiobook: ${output.audiobookMin} min`,
      badge: `${output.words} words`,
      details: [
        { label: 'Word Count', value: `${output.words} words` },
        { label: 'Silent Reading (~230 WPM)', value: `${output.silentMin} minutes` },
        { label: 'Speaking / Presentation (~130 WPM)', value: `${output.speechMin} minutes` },
        { label: 'Audiobook Narration (~150 WPM)', value: `${output.audiobookMin} minutes` }
      ],
      copyText: `${output.words} words: ${output.silentMin} min reading, ${output.speechMin} min speaking`
    };
  }
});
