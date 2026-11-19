export function convertTemperature(value: number, from: 'C' | 'F' | 'K', to: 'C' | 'F' | 'K'): number {
  let celsius = value;
  if (from === 'F') celsius = (value - 32) * (5 / 9);
  else if (from === 'K') celsius = value - 273.15;

  let result = celsius;
  if (to === 'F') result = (celsius * (9 / 5)) + 32;
  else if (to === 'K') result = celsius + 273.15;

  return Math.round(result * 100) / 100;
}

export function convertLength(value: number, from: 'm' | 'cm' | 'mm' | 'in' | 'ft' | 'km' | 'mi', to: 'm' | 'cm' | 'mm' | 'in' | 'ft' | 'km' | 'mi'): number {
  const toMetersMap: Record<string, number> = {
    m: 1,
    cm: 0.01,
    mm: 0.001,
    km: 1000,
    in: 0.0254,
    ft: 0.3048,
    mi: 1609.344
  };

  const meters = value * toMetersMap[from];
  const result = meters / toMetersMap[to];
  return Math.round(result * 10000) / 10000;
}

export function convertWeight(value: number, from: 'kg' | 'g' | 'mg' | 'lb' | 'oz', to: 'kg' | 'g' | 'mg' | 'lb' | 'oz'): number {
  const toKgMap: Record<string, number> = {
    kg: 1,
    g: 0.001,
    mg: 0.000001,
    lb: 0.45359237,
    oz: 0.028349523125
  };

  const kg = value * toKgMap[from];
  const result = kg / toKgMap[to];
  return Math.round(result * 10000) / 10000;
}

export function convertVolume(value: number, from: 'l' | 'ml' | 'gal_us' | 'fl_oz', to: 'l' | 'ml' | 'gal_us' | 'fl_oz'): number {
  const toLitersMap: Record<string, number> = {
    l: 1,
    ml: 0.001,
    gal_us: 3.78541,
    fl_oz: 0.0295735
  };

  const liters = value * toLitersMap[from];
  const result = liters / toLitersMap[to];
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
