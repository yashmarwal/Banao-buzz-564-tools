/**
 * Genetics, Bioinformatics, Health & Fitness Laboratory Calculators (100% Client-Side Pure TypeScript)
 */

import { defineTool, ToolUserError } from '../../core/define-tool';

// 1. 1-Rep Max (1RM) & Training Percentage Table
export const oneRepMaxTool = defineTool({
  id: '1-rep-max-training-percentage-table',
  slug: '1-rep-max-training-percentage-table',
  title: '1-Rep Max (1RM) & Training Percentage Table',
  summary: 'Calculate one-rep maximum lift capacity using the Epley and Brzycki formulas, plus 95% down to 50% training loads.',
  category: 'Health & Fitness',
  categoryId: 'genetics-bioinformatics-health-fitness-lab',
  status: 'ready',
  inputs: [
    { id: 'weight', label: 'Weight Lifted', type: 'number', defaultValue: 225, min: 1, unit: 'lbs / kg', required: true },
    { id: 'reps', label: 'Repetitions Completed', type: 'number', defaultValue: 5, min: 1, max: 30, unit: 'reps', required: true }
  ],
  examples: [
    { label: '225 lbs for 5 reps (~253 lbs 1RM)', values: { weight: 225, reps: 5 } }
  ],
  run(inputs) {
    const w = Number(inputs.weight ?? 225);
    const r = Math.round(Number(inputs.reps ?? 5));

    // Epley Formula: 1RM = w * (1 + r / 30)
    const epley = r === 1 ? w : w * (1 + r / 30);
    // Brzycki Formula: 1RM = w * (36 / (37 - r))
    const brzycki = r === 1 ? w : (37 - r > 0 ? w * (36 / (37 - r)) : epley);

    const oneRm = Math.round((epley + brzycki) / 2);

    const percentages = [95, 90, 85, 80, 75, 70, 65, 60, 50].map(p => ({
      percent: `${p}%`,
      load: Math.round((oneRm * p) / 100)
    }));

    return {
      oneRm,
      epley: Math.round(epley),
      brzycki: Math.round(brzycki),
      percentages
    };
  },
  present(output) {
    return {
      headline: `Estimated 1RM: ${output.oneRm} lbs / kg`,
      subheadline: `Training Loads: 90% = ${output.percentages[1].load} • 80% = ${output.percentages[3].load} • 70% = ${output.percentages[5].load}`,
      badge: `${output.oneRm} 1RM`,
      details: [
        { label: 'Calculated 1-Rep Max', value: `${output.oneRm} lbs/kg` },
        { label: 'Epley Formula', value: `${output.epley}` },
        { label: 'Brzycki Formula', value: `${output.brzycki}` },
        { label: 'Heavy Working Set (85%)', value: `${output.percentages[2].load} lbs/kg` },
        { label: 'Hypertrophy Set (75%)', value: `${output.percentages[4].load} lbs/kg` }
      ],
      copyText: `1-Rep Max: ${output.oneRm} (90%: ${output.percentages[1].load}, 80%: ${output.percentages[3].load})`
    };
  }
});

// 2. Heart-Rate Zone (Karvonen) Calculator
export const heartRateZoneTool = defineTool({
  id: 'heart-rate-zone-calculator',
  slug: 'heart-rate-zone-calculator',
  title: 'Heart-Rate Zone (Karvonen) Calculator',
  summary: 'Calculate target aerobic, fat-burn, threshold, and VO2max heart-rate training zones using heart rate reserve (HRR).',
  category: 'Health & Fitness',
  categoryId: 'genetics-bioinformatics-health-fitness-lab',
  status: 'ready',
  inputs: [
    { id: 'age', label: 'Age (years)', type: 'number', defaultValue: 30, min: 10, max: 100, unit: 'yrs', required: true },
    { id: 'restingHr', label: 'Resting Heart Rate (BPM)', type: 'number', defaultValue: 60, min: 30, max: 120, unit: 'BPM', required: true }
  ],
  examples: [
    { label: '30-year-old with 60 BPM resting HR', values: { age: 30, restingHr: 60 } }
  ],
  run(inputs) {
    const age = Number(inputs.age ?? 30);
    const rhr = Number(inputs.restingHr ?? 60);

    // Max HR = 220 - age (or Tanaka formula: 208 - 0.7 * age)
    const maxHr = 220 - age;
    const hrr = maxHr - rhr; // Heart Rate Reserve

    function karvonen(intensity: number) {
      return Math.round(rhr + hrr * intensity);
    }

    const z1 = `${karvonen(0.50)} - ${karvonen(0.60)} BPM`; // Warmup / Recovery
    const z2 = `${karvonen(0.60)} - ${karvonen(0.70)} BPM`; // Aerobic Base / Fat Burn
    const z3 = `${karvonen(0.70)} - ${karvonen(0.80)} BPM`; // Aerobic Endurance
    const z4 = `${karvonen(0.80)} - ${karvonen(0.90)} BPM`; // Lactate Threshold
    const z5 = `${karvonen(0.90)} - ${maxHr} BPM`; // VO2 Max / Anaerobic Peak

    return {
      maxHr,
      hrr,
      z1,
      z2,
      z3,
      z4,
      z5
    };
  },
  present(output) {
    return {
      headline: `Zone 2 (Endurance Base): ${output.z2}`,
      subheadline: `Max Heart Rate: ${output.maxHr} BPM • Threshold Zone 4: ${output.z4}`,
      badge: `${output.maxHr} Max BPM`,
      details: [
        { label: 'Estimated Max Heart Rate', value: `${output.maxHr} BPM` },
        { label: 'Zone 1 (Active Recovery 50-60%)', value: output.z1 },
        { label: 'Zone 2 (Aerobic Base / Fat Burn 60-70%)', value: output.z2 },
        { label: 'Zone 3 (Tempo / Endurance 70-80%)', value: output.z3 },
        { label: 'Zone 4 (Lactate Threshold 80-90%)', value: output.z4 },
        { label: 'Zone 5 (VO2 Max Peak 90-100%)', value: output.z5 }
      ],
      copyText: `HR Zones: Z2 (Base) ${output.z2}, Z4 (Threshold) ${output.z4}, Max: ${output.maxHr} BPM`
    };
  }
});

// 3. Running & Cycling Pace, Split & VO2max Estimator
export const runningPaceSplitTool = defineTool({
  id: 'running-cycling-pace-split-vo2max-estimator',
  slug: 'running-cycling-pace-split-vo2max-estimator',
  title: 'Running Pace, Split & Race Time Calculator',
  summary: 'Calculate min/mile and min/km pace, kilometer splits, and finish times for 5K, 10K, Half Marathon, and Marathon.',
  category: 'Health & Fitness',
  categoryId: 'genetics-bioinformatics-health-fitness-lab',
  status: 'ready',
  inputs: [
    {
      id: 'event',
      label: 'Race Distance',
      type: 'select',
      defaultValue: '5k',
      options: [
        { label: '5K (3.11 miles / 5 km)', value: '5k' },
        { label: '10K (6.21 miles / 10 km)', value: '10k' },
        { label: 'Half Marathon (13.11 miles / 21.09 km)', value: 'half' },
        { label: 'Marathon (26.22 miles / 42.195 km)', value: 'marathon' }
      ]
    },
    { id: 'targetMinutes', label: 'Target Finish Time (Minutes)', type: 'number', defaultValue: 25, min: 10, unit: 'min', required: true }
  ],
  examples: [
    { label: '25-minute 5K pace', values: { event: '5k', targetMinutes: 25 } },
    { label: '4-hour Marathon (240 min)', values: { event: 'marathon', targetMinutes: 240 } }
  ],
  run(inputs) {
    const event = String(inputs.event || '5k');
    const totalMin = Number(inputs.targetMinutes ?? 25);

    let km = 5;
    let miles = 3.10686;
    if (event === '10k') { km = 10; miles = 6.21371; }
    else if (event === 'half') { km = 21.0975; miles = 13.1094; }
    else if (event === 'marathon') { km = 42.195; miles = 26.2188; }

    const pacePerKmMin = totalMin / km;
    const pacePerMileMin = totalMin / miles;

    function formatPace(min: number) {
      const m = Math.floor(min);
      const s = Math.round((min - m) * 60).toString().padStart(2, '0');
      return `${m}:${s}`;
    }

    return {
      paceKm: `${formatPace(pacePerKmMin)} /km`,
      paceMile: `${formatPace(pacePerMileMin)} /mile`,
      event: event.toUpperCase(),
      totalMin
    };
  },
  present(output) {
    return {
      headline: `Pace: ${output.paceKm} (${output.paceMile})`,
      subheadline: `${output.event} finish in ${output.totalMin} minutes`,
      badge: output.paceKm,
      details: [
        { label: 'Pace per Kilometer', value: output.paceKm },
        { label: 'Pace per Mile', value: output.paceMile },
        { label: 'Event Distance', value: output.event }
      ],
      copyText: `Pace: ${output.paceKm} (${output.paceMile}) for ${output.totalMin} min finish`
    };
  }
});

// 4. DNA / RNA Complement & Reverse-Complement Tool
export const dnaReverseComplementTool = defineTool({
  id: 'dna-rna-complement-reverse-complement-tool',
  slug: 'dna-rna-complement-reverse-complement-tool',
  title: 'DNA / RNA Complement & Reverse-Complement Tool',
  summary: 'Generate Watson-Crick complement and 5\' to 3\' reverse complement for DNA and RNA nucleotide sequences.',
  category: 'Health & Fitness',
  categoryId: 'genetics-bioinformatics-health-fitness-lab',
  status: 'ready',
  inputs: [
    { id: 'sequence', label: 'Nucleotide Sequence (A, T/U, C, G)', type: 'textarea', defaultValue: 'ATGCGATCGATCGATCG', required: true }
  ],
  examples: [
    { label: 'Sample DNA sequence', values: { sequence: 'ATGCGATCGATCGATCG' } }
  ],
  run(inputs) {
    const raw = String(inputs.sequence || '').trim().toUpperCase().replace(/[^ATCGU]/g, '');

    if (!raw) throw new ToolUserError('Invalid Sequence', 'Provide nucleotide letters (A, T, C, G).', 'Check sequence.');

    const dnaCompMap: Record<string, string> = { A: 'T', T: 'A', C: 'G', G: 'C', U: 'A' };
    const complement = raw.split('').map(c => dnaCompMap[c] || c).join('');
    const reverseComplement = complement.split('').reverse().join('');

    const gcCount = (raw.match(/[CG]/g) || []).length;
    const gcPercent = ((gcCount / raw.length) * 100).toFixed(1) + '%';

    return {
      length: raw.length,
      gcPercent,
      complement,
      reverseComplement
    };
  },
  present(output) {
    return {
      headline: `Reverse Complement: ${output.reverseComplement}`,
      subheadline: `Length: ${output.length} bp • GC Content: ${output.gcPercent}`,
      badge: `${output.length} bp`,
      details: [
        { label: '5\' → 3\' Reverse Complement', value: output.reverseComplement },
        { label: '3\' → 5\' Complement', value: output.complement },
        { label: 'GC Content', value: output.gcPercent },
        { label: 'Sequence Length', value: `${output.length} base pairs` }
      ],
      copyText: output.reverseComplement
    };
  }
});

// 5. Sleep-Cycle Bedtime & Wake-Time Planner
export const sleepCyclePlannerTool = defineTool({
  id: 'sleep-cycle-bedtime-wake-time-planner',
  slug: 'sleep-cycle-bedtime-wake-time-planner',
  title: 'Sleep-Cycle Bedtime & Wake-Time Planner',
  summary: 'Calculate optimal wake times or bedtimes based on natural 90-minute REM sleep cycles + 15 min sleep latency.',
  category: 'Health & Fitness',
  categoryId: 'genetics-bioinformatics-health-fitness-lab',
  status: 'ready',
  inputs: [
    { id: 'wakeTime', label: 'Desired Wake-Up Time (HH:MM)', type: 'text', defaultValue: '07:00', required: true }
  ],
  examples: [
    { label: 'Wake at 07:00 AM', values: { wakeTime: '07:00' } }
  ],
  run(inputs) {
    const wakeStr = String(inputs.wakeTime || '07:00').trim();
    const [h, m] = wakeStr.split(':').map(Number);

    if (isNaN(h) || isNaN(m)) {
      throw new ToolUserError('Invalid Time', 'Enter time in 24-hour HH:MM format.', 'Example: 07:00');
    }

    const wakeMinutes = h * 60 + m;

    function formatTime(totalM: number) {
      let norm = totalM % (24 * 60);
      if (norm < 0) norm += 24 * 60;
      const hh = Math.floor(norm / 60).toString().padStart(2, '0');
      const mm = (norm % 60).toString().padStart(2, '0');
      return `${hh}:${mm}`;
    }

    // 15 min latency + N * 90 min cycles
    const bed6Cycles = formatTime(wakeMinutes - (6 * 90 + 15)); // 9 hrs
    const bed5Cycles = formatTime(wakeMinutes - (5 * 90 + 15)); // 7.5 hrs (ideal)
    const bed4Cycles = formatTime(wakeMinutes - (4 * 90 + 15)); // 6 hrs

    return {
      wakeTime: wakeStr,
      bed5Cycles,
      bed6Cycles,
      bed4Cycles
    };
  },
  present(output) {
    return {
      headline: `Go to Sleep at ${output.bed5Cycles} (Optimal 5 Cycles)`,
      subheadline: `Wake refreshed at ${output.wakeTime} • Alternate times: ${output.bed6Cycles} (6 cycles) or ${output.bed4Cycles} (4 cycles)`,
      badge: output.bed5Cycles,
      details: [
        { label: 'Optimal Bedtime (5 Cycles / 7.5 hrs)', value: output.bed5Cycles },
        { label: 'Long Rest Bedtime (6 Cycles / 9 hrs)', value: output.bed6Cycles },
        { label: 'Quick Rest Bedtime (4 Cycles / 6 hrs)', value: output.bed4Cycles },
        { label: 'Target Wake Time', value: output.wakeTime }
      ],
      copyText: `Sleep at ${output.bed5Cycles} to wake at ${output.wakeTime} (5 REM cycles)`
    };
  }
});
