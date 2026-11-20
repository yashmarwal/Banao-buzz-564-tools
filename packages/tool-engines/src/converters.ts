export function convertTemperature(value: number, from: 'C' | 'F' | 'K', to: 'C' | 'F' | 'K'): number {
  let celsius = value;
  if (from === 'F') celsius = (value - 32) * (5 / 9);
  else if (from === 'K') celsius = value - 273.15;

  let result = celsius;
  if (to === 'F') result = (celsius * (9 / 5)) + 32;
  else if (to === 'K') result = celsius + 273.15;

  return Math.round(result * 100) / 100;
}

export function convertLength(value: number, from: string, to: string): number {
  const toMetersMap: Record<string, number> = {
    m: 1,
    meter: 1,
    meters: 1,
    cm: 0.01,
    centimeter: 0.01,
    centimeters: 0.01,
    mm: 0.001,
    millimeter: 0.001,
    millimeters: 0.001,
    km: 1000,
    kilometer: 1000,
    kilometers: 1000,
    in: 0.0254,
    inch: 0.0254,
    inches: 0.0254,
    ft: 0.3048,
    foot: 0.3048,
    feet: 0.3048,
    mi: 1609.344,
    mile: 1609.344,
    miles: 1609.344
  };

  const fromFactor = toMetersMap[from.toLowerCase()] ?? 1;
  const toFactor = toMetersMap[to.toLowerCase()] ?? 1;
  const meters = value * fromFactor;
  const result = meters / toFactor;
  return Math.round(result * 10000) / 10000;
}

export function convertWeight(value: number, from: string, to: string): number {
  const toKgMap: Record<string, number> = {
    kg: 1,
    kilogram: 1,
    kilograms: 1,
    g: 0.001,
    gram: 0.001,
    grams: 0.001,
    mg: 0.000001,
    lb: 0.45359237,
    lbs: 0.45359237,
    pound: 0.45359237,
    pounds: 0.45359237,
    oz: 0.028349523125,
    ounce: 0.028349523125,
    ounces: 0.028349523125
  };

  const fromFactor = toKgMap[from.toLowerCase()] ?? 1;
  const toFactor = toKgMap[to.toLowerCase()] ?? 1;
  const kg = value * fromFactor;
  const result = kg / toFactor;
  return Math.round(result * 10000) / 10000;
}

export function convertVolume(value: number, from: string, to: string): number {
  const toLitersMap: Record<string, number> = {
    l: 1,
    liter: 1,
    liters: 1,
    ml: 0.001,
    milliliter: 0.001,
    milliliters: 0.001,
    gal_us: 3.785411784,
    gal: 3.785411784,
    gallon: 3.785411784,
    gallons: 3.785411784,
    fl_oz: 0.0295735
  };

  const fromFactor = toLitersMap[from.toLowerCase()] ?? 1;
  const toFactor = toLitersMap[to.toLowerCase()] ?? 1;
  const liters = value * fromFactor;
  const result = liters / toFactor;
  return Math.round(result * 10000) / 10000;
}

export function convertBase(value: string, fromBase: 2 | 8 | 10 | 16, toBase: 2 | 8 | 10 | 16): string {
  try {
    const decimal = parseInt(value.trim(), fromBase);
    if (isNaN(decimal)) return 'Invalid Input';
    return decimal.toString(toBase).toUpperCase();
  } catch (err: any) {
    return 'Conversion Error';
  }
}
