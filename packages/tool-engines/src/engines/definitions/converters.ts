/**
 * Unified Unit Converter Tool Definitions (Section 2.6 & Phase 2)
 * High-precision factor tables for all unit categories.
 * Replaces simulated/broken converters with real instances.
 */

import { defineTool, ToolDefinition, ToolUserError } from '../../core/define-tool';
import {
  createPairConverterTool,
  convertUnits,
  convertTemperatureValue,
  LENGTH_UNITS,
  MASS_UNITS,
  VOLUME_UNITS,
  TIME_UNITS
} from '../../core/unit-converter';
import { convertStorageUnits } from '../../converters-extended';

// 1. Miles <-> Kilometers
export const milesKmConverterTool = createPairConverterTool({
  id: 'miles-kilometers-converter',
  slug: 'miles-kilometers-converter',
  title: 'Miles ↔ Kilometers Converter',
  category: 'Calculators & Units',
  categoryId: 'calculators-units',
  unitCategory: 'length',
  unitA: { id: 'mile', label: 'Miles', symbol: 'mi' },
  unitB: { id: 'km', label: 'Kilometers', symbol: 'km' },
  defaultVal: 10
});

// 2. Liters <-> Gallons (US)
export const litersGallonsConverterTool = createPairConverterTool({
  id: 'liters-gallons-converter',
  slug: 'liters-gallons-converter',
  title: 'Liters ↔ Gallons Converter',
  category: 'Calculators & Units',
  categoryId: 'calculators-units',
  unitCategory: 'volume',
  unitA: { id: 'l', label: 'Liters', symbol: 'L' },
  unitB: { id: 'gal_us', label: 'Gallons (US)', symbol: 'gal' },
  defaultVal: 10
});

// 3. Pounds (Lbs) <-> Kilograms (Kg)
export const lbsKgConverterTool = createPairConverterTool({
  id: 'lbs-kg-converter',
  slug: 'lbs-kg-converter',
  title: 'Pounds (lbs) ↔ Kilograms (kg) Converter',
  category: 'Calculators & Units',
  categoryId: 'calculators-units',
  unitCategory: 'mass',
  unitA: { id: 'lb', label: 'Pounds', symbol: 'lbs' },
  unitB: { id: 'kg', label: 'Kilograms', symbol: 'kg' },
  defaultVal: 150
});

// 4. Inches <-> Centimeters
export const inchCmMmConverterTool = createPairConverterTool({
  id: 'inch-cm-mm-converter',
  slug: 'inch-cm-mm-converter',
  title: 'Inches ↔ Centimeters Converter',
  category: 'Calculators & Units',
  categoryId: 'calculators-units',
  unitCategory: 'length',
  unitA: { id: 'inch', label: 'Inches', symbol: 'in' },
  unitB: { id: 'cm', label: 'Centimeters', symbol: 'cm' },
  defaultVal: 12
});

// 5. Inches <-> Feet
export const inchesFeetConverterTool = createPairConverterTool({
  id: 'inches-feet-converter',
  slug: 'inches-feet-converter',
  title: 'Inches ↔ Feet Converter',
  category: 'Calculators & Units',
  categoryId: 'calculators-units',
  unitCategory: 'length',
  unitA: { id: 'inch', label: 'Inches', symbol: 'in' },
  unitB: { id: 'foot', label: 'Feet', symbol: 'ft' },
  defaultVal: 36
});

// 6. Feet <-> Meters
export const feetCmMetersMilesConverterTool = createPairConverterTool({
  id: 'feet-cm-meters-miles-converter',
  slug: 'feet-cm-meters-miles-converter',
  title: 'Feet ↔ Meters Converter',
  category: 'Calculators & Units',
  categoryId: 'calculators-units',
  unitCategory: 'length',
  unitA: { id: 'foot', label: 'Feet', symbol: 'ft' },
  unitB: { id: 'm', label: 'Meters', symbol: 'm' },
  defaultVal: 6
});

// 7. Foot <-> Inch
export const footInchConverterTool = createPairConverterTool({
  id: 'foot-inch-converter',
  slug: 'foot-inch-converter',
  title: 'Foot ↔ Inch Converter',
  category: 'Calculators & Units',
  categoryId: 'calculators-units',
  unitCategory: 'length',
  unitA: { id: 'foot', label: 'Feet', symbol: 'ft' },
  unitB: { id: 'inch', label: 'Inches', symbol: 'in' },
  defaultVal: 5
});

// 8. Ounces <-> Grams
export const ouncesGramsKgLbsConverterTool = createPairConverterTool({
  id: 'ounces-grams-kg-lbs-converter',
  slug: 'ounces-grams-kg-lbs-converter',
  title: 'Ounces ↔ Grams Converter',
  category: 'Calculators & Units',
  categoryId: 'calculators-units',
  unitCategory: 'mass',
  unitA: { id: 'oz', label: 'Ounces', symbol: 'oz' },
  unitB: { id: 'g', label: 'Grams', symbol: 'g' },
  defaultVal: 16
});

// 9. Milliliters <-> Fluid Ounces
export const millilitersOuncesConverterTool = createPairConverterTool({
  id: 'milliliters-ounces-converter',
  slug: 'milliliters-ounces-converter',
  title: 'Milliliters ↔ Fluid Ounces Converter',
  category: 'Calculators & Units',
  categoryId: 'calculators-units',
  unitCategory: 'volume',
  unitA: { id: 'ml', label: 'Milliliters', symbol: 'mL' },
  unitB: { id: 'fl_oz', label: 'Fluid Ounces (US)', symbol: 'fl oz' },
  defaultVal: 500
});

// 10. Centimeters <-> Meters
export const cmMetersConverterTool = createPairConverterTool({
  id: 'cm-meters-converter',
  slug: 'cm-meters-converter',
  title: 'Centimeters ↔ Meters Converter',
  category: 'Calculators & Units',
  categoryId: 'calculators-units',
  unitCategory: 'length',
  unitA: { id: 'cm', label: 'Centimeters', symbol: 'cm' },
  unitB: { id: 'm', label: 'Meters', symbol: 'm' },
  defaultVal: 180
});

// 11. Meters <-> Feet
export const metersInchesMilesConverterTool = createPairConverterTool({
  id: 'meters-inches-miles-converter',
  slug: 'meters-inches-miles-converter',
  title: 'Meters ↔ Feet Converter',
  category: 'Calculators & Units',
  categoryId: 'calculators-units',
  unitCategory: 'length',
  unitA: { id: 'm', label: 'Meters', symbol: 'm' },
  unitB: { id: 'foot', label: 'Feet', symbol: 'ft' },
  defaultVal: 100
});

// 12. Hours <-> Minutes / Seconds / Days
export const hoursMinutesSecondsDaysConverterTool = defineTool({
  id: 'hours-minutes-seconds-days-converter',
  slug: 'hours-minutes-seconds-days-converter',
  title: 'Hours ↔ Minutes / Seconds / Days Converter',
  summary: 'Convert time between hours, minutes, seconds, days, and weeks.',
  category: 'Calculators & Units',
  categoryId: 'calculators-units',
  status: 'ready',
  inputs: [
    {
      id: 'value',
      label: 'Time Value',
      type: 'number',
      defaultValue: 24,
      required: true,
      inputMode: 'decimal'
    },
    {
      id: 'fromUnit',
      label: 'From Unit',
      type: 'select',
      defaultValue: 'hour',
      options: [
        { label: 'Seconds (s)', value: 'sec' },
        { label: 'Minutes (min)', value: 'min' },
        { label: 'Hours (hr)', value: 'hour' },
        { label: 'Days (d)', value: 'day' },
        { label: 'Weeks (wk)', value: 'week' }
      ]
    },
    {
      id: 'toUnit',
      label: 'To Unit',
      type: 'select',
      defaultValue: 'day',
      options: [
        { label: 'Seconds (s)', value: 'sec' },
        { label: 'Minutes (min)', value: 'min' },
        { label: 'Hours (hr)', value: 'hour' },
        { label: 'Days (d)', value: 'day' },
        { label: 'Weeks (wk)', value: 'week' }
      ]
    }
  ],
  examples: [
    { label: '24 Hours to Days', values: { value: 24, fromUnit: 'hour', toUnit: 'day' } },
    { label: '3600 Seconds to Hours', values: { value: 3600, fromUnit: 'sec', toUnit: 'hour' } }
  ],
  run(inputs) {
    const val = Number(inputs.value ?? 24);
    const from = String(inputs.fromUnit || 'hour');
    const to = String(inputs.toUnit || 'day');
    const res = convertUnits(val, from, to, 'time');
    return {
      value: val,
      result: res.result,
      fromSymbol: res.fromSymbol,
      toSymbol: res.toSymbol,
      fromUnit: from,
      toUnit: to
    };
  },
  present(output) {
    return {
      headline: `${output.value} ${output.fromSymbol} = ${output.result} ${output.toSymbol}`,
      subheadline: `Converted from ${output.fromUnit} to ${output.toUnit}`,
      badge: `${output.fromSymbol} → ${output.toSymbol}`,
      details: [
        { label: 'Input Value', value: `${output.value} ${output.fromSymbol}` },
        { label: 'Result', value: `${output.result} ${output.toSymbol}` }
      ],
      textResult: `${output.result}`,
      copyText: `${output.value} ${output.fromSymbol} = ${output.result} ${output.toSymbol}`
    };
  }
});

// 13. Celsius <-> Fahrenheit <-> Kelvin Converter
export const celsiusFahrenheitConverterTool = defineTool({
  id: 'celsius-fahrenheit-converter',
  slug: 'celsius-fahrenheit-converter',
  title: 'Celsius ↔ Fahrenheit Converter',
  summary: 'Convert temperatures instantly between Celsius, Fahrenheit, and Kelvin.',
  category: 'Calculators & Units',
  categoryId: 'calculators-units',
  status: 'ready',
  inputs: [
    {
      id: 'value',
      label: 'Temperature Value',
      type: 'number',
      defaultValue: 100,
      required: true,
      inputMode: 'decimal'
    },
    {
      id: 'fromScale',
      label: 'From Scale',
      type: 'select',
      defaultValue: 'C',
      options: [
        { label: 'Celsius (°C)', value: 'C' },
        { label: 'Fahrenheit (°F)', value: 'F' },
        { label: 'Kelvin (K)', value: 'K' }
      ]
    },
    {
      id: 'toScale',
      label: 'To Scale',
      type: 'select',
      defaultValue: 'F',
      options: [
        { label: 'Celsius (°C)', value: 'C' },
        { label: 'Fahrenheit (°F)', value: 'F' },
        { label: 'Kelvin (K)', value: 'K' }
      ]
    }
  ],
  examples: [
    { label: '100°C to Fahrenheit (Boiling Point)', values: { value: 100, fromScale: 'C', toScale: 'F' } },
    { label: '98.6°F to Celsius (Body Temperature)', values: { value: 98.6, fromScale: 'F', toScale: 'C' } },
    { label: '0°C to Kelvin (Freezing Point)', values: { value: 0, fromScale: 'C', toScale: 'K' } }
  ],
  run(inputs) {
    const val = Number(inputs.value ?? 100);
    const from = String(inputs.fromScale || 'C');
    const to = String(inputs.toScale || 'F');
    const res = convertTemperatureValue(val, from, to);
    return {
      value: val,
      result: res,
      fromSymbol: `°${from.toUpperCase()}`,
      toSymbol: `°${to.toUpperCase()}`
    };
  },
  present(output) {
    return {
      headline: `${output.value}${output.fromSymbol} = ${output.result}${output.toSymbol}`,
      subheadline: `Standard Temperature Conversion`,
      badge: `${output.fromSymbol} → ${output.toSymbol}`,
      details: [
        { label: 'Input Temperature', value: `${output.value}${output.fromSymbol}` },
        { label: 'Converted Temperature', value: `${output.result}${output.toSymbol}` }
      ],
      textResult: `${output.result}`,
      copyText: `${output.value}${output.fromSymbol} = ${output.result}${output.toSymbol}`
    };
  }
});

// 14. Oven Temperature Gas Mark Converter
export const ovenGasMarkConverterTool = defineTool({
  id: 'oven-temperature-gas-mark-converter',
  slug: 'oven-temperature-gas-mark-converter',
  title: 'Oven Temperature & Gas Mark Converter',
  summary: 'Convert cooking temperatures across Gas Mark, Celsius, Fahrenheit, and Fan-assisted ovens.',
  category: 'Calculators & Units',
  categoryId: 'calculators-units',
  status: 'ready',
  inputs: [
    {
      id: 'gasMark',
      label: 'Gas Mark (1/4 to 10)',
      type: 'select',
      defaultValue: '4',
      options: [
        { label: 'Gas Mark 1/4 (Very Slow - 110°C / 225°F)', value: '0.25' },
        { label: 'Gas Mark 1/2 (Slow - 130°C / 250°F)', value: '0.5' },
        { label: 'Gas Mark 1 (Slow - 140°C / 275°F)', value: '1' },
        { label: 'Gas Mark 2 (Very Moderate - 150°C / 300°F)', value: '2' },
        { label: 'Gas Mark 3 (Moderate - 160°C / 325°F)', value: '3' },
        { label: 'Gas Mark 4 (Moderate - 180°C / 350°F)', value: '4' },
        { label: 'Gas Mark 5 (Moderately Hot - 190°C / 375°F)', value: '5' },
        { label: 'Gas Mark 6 (Hot - 200°C / 400°F)', value: '6' },
        { label: 'Gas Mark 7 (Hot - 220°C / 425°F)', value: '7' },
        { label: 'Gas Mark 8 (Very Hot - 230°C / 450°F)', value: '8' },
        { label: 'Gas Mark 9 (Very Hot - 240°C / 475°F)', value: '9' }
      ]
    }
  ],
  examples: [
    { label: 'Gas Mark 4 (Standard Baking)', values: { gasMark: '4' } },
    { label: 'Gas Mark 6 (Roasting)', values: { gasMark: '6' } }
  ],
  run(inputs) {
    const table: Record<string, { c: number; f: number; fan: number; desc: string }> = {
      '0.25': { c: 110, f: 225, fan: 90, desc: 'Very Slow' },
      '0.5': { c: 130, f: 250, fan: 110, desc: 'Slow' },
      '1': { c: 140, f: 275, fan: 120, desc: 'Slow' },
      '2': { c: 150, f: 300, fan: 130, desc: 'Very Moderate' },
      '3': { c: 160, f: 325, fan: 140, desc: 'Moderate' },
      '4': { c: 180, f: 350, fan: 160, desc: 'Moderate (Standard Baking)' },
      '5': { c: 190, f: 375, fan: 170, desc: 'Moderately Hot' },
      '6': { c: 200, f: 400, fan: 180, desc: 'Hot (Roasting)' },
      '7': { c: 220, f: 425, fan: 200, desc: 'Hot' },
      '8': { c: 230, f: 450, fan: 210, desc: 'Very Hot' },
      '9': { c: 240, f: 475, fan: 220, desc: 'Very Hot' }
    };
    const gm = String(inputs.gasMark || '4');
    const entry = table[gm] || table['4'];
    return {
      gasMark: gm,
      celsius: entry.c,
      fahrenheit: entry.f,
      fanOven: entry.fan,
      description: entry.desc
    };
  },
  present(output) {
    return {
      headline: `Gas Mark ${output.gasMark}: ${output.celsius}°C (${output.fahrenheit}°F)`,
      subheadline: `Fan Oven: ${output.fanOven}°C • ${output.description}`,
      badge: `Gas Mark ${output.gasMark}`,
      details: [
        { label: 'Conventional Oven', value: `${output.celsius}°C / ${output.fahrenheit}°F` },
        { label: 'Fan-Assisted Oven', value: `${output.fanOven}°C` },
        { label: 'Description', value: output.description }
      ],
      copyText: `Gas Mark ${output.gasMark} = ${output.celsius}°C / ${output.fahrenheit}°F (Fan: ${output.fanOven}°C)`
    };
  }
});

// 15. Storage & Bandwidth Converter
export const storageBandwidthConverterTool = defineTool({
  id: 'storage-bandwidth-converter',
  slug: 'storage-bandwidth-converter',
  title: 'Storage & Bandwidth Unit Converter',
  summary: 'Convert file sizes and storage units across Bytes, KB, MB, GB, TB, and PB in both binary (1024) and decimal (1000) standards.',
  category: 'Calculators & Units',
  categoryId: 'calculators-units',
  status: 'ready',
  inputs: [
    {
      id: 'value',
      label: 'Size / Storage Value',
      type: 'number',
      required: true,
      defaultValue: 1024,
      min: 0,
      help: 'Numeric quantity to convert (e.g. 1024).'
    },
    {
      id: 'fromUnit',
      label: 'Source Unit',
      type: 'select',
      required: true,
      defaultValue: 'MB',
      options: [
        { label: 'Bytes (B)', value: 'B' },
        { label: 'Kilobytes (KB / KiB)', value: 'KB' },
        { label: 'Megabytes (MB / MiB)', value: 'MB' },
        { label: 'Gigabytes (GB / GiB)', value: 'GB' },
        { label: 'Terabytes (TB / TiB)', value: 'TB' },
        { label: 'Petabytes (PB / PiB)', value: 'PB' }
      ]
    }
  ],
  examples: [
    {
      label: '1024 Megabytes to Gigabytes',
      values: { value: 1024, fromUnit: 'MB' }
    }
  ],
  async run(inputs) {
    const val = Number(inputs.value ?? (inputs as any).input ?? 1024);
    if (isNaN(val) || val < 0) {
      throw new ToolUserError('Please provide a valid non-negative number.', 'Invalid Storage Value', 'Enter a number >= 0.');
    }
    const unit = String(inputs.fromUnit || 'MB').trim().toUpperCase();
    return convertStorageUnits(val, unit);
  },
  present(output) {
    const mb = output.binaryUnits?.find((u: any) => u.unit === 'MiB')?.valueFormatted || `${output.inputFormatted}`;
    const gb = output.binaryUnits?.find((u: any) => u.unit === 'GiB')?.valueFormatted || '';
    return {
      headline: `${output.inputFormatted} = ${gb || mb}`,
      subheadline: `${output.inputBytes?.toLocaleString()} Bytes • ${(output.bits)?.toLocaleString()} bits`,
      badge: 'Storage Units',
      inputBytes: output.inputBytes,
      bits: output.bits,
      binaryUnits: output.binaryUnits,
      decimalUnits: output.decimalUnits,
      details: [
        ...(output.binaryUnits || []).map((u: any) => ({
          label: `${u.name} (Binary 1024)`,
          value: u.valueFormatted
        })),
        ...(output.decimalUnits || []).map((u: any) => ({
          label: `${u.name} (Decimal 1000)`,
          value: u.valueFormatted
        }))
      ],
      copyText: `${output.inputFormatted} = ${output.inputBytes?.toLocaleString()} Bytes (${(output.bits)?.toLocaleString()} bits)`
    };
  }
});

export const ALL_CONVERTER_TOOLS: ToolDefinition[] = [
  milesKmConverterTool,
  litersGallonsConverterTool,
  lbsKgConverterTool,
  inchCmMmConverterTool,
  inchesFeetConverterTool,
  feetCmMetersMilesConverterTool,
  footInchConverterTool,
  ouncesGramsKgLbsConverterTool,
  millilitersOuncesConverterTool,
  cmMetersConverterTool,
  metersInchesMilesConverterTool,
  hoursMinutesSecondsDaysConverterTool,
  celsiusFahrenheitConverterTool,
  ovenGasMarkConverterTool,
  storageBandwidthConverterTool
];
