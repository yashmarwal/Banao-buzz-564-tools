/**
 * Unified Unit Converter Engine (Section 2.6 & Phase 2)
 * High-precision factor tables for Length, Mass, Volume, Temperature, Area, Speed, Time, Data, Energy, Pressure, and Cooking.
 * All specific converter tools become instances of this engine.
 */

import { defineTool, ToolDefinition, ToolUserError, ResultView } from './define-tool';

export type UnitCategory =
  | 'length'
  | 'mass'
  | 'volume'
  | 'temperature'
  | 'area'
  | 'speed'
  | 'time'
  | 'data'
  | 'energy'
  | 'pressure'
  | 'cooking';

export interface UnitInfo {
  id: string;
  name: string;
  symbol: string;
  toBase: number; // Multiply by this factor to convert to base unit
}

// 1. Length (Base: meter)
export const LENGTH_UNITS: Record<string, UnitInfo> = {
  mm: { id: 'mm', name: 'Millimeters', symbol: 'mm', toBase: 0.001 },
  cm: { id: 'cm', name: 'Centimeters', symbol: 'cm', toBase: 0.01 },
  m: { id: 'm', name: 'Meters', symbol: 'm', toBase: 1 },
  km: { id: 'km', name: 'Kilometers', symbol: 'km', toBase: 1000 },
  inch: { id: 'inch', name: 'Inches', symbol: 'in', toBase: 0.0254 },
  foot: { id: 'foot', name: 'Feet', symbol: 'ft', toBase: 0.3048 },
  yard: { id: 'yard', name: 'Yards', symbol: 'yd', toBase: 0.9144 },
  mile: { id: 'mile', name: 'Miles', symbol: 'mi', toBase: 1609.344 },
  nautical_mile: { id: 'nautical_mile', name: 'Nautical Miles', symbol: 'nmi', toBase: 1852 }
};

// 2. Mass / Weight (Base: kilogram)
export const MASS_UNITS: Record<string, UnitInfo> = {
  mg: { id: 'mg', name: 'Milligrams', symbol: 'mg', toBase: 0.000001 },
  g: { id: 'g', name: 'Grams', symbol: 'g', toBase: 0.001 },
  kg: { id: 'kg', name: 'Kilograms', symbol: 'kg', toBase: 1 },
  tonne: { id: 'tonne', name: 'Metric Tons', symbol: 't', toBase: 1000 },
  oz: { id: 'oz', name: 'Ounces', symbol: 'oz', toBase: 0.028349523125 },
  lb: { id: 'lb', name: 'Pounds', symbol: 'lbs', toBase: 0.45359237 },
  stone: { id: 'stone', name: 'Stones', symbol: 'st', toBase: 6.35029318 }
};

// 3. Volume (Base: liter)
export const VOLUME_UNITS: Record<string, UnitInfo> = {
  ml: { id: 'ml', name: 'Milliliters', symbol: 'mL', toBase: 0.001 },
  l: { id: 'l', name: 'Liters', symbol: 'L', toBase: 1 },
  m3: { id: 'm3', name: 'Cubic Meters', symbol: 'm³', toBase: 1000 },
  fl_oz: { id: 'fl_oz', name: 'Fluid Ounces (US)', symbol: 'fl oz', toBase: 0.0295735295625 },
  cup: { id: 'cup', name: 'Cups (US)', symbol: 'cup', toBase: 0.2365882365 },
  pint: { id: 'pint', name: 'Pints (US)', symbol: 'pt', toBase: 0.473176473 },
  quart: { id: 'quart', name: 'Quarts (US)', symbol: 'qt', toBase: 0.946352946 },
  gal_us: { id: 'gal_us', name: 'Gallons (US)', symbol: 'US gal', toBase: 3.785411784 },
  gal_uk: { id: 'gal_uk', name: 'Gallons (Imperial / UK)', symbol: 'UK gal', toBase: 4.54609 }
};

// 4. Area (Base: square meter)
export const AREA_UNITS: Record<string, UnitInfo> = {
  sq_m: { id: 'sq_m', name: 'Square Meters', symbol: 'm²', toBase: 1 },
  sq_km: { id: 'sq_km', name: 'Square Kilometers', symbol: 'km²', toBase: 1000000 },
  sq_cm: { id: 'sq_cm', name: 'Square Centimeters', symbol: 'cm²', toBase: 0.0001 },
  sq_ft: { id: 'sq_ft', name: 'Square Feet', symbol: 'ft²', toBase: 0.09290304 },
  sq_in: { id: 'sq_in', name: 'Square Inches', symbol: 'in²', toBase: 0.00064516 },
  sq_yd: { id: 'sq_yd', name: 'Square Yards', symbol: 'yd²', toBase: 0.83612736 },
  acre: { id: 'acre', name: 'Acres', symbol: 'ac', toBase: 4046.8564224 },
  hectare: { id: 'hectare', name: 'Hectares', symbol: 'ha', toBase: 10000 }
};

// 5. Speed (Base: meter per second)
export const SPEED_UNITS: Record<string, UnitInfo> = {
  mps: { id: 'mps', name: 'Meters per Second', symbol: 'm/s', toBase: 1 },
  kmh: { id: 'kmh', name: 'Kilometers per Hour', symbol: 'km/h', toBase: 1 / 3.6 },
  mph: { id: 'mph', name: 'Miles per Hour', symbol: 'mph', toBase: 0.44704 },
  knot: { id: 'knot', name: 'Knots', symbol: 'kn', toBase: 0.514444 },
  fps: { id: 'fps', name: 'Feet per Second', symbol: 'ft/s', toBase: 0.3048 }
};

// 6. Time (Base: second)
export const TIME_UNITS: Record<string, UnitInfo> = {
  ms: { id: 'ms', name: 'Milliseconds', symbol: 'ms', toBase: 0.001 },
  sec: { id: 'sec', name: 'Seconds', symbol: 's', toBase: 1 },
  min: { id: 'min', name: 'Minutes', symbol: 'min', toBase: 60 },
  hour: { id: 'hour', name: 'Hours', symbol: 'hr', toBase: 3600 },
  day: { id: 'day', name: 'Days', symbol: 'd', toBase: 86400 },
  week: { id: 'week', name: 'Weeks', symbol: 'wk', toBase: 604800 },
  year: { id: 'year', name: 'Years (365 days)', symbol: 'yr', toBase: 31536000 }
};

// 7. Data Storage (Base: byte)
export const DATA_UNITS: Record<string, UnitInfo> = {
  bit: { id: 'bit', name: 'Bits', symbol: 'b', toBase: 0.125 },
  byte: { id: 'byte', name: 'Bytes', symbol: 'B', toBase: 1 },
  kb: { id: 'kb', name: 'Kilobytes (Decimal)', symbol: 'KB', toBase: 1000 },
  kib: { id: 'kib', name: 'Kibibytes (Binary)', symbol: 'KiB', toBase: 1024 },
  mb: { id: 'mb', name: 'Megabytes (Decimal)', symbol: 'MB', toBase: 1000000 },
  mib: { id: 'mib', name: 'Mebibytes (Binary)', symbol: 'MiB', toBase: 1048576 },
  gb: { id: 'gb', name: 'Gigabytes (Decimal)', symbol: 'GB', toBase: 1000000000 },
  gib: { id: 'gib', name: 'Gibibytes (Binary)', symbol: 'GiB', toBase: 1073741824 },
  tb: { id: 'tb', name: 'Terabytes (Decimal)', symbol: 'TB', toBase: 1000000000000 },
  tib: { id: 'tib', name: 'Tebibytes (Binary)', symbol: 'TiB', toBase: 1099511627776 }
};

// 8. Energy (Base: joule)
export const ENERGY_UNITS: Record<string, UnitInfo> = {
  j: { id: 'j', name: 'Joules', symbol: 'J', toBase: 1 },
  kj: { id: 'kj', name: 'Kilojoules', symbol: 'kJ', toBase: 1000 },
  cal: { id: 'cal', name: 'Calories', symbol: 'cal', toBase: 4.184 },
  kcal: { id: 'kcal', name: 'Kilocalories (Food Cal)', symbol: 'kcal', toBase: 4184 },
  wh: { id: 'wh', name: 'Watt-Hours', symbol: 'Wh', toBase: 3600 },
  kwh: { id: 'kwh', name: 'Kilowatt-Hours', symbol: 'kWh', toBase: 3600000 },
  btu: { id: 'btu', name: 'British Thermal Units', symbol: 'BTU', toBase: 1055.06 }
};

// 9. Pressure (Base: pascal)
export const PRESSURE_UNITS: Record<string, UnitInfo> = {
  pa: { id: 'pa', name: 'Pascals', symbol: 'Pa', toBase: 1 },
  kpa: { id: 'kpa', name: 'Kilopascals', symbol: 'kPa', toBase: 1000 },
  bar: { id: 'bar', name: 'Bars', symbol: 'bar', toBase: 100000 },
  psi: { id: 'psi', name: 'Pounds per Square Inch', symbol: 'psi', toBase: 6894.757 },
  atm: { id: 'atm', name: 'Standard Atmospheres', symbol: 'atm', toBase: 101325 },
  mmhg: { id: 'mmhg', name: 'Millimeters of Mercury', symbol: 'mmHg', toBase: 133.322 }
};

// 10. Cooking (Base: milliliter)
export const COOKING_UNITS: Record<string, UnitInfo> = {
  tsp: { id: 'tsp', name: 'Teaspoons (US)', symbol: 'tsp', toBase: 4.92892 },
  tbsp: { id: 'tbsp', name: 'Tablespoons (US)', symbol: 'tbsp', toBase: 14.7868 },
  fl_oz_cook: { id: 'fl_oz_cook', name: 'Fluid Ounces', symbol: 'fl oz', toBase: 29.5735 },
  cup_cook: { id: 'cup_cook', name: 'Cups', symbol: 'cup', toBase: 236.588 },
  ml_cook: { id: 'ml_cook', name: 'Milliliters', symbol: 'mL', toBase: 1 },
  l_cook: { id: 'l_cook', name: 'Liters', symbol: 'L', toBase: 1000 }
};

// 11. Temperature Conversion (Affine transformation)
export function convertTemperatureValue(value: number, from: string, to: string): number {
  let celsius = value;
  const f = from.toLowerCase();
  const t = to.toLowerCase();

  if (f === 'c' || f === 'celsius') {
    celsius = value;
  } else if (f === 'f' || f === 'fahrenheit') {
    celsius = (value - 32) * (5 / 9);
  } else if (f === 'k' || f === 'kelvin') {
    celsius = value - 273.15;
  }

  let result = celsius;
  if (t === 'c' || t === 'celsius') {
    result = celsius;
  } else if (t === 'f' || t === 'fahrenheit') {
    result = (celsius * (9 / 5)) + 32;
  } else if (t === 'k' || t === 'kelvin') {
    result = celsius + 273.15;
  }

  return Math.round(result * 10000) / 10000;
}

export function convertGenericUnit(
  val: number,
  fromUnit: string,
  toUnit: string,
  table: Record<string, UnitInfo>
): { result: number; fromName: string; toName: string; formula: string } {
  const fUnit = table[fromUnit] || Object.values(table).find(u => u.id === fromUnit || u.symbol === fromUnit);
  const tUnit = table[toUnit] || Object.values(table).find(u => u.id === toUnit || u.symbol === toUnit);

  if (!fUnit || !tUnit) {
    throw new ToolUserError('Unsupported Unit', `Cannot convert from "${fromUnit}" to "${toUnit}".`, 'Select a supported unit from the list.');
  }

  // Convert to base, then to target
  const baseVal = val * fUnit.toBase;
  const targetVal = baseVal / tUnit.toBase;
  const rounded = Math.round(targetVal * 100000) / 100000;

  return {
    result: rounded,
    fromName: fUnit.name,
    toName: tUnit.name,
    formula: `1 ${fUnit.symbol} = ${(fUnit.toBase / tUnit.toBase).toFixed(6)} ${tUnit.symbol}`
  };
}

/**
 * Universal Unit Conversion Helper
 */
export function convertUnits(
  value: number,
  fromUnit: string,
  toUnit: string,
  category: UnitCategory
): { result: number; formatted: string; fromSymbol: string; toSymbol: string } {
  const num = Number(value);
  if (isNaN(num)) throw new ToolUserError('Invalid Number', 'Please enter a valid numeric value.', 'Enter a valid number.', 'value');

  if (category === 'temperature') {
    const res = convertTemperatureValue(num, fromUnit, toUnit);
    return {
      result: res,
      formatted: `${num}° ${fromUnit.toUpperCase()} = ${res}° ${toUnit.toUpperCase()}`,
      fromSymbol: `°${fromUnit.toUpperCase()}`,
      toSymbol: `°${toUnit.toUpperCase()}`
    };
  }

  let table: Record<string, UnitInfo> = LENGTH_UNITS;
  if (category === 'mass') table = MASS_UNITS;
  else if (category === 'volume') table = VOLUME_UNITS;
  else if (category === 'area') table = AREA_UNITS;
  else if (category === 'speed') table = SPEED_UNITS;
  else if (category === 'time') table = TIME_UNITS;
  else if (category === 'data') table = DATA_UNITS;
  else if (category === 'energy') table = ENERGY_UNITS;
  else if (category === 'pressure') table = PRESSURE_UNITS;
  else if (category === 'cooking') table = COOKING_UNITS;

  const conv = convertGenericUnit(num, fromUnit, toUnit, table);
  const fUnit = table[fromUnit] || Object.values(table).find(u => u.id === fromUnit || u.symbol === fromUnit)!;
  const tUnit = table[toUnit] || Object.values(table).find(u => u.id === toUnit || u.symbol === toUnit)!;

  return {
    result: conv.result,
    formatted: `${num} ${fUnit.symbol} = ${conv.result} ${tUnit.symbol}`,
    fromSymbol: fUnit.symbol,
    toSymbol: tUnit.symbol
  };
}

/**
 * Creates a focused dual-unit converter tool definition (e.g. Miles <-> Kilometers)
 */
export function createPairConverterTool(opts: {
  id: string;
  slug: string;
  title: string;
  category: string;
  categoryId: string;
  unitCategory: UnitCategory;
  unitA: { id: string; label: string; symbol: string };
  unitB: { id: string; label: string; symbol: string };
  defaultVal: number;
}): ToolDefinition {
  return defineTool({
    id: opts.id,
    slug: opts.slug,
    title: opts.title,
    summary: `Accurately convert between ${opts.unitA.label} and ${opts.unitB.label} with live standard conversion factors.`,
    category: opts.category,
    categoryId: opts.categoryId,
    status: 'ready',
    inputs: [
      {
        id: 'value',
        label: 'Value to Convert',
        type: 'number',
        defaultValue: opts.defaultVal,
        required: true,
        inputMode: 'decimal'
      },
      {
        id: 'direction',
        label: 'Conversion Direction',
        type: 'select',
        defaultValue: `${opts.unitA.id}_to_${opts.unitB.id}`,
        options: [
          { label: `${opts.unitA.label} (${opts.unitA.symbol}) → ${opts.unitB.label} (${opts.unitB.symbol})`, value: `${opts.unitA.id}_to_${opts.unitB.id}` },
          { label: `${opts.unitB.label} (${opts.unitB.symbol}) → ${opts.unitA.label} (${opts.unitA.symbol})`, value: `${opts.unitB.id}_to_${opts.unitA.id}` }
        ]
      }
    ],
    examples: [
      { label: `10 ${opts.unitA.symbol} to ${opts.unitB.symbol}`, values: { value: 10, direction: `${opts.unitA.id}_to_${opts.unitB.id}` } },
      { label: `50 ${opts.unitB.symbol} to ${opts.unitA.symbol}`, values: { value: 50, direction: `${opts.unitB.id}_to_${opts.unitA.id}` } }
    ],
    run(inputs) {
      const val = Number(inputs.value ?? opts.defaultVal);
      const dir = String(inputs.direction || `${opts.unitA.id}_to_${opts.unitB.id}`);
      const isAtoB = dir.startsWith(`${opts.unitA.id}_`);

      const fromId = isAtoB ? opts.unitA.id : opts.unitB.id;
      const toId = isAtoB ? opts.unitB.id : opts.unitA.id;
      const fromLabel = isAtoB ? opts.unitA.label : opts.unitB.label;
      const toLabel = isAtoB ? opts.unitB.label : opts.unitA.label;

      const res = convertUnits(val, fromId, toId, opts.unitCategory);
      return {
        value: val,
        result: res.result,
        fromSymbol: res.fromSymbol,
        toSymbol: res.toSymbol,
        fromLabel,
        toLabel,
        direction: dir
      };
    },
    present(output) {
      return {
        headline: `${output.value} ${output.fromSymbol} = ${output.result} ${output.toSymbol}`,
        subheadline: `Converted from ${output.fromLabel} to ${output.toLabel}`,
        badge: `${output.fromSymbol} → ${output.toSymbol}`,
        details: [
          { label: 'Input Value', value: `${output.value} ${output.fromSymbol}` },
          { label: 'Converted Output', value: `${output.result} ${output.toSymbol}` },
          { label: 'From Unit', value: output.fromLabel },
          { label: 'To Unit', value: output.toLabel }
        ],
        textResult: `${output.result}`,
        copyText: `${output.value} ${output.fromSymbol} = ${output.result} ${output.toSymbol}`
      };
    }
  });
}
