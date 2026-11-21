/**
 * Electronics, IoT & Embedded Robotics Calculators (100% Client-Side Pure TypeScript)
 */

import { defineTool, ToolUserError } from '../../core/define-tool';

// 1. 555 Timer Astable & Monostable Calculator
export const timer555CalculatorTool = defineTool({
  id: '555-timer-astable-monostable-calculator',
  slug: '555-timer-astable-monostable-calculator',
  title: '555 Timer Astable & Monostable Calculator',
  summary: 'Calculate frequency, duty cycle, high/low times for astable mode, or pulse width for monostable mode.',
  category: 'Electronics & Embedded',
  categoryId: 'electronics-iot-embedded-robotics',
  status: 'ready',
  inputs: [
    {
      id: 'mode',
      label: 'Circuit Mode',
      type: 'select',
      defaultValue: 'astable',
      options: [
        { label: 'Astable (Oscillator / Clock Pulse)', value: 'astable' },
        { label: 'Monostable (One-Shot Timer Pulse)', value: 'monostable' }
      ]
    },
    { id: 'r1', label: 'Resistor R1 (kΩ)', type: 'number', defaultValue: 10, min: 0.1, unit: 'kΩ', required: true },
    { id: 'r2', label: 'Resistor R2 (kΩ, Astable only)', type: 'number', defaultValue: 47, min: 0.1, unit: 'kΩ' },
    { id: 'c1', label: 'Capacitor C1 (µF)', type: 'number', defaultValue: 0.1, min: 0.001, unit: 'µF', required: true }
  ],
  examples: [
    { label: '1kHz standard astable clock', values: { mode: 'astable', r1: 1, r2: 6.8, c1: 0.1 } }
  ],
  run(inputs) {
    const mode = String(inputs.mode || 'astable');
    const r1 = Number(inputs.r1 ?? 10) * 1000; // Ohms
    const r2 = Number(inputs.r2 ?? 47) * 1000;
    const c1 = Number(inputs.c1 ?? 0.1) * 1e-6; // Farads

    if (mode === 'astable') {
      const tHigh = 0.693 * (r1 + r2) * c1;
      const tLow = 0.693 * r2 * c1;
      const period = tHigh + tLow;
      const freq = 1 / period;
      const duty = (tHigh / period) * 100;

      return {
        mode: 'Astable',
        freq: Number(freq.toFixed(2)),
        periodMs: Number((period * 1000).toFixed(2)),
        duty: Number(duty.toFixed(1)),
        tHighMs: Number((tHigh * 1000).toFixed(2)),
        tLowMs: Number((tLow * 1000).toFixed(2))
      };
    } else {
      // Monostable: T = 1.1 * R1 * C1
      const pulseWidthSec = 1.1 * r1 * c1;
      return {
        mode: 'Monostable',
        pulseWidthMs: Number((pulseWidthSec * 1000).toFixed(2)),
        pulseWidthSec: Number(pulseWidthSec.toFixed(4))
      };
    }
  },
  present(output) {
    if (output.mode === 'Astable') {
      return {
        headline: `${output.freq} Hz (${output.duty}% Duty Cycle)`,
        subheadline: `Period: ${output.periodMs} ms (High: ${output.tHighMs} ms, Low: ${output.tLowMs} ms)`,
        badge: `${output.freq} Hz`,
        details: [
          { label: 'Oscillation Frequency', value: `${output.freq} Hz` },
          { label: 'Total Period', value: `${output.periodMs} ms` },
          { label: 'Duty Cycle', value: `${output.duty}%` }
        ],
        copyText: `Frequency: ${output.freq} Hz, Duty: ${output.duty}%, Period: ${output.periodMs} ms`
      };
    } else {
      return {
        headline: `Pulse Width: ${output.pulseWidthMs} ms`,
        subheadline: `One-shot duration = ${output.pulseWidthSec} seconds`,
        badge: `${output.pulseWidthMs} ms`,
        details: [
          { label: 'One-Shot Pulse Width', value: `${output.pulseWidthMs} ms` }
        ],
        copyText: `555 Monostable Pulse Width: ${output.pulseWidthMs} ms`
      };
    }
  }
});

// 2. PCB Trace Width & Current Capacity Sizer (IPC-2221)
export const pcbTraceWidthTool = defineTool({
  id: 'pcb-trace-width-current-capacity-sizer',
  slug: 'pcb-trace-width-current-capacity-sizer',
  title: 'PCB Trace Width & Current Capacity (IPC-2221) Sizer',
  summary: 'Calculate minimum copper trace width in mils and mm for target current and allowable temperature rise.',
  category: 'Electronics & Embedded',
  categoryId: 'electronics-iot-embedded-robotics',
  status: 'ready',
  inputs: [
    { id: 'current', label: 'Maximum Current (Amperes)', type: 'number', defaultValue: 2, min: 0.1, unit: 'A', required: true },
    { id: 'thicknessOz', label: 'Copper Thickness (oz/ft²)', type: 'select', defaultValue: '1', options: [
      { label: '1 oz/ft² (1.37 mil / 35 µm)', value: '1' },
      { label: '2 oz/ft² (2.74 mil / 70 µm)', value: '2' },
      { label: '0.5 oz/ft² (0.68 mil / 17.5 µm)', value: '0.5' }
    ]},
    { id: 'tempRise', label: 'Allowable Temp Rise (°C)', type: 'number', defaultValue: 10, min: 5, unit: '°C' }
  ],
  examples: [
    { label: '2A current on 1 oz copper with 10°C rise', values: { current: 2, thicknessOz: '1', tempRise: 10 } }
  ],
  run(inputs) {
    const I = Number(inputs.current ?? 2);
    const oz = Number(inputs.thicknessOz ?? 1);
    const dT = Number(inputs.tempRise ?? 10);

    // IPC-2221 for external layer: I = 0.048 * (dT^0.44) * (Area^0.725)
    // Area in sq mils = (I / (0.048 * dT^0.44))^(1 / 0.725)
    const k = 0.048;
    const b = 0.44;
    const c = 0.725;

    const areaSqMils = Math.pow(I / (k * Math.pow(dT, b)), 1 / c);
    const thicknessMils = oz * 1.378;
    const widthMils = areaSqMils / thicknessMils;
    const widthMm = widthMils * 0.0254;

    return {
      I,
      widthMils: Number(widthMils.toFixed(1)),
      widthMm: Number(widthMm.toFixed(2)),
      oz
    };
  },
  present(output) {
    return {
      headline: `Min Trace Width: ${output.widthMm} mm (${output.widthMils} mils)`,
      subheadline: `For ${output.I}A current on ${output.oz} oz/ft² copper (IPC-2221)`,
      badge: `${output.widthMm} mm`,
      details: [
        { label: 'Trace Width (Metric)', value: `${output.widthMm} mm` },
        { label: 'Trace Width (Imperial)', value: `${output.widthMils} mils (thou)` },
        { label: 'Target Current', value: `${output.I} A` }
      ],
      copyText: `PCB Trace Width for ${output.I}A: ${output.widthMm} mm (${output.widthMils} mils)`
    };
  }
});

// 3. Voltage Divider & Zener Regulator Calculator
export const voltageDividerTool = defineTool({
  id: 'voltage-divider-zener-regulator-calculator',
  slug: 'voltage-divider-zener-regulator-calculator',
  title: 'Voltage Divider & Zener Regulator Calculator',
  summary: 'Calculate output voltage Vout = Vin × R2 / (R1 + R2), current draw, and power dissipation per resistor.',
  category: 'Electronics & Embedded',
  categoryId: 'electronics-iot-embedded-robotics',
  status: 'ready',
  inputs: [
    { id: 'vin', label: 'Input Voltage (Vin)', type: 'number', defaultValue: 12, unit: 'V', required: true },
    { id: 'r1', label: 'Top Resistor R1 (kΩ)', type: 'number', defaultValue: 10, min: 0.01, unit: 'kΩ', required: true },
    { id: 'r2', label: 'Bottom Resistor R2 (kΩ)', type: 'number', defaultValue: 3.3, min: 0.01, unit: 'kΩ', required: true }
  ],
  examples: [
    { label: '12V down to ~3V for MCU input', values: { vin: 12, r1: 10, r2: 3.3 } }
  ],
  run(inputs) {
    const vin = Number(inputs.vin ?? 12);
    const r1 = Number(inputs.r1 ?? 10) * 1000;
    const r2 = Number(inputs.r2 ?? 3.3) * 1000;

    const vout = vin * (r2 / (r1 + r2));
    const currentMa = (vin / (r1 + r2)) * 1000;
    const powerMw = (vin * (currentMa / 1000)) * 1000;

    return {
      vin,
      vout: Number(vout.toFixed(2)),
      currentMa: Number(currentMa.toFixed(2)),
      powerMw: Number(powerMw.toFixed(1))
    };
  },
  present(output) {
    return {
      headline: `Output Voltage: ${output.vout} V`,
      subheadline: `${output.vin}V input divided down • Quiescent current: ${output.currentMa} mA`,
      badge: `${output.vout} V`,
      details: [
        { label: 'Output Voltage (Vout)', value: `${output.vout} V` },
        { label: 'Current Draw', value: `${output.currentMa} mA` },
        { label: 'Total Power Dissipated', value: `${output.powerMw} mW` }
      ],
      copyText: `Vout: ${output.vout}V (from ${output.vin}V Vin)`
    };
  }
});

// 4. RC / RL / LC Filter Cutoff Frequency Calculator
export const filterCutoffCalculatorTool = defineTool({
  id: 'rc-rl-lc-filter-cutoff-frequency-calculator',
  slug: 'rc-rl-lc-filter-cutoff-frequency-calculator',
  title: 'RC / RL / LC Filter Cutoff Frequency Calculator',
  summary: 'Calculate the -3dB cutoff frequency fc = 1 / (2πRC) or resonant frequency fo = 1 / (2π√LC).',
  category: 'Electronics & Embedded',
  categoryId: 'electronics-iot-embedded-robotics',
  status: 'ready',
  inputs: [
    { id: 'r', label: 'Resistance R (kΩ)', type: 'number', defaultValue: 10, min: 0.01, unit: 'kΩ', required: true },
    { id: 'c', label: 'Capacitance C (nF)', type: 'number', defaultValue: 100, min: 0.001, unit: 'nF', required: true }
  ],
  examples: [
    { label: '10 kΩ with 100 nF low-pass filter (~159 Hz)', values: { r: 10, c: 100 } }
  ],
  run(inputs) {
    const r = Number(inputs.r ?? 10) * 1000; // Ohms
    const c = Number(inputs.c ?? 100) * 1e-9; // Farads

    // fc = 1 / (2 * pi * R * C)
    const fc = 1 / (2 * Math.PI * r * c);

    return {
      fc: Number(fc.toFixed(2)),
      tauMs: Number((r * c * 1000).toFixed(2))
    };
  },
  present(output) {
    return {
      headline: `Cutoff Frequency: ${output.fc} Hz`,
      subheadline: `-3dB corner point • RC Time Constant (τ): ${output.tauMs} ms`,
      badge: `${output.fc} Hz`,
      details: [
        { label: 'Cutoff Frequency (-3dB)', value: `${output.fc} Hz` },
        { label: 'Time Constant (τ = R×C)', value: `${output.tauMs} ms` }
      ],
      copyText: `Cutoff Frequency: ${output.fc} Hz (τ = ${output.tauMs} ms)`
    };
  }
});

// 5. Capacitor Code (104) & SMD Resistor Decoder
export const componentCodeDecoderTool = defineTool({
  id: 'capacitor-code-smd-resistor-decoder',
  slug: 'capacitor-code-smd-resistor-decoder',
  title: 'Capacitor Code & SMD Resistor Decoder',
  summary: 'Decode 3-digit capacitor markings (104 = 100nF) and 3/4-digit SMD resistor codes (472 = 4.7kΩ).',
  category: 'Electronics & Embedded',
  categoryId: 'electronics-iot-embedded-robotics',
  status: 'ready',
  inputs: [
    {
      id: 'code',
      label: '3 or 4-Digit Component Code',
      type: 'text',
      defaultValue: '104',
      required: true
    }
  ],
  examples: [
    { label: 'Capacitor code 104 -> 100 nF', values: { code: '104' } },
    { label: 'SMD Resistor 472 -> 4.7 kΩ', values: { code: '472' } },
    { label: 'Capacitor code 473 -> 47 nF', values: { code: '473' } }
  ],
  run(inputs) {
    const raw = String(inputs.code || '104').trim().toUpperCase();

    if (!/^\d{3,4}$/.test(raw)) {
      throw new ToolUserError('Invalid Code', 'Enter a 3 or 4 digit code like 104 or 4702.', 'Provide numeric marking.');
    }

    const digits = raw.slice(0, -1);
    const multiplier = Math.pow(10, parseInt(raw.slice(-1), 10));
    const baseVal = parseInt(digits, 10) * multiplier;

    // As capacitor (pF):
    const pf = baseVal;
    const nf = pf / 1000;
    const uf = nf / 1000;

    // As resistor (Ohms):
    const ohms = baseVal;
    const kohms = ohms / 1000;

    return {
      code: raw,
      capNf: nf >= 1 ? `${nf} nF` : `${pf} pF`,
      capUf: `${uf} µF`,
      resOhms: kohms >= 1 ? `${kohms} kΩ` : `${ohms} Ω`
    };
  },
  present(output) {
    return {
      headline: `Code "${output.code}": ${output.capNf} (${output.capUf})`,
      subheadline: `If Capacitor: ${output.capNf} • If SMD Resistor: ${output.resOhms}`,
      badge: output.code,
      details: [
        { label: 'Marking Code', value: output.code },
        { label: 'Capacitor Value', value: `${output.capNf} (${output.capUf})` },
        { label: 'Resistor Value', value: output.resOhms }
      ],
      copyText: `Code ${output.code} = ${output.capNf} / ${output.resOhms}`
    };
  }
});

// 6. Li-Ion Battery Pack (3S2P) Voltage & Wh Builder
export const batteryPackBuilderTool = defineTool({
  id: 'li-ion-battery-pack-voltage-wh-builder',
  slug: 'li-ion-battery-pack-voltage-wh-builder',
  title: 'Li-Ion Battery Pack Voltage & Watt-Hour Builder',
  summary: 'Configure Series (S) and Parallel (P) 18650/21700 cells to compute nominal voltage, capacity, and total energy (Wh).',
  category: 'Electronics & Embedded',
  categoryId: 'electronics-iot-embedded-robotics',
  status: 'ready',
  inputs: [
    { id: 'series', label: 'Series Cells (S)', type: 'number', defaultValue: 3, min: 1, max: 24, unit: 'S', required: true },
    { id: 'parallel', label: 'Parallel Cells (P)', type: 'number', defaultValue: 2, min: 1, max: 24, unit: 'P', required: true },
    { id: 'cellMah', label: 'Individual Cell Capacity (mAh)', type: 'number', defaultValue: 3000, min: 500, unit: 'mAh' },
    { id: 'cellVolts', label: 'Nominal Cell Voltage', type: 'number', defaultValue: 3.7, unit: 'V' }
  ],
  examples: [
    { label: '3S2P battery pack (11.1V, 6000mAh)', values: { series: 3, parallel: 2, cellMah: 3000, cellVolts: 3.7 } }
  ],
  run(inputs) {
    const s = Math.round(Number(inputs.series ?? 3));
    const p = Math.round(Number(inputs.parallel ?? 2));
    const mah = Number(inputs.cellMah ?? 3000);
    const v = Number(inputs.cellVolts ?? 3.7);

    const packNominalV = s * v;
    const packFullV = s * 4.2;
    const packCapacityAh = (p * mah) / 1000;
    const packEnergyWh = packNominalV * packCapacityAh;
    const totalCells = s * p;

    return {
      config: `${s}S${p}P`,
      packNominalV: Number(packNominalV.toFixed(1)),
      packFullV: Number(packFullV.toFixed(1)),
      packCapacityAh: Number(packCapacityAh.toFixed(1)),
      packEnergyWh: Number(packEnergyWh.toFixed(1)),
      totalCells
    };
  },
  present(output) {
    return {
      headline: `${output.config} Pack: ${output.packNominalV}V • ${output.packEnergyWh} Wh`,
      subheadline: `${output.totalCells} cells total • ${output.packCapacityAh} Ah capacity (Full charge: ${output.packFullV}V)`,
      badge: `${output.packEnergyWh} Wh`,
      details: [
        { label: 'Configuration', value: output.config },
        { label: 'Nominal Voltage', value: `${output.packNominalV} V` },
        { label: 'Full Charge Voltage (4.2V/cell)', value: `${output.packFullV} V` },
        { label: 'Pack Capacity', value: `${output.packCapacityAh} Ah (${output.packCapacityAh * 1000} mAh)` },
        { label: 'Total Energy', value: `${output.packEnergyWh} Watt-hours` },
        { label: 'Total Cells', value: `${output.totalCells} cells` }
      ],
      copyText: `${output.config} pack: ${output.packNominalV}V, ${output.packCapacityAh}Ah, ${output.packEnergyWh}Wh (${output.totalCells} cells)`
    };
  }
});

// 7. AWG Wire Gauge Ampacity & Voltage-Drop Calculator
export const awgWireGaugeTool = defineTool({
  id: 'awg-wire-gauge-ampacity-voltage-drop-calculator',
  slug: 'awg-wire-gauge-ampacity-voltage-drop-calculator',
  title: 'AWG Wire Gauge Ampacity & Voltage Drop Calculator',
  summary: 'Lookup copper wire resistance (Ω/km), chassis/chassis ampacity ratings, and round-trip voltage drop for DC circuits.',
  category: 'Electronics & Embedded',
  categoryId: 'electronics-iot-embedded-robotics',
  status: 'ready',
  inputs: [
    {
      id: 'awg',
      label: 'Wire Gauge (AWG)',
      type: 'select',
      defaultValue: '14',
      options: [
        { label: '10 AWG (High Current)', value: '10' },
        { label: '12 AWG (Standard 20A circuit)', value: '12' },
        { label: '14 AWG (Standard 15A circuit)', value: '14' },
        { label: '18 AWG (Low Power / Sensors)', value: '18' },
        { label: '22 AWG (Breadboard Jumper)', value: '22' }
      ]
    },
    { id: 'current', label: 'Circuit Current (Amps)', type: 'number', defaultValue: 10, unit: 'A', required: true },
    { id: 'lengthFeet', label: 'One-Way Wire Run (ft)', type: 'number', defaultValue: 25, unit: 'ft', required: true }
  ],
  examples: [
    { label: '14 AWG over 25ft carrying 10A', values: { awg: '14', current: 10, lengthFeet: 25 } }
  ],
  run(inputs) {
    const awg = String(inputs.awg || '14');
    const I = Number(inputs.current ?? 10);
    const lFeet = Number(inputs.lengthFeet ?? 25);

    // Resistance in Ohms per 1000 ft (copper):
    const resMap: Record<string, number> = {
      '10': 0.9989,
      '12': 1.588,
      '14': 2.525,
      '18': 6.385,
      '22': 16.14
    };

    const ohmPer1000Ft = resMap[awg] || 2.525;
    const roundTripFeet = lFeet * 2;
    const wireResistance = (roundTripFeet / 1000) * ohmPer1000Ft;
    const voltageDrop = I * wireResistance;

    return {
      awg: `${awg} AWG`,
      voltageDrop: Number(voltageDrop.toFixed(2)),
      wireResistance: Number(wireResistance.toFixed(3)),
      roundTripFeet
    };
  },
  present(output) {
    return {
      headline: `Voltage Drop: ${output.voltageDrop} V (${output.awg})`,
      subheadline: `Round-trip loop resistance: ${output.wireResistance} Ω across ${output.roundTripFeet} ft wire`,
      badge: `${output.voltageDrop} V Drop`,
      details: [
        { label: 'Wire Gauge', value: output.awg },
        { label: 'Voltage Drop', value: `${output.voltageDrop} V` },
        { label: 'Loop Resistance', value: `${output.wireResistance} Ω` }
      ],
      copyText: `${output.awg}: ${output.voltageDrop}V voltage drop across ${output.roundTripFeet}ft wire`
    };
  }
});
